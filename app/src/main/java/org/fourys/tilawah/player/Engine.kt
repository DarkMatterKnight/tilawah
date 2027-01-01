package org.fourys.tilawah.player

import android.content.ComponentName
import android.content.Context
import android.net.Uri
import androidx.core.content.ContextCompat
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.google.common.util.concurrent.ListenableFuture
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.fourys.tilawah.data.Khatam
import org.fourys.tilawah.data.Listened
import org.fourys.tilawah.data.Narration
import org.fourys.tilawah.data.PageFollower
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.data.Store
import org.fourys.tilawah.data.Timings
import org.fourys.tilawah.data.Verse
import org.fourys.tilawah.data.verseAt

data class Now(
    val surah: Int = 0,
    val narration: Int = 0,
    val playing: Boolean = false,
    val loading: Boolean = false,
    val failed: Boolean = false,
    /** Verse being recited; 0 during the opening basmala or when unknown. */
    val ayah: Int = 0,
    /** Null until known; `followed` says whether it will ever be. */
    val followed: Boolean = true,
    val plan: Plan? = null,
    val step: Step? = null,
    val speed: Float = 1f,
    /** When to stop, in clock time; 0 for never, 1 for the end of the surah. */
    val sleepAt: Long = 0,
    val khatams: Int = 0,
)

const val END_OF_SURAH = 1L

/**
 * Everything that happens to the sound. The service's player calls [attach] and
 * [tick]; the screens call the rest. Both live in one process, so there is one
 * answer to "which verse is this", with the screen on or off.
 */
object Engine {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private val state = MutableStateFlow(Now())
    val now: StateFlow<Now> = state.asStateFlow()

    private lateinit var context: Context
    private var controller: ListenableFuture<MediaController>? = null
    private var player: Player? = null
    private val follower = PageFollower()

    var times: LongArray? = null
        private set
    private var timesFor = ""
    private var timesJob: Job? = null
    /** A place to go to once the verse times are known. */
    private var wanted: Plan? = null
    private var wantedAyah = 0
    private var savedAt = 0L

    fun open(context: Context) {
        this.context = context.applicationContext
    }

    fun id(narration: Int, surah: Int) = "$narration/$surah"
    fun parse(id: String): Pair<Int, Int>? = id.split('/').mapNotNull { it.toIntOrNull() }.takeIf { it.size == 2 && it[1] in 1..114 }?.let { it[0] to it[1] }

