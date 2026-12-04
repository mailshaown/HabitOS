# LITERT_LM_CONFIGURATION.md — Google AI Edge LiteRT-LM

- **Runtime:** Google AI Edge LiteRT-LM (`v0.20.1+`)
- **Android:** `com.google.ai.edge.litertlm` Kotlin library
- **iOS:** `LiteRTLM` via Swift Package Manager (`https://github.com/google-ai-edge/LiteRT-LM`) with Metal GPU acceleration
- **Resource Controls:** `max_context_tokens = 1024`, `max_output_tokens = 256`, `releaseModel()` on inactivity.
