import org.gradle.api.tasks.Sync

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val generatedWebAssetsDir = layout.buildDirectory.dir("generated/artoriasAssets")

val syncWebAssets by tasks.registering(Sync::class) {
    val webRoot = rootProject.projectDir.parentFile
    into(generatedWebAssetsDir.map { it.dir("www") })

    from(webRoot) {
        include(
            "index.html",
            "manifest.webmanifest",
            "pwa.js",
            "sw.js",
            "css/**",
            "js/**",
            "icons/**",
            "vendor/tailwindcss.min.js"
        )
        exclude(
            "**/.DS_Store",
            "**/*.log",
            "**/Thumbs.db",
            "**/*.pdf",
            "**/.git/**",
            "dist/**"
        )
    }
}

android {
    namespace = "com.artorias.health"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.artorias.health"
        minSdk = 24
        targetSdk = 35
        versionCode = 120
        versionName = "1.2.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    sourceSets {
        getByName("main") {
            assets.srcDir(generatedWebAssetsDir)
        }
    }
}

tasks.named("preBuild") {
    dependsOn(syncWebAssets)
}

afterEvaluate {
    tasks.matching {
        (it.name.startsWith("merge") && it.name.endsWith("Assets")) ||
            it.name.contains("Lint")
    }.configureEach {
        dependsOn(syncWebAssets)
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
}
