# Slot B account-binding disagreements

Date: 2026-10-08. Read only `account-binding-merged.md` for this exchange. Evidence below was inspected during B's independent account-binding pass on 2026-10-08. No new provider calls or other repository edits.

## F1. O2 does not remove all per-client dashboard steps

“One purchase, no per-client dashboard step” conflicts with the taken protection decision. A shared paid workspace may remove a separate workspace upgrade for each client, but protected forms still need the dashboard secret paste, using that client's Botpoison pair.

Correction: “No separate workspace purchase per client; the already chosen per-form protection paste still applies.” Do not present shared billing as complete dashboard-free setup.

Evidence: operator, `issues/chart/formspark-api/forks/spam-protection.md`, Taken 2026-10-08: one Botpoison pair per client, mandatory per-form paste followed by PATCH/read-back. Better-than-training, [API reference](https://documentation.formspark.io/api/reference.html), checked 2026-10-08: protection selection requires a secret already stored on the form through the dashboard.

## F2. Purchase wording needs initial-versus-lifetime limits

“Buys the upgrade once per client” and O2's “one purchase” can imply that no future spending is needed. The quoted amount covers an initial submission bundle. Shared quota and separate client quotas can both need replenishment after use. An already approved upgraded client workspace also needs no new initial purchase.

Correction: describe the initial upgrade when needed, its observed advertised price, and separately state that additional submission bundles may be needed. Reuse an approved existing upgraded workspace rather than mandate another purchase/workspace for each new build.

Evidence: better-than-training, [Pricing](https://formspark.io/pricing/) and [Limits and plans](https://documentation.formspark.io/troubleshooting/limits-and-plans.html), checked 2026-10-08: bundles belong to individual workspaces, do not expire, and are purchased again when spent. The advertised promotion is not a guaranteed checkout amount. B's recommendation explicitly reuses the client's approved workspace for subsequent new builds/offers.

## F3. Client-owned token overhead is per identity/client, not per build

“Adds client onboarding and rotation per build” overstates B's rejection. A client-owned account/token can serve multiple builds and offers, just as the agency token can. Rotation follows the chosen credential lifecycle, not each build invocation.

Correction: “Adds client-specific account/token onboarding and rotation ownership.” Keep it as a distinct ownership option when client-controlled billing/access is required, rather than implying repeated token creation on every build.

Evidence: better-than-training, [API tokens](https://documentation.formspark.io/api/api-tokens.html), checked 2026-10-08: tokens belong to an account, reach its member workspaces and have expiry/rotation behavior independent of build count. `integrations/docs/integration-contract.md:18-35` supports reusable credential profiles.

## F4. O3 is narrower than B's proposed existing-workspace option

O3 says the operator must create/upgrade a workspace, costing one more manual step per client. B also proposed selecting an already existing upgraded workspace ID. That requires confirmation/binding, not mandatory creation or another upgrade.

Correction: “Operator selects an existing approved upgraded workspace ID, or creates/upgrades one if needed; agent does not create workspaces.” Its cost is manual workspace bootstrap only when a suitable approved workspace is missing.

Evidence: better-than-training, [API overview](https://documentation.formspark.io/api/) and [API reference](https://documentation.formspark.io/api/reference.html), checked 2026-10-08: discovery and form operations can target existing workspace IDs. Operator ownership selection remains required. B's independent notes treated automated workspace creation as a choice to settle explicitly.

## F5. O1 needs the dashboard cleanup consequence carried forward

Workspace creation is a new real API operation in O1. The merged rules carry the pending purchase but omit the human-only cleanup needed for a disposable create/rename proof. A workspace cannot be deleted through the published API. Do not let the leaf discover this after creating a proof resource.

Correction: carry a required charting proof of selected workspace operations with a named admin dashboard deletion owner and authenticated listing read-back after cleanup. If a real client workspace is retained instead, agree its owner/purpose/retention before creation. Do not purchase a disposable bundle solely to test workspace creation/rename.

Evidence: better-than-training, [API tokens](https://documentation.formspark.io/api/api-tokens.html), [Additional workspaces](https://documentation.formspark.io/dashboard/additional-workspaces.html), and [OpenAPI](https://api.formspark.io/public/v1/openapi.json), checked 2026-10-08: workspace deletion remains an admin dashboard action and no DELETE workspace endpoint is published. Chart-issues Take requires real operation proof and declared cleanup for disposable resources.
