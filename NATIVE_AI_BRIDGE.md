# NATIVE_AI_BRIDGE.md — React Native On-Device AI Bridges

- **TypeScript Interface:** `LocalAIProvider` in `src/services/localAiProvider.ts`
- **Android Module:** `native/local-ai/android/BloomieLocalAIModule.kt`
- **iOS Module:** `native/local-ai/ios/BloomieLocalAIModule.swift`
- **Expo Go Behavior:** Expo Go does not include custom native C++/Swift/Kotlin LLM bindings; `OnDeviceLocalAIProvider` automatically enters `local_guidance_mode` using the deterministic Bloom Guide.
- **Validation Status:** `Requires native validation` with Expo Development Builds (`npx expo prebuild`) on Xcode / Android Studio.
