# Implementation report: same-package-call-refusal

Serial-solo run (plan had one product unit); A implemented directly, no
workers. Tests were written and committed first at plan.synthesis
(`85cce1450`), shown red against the pre-change tree; product edits landed
in `210caaa02`.

## Base and head

- Base: `70541b90a287e78ab4197943eab49f2ab910e5d6` (origin/main after the
  opening rebase; prior base `43537173f`, prior head `ccb4a9ffa`, rebased
  clean). Re-fetched and confirmed current at check.fix.
- Head after check.fix F1: `5912bc7ed` (test-correction commit) on
  `210caaa02` (product) on `85cce1450` (tests).

## check.fix repair (2026-10-21)

Review F1 (B, `review-B.md`) held that the added runbook case asserting
English fragments of `blueprint-call.md` was a prose-wording test,
rejected by the check-issue rules. Repair, under the test-expectation
correction exception: `plan.md` criterion-4 row corrected to name the C8
fixed-reference checks as the executable proof and record the runbook
statement's semantic review as agent evidence (below); the wording case
was deleted in `5912bc7ed` with its `Test-Change` trailer citing F1.

- Before (failing shape): the case read `blueprint-call.md` and required
  regexes matching "same package"/"refus" fragments — a wording test that
  rejects equivalent phrasing.
- After: the case is removed; `bun test` reruns 15/15 green
  (`check manual-close: 0 .../check-manual-close-1792588647130-2181888.log`).

**Criterion-4 semantic review (agent evidence):** on `210caaa02`,
`.claude/workflow/orchestrator/blueprint-call.md` Scope paragraph states
verbatim that a callee whose package equals the caller's package "is not a
call", that it "runs as its own walk after the caller completes", and that
"the blueprint call-reference check refuses a `invokes_blueprint` target in
the caller's own package, for blueprint phases and for extension-inserted
call phases." That is the design's decision-2 wording, confirmed by reading
the file on the reviewed head; B's D4 entry confirms the same. The
executable half of criterion 4 (the refusal) is proven by the `same_package`
cases in `blueprint-call-refs.test.ts`; the checkpoint-presentation half by
C8.

- `akrogon verify` on `5912bc7ed`: `verify cheap: 0
  .../check-cheap-1792588692890-2184071.log`; receipt `verify leaf
  5912bc7ed614875de68167bcc6b5b2d32aa90f04: green`.

## Changed files and reasons

- `.claude/workspaces/website/blueprints/local-business-website.md` —
  removed `seo-fix-call` from the frontmatter phase list and phase table;
  deleted the `seo-fix-return-gate` contract row (PCC-LBW-914); re-pointed
  the fix-to-indexing handoff to `seo-audit-call → url-indexing`, renamed
  the row to `local-business-seo-audit-indexing-handoff` keeping
  PCC-LBW-915 (plan D1: ids are opaque, `contracts:verify` enforces
  failure-code uniqueness only); rewrote SEO Tail prose; replaced the
  `seo-fix-call` checkpoint item with the decision-4 `url-indexing` text.
- `.claude/workspaces/website/blueprints/national-brand-website.md` — same
  set of edits (PCC-NBW-036 deleted, PCC-NBW-037 re-pointed and renamed).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — same set,
  plus row renumbering: `6f url-indexing` → `6e` after the removed `6e`
  `seo-fix-call` row, and the two other `6f` references (deliverable table,
  checkpoint item) renumbered to match.
- `.claude/workflow/orchestrator/blueprint-call.md` — one paragraph in the
  Scope section: a callee whose package equals the caller's is not a call,
  it runs as its own walk after the caller completes, and the
  call-reference check refuses it.
- `.claude/docs/framework-overview.md` — the phase-flow diagram still
  showed `SEO Fix -> SEO Fix Return`; updated to the shorter path.
  (Diff-stale doc found during implementation.)
- `.claude/hooks/tests/blueprint-call-refs.test.ts` — `collectBlueprintCallRefErrors`
  reads `parseAllSelectablePhases` (covers extension-inserted phases),
  maps non-resolved composition results to `parse_failed`, adds the
  `same_package` reason on `target.workspace_package ===
  blueprint.workspace_package`, plus the two synthetic cases and the
  synthetic extension fixture helper (`SYNTHETIC_WORKSPACE` renamed to a
  schema-valid package slug because `extension.schema.yaml` requires
  `invokes_blueprint` to match `^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$`).
