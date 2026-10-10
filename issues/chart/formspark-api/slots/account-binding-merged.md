# Account binding merged notes (A,B)

Options
- O1 one agency account; agent creates one Formspark workspace per client by API and records its ID; operator buys the upgrade once per client in the dashboard (pending prerequisite); later builds for that client reuse the ID. (A,B) Reason: keeps each client's forms, quota and access separate, avoids the shared 100-form cap, keeps handover possible (moving forms between workspaces needs Formspark support). Cost: one dashboard purchase per client; observed price $25 promo / $50 listed, one-time, 50,000 submissions, 100 forms, 2026-10-08.
- O2 one paid agency workspace for all clients. (A,B) Reason: one purchase, no per-client dashboard step. Cost: all clients share 100 forms and 50,000 submissions; client handover needs Formspark support; one workspace holds every client's leads.
- O3 operator creates/upgrades the workspace and hands the ID; agent never creates workspaces (no workspaces:write). (B) Cost: one more manual step per client than O1.
- Client-owned tokens rejected by default (B): adds client onboarding and rotation per build.

Binding rules both slots hold
- Token: framework repo private .env, env FORMSPARK_TOKEN via integrations profile; never in generated sites. Scopes workspaces:read, forms:read, forms:write (+ workspaces:write only for O1). Expiry Never with named rotation owner (operator). (A,B)
- Never pick a workspace by first/lowest/name; no auto-switch on free-plan/404/scope errors; created form's workspaceId read back must equal the binding. (A,B)
- /me does not identify the account; owner attestation records it. (B)
- New workspaces start with 0 submissions and the free plan, so form API calls fail until upgraded. (A,B)
- Where the client→workspace ID is stored: provenance fork. (B)

Differ: none on the pick. B adds O3.
