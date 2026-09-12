# Implementation brief: reconcile-log-retry

## 1. Goal

A reconciliation run that applied no mutations writes its log under a `-no-mutations` identity suffix so the range's mutation slot stays free (plan D1-D7). Mutation runs keep the write-once log; nothing is overwritten; the legacy migration ignores the suffixed identity.

## 2. Acceptance criteria

1. `logIdentity`/`findRangeCollision` distinguish a no-mutation log from a mutation log for the same range; a mutation run on a range already holding a mutation log still halts.
2. The legacy migration (`planLegacyMigration`) neither migrates nor collides on a suffixed identity, proven by a fixture.
3. `bun run test:apply-framework-update-reconcile` passes and includes an end-to-end fixture: a live workspace hard-blocks and writes a no-mutation log; the workspace is set to `awaiting_operator_resume`; the same range is re-run, repairs applied, and both logs exist with distinct names.
4. A fixture asserts a second mutation run on the same range halts and leaves the first mutation log byte-identical.

## 3. Read-first

- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts` — `reconcileLogBasename` (:322), `expectedLogPath` (:338), `logIdentity` (:359), `findRangeCollision` (:364), `planLegacyMigration` (:382), `assertNoRangeCollision` (:530), `prepareLogPreflight` (:545), `main` (:572-617).
- `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts` — provenance section (:290-340), subprocess fixture pattern (:380-437), `renameMap()`/`stateMd()`/`dormantFm` helpers (:36-58).
- `.claude/skills/admin-apply-framework-update/SKILL.md` — Step 7 log-path examples (end of file).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `TEST_SPEC_ROOT_ENV` (:5), `rootSpecDir` (:93): the env var redirects `rootSpecPath` to the temp root inside the subprocess.
- This skill folder's `ponytail.md`.
- Pattern to copy: the existing subprocess fixture at run-fixtures.ts :380-437 (mkdtempSync spec root, `TAMDOMA_TEST_SPEC_ROOT`, `git rev-parse HEAD` SHAs, `execFileSync("bun", [script, handoffPath])`).

## 4. Change list and needed interfaces

### `scripts/run-reconcile.ts`

- Add `const NO_MUTATIONS_SUFFIX = "-no-mutations";` near `reconcileLogBasename`.
- `reconcileLogBasename` and `expectedLogPath` each gain a required `noMutations: boolean` field. Basename form: `<date>-reconcile-<pre12>-<post12>[-rehearsal][-no-mutations].md` — the suffix appends after `-rehearsal` when both apply.
- `logIdentity`, `findRangeCollision`, `assertDeclaredLogPath`, `assertNoRangeCollision`, `prepareLogPreflight` are unchanged except `prepareLogPreflight` passes `noMutations: false` to `expectedLogPath` (preflight stays on the mutation identity, D3).
- `planLegacyMigration`: filter out legacy basenames whose `logIdentity(basename)` ends with `-no-mutations.md` before the reduce — they are neither moved nor listed under Unmigrated (D4).
- In `main`: after the mutation block, derive the write target:

```ts
const writePath = expectedLogPath({
  date: preflight.date,
  ...preflight.normalizedShas,
  dryRun: preflight.dryRun,
  noMutations: !preflight.dryRun && appliedMutations.length === 0,
});
```

Then `writeFileSync(writePath, renderLog(...), { flag: "wx" })`; the `EEXIST` catch passes `existingPath: writePath`; stdout prints `Log: ${writePath}`. The declared `log_path` stays the mutation-form name (D2); `appliedMutations` already counts legacy moves, so a migration-only run writes the mutation form (D5).

### `test/run-fixtures.ts`

- Update all existing `reconcileLogBasename`/`expectedLogPath` call sites with `noMutations` (`false` except where testing the suffix).
- Unit assertions (criterion 1): mutation basename vs no-mutation basename for the same range do not collide in either direction; two no-mutation basenames for the same range collide across dates; `planLegacyMigration(["<date>-reconcile-<pre12>-<post12>-no-mutations.md"], [])` yields empty `moves` and empty `blocked`.
- Subprocess fixture A (criteria 2, 3), one temp spec root:
  1. Pre-seed `<tmp>/admin/logs/admin-apply-framework-update/<date>-reconcile-<pre12>-<post12>-no-mutations.md` (legacy dir, same range, suffixed identity).
  2. Workspace `parked` with `workflow_state: phase_active` and body ref `arch-create-local-business-ia`; handoff with `pre_merge_sha`/`post_merge_sha` = `git rev-parse HEAD`, `workspaces_root: "/.spec/workspaces/"`, `skill_renames: [{old:"arch-create-local-business-ia", new:"arch-create-ia"}]`, declared `log_path` in mutation form.
  3. Run 1 → `DONE`; assert state.md still contains the old skill name (hard block never mutates); assert the `-no-mutations.md` log exists under `<tmp>/administration/logs/admin-apply-framework-update/` and the mutation-form log does not; assert the legacy suffixed file is still in the legacy dir and absent from the canonical dir.
  4. Rewrite state.md to `workflow_state: awaiting_operator_resume`; run 2 with the same handoff → `DONE`; assert state.md now contains `arch-create-ia`; assert both logs exist with distinct names.
- Subprocess fixture B (criterion 4), same temp root continuing from A: restore the stale ref in state.md, snapshot the mutation log bytes, run 3 with the same handoff → `execFileSync` throws; assert the error carries `HALT: LOG_ALREADY_EXISTS`, the mutation log is byte-identical, and state.md still contains the stale ref (halt precedes mutation).
- `rmSync(tmp, {recursive:true, force:true})` in a `finally`, matching the existing fixture.

### `SKILL.md`

- One sentence in Step 7 by the log-path examples: a live run that applied no mutations (hard block or clean) logs under the `-no-mutations` identity (`[YYYY-MM-DD]-reconcile-[pre12]-[post12]-no-mutations.md`), and a re-run of the range is expected after parking the workspace (D7).

## 5. Do-not, reasons and exceptions

- Do not change `logIdentity`, `findRangeCollision`, `assertDeclaredLogPath`, or the preflight collision scope — the mutation identity is the range's write-once slot by design (D3); widening it is scope creep.
- Do not overwrite, move aside, or delete existing logs — design exclusion; `wx` stays the only write mode.
- Do not touch liveness (`classifyLiveness`, `LIVE_WORKFLOW_STATES`) — owned by merged `liveness-two-fields`; this leaf only consumes `awaiting_operator_resume` being dormant.
- Do not assert log prose/headings in fixtures — the verbatim-assertion lesson; assert file existence, byte-identity, halt prefix, and state.md content only.
- Do not weaken or delete existing fixtures to make them pass; update them to the new contract.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: exclusions exist because the design locks the collision semantics and sibling work owns liveness; any conflict is a mismatch return, not a local fix.

## 6. Ordered steps

1. `run-fixtures.ts`: update existing call sites with `noMutations` and add the new unit assertions — run the runner now for red evidence (new assertions fail before the flag exists). (criterion 1)
2. `run-reconcile.ts` edits per section 4 — runner goes green on units. (criteria 1, 2)
3. `run-fixtures.ts`: add subprocess fixtures A and B; run to green. (criteria 2-4)
4. `SKILL.md` sentence per section 4. (brief Why)
5. Run the commands in section 7; paste results.

Advisory size: 3 files, under ~25 turns.

## 7. Commands

```bash
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/reconcile-log-retry
bun run test:apply-framework-update-reconcile
bun run skills:typecheck
: "${AKROGON_BASE:=228e92c2478fded235379c785f15a60e18e06b0d}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All four acceptance criteria hold with pasted command output; fixtures A/B are the end-to-end artifact evidence (suffixed log, mutation log, byte-identical halt).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
