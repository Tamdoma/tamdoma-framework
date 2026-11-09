# Intake: suite-test-isolation

## Scope

Satellite blueprint tests that pass alone but fail or error inside one shared `bun test` run over four test directories: polluted cross-file blueprint state (#577) and a schema path resolved against a test-changed CWD (#578). Grouped because both come from the same suite command and #578 is the 3 between-test errors in #577's run.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#577
- GitHub: Tamdoma/tamdoma-framework#578
- Operator: door pane t3k 2026-11-08 (mid-pass message during photo-sourcing-lane)

## Source: Tamdoma/tamdoma-framework#577

# v2 blueprint phase tests fail only inside the full satellite suite: validatePhaseSequence resolves against polluted cross-file blueprint state

Source: Tamdoma/tamdoma-framework#577
URL: https://github.com/Tamdoma/tamdoma-framework/issues/577

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On base 03d6c3fa786c6e6f1c74d55c8e237c420a9f913a (fresh detached worktree, `bun install --frozen-lockfile --backend=copyfile`), the command below fails 7 blueprint tests; each named file passes when run alone.

```
bun test ./.claude/skills/arch-discover-providers/test/ ./.claude/skills/write-satellite-content/test/ ./.claude/skills/arch-plan-satellite-network/test/ ./.claude/workspaces/seo/satellite-network/test/
```

Failures, all `expect(...).toBe(true)` on `sequence.allowed` / phase-resolution booleans, e.g. `entry.code === 0` then `validatePhaseSequence({skillName:'arch-plan-satellite-network',phaseName:'foundation-init'}).allowed` returns `false`:

- v2-bindings: "every drafted v2 handoff names only v2bind-a-2026-q1" and v2bind-b-2026-q2
- phase-close-order: "content-verify operator dispositions" ×2 (halted bound run refuses close; floor item on an accepted page refuses close)
- v2-close-order at 10 sites and at 11 sites: "manifest, completion and gate closes land on network-human-gate"
- v2-resume: "the retired v1 phase id does not resolve through resolveCanonicalPhaseTarget" — `target.reason` is not `unknown-phase`, i.e. the retired id resolves against the manifest in a shared run.

Reproduced identically on branch head 583822dee4 (rebased onto that base): 10 fails + 3 errors, 1266 pass vs base 10 fails + 3 errors, 1261 pass. Standalone reruns of each failing file: all pass.

## Location

`.claude/workspaces/seo/satellite-network/test/{v2-bindings,phase-close-order,v2-close-order,v2-resume}.test.ts` under a shared `bun test` invocation over the four directories above.

## Reproduction

Run the four-directory `bun test` command above on a clean worktree at 03d6c3fa786c6e6f1c74d55c8e237c420a9f913a; failure count 10 (7 of them these blueprint assertions). Every run of the full suite reproduces.

## Expected behavior

Phase-sequence validation and blueprint resolution give the same answer inside the suite as standalone.

## Urgency

Blocks full-suite verification for any leaf touching these test directories; suite-level confidence signal absent. Workaround: per-directory runs (each green). Filed from leaf issues/open/replan-link-drift/replan-fit-selection (slot A implement).

## Suspected cause

Cross-file shared state: `bun` shares module state across test files in one invocation; these tests bind `network_id`s and enter the `satellite-network-v2` blueprint, mutating `.spec` blueprint state that later files' `validatePhaseSequence`/`resolveCanonicalPhaseTarget`/`boundNetworkId` calls observe. v2-resume.test.ts's own afterEach comment documents that module state and spec-root restore are shared across files ("the restore hands the preload's spec root back instead of deleting the var"), i.e. the suite has a known cross-file spec-root surface. Whose view: agent. Files read: `.claude/workspaces/seo/satellite-network/test/v2-resume.test.ts` (failing test, afterEach comment), `.claude/hooks/infrastructure/operator-invariants.ts` (adjacent ENOENT surface, filed separately). Not inspected: which earlier file's writes corrupt the state; the exact mutated key. Related reports: none found (searched "v2-resume", "phase sequence blueprint test", open+closed).

## Source: Tamdoma/tamdoma-framework#578

# operator-invariants loadSchema resolves '.claude/schemas' against test CWD — unhandled between-tests ENOENT whenever a pool-parity fixture chdirs

Source: Tamdoma/tamdoma-framework#578
URL: https://github.com/Tamdoma/tamdoma-framework/issues/578

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Running the suite `bun test ./.claude/skills/arch-discover-providers/test/ ./.claude/skills/write-satellite-content/test/ ./.claude/skills/arch-plan-satellite-network/test/ ./.claude/workspaces/seo/satellite-network/test/` on base 03d6c3fa786c6e6f1c74d55c8e237c420a9f913a prints three "# Unhandled error between tests" blocks, one each before batch-admission.test.ts, writer-handoff-no-layout-key.test.ts and rework-content-review.test.ts. Each is:

```
ENOENT: no such file or directory, open '/var/tmp/akr-1000/.../pool-parity-<id>/.claude/schemas/operator-invariant.schema.yaml'
  at loadSchema (.claude/hooks/infrastructure/operator-invariants.ts:61)
  at .../enforcement/rules/handoff-schema.ts:33
```

`schemaPath()` returns the relative literal `'.claude/schemas/operator-invariant.schema.yaml'`; `loadSchema` runs at module load of `handoff-schema.ts`, so whichever earlier test file last chdir'd (the pool-parity temp root) decides where the schema is read from. The same pattern means any test chdir makes every relative-path load in shared modules race with suite order.

## Location

`.claude/hooks/infrastructure/operator-invariants.ts:56-62` (`schemaPath`/`loadSchema`), surfaced inside `bun test` over the directories above.

## Reproduction

Run the four-directory `bun test` command above; three identical ENOENT blocks appear "between tests". Reproduces identically at base 03d6c3fa and branch head 583822dee4.

## Expected behavior

Repo-anchored modules resolve their schema against the repo root, not process CWD.

## Urgency

Three unhandled errors every full-suite run; does not fail a test today but each crash kills whatever assertion was mid-flight in the interrupted file. Workaround: none in-suite. Filed from leaf issues/open/replan-link-drift/replan-fit-selection (slot A implement).

## Suspected cause

`loadSchema()` runs eagerly at module evaluation (`const validateDeclaration = new Ajv2020(...).compile(loadSchema())` at operator-invariants.ts:76) and `schemaPath()` is CWD-relative; `pool-parity.test.ts` fixtures chdir into `/var/tmp/akr-1000/.../pool-parity-<id>` project roots, so module load order + shared CWD produce the ENOENT. Whose view: agent. Files read: `.claude/hooks/infrastructure/operator-invariants.ts` (lines 50-80). Not inspected: which pool-parity test leaves CWD mutated, whether a repo-root anchor helper exists in hooks. Related reports: none found (searched "operator-invariant schema ENOENT", open+closed).

## Source: operator door pane t3k 2026-11-08

There's a new flaky test issue inside, put it into your pipeline as well. Autopilot mode.

## Agent findings

None yet; map pending by fresh A.
