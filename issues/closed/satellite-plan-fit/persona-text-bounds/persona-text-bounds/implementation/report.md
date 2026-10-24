# Report: persona-text-bounds

Serial-solo (plan named one unit). No workers, no live runs.

## Changed files and reasons

- `.claude/skills/arch-define-entity/data/persona.schema.json` — removed `maxLength` 200 on `tone_of_voice` and 400 on `writing_instructions`; `minLength` 40/80 kept (D1).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION` 1.8.3 → 1.8.4 (D2).
- `.claude/skills/dev-render-satellite/modules.json` — `renderer_version` 1.8.3 → 1.8.4 (D2).
- `.claude/skills/dev-render-satellite/renderers/1.8.4/**` — frozen bundle output of `freeze-renderer.ts` (generated; frozen persona schema copy carries no caps).
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.8.4.json` — recorded by `record-expectations.ts --record` inside the freeze (generated).
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` — `to_version` pin 1.8.3 → 1.8.4 for the exhausted-upgrade scenario (D3).
- `.claude/skills/dev-render-satellite/test/persona-bounds.test.ts` — new; planned criterion tests (committed at `da74ad083`, input/stamp fix at `4508f24c6`).
- `.claude/skills/arch-define-entity/test/generate-persona.test.ts` — two planned cases added (`da74ad083`, input fix at `4508f24c6`).

## Commits

- `da74ad083` — planned criterion tests (red: `persona_schema_invalid` on `tone_of_voice` > 200).
- `cc7e7fddd` — schema edit + version bump + frozen 1.8.4 + favicon pin.
- `4508f24c6` — test-input fix (longer geography so `writing_instructions` exceeds 400) and bootstrap-stamp removal in the restored-cap case.
- `6a5ef1b80` — trailer-only commit citing `renderer-expectations/1.8.4.json` with `Test-Change:` (phase gate requires it for generated expectation fixtures).

## Criterion proofs

| # | Proof | Command | Commit | Result |
|---|-------|---------|--------|--------|
| 1 | generator writes long persona; 1.8.4 renders it | `bun test ./.claude/skills/arch-define-entity/test/generate-persona.test.ts -t long_inputs_render_persona_beyond_former_caps`; `bun test ./.claude/skills/dev-render-satellite/test/persona-bounds.test.ts -t "long-input persona renders"` | 4508f24c6 | green — `check gen-persona-bounds: 0` (`check-gen-persona-bounds-1792344344972-537148.log`), `check renderer-persona-bounds: 0` (`check-renderer-persona-bounds-1792344409654-562143.log`) |
| 2 | short fields rejected, both boundaries | `-t persona_schema_minlength_still_rejects_short_voice_fields`; `-t "short tone_of_voice"` | 4508f24c6 | green — `check gen-persona-minlength: 0` (`check-gen-persona-minlength-1792344347078-538104.log`), same renderer-bounds log |
| 3 | frozen 1.0.0–1.8.3 unchanged vs closure.json | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` | 4508f24c6 | green, all versions reproduce + `current source reproduces frozen 1.8.4` + old-pin/removed-module scenarios — `check record-expectations: 0` (`check-record-expectations-1792344428124-564811.log`, ~6 min wall) |
| 4 | restored `maxLength` in copied 1.8.4 halts | `persona-bounds.test.ts -t "one maxLength restored"` | 4508f24c6 | green — same renderer-bounds log; `status 1` + `PERSONA_SCHEMA_DRIFT` |
| 5 | skill suites | `bun test ./.claude/skills/arch-define-entity ./.claude/skills/dev-render-satellite` | 4508f24c6 | green, 191 pass 0 fail — `check skill-suites: 0` (`check-skill-suites-1792344520096-578372.log`, 89 s wall) |

`akrogon verify` (cheap) green on `4508f24c6` — `check-cheap-1792344562841-729329.log`.

## Iterations

- First red→green run showed `writing_instructions` at 352 chars (< 400): the geography input was too short. Lengthened the input string in both test files; generator case then passed.
- Deliberate-break test first returned `status 0`: `bootstrap-stamp.json` matched the restored persona bytes so `runBootstrap`/`loadModel` was skipped and the mutated frozen schema never read. Deleting the stamp before the copied-bundle render forces validation; case then passes.

## Base / head

- Base (`AKROGON_BASE`): `d29a596f02b5491dbddb44f5c8ad2da3cdf93b15` (branch already at `origin/main`; fetch + rebase no-op).
- Committed head: `6a5ef1b80` (`git status` clean).

## Known limitations

- Existing networks keep their pinned renderer versions (brief: upgrading not promised).
- No env values needed (`env_names: []`, no `Missing:` lines); no grants used; no claude-backed run needed or made.
