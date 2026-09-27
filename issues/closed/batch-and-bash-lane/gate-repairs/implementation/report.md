# Implementation report: gate-repairs

Base: `c537b316dc603a61bf259a506c3009df3b5bb916` (contains merged batch-lane-module; no rebase needed).
Head: `692e717b8` on branch `gate-repairs` ("gate-repairs: gate-written repairs envelopes with run-bound repair").
Mode: delegated, 9 sequential workers (briefs 1, 2, 3, 4a, 4b, 5, 6, 7, 8) plus two B-side one-line repairs.

## Changed files and reasons

- `.claude/skills/_shared/scripts/gate-repairs.ts` (new): the single findings-to-envelope adapter; six-route table, `mapFindings`, `emit` CLI, fail-closed write rules.
- `.claude/skills/_shared/scripts/batch-lane.ts`: `repair` gains appended `<gate-handoff>` (9 args) with `GATE_HANDOFF_ID_MISSING` / `GATE_HANDOFF_ID_MISMATCH` / `GATE_LOG_MISSING` / `GATE_LOG_HALTED` refusals reusing the skill-completion outcome rule; refusals precede staging and sidecar.
- `test-content-quality/scripts/content-quality-core.ts`: required `inputs.manifest_path`, file-to-unit index, `repairs.json` via `mapFindings` after report writes; new `INVALID_MANIFEST` halt.
- `test-content-quality/scripts/run-test-content-quality.ts`: catches `UnmappableFinding` to a named stderr line, exit 1.
- `test-content-quality/SKILL.md`, `subroutines/validation/run-content-quality.md`, `kit/quickref.md`: manifest input and repairs output declarations.
- `test-content-quality/test/run-fixtures.ts` (granted exception): generates manifest fixtures, wires `manifest_path` + `id`; zero assertion changes.
- `test-verify/SKILL.md`: Step 4 `Repairs epilogue (every route)` gated on `handoff.phase`.
- `test-verify/subroutines/verify/` (8 files): finding-to-kind tables, `outputs:` repairs declarations, epilogue pointers.
- `test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md`: measure-judge-summary(validate)-repairs-verdict order; HALTs write nothing.
- `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (new): slot checklist gate for `composition-maps-impeccable-audit`.
- `test-audit-design-impeccable/SKILL.md`, `subroutines/phases/whole-skill-default.md`: phase-conditional branch, no new route key.
- `.claude/workflow/orchestrator/parallel.md`: three signals, 9-arg repair form, per-gate repairs locations (B fixed an overgeneralized location line post-worker).
- `write-content/subroutines/finalize/sync-manifest.md`: `complete` is generated coverage only.
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` (new): six labeled adapter blocks, unmappable block, stale/missing/halted refusals, empty acceptance.
- `.claude/hooks/tests/batch-scripts.test.ts`, `batch-lane-fixtures.test.ts`, `write-lane-reachability.test.ts`: 8-arg repair callers moved to 9 args with gate fixtures; no assertion changes.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (granted exception): one `KNOWN_RUNNER_KEY_DEFECTS` line for the new runner read, per file convention.
- `.claude/hooks/checksums.json`: surgical update for the 5 touched hooks-tree files, no regen.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated scan output (new `phases/composition-slot-audit` row).

## Commands run with results and artifact paths

