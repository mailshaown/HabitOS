package com.habitos.bloomie.ai

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Native Android Bridge for Bloom Intelligence Local.
 * Requires Expo Development Build + Android API 26+ (minSdk 26).
 *
 * Dependencies (app/build.gradle.kts):
 * - implementation("com.google.mlkit:genai-prompt:1.0.0-alpha1") // Gemini Nano via AICore
 * - implementation("com.google.ai.edge.litertlm:litertlm-android:0.20.1") // Gemma via LiteRT-LM
 *
 * Status: Requires native validation on physical Android device / Android Studio.
 */
class BloomieLocalAIModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "BloomieLocalAI"

    @ReactMethod
    fun checkAvailability(promise: Promise) {
        val result = Arguments.createMap().apply {
            putBoolean("available", false)
            putString("engine", "deterministic_guide")
            putString("status", "local_guidance_mode")
            putString(
                "reason",
                "Requires Expo dev build with ML Kit GenAI (genai-prompt) / LiteRT-LM dependencies enabled."
            )
        }
        promise.resolve(result)
    }

    @ReactMethod
    fun prepareModel(promise: Promise) {
        val result = Arguments.createMap().apply {
            putBoolean("ok", false)
            putString("status", "local_guidance_mode")
        }
        promise.resolve(result)
    }

    @ReactMethod
    fun initializeModel(modelId: String, promise: Promise) {
        promise.resolve(false)
    }

    @ReactMethod
    fun cancelGeneration(promise: Promise) {
        promise.resolve(null)
    }

    @ReactMethod
    fun releaseModel(promise: Promise) {
        promise.resolve(null)
    }
}
