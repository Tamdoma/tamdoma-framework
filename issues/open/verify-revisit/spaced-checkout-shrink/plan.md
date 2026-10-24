# Plan: spaced-checkout-shrink

Debate off (`debate: "no"`); synthesized directly from brief + design + live surfaces.

## Decisions

- **D1**: `spaced-checkout.test.ts` is rewritten to a chain-only spaced witness. It copies six repo files (`fixture-harness.ts`, `release-publisher.ts`, `run-with-genesis.ts`, `release-build.ts`, `root-files.ts`, `run-factory-update.ts`) into `mkdtemp` + `"factory witness #1%+"`, dynamically imports the copied harness, and asserts `RUNNER_PATH`/`GENESIS_RUNNER_PATH`/`WORKTREE_ROOT` resolve inside the copy. A second test plants the historical `.pathname` revert in the copy and proves the load fails. No clone, no install, no consumer suite. Witness runs in ~0.1 s; lane drops ~206 s to ~50 s (before recorded below).
- **D2**: `file-url-lint.test.ts` is the named kept blocking check for every other reader. Its Biome plugin arm + `git ls-files` scope scan catch any `new URL(..., import.meta.url).pathname` reintroduction in biome scope (`.claude`, `integrations`, `shared`); multiline forms are additionally caught by `bun run lint` inside `framework:verify:cheap` (same plugin). Verified: planted `RUNNER_PATH` revert in `fixture-harness.ts` turned `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` red (log `check-file-url-lint-planted-1792865392070-806930.log`), hit reported at `fixture-harness.ts:22`.
- **D3** (answers design open question "which readers the lint catches and which need the spaced witness"): all nine reached readers hold their special-path sites as `fileURLToPath(new URL(..., import.meta.url))` — either the literal single-line shape (caught by the scan arm) or the multiline shape (caught by the Biome plugin arm via `bun run lint`). Verified sites: `fixture-harness.ts:22-24`, `fixture-install.test.ts:19,99`, `conversion-dist-root.test.ts:9-10`, `script-dist-binding.test.ts:8-9`, `script-execution-base-url.test.ts:8-15`, `sitemap-emdash.test.ts:8-9`, `fixture-structure.test.ts:9`, `copy-fixture.test.ts:8` + `helpers/index.ts:7`, `upgrade.test.ts` sites in `run-upgrade.ts:771,844,1093,1124` (in-function — the class the lint guards at both arms). No aliased-URL site exists in any reached reader today, so no reader needs the spaced witness for defect catching; the witness exists because criterion 1 requires a reader loaded from a spaced chain-only directory, and the harness is the densest, cheapest chain (3 resolved paths + 2 existence checks at module scope).
- **D4**: Criterion 2's per-reader table is `report.md` content, produced at implementation: each reader named, each attributed to `file-url-lint.test.ts` (or the witness, for the harness), each with its planted-defect evidence note. Plants beyond the already-recorded `fixture-harness.ts` one are done per reader at implement time and recorded beside the row.
- **D5**: Criterion 3's revert check is `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` going red on the `fixture-harness.ts` `RUNNER_PATH` revert — already proven in synthesis (D2 log); implement re-asserts by re-planting and running the same command, never committed.

## Read-first

- `.claude/skills/test-verify/test/spaced-checkout.test.ts` (the file being rewritten; committed at 9d8d3f545)
- `.claude/skills/test-verify/test/file-url-lint.test.ts` (named kept blocking check)
- `.claude/scripts/file-url-pathname.grit` (the pinned plugin pattern and its alias blind spot)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (witnessed reader)
- `.claude/guides/testing.md` (repo test conventions)
- Kept before-log: `issues/open/satellite-binding-seed/audit-ledger-seed/implementation/check-verify-1792859803083-2861540.log` (387 s full verify, 2026-10-24)
- Lane before on this host: `check-lane-before-1792865771627-1200373.log` — `bun run test:meta-content-coverage` = 206 s wall, green, at HEAD `22bd7438b`

## Interfaces

None new. The test imports the copied module by `pathToFileURL(...).href` so `#`/`%`/`+`/space survive URL decoding; no seam change in any reader (design's "smallest change in that reader's own test helper" stays unused — no reader needs one).

## Checklist / waves

Serial-solo: every wave holds one unit.

- **W1** (done at synthesis): rewrite `spaced-checkout.test.ts`; green + deliberate-break both pass; committed `9d8d3f545`.
- **W2**: implementation/report.md — per-reader table (9 readers, catcher, planted-defect evidence), lane before/after walls (`206 s` before at `22bd7438b`; after = `bun run test:meta-content-coverage` on this branch), full-run before citation (kept log, 387 s) and note that full-run after = this leaf's merge verify read by the door; criterion-3 re-plant evidence; doc line: no agent or human doc is affected.

## Verification map (done-criterion -> observation)

- **C1** (no clone/install/suite; chain-only spaced dir): `bun test ./.claude/skills/test-verify/test/spaced-checkout.test.ts` green — observes the witness loading `fixture-harness.ts` from `"factory witness #1%+"` with resolved paths inside the copy; source contains no `git clone`, `bun install`, or consumer-suite spawn. Proof: `check-witness-green-and-break-1792865822776-1771876.log` (0, 133 ms). Size: seconds. Rerun: any change to the test, the chain files, or `fileURLToPath` handling in the harness. Lane walls recorded in `report.md` per criterion text.
- **C2** (every reached reader listed with its catcher): `report.md` table — observed by reading the report; each row's catcher shown by planted defect: harness row = `check-file-url-lint-planted-1792865392070-806930.log` (file-url-lint red) plus the witness's own deliberate-break test; remaining rows get their plant + `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` (or `bun run lint` for a multiline-shape plant) run at implement, each via `akrogon run-check`, logged beside the row, reverted after. Size: minutes. Rerun: new `import.meta.url` site in a reached reader, or lint-scope change.
- **C3** (reverting harness special-path handling turns a named check red): `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` under the worktree plant — red, `fixture-harness.ts:22` reported. Proof: `check-file-url-lint-planted-1792865392070-806930.log`. The same revert makes the new witness's own second test green exactly because the planted load fails — same mechanism, copy-local. Size: seconds. Rerun: harness `RUNNER_PATH`/`GENESIS_RUNNER_PATH`/`WORKTREE_ROOT` construction changes.

## Notes for review

- The design names `file-url-lint.test.ts` "survivor candidate ... counts only after the planted defect turns it red" — satisfied for the harness (log above) and to be repeated per reader at implement (D4).
- Brief/design conflict: none found. Design's open question resolved by D3.
- No env vars, credentials, or outside calls are involved (`akrogon status` shows no `Missing:` lines; `env_names` empty).
