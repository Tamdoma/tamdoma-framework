# Unit brief F1: finalization — script lines, fixtures, gallery-1.jpg generation, trailer verification

## 1. Goal

Execute the leaf's finalization unit per plan decisions D11, D12, D13, D14, D15 of `<leaf>/plan.md` where `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/emdash-test-audit`. Read `plan.md` whole first, plus every verdict table in `<leaf>/implementation/verdicts/`. You run after all deletion executors have landed; the tree you see already has their deletions.

## 2. Numbered acceptance criteria

1. `build-seed.test.ts` runtime image generation (D14): the committed 20 MB fixture `.claude/skills/dev-build-emdash/test/negative/build-seed/IMAGE_TOO_LARGE/files/public/images/gallery-1.jpg` is deleted, and the test harness generates the oversized image at test time with `sharp` (already a dependency — see `scripts/crawl-compare.ts` for the import pattern). Implementation shape: in `applyNegative` (or at the point the negative fixture tree is copied), when the negative code is `IMAGE_TOO_LARGE` and the file is absent, generate: a `sharp` raw buffer of noise dimensions sized so the jpeg output exceeds 20 MB deterministically (noise compresses poorly — e.g. 2600x2600x3 random bytes at quality 100 lands well over 20 MB; VERIFY the actual output size in your run and adjust once if needed). Write it into the scratch project's `public/images/gallery-1.jpg`. The `IMAGE_TOO_LARGE for an oversized image` case and any case reading the same negative tree pass after with the same output assertions and the same expect counts as before — record the before run (committed fixture, unmodified harness) and the after run (fixture deleted, generation live) with expect counts.
2. `package.json` edits (D12): apply the script-line verdicts recorded in the verdict tables and in this brief's inputs from A: (a) if `test:e2e:emdash-kit` or `test:e2e:emdash-conversion` is cut, delete the script definition and its token in `framework:verify:rest-a`; if the spec file survives as invocable, add its path (and its playwright config path if the config would orphan) to `.claude/hooks/tests/verify-on-demand.txt`; if the file is deleted, nothing is listed. (b) `test:emdash-conversion`, `test:emdash-kit`, `test:emdash-fleet` are directory scans — cut a line only if every leaf file in its directory is deleted, removing the lane token too. (c) `test:cf-workers-deploy`: remove the file tokens of deleted files only. (d) `spine:emdash` is never touched. Before cutting any script line, `git grep` tracked tests for its name — a reader in another leaf means the line stays and you record that.
3. Wiring check green: after your package.json edits, `cd <worktree> && AKROGON_BASE=HEAD bun run test:wiring-checks` passes (through run-check). This is the merged verify-pin-unlock mechanism — if it reds, your edit set is inconsistent (a file deleted but its script still expected, or a script cut but its file present and unlisted); fix the edit set, never the wiring test.
4. Shared-fixture sweep (D11): for each fixture directory under the leaf's three test roots, `git grep` the whole repo for readers of its files; delete fixtures no surviving file reads (empty parent dirs go too). Before/after each folder's deletion run: every surviving reader test file invoked green (`bun test --isolate ./<path>` per file, batched per folder). `admin-emdash-fleet/test/fixtures/export-raw.sql` is NEVER deleted (read by `admin-factory-update/test/release-strays.fixtures.ts` outside this leaf) even if all fleet readers are gone.
5. Size scan: no tracked test-data file under the three leaf roots exceeds 512 KB — run the scan one-liner: `git ls-files -z <roots> | while read -d '' ...` (A pastes the exact line into your inputs at dispatch; it is the plan-a6-size-red command). Green exit, cited.
6. Trailer verification (D15): generate `Test-Change` trailer lines by script — one python invocation reading the verdict tables — for your own commits, and verify the whole leaf: `git log --format=%(trailers:key=Test-Change,valueonly,unfold) <base>..HEAD` covers every test-classified path the leaf deleted or modified, one line each, exact path match. Base is supplied by A at dispatch. Missing trailers for executor commits are fixed by one trailer-only empty commit you create (akrogon allows this exception).
7. Yield report + live-runner disposition (A7, D13): write into `<leaf>/implementation/yield-and-dispositions.md`: files and cases deleted/kept/fixed totals per tier (T0+T1 first batch already reported by A — you write the final totals), the seven runner-line verdicts (`test:emdash-conversion`, `test:emdash-kit`, `test:emdash-fleet`, `test:e2e:emdash-kit`, `test:e2e:emdash-conversion`, `spine:emdash`, `test:cf-workers-deploy` partial), and the recommended disposition of the `test/live/` one-off paid-proof scripts (`cache-proof-live.ts`, `fresh-bringup-live.ts`, `launch-recovery-live.ts`, `cache-proof-report.ts`) — recommendation only, you delete none of them.
8. Commits: your work lands in your worktree as one or two commits (script lines + wiring + fixture sweep in one; the build-seed harness change in its own), each ending with `Test-Change:` trailers for every test-classified file it touches (the build-seed commit: `Test-Change: .claude/skills/dev-build-emdash/test/build-seed.test.ts runtime generation replaces committed 20MB fixture, brief A6` plus one for the deleted fixture path `.claude/skills/dev-build-emdash/test/negative/build-seed/IMAGE_TOO_LARGE/files/public/images/gallery-1.jpg`). Generate trailer blocks mechanically with the python snippet A pastes into your inputs.
9. You write no new test file and add no test case. Your build-seed harness edit is the leaf's planned modification, not a new test.

