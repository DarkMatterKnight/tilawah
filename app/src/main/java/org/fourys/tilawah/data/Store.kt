package org.fourys.tilawah.data

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.serialization.KSerializer
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.json.Json

@Serializable
enum class Look { System, Light, Dark }

@Serializable
data class Settings(
    val look: Look = Look.System,
    val narration: Int = ALAFASY,
    val textSize: Float = 1f,
    val translation: Boolean = true,
    val method: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
)

@Serializable
data class Listened(val surah: Int, val narration: Int, val seconds: Int = 0, val ayah: Int = 0)

@Serializable
data class Favourites(val surahs: List<Int> = emptyList(), val reciters: List<Int> = emptyList())

/** Something remembered on this phone. A damaged value falls back to its default. */
class Kept<T>(private val prefs: SharedPreferences, private val key: String, private val serializer: KSerializer<T>, default: T) {
    private val json = Json { ignoreUnknownKeys = true; coerceInputValues = true }
    private val state = MutableStateFlow(prefs.getString(key, null)?.let { runCatching { json.decodeFromString(serializer, it) }.getOrNull() } ?: default)
    val flow: StateFlow<T> = state.asStateFlow()
    val value get() = state.value

    fun update(change: (T) -> T) {
        val before = state.value
        state.update(change)
        if (state.value != before) prefs.edit().putString(key, json.encodeToString(serializer, state.value)).apply()
    }
}

/** Everything the app remembers. None of it leaves the phone. */
object Store {
    lateinit var settings: Kept<Settings> private set
    lateinit var khatam: Kept<KhatamState> private set
    lateinit var favourites: Kept<Favourites> private set
    lateinit var recent: Kept<List<Listened>> private set
    lateinit var hifz: Kept<Hifz> private set
    lateinit var students: Kept<List<Student>> private set

    fun open(context: Context) {
        val prefs = context.getSharedPreferences("tilawah", Context.MODE_PRIVATE)
        settings = Kept(prefs, "settings", Settings.serializer(), Settings())
        khatam = Kept(prefs, "khatam", KhatamState.serializer(), KhatamState())
        favourites = Kept(prefs, "favourites", Favourites.serializer(), Favourites())
        hifz = Kept(prefs, "hifz", Hifz.serializer(), Hifz())
        students = Kept(prefs, "students", ListSerializer(Student.serializer()), emptyList())
        recent = Kept(prefs, "recent", ListSerializer(Listened.serializer()), emptyList())
    }

    fun remember(entry: Listened) = recent.update { list -> (listOf(entry) + list.filter { it.surah != entry.surah || it.narration != entry.narration }).take(20) }
}
