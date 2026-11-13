# Worker brief 5 — resolver-log-path U5: selftest-residual fixture sweep

Worktree: `/home/ivan/.akrogon/worktrees/framework/resolver-log-path-u5` (detached at leaf HEAD `4156c077c3`). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 1. Goal

`bun run hooks:selftest` was red with 44 unique failing tests (log: `/home/ivan/Work/infra/tamdoma/framework/issues/open/log-path-owner/resolver-log-path/implementation/check-hooks-selftest-1794525905101-3897236.log`). The landed `log_path` judge refuses every `.spec`-rooted `.md` fixture whose path is malformed (missing category or skill folder, undated basename, wrong workspace namespace). U4's sweep missed these files. Canonicalize the remaining fixtures until the failing suites are green. This is fixture-repair scope only.

## 2. Numbered acceptance criteria

1. Every `.spec…logs…*.md` fixture in the failing test files is canonical: `/.spec[/<category>]/logs/<full-skill-name>/<YYYY-MM-DD>-<name>.md` root or `/.spec/workspaces/<ws>/logs/<category>/<full-skill-name>/<YYYY-MM-DD>-<name>.md` workspace, with a `PREFIX_TO_CATEGORY` category (administration/architecture/broadcasting/design/development/meta/testing/writing).
2. On-disk log-write paths kept in lockstep with the declared `outputs.log_path` (tests often read/write the file the path names).
3. Exempt, do not touch: `.spec/orchestrator/` record fields, `.spec/pad/` hook-state fields, `.temp/` paths, non-`.md` values, deliberate negative probes (wrong-category/`unknown-skill` fixtures that must stay refused).
4. All failing files pass: `bun test` on the repaired set returns 0 fail.
5. Commits carry `Test-Change:` trailers, one line per changed test file.

## 3. Read-first list

- The failure log (path above — read with `akrogon log <path>` or open it directly) for the failing test names; the 12 files in its stack traces: `analytics-record-update`, `checkpoint-skip`, `check-shape-inline-trace`, `enforcement-parity`, `foundation-split-acceptance`, `gate-runs-outside-hooks`, `lost-receipt-replay`, `phase-advance-replays`, `retirement-dispatch`, `session-lease-replay`, `slot-dispatch`, `subagent-stop-completion` (all under `.claude/hooks/tests/`); plan.md D13 exemptions at `/home/ivan/Work/infra/tamdoma/framework/issues/open/log-path-owner/resolver-log-path/plan.md`; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- First real step: map every `(fail)` test name in the log to its file — grep the test-name strings across `.claude/hooks/tests/`. The 12 stack-trace files are the floor, not the ceiling.
- Copy patterns: U4's `7fb4196c30`/`1b79904a51`/`b2de66014b` diffs (dated basename + category/skill folder, paired disk paths).

## 4. Change list and needed interfaces

Owned paths: every `.claude/hooks/tests/` or `.claude/skills/**/test/` file whose fixtures make a failing test red — all previous units are landed, so no test file is off-limits by ownership; only deliberately-invalid fixtures stay invalid.

Interfaces (read-only): `validateSpecPath` in `.claude/hooks/validation/validate-spec-path.ts` (what the judge accepts); `PREFIX_TO_CATEGORY` + `skillLogPath` in `.claude/hooks/infrastructure/skill-registry.ts`.

## 5. Do-not, reasons and exceptions

- Do not write or edit test cases, assertions, or production code — fixture path strings and the paired disk paths only.
- Do not touch exempt record fields per AC3; a file that stays red because a *case* is wrong is a mismatch to A, not a fix.
- Do not canonicalize fixtures already inside deliberately-refused test bodies.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.
- Reason restated: this unit repairs what the landed judge refuses; behavior changes belong to A.

## 6. Ordered steps

1. Install deps; `akrogon log` the failure log; map each `(fail)` name to its file (expect ~30 files).
2. Run `bun test` on the mapped set to confirm the red list reproduces.
3. Canonicalize fixtures file by file (AC1-3), keeping disk writes in lockstep.
4. Rerun the mapped set to 0 fail.
5. Commit in small batches with `Test-Change:` trailers per file.

Advisory size: about 30 files and under 90 turns.

## 7. Commands

Keep output through run-check:

- `akrogon run-check --name u5-repaired -- bun test <the mapped failing files>` (run as one command with all repaired paths, or per-file if it is long — each invocation cited).

Do not run `bun run hooks:selftest` (A owns the final proof).

## 8. Done-when, evidence and report

Every mapped file green; trailers per file; report cites each `check <label>:` line. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