## 3. Read-first list

- `<leaf>/plan.md` — D11-D15, A6/A8 proof sections.
- Every file in `<leaf>/implementation/verdicts/` — they carry the runner-line verdicts and fixture verdicts you execute.
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` `applyNegative` + `negativeRun` — the generation insertion point.
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` line ~103 — the IMAGE_TOO_LARGE gate (bytes threshold).
- `package.json` `framework:verify*`, the seven lines of criterion 2.
- `.claude/hooks/tests/verify-on-demand.txt` and its validation in `.claude/hooks/tests/verify-aliases.test.ts`.
- `/home/ivan/Work/infra/akrogon/src/test-files.ts` — the trailer path classification.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Interfaces

- `sharp` is in package.json dependencies; generate with `sharp(Buffer|{create}).jpeg({quality:100})` — pick the simplest form that yields >20,971,521 bytes deterministically (the gate is `bytes` over 20 MB; check `scripts/build-seed.ts` for the exact threshold and comparison).
- `akrogon run-check --name f1-<what> -- <cmd>` for every cited run.
- Tests: `bun test --isolate ./<path>` with `./` prefix. Wiring: `AKROGON_BASE=HEAD bun run test:wiring-checks`.

## 5. Do-not

- Do NOT edit `verify-aliases.test.ts` — the wiring check is the mechanism, never the thing you fix.
- Do NOT delete or trim any fixture a surviving test reads. Do NOT touch `export-raw.sql`.
- Do NOT edit product source outside the build-seed harness change; do not touch `spine:emdash`, the spine test, or the two protected C files.
- Never `git stash`; unattended commands only; no agents under you. A harness denial is re-expressed inside the same grant or returned as a mismatch with the denial verbatim.
- Do NOT hand-write the trailer blocks — they come from the script (A8: "written by script"); paste the generator's output.
- Restating: wiring consistency is your edit set's job, fixture deletion is evidence-driven, and the test harness change is exactly the generation branch — nothing more.

## 6. Ordered steps

1. Read plan.md, the verdict tables, and the inputs A pasted at dispatch (script-line verdicts, scan command, trailer generator, base sha).
2. build-seed generation change + proof runs (criterion 1). Commit it alone.
3. package.json edits + wiring green (criteria 2-3).
4. Fixture sweep with before/after reader runs (criterion 4) + size scan (criterion 5). Commit.
5. Trailer verification across the leaf range; repair with the trailer-only commit if needed (criterion 6).
6. Write `yield-and-dispositions.md` (criterion 7).
7. Report per section 8.

Advisory size: budget up to 75 minutes. Beyond it, mismatch with evidence.

## 7. Commands

- `cd <worktree> && akrogon run-check --name f1-buildseed-before -- bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t 'IMAGE_TOO_LARGE'` (before edit, with fixture) and the same after. Note expect counts both times.
- `cd <worktree> && akrogon run-check --name f1-wiring -- sh -c 'AKROGON_BASE=HEAD bun run test:wiring-checks'`
- Fixture deletion runs per criterion 4.
- Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

Changed files and reasons: <paths + commit ids>
Tests run: <commands and results as check citations>
Known limitations: <anything incomplete>
Unverified criteria: <or none>

Plus: the size scan output, the wiring output tail, the before/after expect counts for build-seed, and the list of fixtures deleted.
