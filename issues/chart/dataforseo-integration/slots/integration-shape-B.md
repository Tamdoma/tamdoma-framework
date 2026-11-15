# Integration shape: slot B

## 1. Login and password

**Pick and cost.** Put `DATAFORSEO_PASSWORD` in `credentials.api_key_env` and `DATAFORSEO_LOGIN` in `settings.login_env`. The login is an account identifier, not the API secret. Resolve the login in the command and make doctor report either missing name. This costs one command-local lookup.

**Rejected.** Putting both under credentials treats the account email as a secret when the contract assigns operational users to settings. Making login the profile credential and password an extra credential weakens the runner's enforcement of the actual secret. Combining both into one new env value changes the operator's existing setup.

**Evidence.** Operator, 2026-11-14: the existing names are in `issues/chart/dataforseo-integration/forks/signposts.md:36`. Primary code and contract, accessed 2026-11-14: `integrations/docs/integration-contract.md:30`, `:35`; `integrations/seo-spider/config.yaml:18` show a user env setting. [DataForSEO authentication](https://docs.dataforseo.com/v3/auth/) specifies Basic authentication.

**Pitfalls and removal.** Doctor bypasses the runner's mandatory credential check. Explicitly check both names there. Never log the authorization header or either value. Verify missing login and missing password independently.

**Question.** Is the account email considered secret under the operator's security policy? If so, declare it as an extra credential instead.

## 2. Commands

**Pick and cost.** Provide doctor, organic SERP, live content parsing, business info, and locations as thin endpoint commands. Save the full response and a small manifest. Let calling skills plan and interpret jobs. Doctor can use the free user-data endpoint. This costs more invocations and leaves orchestration to consumers, but avoids coupling the reusable integration to a particular skill.

**Rejected.** A command that scrapes every planned page would embed IA and wireframing policy in the integration. Instant Pages alone is an optimization report, not the documented structured content parsing endpoint. Do not add endpoints before consumers need them.

**Evidence.** Operator, 2026-11-14, requires framework patterns: `issues/chart/dataforseo-integration/forks/integration-shape.md:27`. Primary repository, accessed 2026-11-14: `integrations/docs/add-integration.md:10` mandates doctor; `integrations/seo-spider/shared.ts:696` and `:715` show a manifest. Primary docs, accessed 2026-11-14: [live content parsing](https://docs.dataforseo.com/v3/on_page/content_parsing/live/) returns structured headings and text; [Instant Pages](https://docs.dataforseo.com/v3/on_page/instant_pages/) reports optimization. [Business info](https://docs.dataforseo.com/v3/business_data-google-my_business_info-live/) accepts `place_id:` in `keyword`.

**Pitfalls and removal.** HTTP success can contain task errors or unusable page data. Check response and task status, retain the response, and make the consumer stop on unusable evidence. Live parsing is documented but real target coverage is not proven. Record a bounded paid leaf proof before relying on it. Do not invent place IDs.

**Question.** Which request parameters and exact raw evidence must downstream readers retain to reproduce each result, including location, language, depth and fetch time?

## 3. Output location

**Pick and cost.** Use runner artifact scoping under `.temp/integrations/dataforseo/<run>/` and return the paths. Consumers copy selected raw responses and manifests into their own evidence or recording locations when persistence is required. This costs a copy, but keeps the integration aligned with the runner and makes the promotion explicit.

**Rejected.** A general `--out` as the primary destination bypasses the existing artifact convention and lets integration commands write arbitrary client paths. Temporary storage alone is insufficient for replay or committed recordings, so explicit consumer promotion is necessary.

**Evidence.** Primary repository, accessed 2026-11-14: `integrations/docs/integration-contract.md:69` defines artifact scoping; `integrations/_runner.ts:71` constructs the directory; `integrations/lens/index.ts:40` uses scoping. Operator, 2026-11-14, permits real competitors in recordings: `issues/chart/dataforseo-integration/forks/signposts.md:44`.

**Pitfalls and removal.** Temp data can disappear and run names can collide. Promote evidence before cleanup, use an unambiguous run ID, and preserve request metadata with response and manifest. Do not save credentials in any artifact. Confirm consumer paths and replay requirements in their own forks.

**Question.** Which evidence belongs in the client project and which recordings belong in the framework repository?

## 4. Live or queue

**Pick and cost.** Use live organic advanced SERP and live content parsing for the interactive workflow. One call returns each result and avoids task submission, polling and recovery state. Live SERP costs more than standard queue execution. Live content parsing is billed per request, and its price equals Instant Pages; do not assume the same live-versus-queue price relationship for OnPage.

**Rejected.** SERP queue saves money but introduces polling, delay and task recovery before the current workflow proves it needs them. OnPage queue requires task creation with content parsing enabled and subsequent retrieval, making a one-page interactive capture more complex. Instant Pages does not replace structured parsing.

**Evidence.** Primary docs, accessed 2026-11-14: [SERP overview](https://docs.dataforseo.com/v3/serp/overview/) says live has the highest method price and deeper results can cost more; [live content parsing](https://docs.dataforseo.com/v3/on_page/content_parsing/live/) documents its per-request charge and content; [queued content parsing](https://docs.dataforseo.com/v3/on_page-content_parsing/) requires an enabled OnPage task. Operator S1 needs positions 11–20: `issues/chart/dataforseo-integration/forks/signposts.md:24`.

**Pitfalls and removal.** Page-two evidence requires enough SERP depth and may cost more. Request the needed depth and price that request, not the default. A timeout after a paid POST can leave its charge unknown. Record it as uncertain and reconcile before resubmitting; retries must account for duplicate spend. Do not claim untested live results satisfy coverage.

**Question.** What latency and spend would justify a later queue-based workflow?

## 5. Cost guard and recording

**Pick and cost.** Before a paid run, the caller counts all planned calls and calculates a conservative maximum from current endpoint prices, parameters, and allowed retries. Refuse before sending if the bound exceeds the approved run budget. Record request parameters, response-level cost, task costs and status per attempt in manifests, including failed or uncertain attempts. Check remaining budget before every retry. Set a provider account limit as an independent backstop, not as proof of a per-run cap. This requires maintained price assumptions and conservative headroom; a timed-out POST cannot prove its actual charge locally.

**Rejected.** A `--max-cost` checked only after responses cannot prevent overspend. Call count alone ignores depth, rendering options and different endpoint prices. Cost manifests alone are accounting, not a pre-call guard. An unverified hard-coded estimate is not a reliable cap. Do not treat N3's proposed limit as approved.

**Evidence.** Operator and chart reading, 2026-11-14: charting budget is $5–$10, with $10 treated as the hard stop; the leaf bound remains unconfirmed, `issues/chart/dataforseo-integration/forks/signposts.md:37` and `:38`. Primary docs, accessed 2026-11-14: [SERP overview](https://docs.dataforseo.com/v3/serp/overview/) describes depth-dependent billing; [live parsing](https://docs.dataforseo.com/v3/on_page/content_parsing/live/) documents optional extra charges and response/task costs; [errors](https://docs.dataforseo.com/v3/appendix/errors/) documents provider cost limits and task statuses. Framework retry precedent: `integrations/pagespeed/commands/collect.ts:130` and `:147`.

**Pitfalls and removal.** Parallel calls, retries and lost responses can exceed a naive cap. Reserve the worst-case cost before dispatch, serialize or coordinate reservations, and stop on uncertain charges until reconciled. A local run cap cannot guarantee a global account cap across independent processes. Use the provider limit for account-wide protection and state the scope explicitly. Do not double-count response totals and task costs.

**Question.** Who confirms the leaf dollar and call limits, price source, retry allowance, and treatment of uncertain charges before the first recording?
