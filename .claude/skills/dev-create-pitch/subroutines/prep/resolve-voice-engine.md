# prep/resolve-voice-engine

Resolve narration voice in this order:

1. `.spec/shared/deliverables/voice/<client-slug>/elevenlabs.yaml` with `api_key_env`.
2. `FRAMEWORK_DEFAULT_SECRET_NAMES.elevenLabsApiKey` (`TAMDOMA_ELEVENLABS_API_KEY`).
3. Configured Kokoro fallback voice.

Record whether the run uses ElevenLabs or Kokoro. Kokoro cannot clone a client voice.
