import Foundation
import React

/**
 * Native iOS Bridge for Bloom Intelligence Local using Google AI Edge LiteRT-LM (Gemma).
 * Requires Expo Development Build + Xcode + Swift Package Manager (`google-ai-edge/LiteRT-LM` -> `LiteRTLM`).
 *
 * Note: Android AICore / Gemini Nano APIs are NOT used on iOS.
 * Status: Requires native validation on physical iOS device / Xcode.
 */
@objc(BloomieLocalAI)
class BloomieLocalAIModule: NSObject {

    @objc
    static func requiresMainQueueSetup() -> Bool {
        return false
    }

    @objc
    func checkAvailability(
        _ resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        resolve([
            "available": false,
            "engine": "deterministic_guide",
            "status": "local_guidance_mode",
            "reason": "Requires Expo dev build with LiteRTLM Swift Package Manager dependency and downloaded Gemma .litertlm model."
        ])
    }

    @objc
    func prepareModel(
        _ resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        resolve([
            "ok": false,
            "status": "local_guidance_mode"
        ])
    }

    @objc
    func initializeModel(
        _ modelId: String,
        resolver resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        resolve(false)
    }

    @objc
    func cancelGeneration(
        _ resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        resolve(nil)
    }

    @objc
    func releaseModel(
        _ resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        resolve(nil)
    }

    @objc
    func deleteDownloadedModel(
        _ modelId: String,
        resolver resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        resolve(true)
    }
}
