# merge-gate final check, slot B (2026-12-05)

## 1. What fails as written

- P1. Item 2, the merge lock. `land.ts` `landAttempt` holds the global `.lock` only for claim and gates. `verify()` runs outside it. Fix: the timer waits while an `akrogon-verify-*` unit is active and uses cores the land cap leaves free.
- P2. Item 1, "relies on `merge_covers [cheap]`". `verifyCommands` drops `cheap` at merge scope. The script must run cheap itself.
- P3. Item 1, "31 files, about 89 s" were the failing files. The folder holds 412 test files (299 timed, 383 s). Name the hooks lanes, not the folder.
- P4. Item 2 has no rerun. 61 merge runs went green only through `rerun.verify`. Without that step flakes hold releases.
- P5. Item 6: two `merge_checks` entries run in parallel and both gate. Fix: keep the full command and print the selection.

## 2. The switching rule still breaks all three

- S1. Reuse. In `verify()`, a green receipt on the base tree (`greenBase`) skips the base run and returns `known-red: fail`. The base tree had one in 685 of 784 attempts since 11-01, so a leaf failing a test main already fails goes to repair.
- S2. Main-red. `resolvedOnMain` clears a mark on any later landed green `verify`, even one that never ran the test.
- S3. Slow. 214 of 538 merged leaves (40%) touch the listed shared wiring (171 `.claude/skills/_shared`, 79 `package.json`). `decideSlow` flags runs over 1.5 times the rolling median, so full runs among light ones alert.
- Fix: `merge_checks.verify` takes no diff input: cheap plus the hooks lanes, always. Diff-selected tests become a second `checks` entry at leaf scope, listed in `merge_covers`. `phase.ts` already requires a green leaf receipt before `check.review`. Leaf runs skip the slow check, and that command never enters merge rows.
- The full-run switch is safe only at leaf scope. There 40% of runs stay full, or 15% without `_shared` (82 of 538).

## 3. Missing for a leaf writer

- M1. Selection unit: a file run with its owning `framework:verify` script's flags. `rerun-named-failures.ts` already maps file to script.
- M2. Ref: branch `verified-main`, fast-forward only. `release-build.ts` reads `GITHUB_SHA` and needs no change.
- M3. Item 4 needs a CLI command: seed-issue is an agent skill.
- M4. Shadow count split by rule, `_shared` in and out.

## 4. Verdict

Agree with named changes: the fix in 2, plus P1 to P5.
