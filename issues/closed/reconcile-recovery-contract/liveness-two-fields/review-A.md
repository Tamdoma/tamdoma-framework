# Review A: liveness-two-fields

Base: e83d6a7a3b5254ae4724f999edb124c6690ee545
Reviewed head: 228e92c24 fix(apply-framework-update): two-field liveness rule in classifyLiveness
Diff: 3 files — `run-reconcile.ts`, `run-fixtures.ts`, `SKILL.md` (+155/−65). No AREA.md files in diff.

## Verification evidence

- `bun run test:apply-framework-update-reconcile` — 73 assertions passed (rerun by reviewer).
- `bun run skills:typecheck` — clean (rerun by reviewer).
- `bun run hooks:parity` — 35 pass, 0 fail (rerun by reviewer).
- `bun run contracts:verify` — `contracts: ok`; warnings are pre-existing `test-audit-backlink-portfolio` subroutine output-shape warnings, unrelated to this diff.
- Grep: no remaining `hasPendingHandoffs`, `rootSelected`, `pendingHandoffs`, `HARD_BLOCK_INSTRUCTION`, or `Liveness` alias references under `.claude/`; `root_workspace` survives only as the optional `ReconcileHandoff.inputs` field (:291) and the fixture's ignored input (:408) — both per plan D4.
- Grep SKILL.md: no stale liveness wording; :123 lists only `workflow_state`/`active_agent` as liveness markers; Severity bullet (:170) states the two-field rule and cites `classifyLiveness`.
- No external callers of `classifyLiveness`/`WorkspaceInput`/`reconcileWorkspace` outside the two edited files.

## Criteria check

1. `LIVE_WORKFLOW_STATES = {phase_active, phase_review, blocked}`; `classifyLiveness(state)` reads only `active_agent`/`workflow_state`; dead probes removed with no callers. Holds.
2. Runner passes; subprocess fixture builds a temp spec root under `TAMDOMA_TEST_SPEC_ROOT` with `awaiting_operator_resume` + `handoffs/next.json` + root sentinel `workspace: parked`, runs the real script via `execFileSync`, asserts DONE, repaired state.md, preserved frontmatter, and log file. Holds — real CLI path, no mocks of the unit under test.
3. Fixtures assert `blocked_by` and instruction text for `workflow_state = phase_active` and `active_agent = arch-create-ia`. Holds.
4. SKILL.md and `hardBlockInstruction` describe the two-field rule and point to `classifyLiveness`. Holds.

## Findings

None. Implementation matches plan D1–D6 exactly, including `active_agent` precedence, the discriminated-union narrowing in `reconcileWorkspace`, and the renderLog `blocked by <field>=<value>` line.

## Merge evidence (slot A)

- Rebase onto `origin/main` (`e83d6a7a3`): already up to date, no conflicts. `AKROGON_BASE` unchanged.
- `bun run hooks:parity` — 35 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run test` (parity + contracts) — green.
- `bun run test_changed` (parity + contracts with `AKROGON_BASE`) — green.
- `bun run hooks:selftest` — 1454 pass, 0 fail across 106 files.

## Verdict

ready
