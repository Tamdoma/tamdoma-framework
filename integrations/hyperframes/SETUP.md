# Hyperframes Setup

Hyperframes rendering runs locally through the npm package `hyperframes`, whose binary is `hyperframes`. The version pin lives only in [config.yaml](config.yaml) as `cli.pinned_version`.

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
npx <cli.package>@<cli.pinned_version> doctor
```

The expected npm metadata is `name` = `hyperframes`, `version` = the `cli.pinned_version` declared in [config.yaml](config.yaml), and `bin.hyperframes` = `dist/cli.js`.

## Voice Caveat

ElevenLabs can use a per-client cloned voice when the pitch voice config resolves one. Kokoro is only a fallback narration voice and cannot clone a client voice.