- `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts`: 12 pass, 0 fail.
- Touched suites: `batch-scripts.test.ts` 38/38, `batch-lane-fixtures.test.ts` 6/6, `write-lane-reachability.test.ts` 40/40, `validate-handoff-schema.test.ts` 288/0.
- `bun run hooks:typecheck`: exit 0. `bun run hooks:verify`: exit 0 (selftest, parity 17/17, scans, image-prop-wiring).
- `bun run contracts:verify`: `contracts: ok` (only pre-existing backlink-portfolio warnings).
- `bun run skills:scan`: compliant=82, failures=0. `bun run sections:scan`: violations=0. `bun run skills:typecheck`: exit 0.
- `bun run test:content-quality`: exit 0 (68/68). `bun run test:audit-design-impeccable`: exit 0. `bun run test:variant-review`: self-test ok, 13 cases.
- Real invocation (criterion 8), all under `.temp/gate-repairs/<route>/` in the worktree (kept, gitignored); full strings in `.temp/gate-repairs/dispatch-commands.txt`:
  - `bun .claude/skills/test-content-quality/scripts/run-test-content-quality.ts .temp/gate-repairs/content-quality-check/gate-handoff.json` (exit 1 FAIL, seeded `drain` violation) → `content-quality-check/report/repairs.json` → consumed by 9-arg repair → `cqrx-r1-b1.json` (VALID).
  - `claude --print --dangerously-skip-permissions --max-turns 40` test-verify writing (seeded `services` missing `contact` section) → `content-writing-verify/logs/repairs.json` (`missing_sections`) → `cwvx-r1-b1.json` (VALID).
  - Same form, foundation route (seeded `about` missing `sections.details`) → `development-foundation-verify/logs/repairs.json` (`missing_fields`) → `dfx-r1-b1.json` (VALID).
  - Same form, render route, 45 turns (seeded `/about/` `META_DESCRIPTION_MISSING`) → `development-render-verify/logs/repairs.json` (`failing_checks`) → `drx-r1-b1.json` (VALID).
  - Same form, rendered-variants, 45 turns (seeded variant-02 console error), dispatched twice with identical prompt: attempt 1 judged 3 fails because the fixture accidentally shipped low-contrast text in variants 01/03 (gate correct, fixture wrong); fixed CSS, re-measured, attempt 2 names exactly variant-02 → `mockups-impeccable-audit/variants/_variant-review/repairs.json` (`functional`) → `mvx-r1-b1.json` (VALID). Attempt-1 artifacts preserved at `mockups-impeccable-audit/attempt-1/`.
  - Same form, default route → composition-slot-audit branch (seeded `home` hero image-variant missing image slot) → `composition-maps-impeccable-audit/audit/composition-maps-impeccable-audit-2026-09-26-1/repairs.json` (`missing_slots`) → `cix-r1-b1.json` (VALID).
  - Gate logs verified by grep to contain no `HALT:` or `status: failed`; every repair handoff passes `validate-handoff.ts`.

## Known limitations

- The adapter trusts agent-recorded findings (plan's stated limitation): a misjudged unit id or missed finding yields a well-formed but wrong repairs file. Adapter tests prove mapping; the six real runs prove one dispatch per route.
- Render `spec_path` falls back to composition-map paths when the assembly manifest carries none.
- `GATE_LOG_MISSING:null` renders when `outputs.log_path` is absent; numeric ids compare through `jqRender`, consistent with the file's id handling.

## Unverified criteria

- None against the brief's ten criteria. Out of scope and unverified: downstream repair-worker application of the produced handoffs (brief 8 proved publish plus consume into VALID handoffs, not worker execution).

## Repair round 1 (check.fix)

Before: `692e717b8`. After: `ab97456a5` ("gate-repairs check.fix r1: envelope boundary parser plus review findings").

- Review-A F1 (amended criterion 10): new `repairs-envelope.ts` with `parseRepairsEnvelope` (field-named `REPAIRS_ENVELOPE_INVALID` rejections, `raw` passthrough, resolved `units_per_batch` via the moved helper); `batch-lane.ts repair` reads only through it (coercion gone, `GATE_HANDOFF_ID_MISSING` retired — presence is the boundary's job, run-binding stays in repair); boundary tests added (extra-key accept with byte-identical `raw` for failed and empty envelopes, per-field rejections, end-to-end coercion-gone proof). Mixed kind-less envelopes are rejected per the amendment; the mixed test now asserts passthrough plus rejection. Phase-advance close routing belongs to the phase-advance leaf (plan.synthesis, blocked by this one); the parser and its direct tests are this leaf's deliverable for it.
- Review-B F1/F2/F3: `parallel.md` repair-unit wording corrected (spec passthrough, kind required, boundary code named); `IMAGE_COVERAGE_NO_DIST` row flipped to `unmappable`; `batch-scripts.test.ts` asserts `spec_path` passthrough.
- A Notes catalog row fixed (`whole-skill-default` gains `manifest_path`/`repairs.json`); dispatch commands pasted verbatim into `.temp/gate-repairs/dispatch-commands.txt` (mockups attempts differed slightly in prompt step 3 — both pasted as executed).
- Verification: adapter+batch-scripts+batch-lane-fixtures 60/60, hooks:typecheck 0, hooks:verify 0, contracts ok, skills:scan compliant, test:content-quality 0.
- Left documented: composition-branch future-proofing (B N1), `GATE_LOG_MISSING:null` rendering and emit output_dir laxness (A N1/N2).
