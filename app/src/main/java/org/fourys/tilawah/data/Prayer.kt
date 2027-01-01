package org.fourys.tilawah.data

import com.batoulapps.adhan2.CalculationMethod
import com.batoulapps.adhan2.Coordinates
import com.batoulapps.adhan2.PrayerTimes
import com.batoulapps.adhan2.data.DateComponents
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId

enum class Method(val calculation: CalculationMethod, val arabic: String, val english: String, vararg val countries: String) {
    UmmAlQura(CalculationMethod.UMM_AL_QURA, "أم القرى، مكة المكرمة", "Umm al-Qura, Makkah", "SA", "YE", "BH", "OM", "JO", "PS", "IQ"),
    Egypt(CalculationMethod.EGYPTIAN, "الهيئة المصرية العامة للمساحة", "Egyptian Survey Authority", "EG", "SD", "LY", "SY", "LB"),
    Dubai(CalculationMethod.DUBAI, "دبي", "Dubai", "AE"),
    Kuwait(CalculationMethod.KUWAIT, "الكويت", "Kuwait", "KW"),
    Qatar(CalculationMethod.QATAR, "قطر", "Qatar", "QA"),
    Karachi(CalculationMethod.KARACHI, "جامعة العلوم الإسلامية، كراتشي", "University of Islamic Sciences, Karachi", "PK", "IN", "BD", "AF"),
    Turkey(CalculationMethod.TURKEY, "رئاسة الشؤون الدينية، تركيا", "Diyanet, Turkey", "TR"),
    Singapore(CalculationMethod.SINGAPORE, "سنغافورة", "Singapore", "SG", "MY", "ID", "BN"),
    NorthAmerica(CalculationMethod.NORTH_AMERICA, "الجمعية الإسلامية لأمريكا الشمالية", "Islamic Society of North America", "US", "CA"),
    WorldLeague(CalculationMethod.MUSLIM_WORLD_LEAGUE, "رابطة العالم الإسلامي", "Muslim World League"),
    ;

    fun label(ar: Boolean) = if (ar) arabic else english

    companion object {
        fun of(name: String?, country: String) = entries.find { it.name == name } ?: entries.find { country.uppercase() in it.countries } ?: WorldLeague
    }
}

/** Fajr, Dhuhr, Asr, Maghrib and Isha, worked out on the phone. */
fun prayerTimes(latitude: Double, longitude: Double, day: LocalDate, method: Method, zone: ZoneId = ZoneId.systemDefault()): List<LocalTime> {
    val times = PrayerTimes(Coordinates(latitude, longitude), DateComponents(day.year, day.monthValue, day.dayOfMonth), method.calculation.parameters)
    return listOf(times.fajr, times.dhuhr, times.asr, times.maghrib, times.isha).map { Instant.ofEpochMilli(it.toEpochMilliseconds()).atZone(zone).toLocalTime() }
}
