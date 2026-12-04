# DEVICE_COMPATIBILITY.md — On-Device AI Compatibility Matrix

| Tier | Hardware / Runtime | Engine | Status |
|---|---|---|---|
| **Android Flagship (AICore)** | Android API 26+, 6GB+ RAM, AICore | Gemini Nano (`genai-prompt`) | `Requires native validation` |
| **iOS / Android (6GB+ RAM)** | Metal / Vulkan GPU, 3GB+ free storage | Gemma 4 E2B (`LiteRT-LM`) | `Requires native validation` |
| **iOS / Android (4GB+ RAM)** | Mid-tier mobile, 2.5GB+ free storage | Gemma 3n E2B (`LiteRT-LM`) | `Requires native validation` |
| **Unsupported / Expo Go / Web** | Any device | Deterministic Bloom Guide | `Tested` |