- `.claude/hooks/tests/manual-phase-close.test.ts` — C5, C6-abort and
  C6-decline now expect `url-indexing` and a null gate on landing
  (`url-indexing` is a worker phase; `armManualCheckpointGateForPhase`
  arms only `skill: manual` + `checkpoint: true`); new runbook case for the
  same-package rule; new C8 cases asserting each builder's `url-indexing`
  checkpoint item names `website/technical-seo-fix` and `dev-index-urls`
  Direct Mode.
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` —
  `EXPECTED_CHECKPOINTS` drops `seo-fix-call` for the three builders.

## Commands run

All through `akrogon run-check`; the `check <label>: <exit> <path>` lines:

- Plan-time red (pre-product, on `85cce1450` + uncommitted equivalents):
  `check call-refs: 1 .../check-call-refs-1792588169398-1706547.log`
  (production-tree test failed on the three shipped `seo-fix-call`
  same-package calls — the deliberate break);
  `check manual-close: 1 .../check-manual-close-1792588183324-1724078.log`
  (C5/C6×2, runbook case, C8×3 red);
  `check cadence: 1 .../check-cadence-1792588190357-1738376.log`;
  `check contracts-verify: 0 .../check-contracts-verify-1792588195339-1745199.log`.
- Post-product green (on `210caaa02`):
  `check call-refs: 0 .../check-call-refs-1792588303728-1829514.log`
  (13/13, both synthetic same-package cases pass, shipped tree clean);
  `check manual-close: 0 .../check-manual-close-1792588306128-1830546.log`
  (16/16);
  `check cadence: 0 .../check-cadence-1792588309535-1830966.log` (8/8);
  `check contracts-verify: 0 .../check-contracts-verify-1792588310026-1831037.log`.
- `akrogon verify` on `210caaa02`: `verify cheap: 0
  .../check-cheap-1792588407246-1845046.log`; receipt line `verify leaf
  210caaa02e37edf43d58a3b0362fbabcc4e46f94: green`.

## Done-criteria proof

| # | Proof | Result |
|---|-------|--------|
| 1 | `bun run contracts:verify` + cadence + manual-close suites on `210caaa02` | Green. No phase invokes `website/technical-seo-fix`; contract rows classify every kept phase (no `unclassified-phase`/`unknown-phase` findings); `url-indexing` follows `seo-audit-call`; decline path proven by C6-decline scenario. |
| 2 | `bun test ./.claude/hooks/tests/blueprint-call-refs.test.ts` on `210caaa02` | Green, 13/13. Synthetic same-package blueprint call and synthetic same-package extension-inserted call each flagged `same_package`; cross-package call clean; shipped tree clean. Deliberate break observed at plan time (the three shipped `seo-fix-call` rows failed `same_package`). |
| 3 | `bun test ./.claude/hooks/tests/manual-phase-close.test.ts` on `210caaa02` | Green, 16/16. C5 approval after the audit excursion, C6 abort skip, and C6 decline each land on `url-indexing` with `getCheckpointGate()` null. |
| 4 | C8 per-builder cases on `5912bc7ed` + semantic review recorded above | Green. Each builder's `url-indexing` checkpoint item names `website/technical-seo-fix` and `dev-index-urls` Direct Mode; the `blueprint-call.md` statement is confirmed as agent evidence (see check.fix repair). |

## check.fix after red merge ending (2026-10-21)

The merge attempt (id `6cc39f3d-7e08-43dc-a445-01884aae4455`, recorded in
`review-B.md`) was rejected: `akrogon verify --attempt` ran the configured
`bun run framework:verify` on head `5912bc7ed614875de68167bcc6b5b2d32aa90f04`,
base `70541b90a287e78ab4197943eab49f2ab910e5d6`, twice red — first on
`check-shape-inline-trace`'s shallow-checkout test and a
`test:meta-content-coverage` unnamed setup-hook timeout, then on
`phase-capture` and `satellite-live-replay-cases` unnamed setup-hook
timeouts. `akrogon verify --known-red` exited 1: the head and base failures
were different units, so no causal fit. Rejected run's logs:
`check-verify-1792589467575-2727693.log` (head retry) and
`check-verify-1792589815561-3099075.log` (base), per `review-B.md`.

Reproducing command and arguments: `bun run framework:verify` in the leaf
worktree on `5912bc7ed`.

- First rerun: `check repro-verify: 1 .../check-repro-verify-1792590339147-3733812.log`
  — red again, this time only the `test:meta-content-coverage` unnamed
  setup-hook timeout (8955ms). Third different failure signature in as many
  runs.
- Isolation: `check hooks-selftest: 0 .../check-hooks-selftest-1792590029778-3556105.log`
  (4493/4493, 109s), `check meta-content: 0 .../check-meta-content-1792590445123-4099686.log`
  (69/69), `check capture-files: 0 .../check-capture-files-1792590822829-303664.log`,
  `check red-files: 0 .../check-red-files-1792589916110-3546822.log`. Every
  failing unit passes alone; the failures appear only inside the parallel
  `framework:verify:core` run while host load average was ~33 (`uptime`
  observed during B's and A's red runs) and other leaf seats were active.
  No leaf-touched file or plausible cause intersects the failing units:
  the leaf diffs three hook test files' expectations and blueprint/runbook
  prose.
- Green rerun: `check repro-verify-3: 0 .../check-repro-verify-3-1792591131536-306934.log`
  — `bun run framework:verify` exit 0 on `5912bc7ed`, all stages green,
  after host load fell to ~11.
- `akrogon verify` on `5912bc7ed` after the rerun: `reuse receipt
  73b7fe6f-917c-42e7-a74f-3203fb1603cf` — the existing leaf-scope green
  receipt for this tree stands.

Judgment: the rejected run's failures are load-dependent setup-hook
timeouts unrelated to the leaf's diff (same verdict B recorded: no
plausible cause in the leaf changes). The reproducing command's green
rerun on the unchanged head returns the leaf to review. No product
repair and no proof-command correction was needed.

## Known limitations

- Consumer walks parked at `seo-fix-call` when this syncs into a consumer
  repo refuse loudly at reconcile (saved phase no longer exists) — the
  intended Off-route behavior; a consumer-repo operator re-points the walk.
- `contracts:verify` emitted unrelated pre-existing warnings about
  malformed `outputs_written` in `test-audit-backlink-portfolio` fixtures
  (warnings, exit 0).
- No `merge_checks` run (merge stage only, per plan).
