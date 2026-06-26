# Hyperframes Secret Environment

Hyperframes itself is invoked locally by package and binary name. Narration for pitch presentations uses this secret contract:

| Variable | Purpose |
|---|---|
| `FRAMEWORK_DEFAULT_SECRET_NAMES.elevenLabsApiKey` (`TAMDOMA_ELEVENLABS_API_KEY`) | Framework-default ElevenLabs key used when no per-client voice config names a client-specific env var. |
| `<client api_key_env>` | Optional per-client key named by `.spec/shared/deliverables/voice/<client-slug>/elevenlabs.yaml`. |

The resolver checks the per-client `api_key_env` first, then `FRAMEWORK_DEFAULT_SECRET_NAMES.elevenLabsApiKey`, then the configured Kokoro fallback voice.
