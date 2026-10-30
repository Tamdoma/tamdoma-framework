# Brief U4: seed phase-entry fixtures in three verify invokers

## 1. Goal

Plan U4/D12: three existing test files invoke `verify-network.ts`, which now gates on a `content-verify` phase entry (`VERIFY_PHASE_ENTRY`). Each repo fixture must seed the workspace state before its verify runs so tests reach the paths they assert. Tests, not product code: your diff is test-file fixtures only.

## 2. Acceptance criteria

AC1 `bun run test:satellite-content` — 0 failures. Currently 3 fail with `VERIFY_PHASE_ENTRY: snapshot is "unreadable", expected a content-verify entry for <network_id>`:
- `content-batch-negative.test.ts`: "full lane passes with no API key and a throwing fetch trap recording zero calls" (line ~396) and "unmapped finding leaves no repairs envelope" (line ~477).
- `readable-outbound-links-e2e.test.ts`: "AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green" (line ~500).
AC2 `expected-work.test.ts` runs `verify-network.ts` (grep it); check whether it needs the same seed — if its runs exercise the copy gate it needs one; if it passes today it does not. No unneeded edits.

## 3. Read-first

- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — the `seedPhaseEntry(repo, enteredAt=1000, fields)` helper inside `describe('verify-network')` (it writes `.spec/orchestrator/state.md` + `.spec/workspaces/seo/orchestrator/state.md` then calls `resetWorkspaceCache()`). Reproduce this pattern per file — there is no shared fixture file, so copy the helper into each test file that needs it, adjusted to that file's network id and phase-entry requirements.
- `.claude/skills/write-satellite-content/test/content-batch-negative.test.ts`, `readable-outbound-links-e2e.test.ts`, `expected-work.test.ts` — where each calls `runScript(repo, VERIFY, ...)`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: the three named test files only (no product code). Prerequisite: wave-1 commits already on the lane (verify-network entry gate live).

The seed needs, per the helper pattern:
- `.spec/orchestrator/state.md` — YAML frontmatter `workspace: seo` (or whatever the fixture names it; mirror `seedPhaseEntry` exactly — check the test file for how the workspace is named if different).
- `.spec/workspaces/seo/orchestrator/state.md` — mode `blueprint`, blueprint `satellite-network-v2`, phase `content-verify`, `current_phase_index: 7`, `phase_entered_at: <num>`, `blueprint_bindings.network_id` matching the network id each test passes to the script (`negative-test-2026-01` for content-batch-negative; check each file for its id).
- `resetWorkspaceCache()` imported from `../../../hooks/infrastructure/paths` (match the relative path depth used by `verify-network.test.ts`; adjust for each file's location).

Seed once per fixture repo (in the repo-creation helper if one exists, or before the verify run). Some tests may run verify inside a longer lane: seed before the first verify call.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-network.ts` or any product file — the gate is intended; fixtures must satisfy it.
- Do not weaken assertions — tests must still assert their original outcomes after seeding.
- Do not add the seed where a test never reaches the copy gate — if `expected-work.test.ts` passes already, leave it alone (mismatch only if the plan requires an edit there regardless).
- These three files are `src/test-files.ts`-matched: each commit that changes one ends with a `Test-Change: <exact path> phase-entry fixture seed required by the VERIFY_PHASE_ENTRY gate (copy-judgment-bound)` trailer — one trailer per changed file.
- Reasons restated: fixtures satisfy the new gate; no product edits; trailers are a hard commit rule.

## 6. Ordered steps

1. Read `seedPhaseEntry` in `verify-network.test.ts` and find each file's network id + verify invocation. ~4 turns.
2. Seed in `content-batch-negative.test.ts`; run its failing tests. ~4 turns.
3. Same for `readable-outbound-links-e2e.test.ts` and (if needed) `expected-work.test.ts`. ~4 turns.
4. Run the full command once to confirm 0 failures. ~3 turns.
Advisory: 3 files, ~15 turns.

## 7. Commands

- `akrogon run-check --name u4-satellite -- bun run test:satellite-content`

## 8. Done-when, evidence and report

`test:satellite-content` 0 failures; commits touch only the named test files and carry the `Test-Change:` trailers; cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
