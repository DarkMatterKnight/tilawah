package org.fourys.tilawah.player

import android.app.PendingIntent
import android.content.Intent
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.database.StandaloneDatabaseProvider
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.datasource.cache.CacheDataSource
import androidx.media3.datasource.cache.LeastRecentlyUsedCacheEvictor
import androidx.media3.datasource.cache.SimpleCache
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.session.DefaultMediaNotificationProvider
import androidx.media3.session.LibraryResult
import androidx.media3.session.MediaLibraryService
import androidx.media3.session.MediaSession
import com.google.common.collect.ImmutableList
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.fourys.tilawah.MainActivity
import org.fourys.tilawah.R
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.data.Store
import java.io.File

/** Keeps reciting with the screen off, and answers the lock screen, headphones, car and watch. */
class PlaybackService : MediaLibraryService() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var session: MediaLibrarySession
    private lateinit var cache: SimpleCache

    override fun onCreate() {
        super.onCreate()
        // What was heard lately is kept, so repeating a verse costs no data.
        cache = SimpleCache(File(cacheDir, "audio"), LeastRecentlyUsedCacheEvictor(300L * 1024 * 1024), StandaloneDatabaseProvider(this))
        val network = DefaultDataSource.Factory(this, DefaultHttpDataSource.Factory().setAllowCrossProtocolRedirects(true))
        val source = CacheDataSource.Factory().setCache(cache).setUpstreamDataSourceFactory(network).setFlags(CacheDataSource.FLAG_IGNORE_CACHE_ON_ERROR)
        val player = ExoPlayer.Builder(this)
            .setMediaSourceFactory(DefaultMediaSourceFactory(source))
            .setAudioAttributes(AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_SPEECH).build(), true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build()
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java).putExtra("player", true), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        session = MediaLibrarySession.Builder(this, player, Library()).setSessionActivity(open).build()
        setMediaNotificationProvider(DefaultMediaNotificationProvider.Builder(this).build().apply { setSmallIcon(R.drawable.ic_mark) })
        Engine.attach(player)
        scope.launch { while (true) delay(Engine.tick()) }
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo) = session

    override fun onTaskRemoved(rootIntent: Intent?) {
        if (!session.player.isPlaying) stopSelf()
    }

    override fun onDestroy() {
        scope.cancel()
        Engine.detach()
        session.player.release()
        session.release()
        cache.release()
        super.onDestroy()
    }

    /** Screens and other devices name a recording; only the app decides where its sound comes from. */
    private inner class Library : MediaLibrarySession.Callback {
        private fun folder(id: String, title: String) = MediaItem.Builder().setMediaId(id).setMediaMetadata(
            MediaMetadata.Builder().setTitle(title).setIsBrowsable(true).setIsPlayable(false).setMediaType(MediaMetadata.MEDIA_TYPE_FOLDER_MIXED).build(),
        ).build()

        private fun resolve(items: List<MediaItem>) = items.mapNotNull { item ->
            val (n, surah) = Engine.parse(item.mediaId) ?: return@mapNotNull null
            Reciters.find(n)?.second?.takeIf { surah in it.surahs }?.let { Engine.item(it, surah) }
        }

        override fun onAddMediaItems(mediaSession: MediaSession, controller: MediaSession.ControllerInfo, mediaItems: List<MediaItem>): ListenableFuture<List<MediaItem>> =
            Futures.immediateFuture(resolve(mediaItems))

        /** One surah chosen elsewhere brings the rest of its recording, so the next one follows. */
        override fun onSetMediaItems(mediaSession: MediaSession, controller: MediaSession.ControllerInfo, mediaItems: List<MediaItem>, startIndex: Int, startPositionMs: Long): ListenableFuture<MediaSession.MediaItemsWithStartPosition> {
            val only = mediaItems.singleOrNull()?.let { Engine.parse(it.mediaId) }
            val narration = only?.let { Reciters.find(it.first)?.second }
            if (only != null && narration != null && only.second in narration.surahs)
                return Futures.immediateFuture(MediaSession.MediaItemsWithStartPosition(Engine.queue(narration), narration.surahs.sorted().indexOf(only.second), startPositionMs))
            return Futures.immediateFuture(MediaSession.MediaItemsWithStartPosition(resolve(mediaItems), startIndex, startPositionMs))
        }

        /** The play button on the lock screen or headphones after the app was closed. */
        override fun onPlaybackResumption(mediaSession: MediaSession, controller: MediaSession.ControllerInfo, isForPlayback: Boolean): ListenableFuture<MediaSession.MediaItemsWithStartPosition> {
            val last = Store.recent.value.firstOrNull()
            val narration = Reciters.withSurah(last?.narration ?: Store.settings.value.narration, last?.surah ?: 1)
            val start = narration.surahs.sorted().indexOf(last?.surah ?: 1)
            return Futures.immediateFuture(MediaSession.MediaItemsWithStartPosition(Engine.queue(narration), start, (last?.seconds ?: 0) * 1000L))
        }

        override fun onGetLibraryRoot(session: MediaLibrarySession, browser: MediaSession.ControllerInfo, params: LibraryParams?): ListenableFuture<LibraryResult<MediaItem>> =
            Futures.immediateFuture(LibraryResult.ofItem(folder("root", getString(R.string.app_name)), params))

        override fun onGetItem(session: MediaLibrarySession, browser: MediaSession.ControllerInfo, mediaId: String): ListenableFuture<LibraryResult<MediaItem>> =
            Futures.immediateFuture(
                resolve(listOf(MediaItem.Builder().setMediaId(mediaId).build())).firstOrNull()?.let { LibraryResult.ofItem(it, null) }
                    ?: LibraryResult.ofError(androidx.media3.session.SessionError.ERROR_BAD_VALUE),
            )

        override fun onGetChildren(session: MediaLibrarySession, browser: MediaSession.ControllerInfo, parentId: String, page: Int, pageSize: Int, params: LibraryParams?): ListenableFuture<LibraryResult<ImmutableList<MediaItem>>> {
            val chosen = Reciters.withSurah(Store.settings.value.narration, 1)
            val all = when (parentId) {
                "root" -> listOf(folder("recent", getString(R.string.recent)), folder("surahs", getString(R.string.surahs)))
                "recent" -> Store.recent.value.mapNotNull { r -> Reciters.find(r.narration)?.second?.takeIf { r.surah in it.surahs }?.let { Engine.item(it, r.surah) } }
                "surahs" -> Engine.queue(chosen)
                else -> emptyList()
            }
            return Futures.immediateFuture(LibraryResult.ofItemList(all.drop(page * pageSize).take(pageSize), params))
        }
    }
}
