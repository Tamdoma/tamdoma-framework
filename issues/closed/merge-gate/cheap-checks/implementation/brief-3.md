# Sub-brief 3: schema-producer-gate base resolution

## 1. Goal
Make `schema-producer-gate.ts` take its base from `--base <ref>` or env `AKROGON_BASE` (plan D3), fail naming both when neither is given, and record the resolved base in evidence. Proves done-criterion 4.

## 2. Acceptance criteria
1. `--base <ref>` wins over `AKROGON_BASE`; env alone works; neither → exit 1 with the existing `UsageError` JSON whose message names both `AKROGON_BASE` and `--base` verbatim.
2. The resolved base replaces every hard-coded `main` in `captureProducerSnapshot`: `resolveCommit(cwd, base)`, `merge-base <base> HEAD`; index/worktree/untracked diff logic unchanged beyond the base name.
3. Result `baseline` becomes `{ base_input, base_ref, head_ref, merge_base }` — `base_input` the flag/env string, `base_ref` its resolved SHA (rename of `main_ref`, sanctioned by design's "records the resolved base in its evidence").
4. Fixtures in `test/schema-gate.fixtures.ts`: every existing case keeps its behavior but now passes `--base main` (or `AKROGON_BASE=main` where it proves the env path) — this is an existing-expectation change cited by the brief's done-criterion 4, which requires the gate to take its base from `AKROGON_BASE`/`--base`, contradicting the old implicit-`main` behavior. `runGate` must delete `AKROGON_BASE` from the spawned env by default (the seat's shell exports it) or cases lie.
5. New fixture cases: (a) `AKROGON_BASE=main` with no flag flags a committed unbumped change; (b) no base at all → exit 1, stderr names `AKROGON_BASE` and `--base`; (c) an unbumped worktree change flagged against `--base` naming a non-main ref (e.g. `HEAD` on a clean repo, or `main` while checked out on `work`) proving the flag path; (d) clean run prints `baseline.base_input`/`base_ref` in stdout JSON. Do not add a case for "applied stack vs itself" beyond these: the mechanism is that diffs never target HEAD itself, which cases (a) and (c) plus the committed-change case already exercise.
6. `skills:typecheck` (`tsc` on the listed admin-factory-update scripts incl. this one) stays clean; `run-fixtures.ts` auto-globs the file — no wiring needed.

## 3. Read-first
- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` — the whole file.
- `.claude/skills/admin-factory-update/scripts/schema-version-check.ts` — reuse `runGit`, `resolveCommit`, `UsageError`/`isKnownGateError`/`formatKnownError`; do not duplicate error machinery.
- `.claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` — the harness to extend; `./fixture-harness` `git()` helper.
- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — globs `*.fixtures.ts`.
- `package.json` `skills:typecheck` line — the file list it typechecks.
- ponytail.md; plan D3 + Implementation notes at `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-gate/cheap-checks/plan.md`.

## 4. Change list and interfaces
Owns: `scripts/schema-producer-gate.ts`, `test/schema-gate.fixtures.ts`. No prerequisite; synthetic tmp repos only, no shared resource. Interface: `runProducerGate(cwd, opts?)` — design your own small opts (e.g. `{base?: string}`); `import.meta.main` parses `--base <ref>` and env. `captureProducerSnapshot(cwd, base)` takes the resolved base string. Consumers: `test:schema-version-bumps` package script invokes with no args (relies on env under akrogon, errors standalone without base — that IS criterion 1's without-AKROGON_BASE behavior).

## 5. Do-not
- Do not change `analyze-schema-versions.ts` or `schema-version-check.ts`. Reason: shared modules other checks use; the base change is local to this gate.
- Do not add a fallback to `main` or `origin/main`. Reason: locked design 2a forecloses it — "No silent fallback to local main".
- Do not weaken any existing fixture expectation; cases keep their assertions, only the invocation supplies the base. Reason: the change is plumbing, not semantics.
- Do not touch `package.json` (`test:schema-version-bumps` stays arg-less). Reason: unit 1 owns it and the script needs no args.
- Exception to the above: a revised brief from A.

## 6. Ordered steps
1. Refactor the gate for AC1-3.
2. Update `runGate` in fixtures for env stripping + optional argv; migrate existing cases (AC4); add the four new cases (AC5). Show red first: run one existing case against the unmodified call style before the refactor if cheap, else note that the missing-base case is the deliberate break proving the new check.
3. `bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` → all `-ok` lines printed.
4. `bunx tsc --noEmit` on the skills:typecheck file list, or `bun run skills:typecheck` → clean.
5. Run section 7 command.
6. Commit: `feat(schema-gate): resolve base from AKROGON_BASE or --base` or equivalent. `schema-gate.fixtures.ts` is an existing test file → commit MUST end with `Test-Change: .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts <source and reason>` trailer (reason: invocation supplies explicit base per leaf criterion 4; existing case expectations unchanged, new base-resolution cases added). Return SHA.

Advisory size: 2 files, under 14 turns.

## 7. Commands
After `bun install --frozen-lockfile` in the worktree:
```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```
with `AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188` exported. Plus targeted `bun .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts` and `bun run skills:typecheck`. Paste tails.

## 8. Done-when, evidence and report
AC1-6 true; fixture file green; check command green; commit SHA returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
