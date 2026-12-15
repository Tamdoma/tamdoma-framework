# walk-batch-mode — implementation report (slot A, phase=implement)

## Refresh record

- Prior base: `190ab94ce2` (origin/main at pass start; fetch showed no movement).
- Prior head before refresh: `e0d6dc46d4`.
- New base: `2f9d74e2c9` (origin/main after landing-signal landed).
- New head after clean rebase (no conflicts): `7b6194a7fe`, then census-reason commit `5ce1dffddd` (docs only, no code change).

## Changed files and reasons

Core (plan D1–D5, D8):
- `.claude/skills/_shared/scripts/batch-lane.ts` — create/rewrite/repair take `<parent-handoff>` instead of `<phase>`; fit takes required `--parent` instead of `--phase`. `parentFields()` reads mode/blueprint/phase only from the parent handoff; a blueprint parent without non-empty blueprint+phase refuses. Manifest blueprint no longer required for create/rewrite/fit; `reconcile` keeps requiring it and keeps its `phase: reconcile` candidate.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `HandoffFields` is now a discriminated union (`mode: 'direct'` with no blueprint/phase keys, or `mode: 'blueprint'` with both); `batchHandoffJson` emits per the arm, blueprint path form normalized as before.
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — envelope blueprint optional: absent/empty/null reads as null, present non-string still `REPAIRS_ENVELOPE_INVALID:blueprint`.

Programmatic callers updated to write a parent handoff beside their batch outputs (same blueprint/phase they passed before):
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (parent in the round dir)
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (parent written into the printed recovery round dir; printed rewrite command now names it)
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (parent beside the review objective)
- `.claude/scoreboard/bench.ts` (parent in the scratch unit-specs dir)

Docs (plan affected list): `parallel.md` subcommand lines and batch handoff shape note; `admin-mini-blueprint/SKILL.md` Walk rules sentence; `--parent` added to the printed fit invocations in `_example-prep.md`, `plan-units.md`, `page-planner.md`, `variant-planner.md`, `compute-batch-assignments.md`, `compute-content-batch-assignments.md`, `compute-check-batches.md`, `compute-audit-batches.md`, `init-manifest.md`; the "blueprint is the key create requires" sentences in the three compute-* files now state the parent supplies it; `rendered-review-prep.md` prose names the parent handoff.

Tests: kept callers in 20 test files updated to pass a parent handoff path instead of the phase string (no expectation changed; trailers in commit `e0d6dc46d4`/`7b6194a7fe`). The planning commit's direct-parent steps are unchanged. `finalize-network.test.ts` expectation updated for the printed parent path and to skip `parent.json` when finding the emitted handoff. Fixture capture scripts under `hooks/tests/fixtures/*/scripts/` updated the same way. New fixture `fixtures/composition-spine/oversized/parent.json` for the family-resolver fit call. `.claude/test-growth/walk-batch-mode.md` census reason (+221 lines).

## Proofs

- C1 (create, direct + blueprint parents, hook allows in blueprint and Direct workspace state): recorded run `recorded-run.ts` in this folder, green inside criteria-green below on commit `7b6194a7fe`. All 14 checks ok: direct fields, hook allows in both states, `VALID`, `--render` exits 0 with the handoff section, route/dispatch/step/walk-receipt readers accept, blueprint parent fields win over the manifest's.
- C2 (same rule for rewrite/repair/fit; render + readers): kept steps green — `rewrite under a direct parent` (batch-lane-rewrite), `direct parent: repair accepts an envelope with no blueprint…` and `direct parent: fit measures a direct candidate smaller…` (batch-lane-fixtures) — plus the recorded run's render/reader checks. Green on `7b6194a7fe`.
- C3 (blueprint lanes unchanged): kept suites green on `7b6194a7fe` — batch-lane-rewrite, batch-lane-fixtures, batch-size-fit, batch-scripts (109 tests with C1/C2 files), validate-phase-sequence, parallel-with-phase-flow, and every other touched caller file (reconcile, scratch, composer-photo-reads, failure-path-close, family-resolver, finished-site-review, foundation-split, gate-repair-verdict, gate-repairs-adapter, output-dir-identity, repair-skill-admission, step-commit, unit-outcome-consumers, unit-path-authority, website-rewrite, walk-gates-carry-phase): all green.

## Commands run

- `bun run hooks:typecheck` / `bun run skills:typecheck` — clean.
- Targeted suites per file as landed (each green; see above). Wall times seconds each.
- `akrogon run-check --name criteria-green -- sh -c 'bun test <4 files>; bun recorded-run.ts; …'` on `7b6194a7fe` — `check criteria-green: 0`, log `implementation/check-criteria-green-1797270402755-2767248.log` (109 tests, 19.98s; recorded run all checks ok).
- `akrogon verify` first run on `7b6194a7fe` — red only on `check:test-census` (+221 lines, no reason file). Added `.claude/test-growth/walk-batch-mode.md`; second run on `5ce1dffddd` — `verify leaf 5ce1dffddd…: green`, log `implementation/check-cheap-1797270575766-2779611.log`. Each verify run took ~15s wall (setup+cheap).

Recorded-run script note: the planner's `recorded-run.ts` needed `CLAUDE_PROJECT_DIR=scratch.root` plus `process.chdir(scratch.root)` before its parse step, because `parseHandoffFile` resolves absolute paths against the repo root and the scratch root differs from the worktree cwd. Proof-machinery fix only; no product change.

## Known limitations

- `prepare-briefs.test.ts` has 8 pre-existing failures on the base head (ajv `unknown format "uri"` warnings polluting stderr assertions), reproduced on unmodified `e0d6dc46d4`'s parent tree in a scratch worktree. Not caused by this diff; not repaired here.
- Per plan D5's preserved limitation: the producer in `gate-repairs.ts` still requires a findings blueprint; `repair` accepts a blueprint-less envelope under a direct parent, which is all criterion 2 requires.
- `handoff-resolver.ts` and `advance-phase.ts --manifest` were read-verified per plan D6, not exercised in the recorded run.

Two trailer-only empty commits followed (test-file citations for the fixture capture scripts and the oversized parent fixture, required by the phase guard). No code change after the green verify.
