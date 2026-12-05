# Brief: F1 — finalization: package.json, on-demand list, fixture trims, orphan sweep, trailer verification, yield totals

## 1. Goal

Land everything the audit and executor waves deliberately did not touch (plan D11, D12, D13, D16, D17): package.json script-line token edits, the on-demand list, the large-fixture trims with their deletion runs, the fixture orphan sweep, trailer verification across all leaf commits, final yield totals. You are the only unit editing these surfaces.

## 2. Numbered acceptance criteria

1. `package.json` line edits per plan D12: for every test file or directory removed by the executors, remove its token from the leaf-owned script lines (`test:cf-workers-deploy`, `test:cf-pages-deploy`, `test:cf-domain-purchase`, `test:cf-workers-setup`, `test:cf-lens-connector`, `test:cf-lens-integrations`, `test:cf-index-urls`, `test:admin-factory-update` — the exact pure-leaf lines are inventoried in plan D12; the mixed line gets token edits only, never a line removal). Lines whose tokens all survive stay byte-identical. Runner dispositions: if T1-U2's verdict on domain-purchase `run-fixtures.ts` or T2-U4's verdict on lens-connector `verify-connector-fixtures.ts` is REMOVE, remove the runner file and its script line here; the factory-update runner is forced KEEP. The `test:cf-domain-purchase:fixtures` and lens-connector fixture-verifier commands are excluded from edits (hook-lane leaf owns them) — plan N2/notes.
2. On-demand list edits: any leaf-area lane removed or merged above is removed from `.claude/skills/meta-ci-trigger/references/on-demand-tests.txt` (or wherever the live list lives — locate it first), keeping the file's format.
3. Fixture trims per plan D11: `integrations/tests/fixtures/dataforseo/locations-us.json` (9,916,200 bytes), `keyword-ideas-live.json` (5,521,019 bytes), `pagespeed/recorded-psi-200.json` (779,441 bytes) — trim to the used rows/keys only. BEFORE trimming: enumerate every reader (the integrations tests plus the N1-waiting live-site readers — plan N3 names them: `evidence-run.ts` and friends read rows filtered by `location_name`; never edit those readers). After each trim: run green deletion-run proof — every hooks-area reader lane AND the fixture-reading integrations tests must pass, recorded through run-check. If a trim cannot keep every reader green, revert that trim and keep the file.
4. Fixture orphan sweep: fixtures referenced only by deleted test files/cases become orphaned — delete those whose only readers were removed. Never delete a fixture still read by a survivor or by N1-waiting/hook-owned lanes. Record the sweep results in your report.
5. Trailer verification: walk every commit on the leaf branch since the creation commit; every commit touching test files carries exactly one single-line `Test-Change:` trailer in the prescribed format. Fix missing/malformed trailers on YOUR OWN commits only by amending before the branch merges; report other units' violations to A without fixing.
6. Final yield totals: update `implementation/yield.md` (X1 wrote the first version) with the complete totals: cases/lines removed per file, fixtures trimmed with byte deltas, package.json line deltas. Also write the D17 serial-membership annotations file if survivors start browsers/build servers/shared fixture servers — `<leaf>/implementation/serial-membership.md` naming each such file and its resource, for verify-root-collapse.
7. Every commit with correct scripted trailers where tests/fixtures move. Re-verify `bun run framework:verify:cheap` green at the end, recorded through run-check.

## 3. Read-first list

- Leaf plan `{leaf}/plan.md` — D11, D12, D13, D16, D17, N1-N6 notes, both appendixes.
- The verdict tables' runner rows in `t1-u2.md` and `t2-u4.md`.
- `implementation/yield.md` as X1 left it.
- The current `package.json` scripts block and the on-demand list.
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Edit and commit in your worktree: `package.json`, the on-demand list, the three fixture files, orphaned fixtures, `implementation/yield.md` and `implementation/serial-membership.md` in the leaf folder (absolute, outside git).
- You own: exactly those surfaces. Creation commit of this worktree: 28b9329cebff33de2fb07019e4ebf36d151f2a11.

## 5. Do-not, reasons and exceptions