    /** What the lock screen, car and watch show. */
    fun item(narration: Narration, surah: Int): MediaItem {
        val ar = context.resources.configuration.locales[0].language == "ar"
        val reciter = Reciters.find(narration.id)!!.first
        val s = Quran.surah(surah)
        return MediaItem.Builder()
            .setMediaId(id(narration.id, surah))
            .setUri(Downloads.file(narration.id, surah)?.let(Uri::fromFile) ?: Uri.parse(narration.url(surah)))
            .setCustomCacheKey(id(narration.id, surah))
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle(if (ar) "سورة ${s.arabic}" else "Surah ${s.latin}")
                    .setArtist(reciter.name(ar))
                    .setAlbumTitle(narration.label(ar))
                    .setArtworkUri(Uri.parse("asset:///covers/$surah-dark.webp"))
                    .setIsPlayable(true).setIsBrowsable(false)
                    .setMediaType(MediaMetadata.MEDIA_TYPE_MUSIC)
                    .build(),
            )
            .build()
    }

    fun queue(narration: Narration) = narration.surahs.sorted().map { item(narration, it) }

    // ── from the screens ───────────────────────────────────────────────────

    private fun withController(action: (MediaController) -> Unit) {
        val future = controller?.takeUnless { it.isDone && runCatching { !it.get().isConnected }.getOrDefault(true) }
            ?: MediaController.Builder(context, SessionToken(context, ComponentName(context, PlaybackService::class.java))).buildAsync().also { controller = it }
        future.addListener({ runCatching { future.get() }.getOrNull()?.let(action) }, ContextCompat.getMainExecutor(context))
    }

    fun play(narration: Int, surah: Int, ayah: Int = 0) {
        val chosen = Reciters.withSurah(narration, surah)
        val current = state.value
        stopPlan()
        if (current.narration == chosen.id && current.surah == surah && player != null) {
            if (ayah > 0) seekToVerse(ayah)
            withController { it.play() }
            return
        }
        wantedAyah = ayah
        start(chosen, surah)
    }

    private fun start(narration: Narration, surah: Int) {
        state.update { it.copy(surah = surah, narration = narration.id, loading = true, failed = false, ayah = 0) }
        withController { c ->
            val queue = queue(narration)
            c.setMediaItems(queue, narration.surahs.sorted().indexOf(surah), 0)
            c.prepare()
            c.play()
        }
    }

    /** The same place in another recording: the verse is kept, not the second. */
    fun switchTo(narration: Int) {
        val now = state.value
        if (now.surah == 0) return
        val plan = now.plan
        val chosen = Reciters.withSurah(narration, now.surah)
        if (chosen.id == now.narration) return
        if (plan != null) memorise(plan, chosen.id) else {
            wantedAyah = now.ayah
            start(chosen, now.surah)
        }
    }

    fun memorise(plan: Plan, narration: Int) {
        val chosen = Reciters.withSurah(narration, plan.surah)
        wanted = plan
        wantedAyah = 0
        if (state.value.narration == chosen.id && state.value.surah == plan.surah && times != null && player != null) {
            begin()
            withController { it.play() }
        } else start(chosen, plan.surah)
    }

    fun toggle() = withController { if (it.isPlaying) it.pause() else { if (it.playbackState == Player.STATE_IDLE) it.prepare(); it.play() } }
    fun retry() = withController { it.prepare(); it.play() }
    fun next() { stopPlan(); withController { it.seekToNextMediaItem() } }
    fun previous() { stopPlan(); withController { it.seekToPrevious() } }
    fun seek(position: Long) { stopPlan(); player?.seekTo(position) }
    fun seekToVerse(ayah: Int) { times?.getOrNull(ayah - 1)?.let { player?.seekTo(it) } ?: run { wantedAyah = ayah } }
    fun skipVerse(by: Int) {
        val t = times ?: return seek((position + by * 10_000L).coerceIn(0, duration))
        val to = (t.verseAt(position) + by).coerceIn(1, t.size)
        seek(t[to - 1])
    }

    fun speed(value: Float) { player?.playbackParameters = PlaybackParameters(value) }
    fun sleepIn(minutes: Int) = state.update { it.copy(sleepAt = System.currentTimeMillis() + minutes * 60_000L) }
    fun sleepAtEnd() = state.update { it.copy(sleepAt = END_OF_SURAH) }
    fun stayAwake() { player?.volume = 1f; state.update { it.copy(sleepAt = 0) } }

    fun stopPlan() {
        wanted = null
        if (state.value.plan == null) return
        player?.volume = 1f
        (player as? androidx.media3.exoplayer.ExoPlayer)?.pauseAtEndOfMediaItems = false
        state.update { it.copy(plan = null, step = null) }
    }

    val position get() = player?.currentPosition ?: 0
    val duration get() = player?.duration?.takeIf { it > 0 } ?: 0

    // ── from the service ───────────────────────────────────────────────────

    private val listener = object : Player.Listener {
        override fun onEvents(player: Player, events: Player.Events) {
            val (narration, surah) = player.currentMediaItem?.let { parse(it.mediaId) } ?: (0 to 0)
            state.update {
                it.copy(
                    surah = surah, narration = narration,
                    playing = player.isPlaying,
                    loading = player.playbackState == Player.STATE_BUFFERING && player.playWhenReady,
                    failed = player.playerError != null,
                    speed = player.playbackParameters.speed,
                )
            }
            if (surah > 0) loadTimes(narration, surah)
        }

        override fun onMediaItemTransition(item: MediaItem?, reason: Int) {
            if (reason != Player.MEDIA_ITEM_TRANSITION_REASON_AUTO) follower.reset()
            if (reason == Player.MEDIA_ITEM_TRANSITION_REASON_AUTO) {
                val before = item?.let { parse(it.mediaId) }?.second ?: return
                val previous = Reciters.find(state.value.narration)?.second?.surahs?.filter { it < before }?.maxOrNull()
                if (previous != null) finished(previous)
            }
            if (state.value.plan != null && item?.let { parse(it.mediaId)?.second } != state.value.plan?.surah) stopPlan()
        }

        override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) {
            if (reason != Player.PLAY_WHEN_READY_CHANGE_REASON_END_OF_MEDIA_ITEM) return
            if (state.value.plan != null) advance() else {
                finished(state.value.surah)
                endSleep()
            }
        }

        override fun onPlaybackStateChanged(playbackState: Int) {
            if (playbackState == Player.STATE_ENDED) finished(state.value.surah)
        }

        override fun onPlayerError(error: PlaybackException) = save()
        override fun onIsPlayingChanged(isPlaying: Boolean) { if (!isPlaying) save() }
    }

    fun attach(player: Player) {
        this.player = player
        player.addListener(listener)
    }

    fun detach() {
        save()
        player?.removeListener(listener)
        player = null
        controller?.let(MediaController::releaseFuture)
        controller = null
        timesFor = ""
        times = null
        state.value = Now(khatams = state.value.khatams)
    }

    private fun loadTimes(narration: Int, surah: Int) {
        val key = id(narration, surah)
        if (timesFor == key) return
        timesFor = key
        times = null
        state.update { it.copy(ayah = 0, followed = true) }
        timesJob?.cancel()
        timesJob = scope.launch {
            val recording = Reciters.find(narration)?.second ?: return@launch
            var found: LongArray? = null
            // Without a connection it keeps trying, more and more patiently.
            var wait = 4_000L
            while (true) {
                val answer = runCatching { Timings.get(recording, surah) }
                if (answer.isSuccess) { found = answer.getOrNull(); break }
                delay(wait)
                wait = minOf(wait * 2, 60_000)
            }
            if (timesFor != key) return@launch
            times = found
            state.update { it.copy(followed = found != null) }
            if (found == null) {
                wanted = null
                wantedAyah = 0
            } else if (wanted?.surah == surah) begin()
            else if (wantedAyah in 1..found.size) player?.seekTo(found[wantedAyah - 1])
            wantedAyah = 0
        }
    }

    private fun begin() {
        val plan = wanted ?: return
        wanted = null
        (player as? androidx.media3.exoplayer.ExoPlayer)?.pauseAtEndOfMediaItems = true
        follower.reset()
        state.update { it.copy(plan = plan) }
        enter(plan.first())
    }

    private fun enter(step: Step) {
        val at = times?.getOrNull(step.ayah - 1) ?: return
        player?.volume = if (step.silent) 0f else 1f
        player?.seekTo(at)
        state.update { it.copy(step = step, ayah = step.ayah) }
    }

    private fun advance() {
        val plan = state.value.plan ?: return
        val next = state.value.step?.let { plan.after(it) }
        if (next == null) {
            player?.pause()
            stopPlan()
            player?.seekTo(times?.getOrNull(plan.from - 1) ?: 0)
        } else {
            enter(next)
            player?.play()
        }
    }

    /** Called often while playing. Returns how long to wait for the next call. */
    fun tick(clock: Long = System.currentTimeMillis()): Long {
        val p = player ?: return 1000
        val now = state.value
        if (now.sleepAt > END_OF_SURAH) {
            val left = now.sleepAt - clock
            // The last half minute fades away instead of stopping suddenly.
            if (left <= 0) {
                p.pause()
                stayAwake()
                return 1000
            } else if (left < 30_000 && now.step?.silent != true) p.volume = (left / 30_000f).let { it * it }
        }
        (p as? androidx.media3.exoplayer.ExoPlayer)?.let { if (now.plan == null) it.pauseAtEndOfMediaItems = now.sleepAt == END_OF_SURAH }
        if (!p.isPlaying) return 500
        if (clock - savedAt > 10_000) save(clock)
        val t = times ?: return 500
        val plan = now.plan
        val step = now.step
        if (plan != null && step != null) {
            val end = t.getOrNull(step.ayah) ?: Long.MAX_VALUE
            if (p.currentPosition >= end) advance()
            return 30
        }
        val ayah = t.verseAt(p.currentPosition)
        if (ayah != now.ayah) state.update { it.copy(ayah = ayah) }
        follower.at(Verse(now.surah, ayah))?.let { page -> count { Khatam.mark(it, page) } }
        return 120
    }

    private fun finished(surah: Int) {
        if (surah > 0) count { Khatam.heard(it, surah) }
    }

    private fun count(change: (org.fourys.tilawah.data.KhatamState) -> org.fourys.tilawah.data.KhatamState) {
        val before = Store.khatam.value.finished
        Store.khatam.update(change)
        if (Store.khatam.value.finished > before) state.update { it.copy(khatams = it.khatams + 1) }
    }

    private fun endSleep() {
        if (state.value.sleepAt == END_OF_SURAH) stayAwake()
    }

    private fun save(clock: Long = System.currentTimeMillis()) {
        val now = state.value
        if (now.surah == 0) return
        savedAt = clock
        Store.remember(Listened(now.surah, now.narration, (position / 1000).toInt(), now.ayah))
    }
}
