# Brief 1 report: delete workspaceIsWebsite from deploy-core.ts (plan D1)

Commit: 76ed93915b2803b24004715e60733ba8f6b154ab — "Remove workspace gate from form-delivery checks (plan D1)" — deploy-core.ts only, 1 file changed, 3 insertions, 6 deletions.

## What changed

- Deleted the workspaceIsWebsite const (~lines 448-449).
- runReviewDeploy (~2713): gate is now `if (!dryRun && (config.worker.runtime ?? "static") === "static")`, still after the config read and before remote resolution.
- runBringUp (~3239): gate is now `if (!dryRun)`, still after the emdash early return and before the wrangler assertion.
- runGoLive (~4001): gate is now `if (runtime === "static")`, still after the `!confirmed || dryRun` early return, after the DNS preview read, before kit assertions and review-off.
- runFormDeliveryGate and FORM_DELIVERY_* codes untouched. No reordering, no other files, no test edits.

## Evidence

check gate: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-delivery-other-deploys/landing-form-gate/implementation/check-gate-1794604807396-719398.log
  `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery gate"` — 25 pass, 0 fail (landing halts green, dry/unconfirmed/emdash skips green).

check c3-code: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/form-delivery-other-deploys/landing-form-gate/implementation/check-c3-code-1794604802468-719401.log
  grep found no "workspace" in scripts/deploy-core.ts.

Changed files and reasons: .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts — removed the workspaceIsWebsite operand and helper so every non-dry-run static deploy runs the form-delivery gate, per brief change list.
Tests run: akrogon run-check --name gate -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery gate" (25 pass, 0 fail); akrogon run-check --name c3-code -- sh -c 'if grep -n "workspace" ./.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts; then exit 1; fi' (exit 0).
Known limitations: none known.
Unverified criteria: none.
