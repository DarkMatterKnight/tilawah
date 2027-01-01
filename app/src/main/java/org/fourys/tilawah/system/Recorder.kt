package org.fourys.tilawah.system

import android.content.Context
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.os.Build
import androidx.core.content.FileProvider
import android.content.ClipData
import android.content.Intent
import java.io.File

/** The listener's own recitation. Recordings stay on this phone until they are shared or deleted. */
data class Recording(val file: File, val surah: Int, val from: Int, val to: Int, val at: Long)

class Recorder(private val context: Context) {
    private var recorder: MediaRecorder? = null
    private var target: File? = null
    private var player: MediaPlayer? = null

    fun start(surah: Int, from: Int, to: Int): Boolean = runCatching {
        stopPlaying()
        val file = File(folder(context), "$surah-$from-$to-${System.currentTimeMillis()}.m4a")
        @Suppress("DEPRECATION")
        val r = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(context) else MediaRecorder()
        r.setAudioSource(MediaRecorder.AudioSource.MIC)
        r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
        r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
        r.setAudioEncodingBitRate(96_000)
        r.setAudioSamplingRate(44_100)
        r.setOutputFile(file.path)
        recorder = r
        target = file
        r.prepare()
        r.start()
    }.onFailure { cancel() }.isSuccess

    /** Loudness from 0 to 1, for showing that it hears. */
    fun level(): Float = runCatching { (recorder?.maxAmplitude ?: 0) / 32767f }.getOrDefault(0f)

    fun finish(): File? {
        val file = target
        val good = runCatching { recorder?.stop() }.isSuccess
        recorder?.release()
        recorder = null
        target = null
        // Stopped at once: nothing was recorded.
        return if (good) file else null.also { file?.delete() }
    }

    fun cancel() {
        runCatching { recorder?.stop() }
        recorder?.release()
        recorder = null
        target?.delete()
        target = null
    }

    fun play(file: File, done: () -> Unit) {
        stopPlaying()
        player = MediaPlayer().apply {
            setDataSource(file.path)
            setOnCompletionListener { stopPlaying(); done() }
            prepare()
            start()
        }
    }

    fun stopPlaying() {
        player?.release()
        player = null
    }

    fun release() {
        cancel()
        stopPlaying()
    }

    companion object {
        private fun folder(context: Context) = File(context.filesDir, "recordings").apply { mkdirs() }

        fun all(context: Context) = folder(context).listFiles().orEmpty().mapNotNull { f ->
            f.nameWithoutExtension.split('-').mapNotNull { it.toLongOrNull() }.takeIf { it.size == 4 }?.let { (s, a, b, at) -> Recording(f, s.toInt(), a.toInt(), b.toInt(), at) }
        }.sortedByDescending { it.at }

        fun share(context: Context, file: File) {
            val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
            val send = Intent(Intent.ACTION_SEND).setType("audio/mp4").putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            send.clipData = ClipData.newRawUri(null, uri)
            context.startActivity(Intent.createChooser(send, null))
        }
    }
}
