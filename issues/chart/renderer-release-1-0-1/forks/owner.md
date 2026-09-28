# Owner and shape of the renderer re-release

## Question
How does the tight-list fix reach the frozen renderer that network builds use?

### Carries
- satellite-build design, Q43 A: "every released renderer version ships frozen in the framework with its whole output-producing closure ... Rebuilds select by recorded version."
- satellite-build design, Frozen renderer versions: "The commit that sets `RENDERER_VERSION` to a new value also runs `scripts/freeze-renderer.ts` ... The directory is generated and never edited."
- live-replay report blocker #4b: "Owner: satellite-build (re-freeze 1.0.0 or cut a new release per Q43)."

## Findings
- `freeze-renderer.ts` refuses to overwrite a complete freeze, so re-freezing 1.0.0 contradicts Q43.
- A new version keeps sites pinned to 1.0.0 byte-stable, which Q43's old-pin test proves.

## Taken
Operator 2026-09-28: "whatever needs to be done", "keep it moving", after "You are my complete replacement." Watcher decision under that authority: cut release 1.0.1 through the sanctioned freeze script. Foreclosed: editing 1.0.0, a source-render knob in live-replay.