- Never edit test files — executor work is done; a red survivor is a mismatch back to A. Exception: none.
- Never edit the N1-waiting live-site readers or any hook-owned lane. Exception: none.
- The 512KB exception path: if a trimmed fixture still exceeds 512KB and cannot go lower without breaking readers, report it per plan D11 (the exception report goes to verify-root-collapse) instead of forcing. Exception: this reporting path only.
- No live or paid runs. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Standing exclusion: never `git stash`; unattended commands forbidden; no process killing by pattern.

Restated: the reasons are cross-leaf safety and deletion legitimacy; the only exceptions are the ones each line names.

## 6. Ordered steps

1. Read the plan sections, runner verdicts, current state of all surfaces. (criteria 1, 2)
2. package.json + on-demand edits; commit. (criteria 1, 2)
3. Fixture reader enumeration, trims, deletion-run proofs; commit per fixture. (criterion 3)
4. Orphan sweep; commit. (criterion 4)
5. Trailer verification walk. (criterion 5)
6. Yield totals + serial-membership; final cheap-verify green. (criteria 6, 7)

Advisory size: several commits, two lane-scale deletion runs, under 55 turns.

## 7. Commands

- Reader proof runs: `bun test --isolate ./.claude/skills/dev-lens-integrations/test/` and the hooks-area reader lanes per the plan (ia-spine, trust-facts, business-record-lane paths), each through `akrogon run-check --name f1-<n> -- <cmd>`, foreground with generous timeouts.
- Final: `bun run framework:verify:cheap` through run-check.

## 8. Done-when, evidence and report

Done when all surfaces are committed, deletion runs green and cited, yield.md complete, and your report pastes: the commit list, per-fixture before/after byte sizes, deletion-run citations, trailer-verification result, cheap-verify citation. Kept output through `akrogon run-check`; cite `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## A revision (2026-12-05, resumed pass) — overrides earlier lines where they conflict

- Worktree and creation commit: the path and lane head A gives at launch.
- Script names are the live ones in plan D12, not the names in criterion 1: explicit-list lines `test:cf-pages-deploy` (mixed: token edits only), `test:cf-workers-deploy` (mixed: token edits only), `test:cf-domain-purchase:unit`, `test:factory-update-proofs`, `test:index-urls-runner`, `test:sb-cf-domain-meta`, `test:sb-lens-meta`; directory scans `test:cf-workers-setup`, `test:lens-connector` (test part), `test:integrations` need no token edits. Excluded (hook-lane-test-audit owns): `test:cf-domain-purchase:fixtures` and the `verify-connector-fixtures.ts` segment of `test:lens-connector`. A line is cut only when its whole leaf test set died, together with its lane token in the `framework:verify:*` lanes, after grepping tracked tests for its name (plan D12b/c).
- Runner dispositions follow the `## runner:` rows in the verdict tables (D4 codes only). A runner file goes only when its row is a delete code and no excluded line runs it.
- The on-demand list is `.claude/hooks/tests/verify-on-demand.txt` (checked by `.claude/hooks/tests/verify-aliases.test.ts`): remove entries of deleted files (e.g. `smoke/real-cloudflare.test.ts` if X2 deleted it); add files of a cut line that survive.
- Reader proof runs for the trims: every tracked reader found by `git grep -l <fixture basename>` over tests, at least `integrations/tests/dataforseo.test.ts`, `integrations/tests/pagespeed.test.ts`, `.claude/hooks/tests/ia-spine.test.ts`, `.claude/hooks/tests/trust-facts.test.ts`, `.claude/hooks/tests/business-record-lane.test.ts`, and the `.claude/skills/test-audit-live-site/test/` readers — before and after, output and expect counts unchanged, through `akrogon run-check`.
- Size scan: run the plan's "Appendix: size scan" from the worktree at the end and paste its output.
- Trailers (D15): one line per changed or deleted test-classified path (fixtures included) in each commit's final trailer block, `Test-Change: <path> <reason>`, generated by one `python3` invocation, never wrapped. Verify with `git log --format=%(trailers:key=Test-Change,valueonly,unfold) <AKROGON_BASE>..HEAD` set-compared to `git diff --name-status <AKROGON_BASE>...HEAD` test-classified paths; AKROGON_BASE comes from `akrogon config`.
- D18 doc grep: grep `docs/`, the touched skills' docs, `integrations/docs/` and `AREA.md` files for any cut command name; record the grep.
- Do not run `framework:verify:cheap` (A runs `akrogon verify`). Ponytail is at `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
