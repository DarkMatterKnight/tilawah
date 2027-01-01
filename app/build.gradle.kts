import java.util.Properties

plugins {
    alias(libs.plugins.android)
    alias(libs.plugins.compose)
    alias(libs.plugins.serialization)
}

// The signing key never enters the repository. See README.md, "Publishing".
val signing = Properties().apply {
    val file = rootProject.file(providers.gradleProperty("signing").getOrElse("signing.properties"))
    if (file.exists()) file.inputStream().use(::load)
}

android {
    namespace = "org.fourys.tilawah"
    compileSdk {
        version = release(37) { minorApiLevel = 2 }
    }
    defaultConfig {
        applicationId = "org.fourys.tilawah"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
    }
    androidResources {
        localeFilters += listOf("en", "ar")
        // Already compressed.
        noCompress += "webp"
    }
    signingConfigs {
        if (signing.isNotEmpty()) create("release") {
            storeFile = file(signing.getProperty("storeFile"))
            storePassword = signing.getProperty("storePassword")
            keyAlias = signing.getProperty("keyAlias")
            keyPassword = signing.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release")
        }
    }
    bundle {
        // Both languages stay installed, so switching works offline.
        language { enableSplit = false }
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    testOptions.unitTests {
        isIncludeAndroidResources = true
        all {
            it.maxHeapSize = "2g"
            it.systemProperty("robolectric.pixelCopyRenderMode", "hardware")
            it.systemProperty("roborazzi.test.record", "true")
            providers.gradleProperty("mushafFonts").orNull?.let { folder -> it.systemProperty("mushafFonts", folder) }
            providers.gradleProperty("robolectricRepo").orNull?.let { url -> it.systemProperty("robolectric.dependency.repo.url", url) }
        }
    }
    lint {
        abortOnError = true
        // The whole module opts in to Media3's newer parts, see compilerOptions below.
        disable += "UnsafeOptInUsageError"
    }
}

kotlin { compilerOptions { optIn.addAll("androidx.media3.common.util.UnstableApi", "androidx.compose.material3.ExperimentalMaterial3Api") } }

dependencies {
    implementation(platform(libs.compose.bom))
    implementation(libs.activity.compose)
    implementation(libs.adhan)
    implementation(libs.appcompat)
    implementation(libs.coil)
    implementation(libs.coil.network)
    implementation(libs.compose.foundation)
    implementation(libs.compose.material3)
    implementation(libs.compose.ui)
    implementation(libs.core)
    implementation(libs.glance)
    implementation(libs.lifecycle)
    implementation(libs.media3.database)
    implementation(libs.media3.datasource)
    implementation(libs.media3.exoplayer)
    implementation(libs.media3.session)
    implementation(libs.navigation)
    implementation(libs.serialization)
    implementation(libs.splash)
    implementation(libs.work) // newer than the one the widget library asks for
    testImplementation(libs.junit)
    testImplementation(libs.robolectric)
    testImplementation(libs.roborazzi)
    testImplementation(libs.roborazzi.compose)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.ui.test)
    debugImplementation(libs.compose.ui.test.manifest)
}
