# Account binding

## Question
Q1. For each new client build, which Formspark account, token and workspace does the agent use, and how is it chosen and recorded so leads never land in another client's workspace?

### Carries
- spam-protection Taken (1a): one Botpoison key pair per client; per-form dashboard paste, then PATCH + read-back.
- coverage Taken (1a): new blueprint builds only; read-only check of every workspace the token sees, flag free plan.
- Provider facts (operator-named docs): token is account-owned, reaches every member workspace; forms need a paid ("upgraded") workspace; free 10 forms, paid 100; workspace create/rename via API, billing/team/workspace deletion/token management dashboard-only.
- Existing mechanism: integrations runner profiles (integrations/docs/integration-contract.md).

## Findings
See slots/account-binding-B.md, -merged.md, -rebuttal-B.md, -final-check-B.md. Pricing 2026-10-08: upgrade $25 promo / $50 listed one-time per workspace, 50,000 submissions, 100 forms; new workspaces start free with 0 submissions; moving forms between workspaces needs Formspark support; workspace deletion dashboard-only.

## Taken
Operator 2026-10-08: "1a - we already have this. Why is that a concern via the API? We have it all in one workspace now. And then we max out the forms 100 and then we create a new workspace. Is that a problem?" After clarification (1a per-client vs 1d shared with rollover): "1d"
Binding shape, with B final-check corrections (A,B):
- One shared paid agency workspace, used until it holds 100 forms. One authoritative agency record names `current` and optional `pending` workspace IDs; never chosen by name or list order.
- Before form creation: paginated form count and plan/submissionsQuota of `current`. Rollover only on confirmed form-cap (100, or quota_exceeded confirmed by recount as the form cap). Exhausted submission quota halts with the dashboard bundle-purchase step for that workspace; no rollover for it.
- Rollover is serialized: a recorded `pending` ID is always resumed before any POST /workspaces; an uncertain POST is reconciled before retry. New workspace recorded as `pending`, operator prints-and-halts upgrade step; `current` switches only after the exact pending ID reads back paid with usable quota.
- Each created form's workspaceId is read back and must equal `current`; stored with the form.
- No auto-switch on 404, scope or token errors; halt with code, workspace ID and repair step.
- Token: integrations profile env FORMSPARK_TOKEN, scopes workspaces:read, workspaces:write, forms:read, forms:write; expiry Never; operator owns rotation; never in generated sites. Holder location: open (provenance/mechanism fork).
- Workspace-create proof: admin owner (operator) named before creation, fixture ID recorded, operator deletes in dashboard, authenticated paginated listing confirms absence; handoff held until then.
Foreclosed: per-client workspace (1a), operator-made workspaces only (1c).

## Reshaped by provenance
2026-10-08: provenance 1a replaces the agency record and agent rollover. The operator sets FORMSPARK_WORKSPACE_ID per client. On the 100-form cap or exhausted submissions the agent halts and prints the step: create and upgrade a workspace in the dashboard, paste its ID. Doctor still verifies the workspace reads back paid with usable quota before any write, and each created form's workspaceId is read back. The workspace-create proof and workspaces:write need drop out unless a later fork needs them.

## Amendment 2026-10-10 (systems review)
Operator: "3a". The cap halt applies only when the build needs new forms. Room is checked against the count of missing keys before any POST, so a full workspace with zero missing keys keeps building and 99 forms + 2 missing halts before creating either. The provider's cap response is still handled.
