# Website lane recordings

FIXTURE data for the website-writing-brief replay tests. Hollow Brook Physical Therapy is an invented business. Never publish it.

- `business/` is a byte copy of the chart fixture `issues/chart/client-voice-writing/fixtures/website/business/`.
- `inputs/` holds the FIXTURE IA, wireframes, meta mapping and batch objective for four pages (home, sports injury service, Summit location, contact), plus the refine inputs.
- `<case>/` holds one real capture per case: `meta.json`, one numbered folder per session (handoff, session record, child transcript, hook captures, return text), `scripts.json` (real script runs and their output) and `artifacts/workspaces/website/` (the consumer's deliverables, unit specs, logs and handoffs). The consumer root is written as `<consumer>`.

Replayed by `.claude/hooks/tests/client-voice-spine.test.ts` (stage 3 and 4 website cases) and `.claude/hooks/tests/website-writer-voice.test.ts`.

## Recapture

Each case runs on a clean, committed tree and builds its own scratch consumer under `.temp/client-voice/website-writing-brief/<case>-<pin>`. Cleanup and the absence check run on success and on failure. Live runs need an operator grant.

```bash
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case stop
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case neutral
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case refine
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case repair
```

Order matters. `refine` seeds from the `happy` recording, and `repair` seeds from `happy` plus `refine`. The refine inputs (`inputs/refine/`) are built from the recorded happy homepage, and the repair finding (`inputs/repair/`) quotes the refine approved block, so recapturing `happy` means rebuilding both before recapturing `refine` and `repair`. Commit between cases.

`refine` and `repair` have no recording. The live `refine` run was refused the Step 7 write-back to the writer page, because the mockup-refine declared-output window covers only its own deliverable folder and log. `repair` needs the approved block that `refine` writes, so `inputs/repair/` is not built yet.
