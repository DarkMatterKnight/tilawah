package org.fourys.tilawah.player

import android.app.DownloadManager
import android.content.Context
import android.content.SharedPreferences
import android.net.Uri
import androidx.core.content.edit
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import org.fourys.tilawah.data.Quran
import org.fourys.tilawah.data.Reciters
import org.fourys.tilawah.data.Timings
import java.io.File

/**
 * Surahs saved for listening without a connection. Android's own download
 * service does the work, so it carries on when the app is closed.
 */
object Downloads {
    private lateinit var context: Context
    private lateinit var prefs: SharedPreferences
    private val manager by lazy { context.getSystemService(DownloadManager::class.java) }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private var watching: Job? = null

    /** Progress from 0 to 1 by recording; 1 means it is on the phone. */
    private val state = MutableStateFlow<Map<String, Float>>(emptyMap())
    val all: StateFlow<Map<String, Float>> = state.asStateFlow()

    private val folder get() = File(context.getExternalFilesDir(null) ?: context.filesDir, "surahs").apply { mkdirs() }
    private fun place(key: String) = File(folder, key.replace('/', '-') + ".mp3")

    fun open(context: Context) {
        this.context = context.applicationContext
        prefs = this.context.getSharedPreferences("downloads", Context.MODE_PRIVATE)
        refresh()
        watch()
    }

    fun file(narration: Int, surah: Int): File? = Engine.id(narration, surah).let { key -> place(key).takeIf { state.value[key] == 1f && it.exists() } }

    fun save(narration: Int, surah: Int) {
        val key = Engine.id(narration, surah)
        if (prefs.contains(key)) return
        val (reciter, recording) = Reciters.find(narration) ?: return
        val ar = context.resources.configuration.locales[0].language == "ar"
        val request = DownloadManager.Request(Uri.parse(recording.url(surah)))
            .setTitle(if (ar) "سورة ${Quran.surah(surah).arabic}" else "Surah ${Quran.surah(surah).latin}")
            .setDescription(reciter.name(ar))
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
            .setDestinationUri(Uri.fromFile(place(key)))
        prefs.edit { putLong(key, manager.enqueue(request)) }
        state.value += key to 0f
        // The verse times come along, so it can be followed without a connection too.
        scope.launch { runCatching { Timings.get(recording, surah) } }
        watch()
    }

    fun remove(narration: Int, surah: Int) {
        val key = Engine.id(narration, surah)
        prefs.getLong(key, 0).takeIf { it > 0 }?.let { manager.remove(it) }
        place(key).delete()
        prefs.edit { remove(key) }
        state.value -= key
    }

    fun size(): Long = state.value.filterValues { it == 1f }.keys.sumOf { place(it).length() }

    private fun watch() {
        if (watching?.isActive == true) return
        watching = scope.launch {
            while (state.value.values.any { it < 1f }) {
                delay(700)
                refresh()
            }
        }
    }

    /** Asks Android how each one is doing. One that failed is taken off, so it can be tried again. */
    private fun refresh() {
        val active = prefs.all.mapNotNull { (k, v) -> (v as? Long)?.takeIf { it != DONE }?.let { it to k } }.toMap()
        val found = mutableMapOf<String, Float>()
        prefs.all.filterValues { it == DONE }.keys.forEach { if (place(it).exists()) found[it] = 1f else prefs.edit { remove(it) } }
        if (active.isNotEmpty()) runCatching {
            manager.query(DownloadManager.Query().setFilterById(*active.keys.toLongArray()))?.use { c ->
                val seen = mutableSetOf<Long>()
                while (c.moveToNext()) {
                    val id = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_ID))
                    val key = active[id] ?: continue
                    seen += id
                    when (c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))) {
                        DownloadManager.STATUS_SUCCESSFUL -> {
                            found[key] = 1f
                            prefs.edit { putLong(key, DONE) }
                        }
                        DownloadManager.STATUS_FAILED -> {
                            prefs.edit { remove(key) }
                            place(key).delete()
                        }
                        else -> {
                            val total = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
                            val got = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
                            found[key] = if (total > 0) (got.toFloat() / total).coerceAtMost(0.99f) else 0f
                        }
                    }
                }
                (active.keys - seen).forEach { id -> prefs.edit { remove(active.getValue(id)) } }
            }
        }
        state.value = found
    }

    private const val DONE = -1L
}
