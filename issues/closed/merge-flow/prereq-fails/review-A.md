# Review A — prereq-fails

Base: `83e0a1a21` · Reviewed head: `99a602fc6` · Blind review (slot A, initial).

## Verified evidence (rerun by this seat)

- `bun test ./.claude/hooks/tests/prereq-fails.test.ts` — 11 pass / 0 fail (earlier full log: all five MISSING_PREREQ break cases + three present cases + cf-pages coverage + routing skips).
- `selftest` (`bun run hooks:selftest`) — 3555 pass / 0 fail after the verify-aliases orphan whitelist.
- `cheap`, `parity`, `contracts` — exit 0.
- `bun run test:cf-pages-deploy` — 98 pass / 0 fail across the 8 listed files; smoke file absent.
- `run-fixtures.ts --only 'headless chrome'` — exit 0, `PASS rendered-review prep captures real pages through headless chrome` (~18s, real Chrome + blepsis).
- AREA.md path audit (`.claude/hooks/AREA.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`): every named path exists; no AREA.md is in the diff and no documented behavior changed (the only behavior docs the diff touches are in-file header comments, updated correctly).

## Fixes

- F1 — `--only` can produce a silent all-SKIP green run.
  Realistic source: an operator or future edit invokes `run-fixtures.ts --only '<typo>'`, or a case is renamed so the committed proof command's substring `'headless chrome'` no longer matches. Consequence today: every `captureCase` returns the SKIP row, `results` has zero failures, the runner exits 0 — the exact silent-pass sensor this leaf exists to remove, now reachable through the mechanism the leaf itself added. Proof command `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'headless chrome'` (plan criterion 1/2 row) would stay green forever on a renamed case. Criterion hit: brief done-criterion 1 (a required proof that returns pass when it could not run).
  Minimal repair: `captureCase` counts matches; after `printResults`, when `ONLY` was given and zero cases executed, fail the run (non-zero exit) naming the `--only` value that matched nothing.

## Nits

- N1 — Filtered cases print as `PASS SKIP <name>` (SKIP is smuggled in the name field because `CaseResult.status` has no third state). Reproduction: any `--only` run. Deferred: exit codes are correct and the committed proof asserts the real case's PASS line, so no behavioral failure today; promoting evidence would be a consumer parsing `PASS ` lines.
- N2 — Commit `b8a15ff02` carries author `$(git config user.name 2/dev/null || echo ivan)` — the u1 worker's shell expanded a fallback literally. Cosmetic; embedded in history.
- N3 — `deny-symlink-preload.ts` denies `fs.symlinkSync` globally within the child process; a future whole-file run under that preload would break unrelated tests. Deferred: the committed usage always pairs it with `-t` on the one targeted test.

## Trailer check (path rule `src/test-files.ts`)

All commits touching test-matched files carry `Test-Change:` trailers: run-fixtures.ts (b8a15ff02), manifest-enforcement/csp-spine/variant-count-proofs (1896f7855), lens-closure + smoke file (af963a552), prereq-fails.test.ts (d9a6ccea4, A's cited expectation correction on real output), verify-aliases.test.ts (99a602fc6, cited to criterion 3). New files `prereq-fails.test.ts`/`deny-symlink-preload.ts` were recorded in `frozen` at the implement move — no trailer required for additions.

## Checks status

All `checks` green (parity, contracts, test≡parity+contracts, test_changed, selftest, cheap). No red check required the comparison/base-run rule; the single transient red (verify-aliases orphan) had a direct cause in the leaf diff and was repaired, then rerun green.

## Verdict

`fix` — F1 alone; N1-N3 informational.
