# Brief: preflight-inputs

## What
- The analytics preflight (`arch-create-analytics-config` route `preflight`, `subroutines/api/check-credentials.md`) takes the operator's apply-or-decline election as a handoff input for that run. It never asks, never reads a stored election and never elects apply because credentials exist.
  - Decline records `decision: declined` in `analytics-apply-branch.json`, makes no Google call even when credentials exist, and never halts on missing credentials.
  - Apply with missing OAuth variables or missing IDs stops with `MISSING_CREDENTIALS` naming them, before any change.
  - A missing or invalid election stops the run named. A change of mind is a new election and a new preflight.
- The website blueprints that run analytics apply (`local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md` under `.claude/workspaces/website/blueprints/`) have the orchestrator ask apply or decline before each preflight dispatch and pass the answer in that handoff. Their analytics preconditions and purpose lines stop naming `analytics_apply.decision`, and the national purpose line stops saying preflight resolves IDs.
- Every blueprint whose later phase reads `/.spec/shared/business/integrations/google-analytics.yaml` asks at info-gathering whether the client already has a GTM container and a GA4 property. When the client lacks any of them, the step tells the operator to create only the missing ones in the client's Google account, keeping the existing IDs: a web GTM container left unpublished, a GA4 property, and a web stream for the intended production domain. The step then writes the GTM container ID, GA4 measurement ID and GA4 property ID to that file during info-gathering, before the build. (A,B)
- Automatic Google resource creation is retired. Greenfield `target_mode`, the parent-account inputs and the greenfield branch of `subroutines/api/resolve-target.md` go away. Preflight and apply work only on existing resources, and resolve-target's fully-configured guard stays.
- The business file loses `analytics_apply.decision` and the parent-account fields, in `check-credentials.md`'s config format block and in every other reader and doc that names them.
- The branch artifact keeps its gate vocabulary (`apply-elected`, `declined`, and `offer-import` written by the landing route), so `verify-analytics-apply.js` and the landing offer-import route keep working.

## Why
#179: preflight read the election and IDs from a business file that only info-gathering may write, while nothing in info-gathering asked for them. The forked skill then called `AskUserQuestion`, which a forked skill cannot use, and halted. The orchestrator was blocked from writing the file in that phase, so the operator wrote it by hand. Credentials alone also elected apply with no question, so a stored or implied yes could change a client's Google account without the operator seeing it. Greenfield creation made IDs only after the build that needs them and saved them nowhere the build reads.

## Done-criteria
1. A real preflight session dispatched with the decline election writes `analytics-apply-branch.json` with `decision: declined`, shows no Google API call in its transcript and asks no question. This holds with the three `GOOGLE_OAUTH_*` variables set to placeholder values in the session environment and a business file that still carries `analytics_apply.decision: apply`. (A,B)
2. A real preflight session dispatched with the apply election and no `GOOGLE_OAUTH_*` variables stops with `MISSING_CREDENTIALS` naming the missing variable names, shows no Google API call in its transcript and writes no business file. (A,B)
3. A preflight handoff with no election, or an election other than apply or decline, is refused with a named error before any step runs.
4. Each of the three website blueprints asks the election before its preflight dispatch and passes it in the preflight handoff. The real handoff validator accepts each blueprint's preflight handoff with the election and refuses it without the election.
5. Each blueprint that reads `google-analytics.yaml` writes it during a phase the business write gate (`.claude/hooks/validation/business-write-gate.ts`) allows, with the three IDs, and its info-gathering step carries the create-if-missing instruction with the container left unpublished.
6. No skill procedure, blueprint or kit doc in the repository reads or documents `analytics_apply.decision`, `target_mode` or a parent-account field, and `resolve-target.md` has no creation branch. A test may name them only to prove they have no effect. (A,B)
7. `verify-analytics-apply.js --self-test` and the landing offer-import gate fixtures pass with the artifact vocabulary unchanged.
