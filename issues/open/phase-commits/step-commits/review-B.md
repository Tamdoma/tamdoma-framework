# Review B: step-commits (check.review)

Base: `ead88a1771f93144035299920451266ebdd3d63d`
Reviewed head: `737ecaa7b` (branch `step-commits`, tree clean)
Verdict: `nits`

## Coverage

Judged the full diff (34 files, +1057/-2026) against plan D1-D10/AC1-AC10,
the locked design (2a/3a/4a, no push, no advancement changes), and the report.
Read: `step-commit.ts`, `git-ops.ts`, `git-config.ts`, hook-state diff,
`skill-completion.ts`, `posttool-core.ts`, `posttool-skill.ts`,
`advance-phase.ts`, checkpoint diff, `step-commit.test.ts`, `git-ops.test.ts`.

## Verification evidence

- Targeted rerun on reviewed head: `step-commit`, `phase-actor`,
  `verification-gates`, `hook-runtime-overhead` → 88 pass, 0 fail.
- Report's full suite (same head): selftest 1840/0, parity 17/0,
  contracts ok, typecheck clean. No rerun needed beyond targeted files.
- `advance-phase` `phases.indexOf(fromPhase)`: safe, `computePhaseSlots`
  keeps same object refs.
- AREA.md paths check: all 13 `.claude/*` paths named in
  `.claude/workflow/AREA.md` exist.
- `validation.md:75` claim (sync, fail-open, prints command+exit+stderr)
  matches `logGitFailure` + call-site try/catch. No other doc page describes
  git behavior; no other documented behavior changed.
- Checksums spot check: 4/4 match, 0 deleted entries remain.
- Leftovers: no live refs to deleted modules/symbols; only a comment in
  `step-commit.test.ts` and the kept settings assertion. No `issues/` files
  on branch. No remote push (only `Array.push`).

## Fixes

None. Every AC is met: exact subjects with no trailer (asserted by exact
`%B` equality), `--only` scoping with pre-staged outsider untouched,
batch isolation via real `batch-lane create`, blocklist wins, main-branch
commit, failure surface with command+exit+stderr, idempotent keys,
deletions complete, `enabled` the only switch.

## Nits

- N1: `UNCOMMITTED` singleton in `step-commit.ts` is returned by reference;
  a future caller mutation would poison all failure returns. No current
  mutator exists. Reason: aliasing footgun, freeze or fresh literals.
- N2: A completion whose deliverable verification blocks progression still
  commits (disposition is evaluated but not consulted). Matches plan D6's
  enumerated skips; differs from the old advance-gated behavior. Reason:
  worth a conscious record, no criterion violated.
- N3: Declared paths containing glob chars (`[`, `*`) are passed as git
  pathspecs and could over-match siblings on `add`/`commit --only`.
  Exotic in generated outputs and fails visibly otherwise. Reason:
  `:(literal)` prefix would close it.

## Open questions

None. Uncertainties above are recorded as N2/N3 with reasons.
