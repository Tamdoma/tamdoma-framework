# Implementation report: batch-lane-module

Base: `e1239972329b38c00aa8e99f4e6366e7cafcad5c`
Head: `893681429` ("batch-lane-module: port batch helpers to batch-lane.ts with boundary halts")

Six sequential worker briefs (`implementation/brief-1.md` … `brief-6.md`) plus two direct B repairs (header grep-clean, slot-render fixture). No co-author added.

## Changed files and reasons

- `.claude/skills/_shared/scripts/batch-lane.ts` (new): create/repair/sync subcommands, one shared staged-emit handoff writer, one js-yaml boundary parser, one partition validator. Same envelope, path rules, log naming, and stdout shape as the shell scripts.
- Deleted `make-batch-handoffs.sh`, `make-repair-handoffs.sh`, `sync-manifest.sh`.
- `.claude/skills/_shared/scripts/check-batch-reads.ts`: exports `deriveUnitMode` + `validateBatchReads`; CLI unchanged behind `import.meta.main`.
- `.claude/skills/_shared/scripts/inject-context.ts`: batch boundary halts (`batch-missing-work-items`, `batch-unmapped-unit-type`, `batch-unmapped-repair-kind`, `batch-missing-read`), each naming the offending unit; imports the shared mode derivation.
- `.claude/hooks/tests/batch-scripts.test.ts`: retargeted at the module (24 invocations), `bash -n` case removed, unassigned-units case rewritten warn-to-fatal, 9 new partition/sync tests.
- `.claude/hooks/tests/inject-context.test.ts`: 5 new boundary/mode-order tests; obsolete exit-0 unknown-type test reworked into halt coverage.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` (new): module-produced handoffs for write-batch, dev-extract-batch, design-variant-batch pass real `validate-handoff`.
- `.claude/hooks/tests/write-lane-reachability.test.ts`: guard test asserting all three command forms allowed on guarded paths.
- `.claude/hooks/tests/slot-render.test.ts` (B repair): fixture units now carry each worker's declared create-reads keys so the selftest renders valid handoffs under the new boundary rule.
- `.claude/hooks/checksums.json`: hashes updated for the 5 touched/new test files only (base file is stale for unrelated entries; full regen deliberately not absorbed).
- Docs: `parallel.md` (commands/paths, real `work.items` shape, manifest-enforcement scope note), `AREA.md`, `sync-manifest.md`, 7 prep subroutines + `compute-content-batch-assignments.md` (command/path), `write-content/SKILL.md` (extraction-before-manifest order, module sync form), `extract-unit-specs.md` (uncapped 8.2 formula + consistent 8.5-8.7 examples), `dev-extract-batch/SKILL.md` (`batch.reads` map).

## Commands run with pasted results

- `bun test ./batch-scripts ./inject-context ./batch-lane-fixtures`: 61 pass, 0 fail, 298 expects.
- `bun test ./write-lane-reachability`: 40 pass (incl. new guard test); `./slot-render`: 16 pass.
- `bun run hooks:typecheck`: exit 0. `bun run contracts:verify`: `contracts: ok` (2 pre-existing backlink-portfolio warnings).
- `bun run hooks:parity`: exit 0 (17 pass). `bun run hooks:verify`: exit 0 (1749→1766 pass after repair, 0 fail).
- `git grep -n -E "make-batch-handoffs|make-repair-handoffs|sync-manifest\.sh" -- .claude package.json`: no match (exit 1).
- Module-vs-shell `diff -r` on shared fixtures (brief 1): create handoffs, repair handoffs, sidecar, synced manifest byte-identical; all emitted handoffs `VALID`.
- Worker evidence files lived under worktree `evidence/` and `.temp/`; `evidence/` removed before commit, `.temp/` is gitignored.

## Base and committed head

Base `e12399723`, head `893681429`, one commit, worktree clean, no `issues/` files on the branch.

## Known limitations

- Create cap reads `units_per_batch`/`config.units_per_agent_per_round` from the manifest only, per plan; assignments-file config is not consulted for the create cap.
- Sync stdout format is `N status` lines rather than `uniq -c` padding; counts identical. Sync exits 0 when no `status:` lines exist (shell exited 1 via grep).
- `batch_id: 1` vs `"1"` are treated as duplicates by the module (shell treated them as distinct, then failed on basename collision); both inputs are still rejected, and the collision path is covered with a distinct-values fixture.
- Reads-halt ordering: unmapped-unit/repair halts fire during selection, missing-read halts after subroutine emission but before any output; order among halt classes is not contract-specified.
- `checksums.json` remains stale at base for unrelated entries; only this leaf's 5 entries were updated.

## Unverified criteria

None. All 10 plan criteria verified: criterion-1 grep clean; all criterion-2 callers converted; guard test green; batch-scripts assertions preserved on the module; 5 fatal partition cases + grouped coverage + no-recompute; 4 boundary halts + shared mode order; sync disk-only + repair-emits-existing; 3-worker fixtures VALID; all 5 #55 fix items landed; typecheck + verify pass.

## B decisions during the pass

- Brief 2: authorized reworking the exit-0 unknown-type test into halt coverage (plan criterion 6 mandates the halt).
- Brief 4: `spec_path` required on all dev-extract units, first-existing-wins order writer page → composition map → component_map (preflight needs an always-existing file in all three enumeration branches).
- Brief 6: revised to 7 criteria to fix the stale 8.5-8.7 examples brief 4 flagged, plus the 4 leftover `.sh` mentions in `compute-content-batch-assignments.md`.
- Full-suite red (3 slot-render `--render` cases) repaired directly by B as a diagnosed 6-line fixture fix, checksums hand-updated, suite rerun green.

## Repair round 1 (check.fix)

- Before: `893681429`. After: `2ea065d4d` ("batch-lane-module check.fix r1: sync binds status to enclosing item").
- Finding: review-A F1 — `sync` mapped `status:` lines by parsed-unit index, miswriting every status after a non-canonical item.
- Fix: `sync` now mirrors the awk item-local binding (`unitpath` per `- unit_id:` item, unrecognized items pass through) and counts output `status:` lines for shell `grep|uniq -c` stdout parity. Regression test pins the review probe plus exact `1 complete\n1 pending\n` stdout.
- Brief-7 flag accepted: criterion 2's "not counted" means "not evaluated/rewritten"; pass-through lines appear in stdout counts exactly as the shell counted them. No criterion weakened: all pre-existing sync tests pass unmodified.
- Nits N1-N8 (A) and B N1-N2 left recorded and non-blocking per the repair brief.
- Verification: `batch-scripts.test.ts` 38/38; parity 17/17; `contracts: ok`; `hooks:typecheck` exit 0; `hooks:verify` exit 0. Checksum hand-updated for `tests/batch-scripts.test.ts` only.

## Repair round 2 (check.fix)

- Before: `2ea065d4d`. After: `640844f62` ("batch-lane-module check.fix r2: sync strips inline comments from path binding").
- Finding: review-A re-check r1 FR1 — round-1 repair bound `unitpath` to the whole `path:` tail, poisoning file checks when an inline comment is present. F1 confirmed fixed.
- Fix: one line — first whitespace-delimited token only (`split(/\s+/)[0]`), awk `$2` parity; empty stays empty → `pending`. Round-1 regression fixture extended with comment-bearing unit `d`; counts now `2 complete\n1 pending\n`; no assertion weakened.
- Verification: `batch-scripts.test.ts` 38/38; parity 17/17; `contracts: ok`; `hooks:typecheck` exit 0; `hooks:verify` exit 0. Checksum hand-updated for `tests/batch-scripts.test.ts` only.
