# Fix brief R4: F5 — writer-route and concurrent-pair proofs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r4

## 1. Goal

Repair review-B F5: add the missing real-boundary proofs the plan's verification map named — each moved writer's route produces an `os.tmpdir()` root (not checkout `.temp`) that is absent after run end, plus the site-fixture/network-fixture overlapping-pair case.

## 2. Numbered acceptance criteria

1. A process-boundary test proves, for each named writer below, that a run allocates its root under `os.tmpdir()` (or a `createScratchRepo` root under `os.tmpdir()`), the root is absent after the process exits, and nothing appears under `<checkout>/.temp`.
2. `site-fixture` and `network-fixture` (`dev-cf-pages-deploy/test/_helpers/`): two overlapping invocations get disjoint roots, each run's files stay intact through the other's completion, and both roots are gone afterward. Real spawned runs of the existing fixture callers (`deploy-core.test.ts`/`network-deploy.test.ts` lanes), not source-grep checks.
3. `batch-lane-fixtures.test.ts` and `gate-repairs-adapter.test.ts` get the same route proof (route + absent-after-exit), extending the style of the existing cleanup test harness.
4. New cases go in `.claude/hooks/tests/scratch-writer-isolation.test.ts` (new file — avoids overlap with B's `scratch-writer-cleanup.test.ts`); reuse its private-TMPDIR child-spawn pattern.

Named writers to cover (route+absent): `site-fixture`, `network-fixture` (pair proof), `batch-lane-fixtures`, `gate-repairs-adapter`. Already covered by `scratch-writer-cleanup.test.ts`: ledger-write, deploy-core, setup-core, run-render-sites, gate-build-at-commit — do not duplicate those.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` §F5
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts` (B's pattern — private TMPDIR, spawn `bun test` child, assert root absent)
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`, `network-fixture.ts` (mkdtemp roots, registration)
- `.claude/hooks/tests/batch-lane-fixtures.test.ts`, `gate-repairs-adapter.test.ts` (current scratch handling)
- `.claude/skills/dev-cf-pages-deploy/test/` caller tests using the helpers (which suite exercises both concurrently)

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/tests/scratch-writer-isolation.test.ts` — new file: route proofs + the site/network pair proof. For the pair: spawn two children invoking the fixtures (a `bun -e` driver calling the exported helper functions directly is acceptable — the helper IS the writer boundary), each writing a file under its root; assert disjoint roots, first file survives second's completion, both roots absent after.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` or `gate-repairs-adapter.test.ts` — only if a small in-file case is cheaper than driving them as children; prefer children.

Prerequisites: none. Shared resource: none. Owned paths: the 3 paths above.

## 5. Do-not, reasons, exceptions

- Do not extend `scratch-writer-cleanup.test.ts` — R1 may edit it in parallel; your proofs go in the new file.
- Do not change the writers' behavior — this unit is proof-only. If a writer leaks its root, report it as mismatch with the file and evidence, do not fix it inline (that is the other repair unit's scope or a new finding).
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 1-3 files, ≤30 turns.

1. Read the cleanup harness; write the isolation test file with route proofs. AC1, AC3.
2. Write the site/network overlapping-pair proof. AC2.
3. Run all green; `hooks:parity`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

All cases green with real-writer runs; a writer that fails its route/absent check is reported as mismatch, not edited. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
