# Slot B final-shape disagreements

Date: 2026-10-08. Checked the proposed 1d shape against the supplied operator answer and official provider docs. Only this return file changed. No live mutation performed.

## F1. Submission exhaustion must not trigger workspace rollover

The operator described creating the next workspace when the current one reaches 100 forms. The proposed shape additionally rolls over when submissionsQuota is exhausted. That is a different rule and does not repair existing forms: their IDs still belong to the old workspace, whose submissions need replenishment. Recording their workspaceId preserves routing, not continued acceptance or release of held leads.

Correction: roll over for confirmed form-cap exhaustion. For exhausted submission quota, halt with the operator's dashboard purchase step for the affected workspace. If the operator wants new forms moved to another workspace on submission exhaustion too, ask that separate policy question and explicitly keep the old workspace's replenishment obligation. Do not describe old forms as guaranteed working merely because their IDs stay bound.

Evidence: operator, verbatim answer in `account-binding-final-check-brief-B.md`, received 2026-10-08: “we max out the forms 100 and then we create a new workspace.” Better-than-training, [Limits and plans](https://documentation.formspark.io/troubleshooting/limits-and-plans.html), checked 2026-10-08: bundles/quota are per workspace; exhausted quota can hold submissions; purchasing another bundle releases held submissions in that workspace. [API errors](https://documentation.formspark.io/api/errors.html), checked 2026-10-08: quota_exceeded means a plan limit, not a documented unconditional instruction to create another workspace. On that error, refresh the bound workspace's plan/count and confirm the form cap before rollover.

## F2. Pending state must be reused across runs and owned across builds

The shape records a pending new workspace but does not say what another build or a resumed run does while it is pending. Repeating the “current workspace full” branch can create additional free workspaces and additional upgrade requests. Independent build-repo copies of current/pending state can also each create a successor.

Correction: one authoritative agency current/pending record, with a serialized rollover operation. A recorded pending ID is always resumed and checked before another POST. Preserve current while awaiting upgrade. Switch to that exact pending ID only after verified entitlement/readiness. If the creation response is lost, reconcile the uncertain POST before retrying; do not pick a workspace by name or create another blindly. Ordinary form-create races can refresh the count and enter the same serialized rollover path.

Evidence: better-than-training, [API overview](https://documentation.formspark.io/api/), checked 2026-10-08: repeated POST creates a second workspace/form and writes must be checked before retry. Repository `dev-build-astro/subroutines/phases/page-assembly.md:200` and `forms/formspark.md:94-99`, inspected 2026-10-08, have parallel batches and single-writer declarations, but that per-build rule does not serialize a shared agency workspace record across builds. Proposed 1d explicitly introduces shared current/pending state, so its ownership/replay rule must be recorded rather than left to implementer inference.

## F3. Pending activation must verify the named workspace's usable state

The shape checks remaining quota before form creation, but switches current after seeing only a paid plan. That permits an activation that immediately fails its own subsequent quota precondition.

Correction: activation checks the exact pending ID is visible, upgraded and meets the selected quota/cap preconditions. Record unresolved upgrade/quota state as pending, not current. Confirm actual API behavior under the real identity in the proof rather than treating the plan label alone as complete readiness.

Evidence: better-than-training, [Limits and plans](https://documentation.formspark.io/troubleshooting/limits-and-plans.html), checked 2026-10-08: additional workspaces start with zero submissions, and entitlement/quota are workspace-specific. [OpenAPI](https://api.formspark.io/public/v1/openapi.json), inspected 2026-10-08 in the independent account-binding pass: workspace response exposes plan and submissionsQuota as separate fields. The proposed contract itself requires remaining quota before creation.

## F4. Workspace proof is incomplete until deletion is verified

“Leaves a disposable workspace the operator deletes” needs an explicit pending cleanup record and authenticated absence check. A promised later deletion is not completed cleanup evidence.

Correction: name the admin owner before fixture creation, record the fixture ID, have the owner delete it in the dashboard, then paginate authenticated workspace listing and verify that exact ID is absent using the same proven visibility. Hold proof/handoff while cleanup is pending or failed. No disposable purchase is necessary to test workspace creation itself.

Evidence: better-than-training, [Additional workspaces](https://documentation.formspark.io/dashboard/additional-workspaces.html), checked 2026-10-08: deletion is an admin dashboard action with irreversible removal. Chart-issues Take, read earlier in this chart session, requires declared cleanup and authenticated absence read-back for disposable proof targets, and treats leftover fixtures as blockers.
