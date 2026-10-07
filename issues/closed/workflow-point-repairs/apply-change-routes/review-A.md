# Review A: apply-change-routes

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Head reviewed: `db3060f71` (9 commits on `apply-change-routes`)

## Verification evidence

- Diff inspected: 22 files, +1205/−14. Route rename in three SKILL.md files, caller migration in `delegation.md`/`domain-routing.md`/`quickref.md`, fixtures, recordings, test file, runner/checker/diff scripts, two `inject-context.test.ts` updates.
- `AKROGON_BASE=09f8b804… bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok`.
- `bun test --isolate .claude/hooks/tests/apply-change-routes.test.ts .claude/hooks/tests/inject-context.test.ts` — 50 pass, 0 fail.
- `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts` — 294 pass, 0 fail.
- `git grep '^\s+targeted:'` over the three skills — empty; `route: targeted` callers — only `admin-design-mini-blueprint/kit/quickref.md:20` targeting `design-create-mockup`, whose `targeted:` route still exists (SKILL.md:141). Correctly preserved.
- Doc sweep: remaining `targeted` mentions in `.claude/docs`, `orchestrator`, `skill-shape-contract.md` are generic English ("targeted dispatch"), not route names. No dead pointers introduced. No documented behavior changed beyond the route name callers use.
- AREA sweep: changed files sit under `.claude/hooks`, `.claude/skills`, `.claude/workflow` AREA.md files; none name new dead paths.
- Recordings verified live: `recordings/compositions/changed-files.json` = only `custom/homepage.json`, diff path `sections[1].variant` base→alt; `write-content` = only `drain-cleaning.md` first paragraph rewritten to "same-day". `meta.json` pins `claude-sonnet-5-5`, full argv, session IDs `6d7b2b26`/`97b70eda`. Criterion 4-6 satisfied.
- `context-loading-coverage.md` unaffected: it indexes subroutine IDs (`targeted/apply-change`), which were not renamed.

## Fix

**F1 — `.claude/hooks/checksums.json` is stale; the integrity registry records the pre-edit hash.**
Source: `.claude/hooks/README.md:202` documents `bun .claude/hooks/scripts/generate-checksums.ts` as the required step after hook-tree edits; past plans enforce regeneration as the last write (`learnings/history/2026-09-13-checksums-after-post-generation-edits.md`, `argument-kind` D13, `batch-lane-module` checksums note).
Consequence today: `checksums.json` pins `tests/inject-context.test.ts` at `8707a4dd…` but the current file hashes `eaaa5a69…`, and `tests/apply-change-routes.test.ts` (147 test files present vs 159+ registry entries minus missing) has no entry at all — the registry misreports both files it claims to pin, so any integrity check or future regeneration produces phantom drift against this leaf.
Criterion/gap: leaf's checks pass but the committed integrity registry contradicts the checked-in file contents; hits the documented hook-tree change contract.
Trace: `python3` SHA-256 recompute shown above; `git diff 09f8b8047..HEAD` shows no `checksums.json` change.
Repair: regenerate with `bun .claude/hooks/scripts/generate-checksums.ts` as the last write to `.claude/hooks/` and verify the diff touches only the two changed/new entries (generator walk-order noise is acceptable per the 2026-09-14 lesson).

## Nits

**N1 — Shared consumer wipe is a TOCTOU window.** `runCase` re-stages fixtures when absent, but a sibling `createAcceptanceConsumer` rebuild during the model session can still delete `.temp/proof-34b/consumer` mid-run (observed once as `missing posttool capture` before the guard was added). Deferred: no real fix available without consumer isolation, which is beyond this leaf; the runner documents it and rerun is the recovery. Promotion evidence: a blocking lease or per-leaf consumer root.

**N2 — Replay test writes into the checkout `.temp/`.** The recordings case mounts `compositions`/`writing` under `repoRoot/.temp/apply-change-proof` during `bun test`, outside the `.spec` sandbox. Harmless (gitignored scratch dir, only when absent) but tests ideally don't write to the real checkout. Promotion evidence: a spec-sandbox path override for the validator's root resolution.

## Verdict: fix
