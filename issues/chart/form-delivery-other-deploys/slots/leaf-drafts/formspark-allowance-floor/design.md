# Design: formspark-allowance-floor

## Binding decisions, verbatim

From issues/chart/form-delivery-other-deploys/forks/allowance-watch.md, Taken (A's picks under full autopilot, 2026-11-13, not operator words):

- Q1: 1a. The existing reads (`doctor` workspace step, `provision-run.ts` workspace check) cover every workspace the token sees (`client.listAll('/workspaces')`, plus `GET /forms?workspaceId=` per workspace for the count) and report per workspace plan, remaining `submissionsQuota` and form count, warning below 5,000 remaining or at 90 forms or more; doctor stays credential-tolerant. Reason: signpost 1a/3a (no new part; closes the one-workspace blind spot), 7a. Rejected 1b: a host, token location and alert path are operator decisions (where a token may run); 1c leaves nothing in code. The schedule and its reader stay on signposts N9, pending for the operator.
- Q2: 2a. Warn only above zero; the existing zero-quota and form-cap halts stay. Reason: signpost 4a (a new block is the operator's).
- Limits recorded: `submissionsQuota` read as remaining from one sample (P2); 100-form cap from docs only.
- Standing dissent: B and D (a warning no one reads is not a watch), answered by keeping the schedule and reader on N9.

Correction 1, 2026-11-13. Binding; refines Q1 and Q2:

- Free workspaces (B R4, D W1): forms are listed and the floor and ceiling applied only on workspaces whose `plan` is not `FREE` (the API refuses `/forms` on free workspaces); a free workspace is reported with plan and balance and form count `null`, reason `plan FREE`. The configured workspace keeps today's `workspace-free` problem.
- Warning channel (C6, C7, D W2): doctor and provision results each gain a `warnings` list that never changes `ok`, `status` or `problems`; the dispatching skill prints it.
- Reach (C7, D W3): doctor reports every non-FREE workspace the token sees; provision warns for its own configured workspace only, adding no extra API calls.
- Hard stops (B R5): the existing zero-quota and form-cap halts stay scoped to provision's target workspace and request, unchanged.

A's pick at leaf drafting, 2026-11-13, under full autopilot, not operator words. The warning channel is the `info` list (`Problem[]`) that provision's result already returns and that already never changes `ok` or `status`. Doctor gains a list with the same name and shape. This replaces "a `warnings` list" in Correction 1 with an existing channel, and the behavior is unchanged: a non-blocking list that never touches `ok`, `status` or `problems` and is printed. Reason: signpost 3a, no second non-blocking list beside `info`. Rejected: a new `warnings` key next to `info` on provision. A free workspace's "reason `plan FREE`" is the existing `free: true` flag on doctor's workspace entries.

Carried from the session signposts (issues/chart/form-delivery/forks/signposts.md, operator 2026-11-12): 1a, 3a, 4a, 7a, and N9 (operator-owned schedule and reader, pending). SECURITY (operator, whole door session): never read `.env` files or Formspark token values. The leaf needs no real token: every criterion is proven on recorded or hand-written replies.

Excluded here, owned elsewhere: scheduling the read and naming who reads it (signposts N9, operator), and the deploy form checks (landing-form-gate, join-form-gate).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: the outside stage is the Formspark API. The leaf's tests replay reply shapes from the recorded real calls P1 to P3 (issues/chart/formspark-api/proofs.md), through the existing `globalThis.fetch` mock pattern in `integrations/tests/formspark-doctor.test.ts` and `formspark-provision.test.ts`. Threshold edges (4,999 and 5,000 remaining; 89, 90, 100 and 101 forms; a FREE workspace; a failing forms read) are hand-written inputs. A forms-call counter in the mock proves "no forms call on FREE" and "no extra call in provision". No fresh outside call: no model-facing or provider-contract input changes. No machinery.

## Leaf architecture

Owned surfaces:

- `integrations/formspark/provision-run.ts`: export `QUOTA_FLOOR = 5000` and `FORM_CEILING = 90` beside `FORM_LIMIT`, so this file holds the only definition. In `runProvision`:
  - After `workspaceProblems`, read the configured workspace's entry from the `workspaces` list already fetched. When its plan is not `FREE` and `0 < submissionsQuota < QUOTA_FLOOR`, push `info` `{ type: 'workspace-low-quota', detail }`.
  - In the existing `missingForms.length > 0` branch, after the `form-cap` check: when `FORM_CEILING <= formCount + missingForms.length <= FORM_LIMIT`, push `info` `{ type: 'workspace-near-form-cap', detail }`.
  - Each detail names the workspace id, the number, the limit and the dashboard step (buy a bundle, or create and upgrade a new workspace).
- `integrations/formspark/commands/doctor.ts`: import `QUOTA_FLOOR` and `FORM_CEILING`. Once the workspaces step has parsed the list, form counts are read only for non-FREE workspaces: `listAll('/forms?workspaceId=<id>')` for each one. These reads run whether or not `FORMSPARK_WORKSPACE_ID` is set, so a token-only doctor run is a usable read (A,D). The configured workspace's count is read once and reused by today's `workspace` step, never fetched twice. A FREE configured workspace gets no forms read: `workspace.formCount` is `null`, and the `workspace-free` problem and failed step stay as today (A,C,D). A forms read that throws:
  - for the configured workspace, stays today's `forms-check-failed` problem;
  - for any other workspace, it becomes `info` `{ type: 'workspace-forms-unread', detail: <workspace id + describeError> }` with `formCount: null`.
  - Each `result.workspaces` entry becomes `{ id, plan, submissionsQuota, free, formCount: number | null }`. The `info` entries are added per non-FREE workspace with `0 < submissionsQuota < QUOTA_FLOOR` or `formCount >= FORM_CEILING`. A balance at or below zero gets no note, and the configured workspace keeps its `workspace-no-quota` problem (A,B). `result.info` is always present, an empty array when nothing applies. `ok = steps.every(ok)` and `status` keep reading only `steps`.
  - Credential tolerance: with no token or a failed workspaces read, no forms read runs and `info` stays empty, as today's skipped steps.
- `integrations/tests/formspark-doctor.test.ts`, `formspark-provision.test.ts`: criterion tests, extending the existing mock routes with per-workspace `/forms` replies.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`: the `ok: true` branch of Step 3 adds one line saying to print each `info` entry (type and detail) in the task output and the execution log. The `ok: false` halt block is unchanged.
- `integrations/formspark/README.md`: the doctor line says it reports every workspace's plan, balance and form count, with `info` notes at 1 to 4,999 left or at 90 forms. Notes change neither `ok` nor the exit code, so a reader must read `info` (A,D).

State the change alters, and its consumers:

- Doctor makes one more `GET /forms` call per extra non-FREE workspace. Its consumers are the operator and, later, whatever runs it on the N9 schedule. P3 proves the call shape on the agency workspace. The existing doctor test mock (`stubApi`) already answers `/forms` per `workspaceId` (`ApiStub.forms`) and already lists a FREE workspace (`ws-free`). The test work is new per-workspace fixtures, plus updating the exact `result.workspaces` expectations that now carry `formCount` (A,B,C).
- Provision's `info` already reaches forms-provision's parsed result (`formspark_result` output `info`). Adding entries changes no consumer that branches on `ok`.
- `submissionsQuota` is read as the remaining balance. That reading comes from one recorded sample (P2: BUNDLE_50000 showing 49764). If Formspark meant the total, the floor would never fire. That limit is recorded, not guarded.

Not changed: `workspaceProblems`, the `form-cap` and `workspace-no-quota` problems, `REQUIRED_SCOPES`, the receipt, `update-run.ts`, any deploy code.
