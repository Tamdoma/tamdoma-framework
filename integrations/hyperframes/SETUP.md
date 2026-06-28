# Hyperframes Setup

Hyperframes rendering runs locally through the verified npm package `hyperframes@0.7.17`, whose binary is `hyperframes`.

## Prerequisites

- Bun for the Tamdoma framework.
- Node 22 for the Hyperframes CLI runtime.
- FFmpeg on `PATH`.
- A headless Chrome-compatible browser available to the Hyperframes CLI.
- The Hyperframes authoring skill installed for the operator:

```bash
npx skills add heygen-com/hyperframes
```

## Verification

```bash
npm view hyperframes name version bin --json
npx hyperframes@0.7.17 doctor
```

The expected npm metadata is:

```json
{
  "name": "hyperframes",
  "version": "0.7.17",
  "bin": {
    "hyperframes": "dist/cli.js"
  }
}
```

## Voice Caveat

ElevenLabs can use a per-client cloned voice when the pitch voice config resolves one. Kokoro is only a fallback narration voice and cannot clone a client voice.
