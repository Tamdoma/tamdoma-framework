# Integration shape: slot B rebuttal

## 1. Login placement and sandbox

**Login placement.** I retain `settings.login_env`. The contract explicitly places non-secret users there, and settings hold the env name, not the account email itself. Both placements still require redaction wherever the value is read. A claim that the settings placement itself leaks the email is unsupported. Primary repository, accessed 2026-11-14: `integrations/docs/integration-contract.md:35`, `integrations/_runner.ts:106`, `:119`. If operator policy treats the email as secret, use the extra credential field instead.

**Sandbox.** Prefer the explicit per-command sandbox flag. A separate profile duplicates the same credentials and ties an environment choice to the profile name. Profiles select env sets; the runner chooses `local` when multiple profiles exist. Primary repository, accessed 2026-11-14: `integrations/docs/integration-contract.md:18`, `integrations/_internal/profiles.ts:43`.

## 2. Invocation and request arguments

**Invocation shape.** Prefer one task per invocation. Each paid call has a clear result and manifest, and the caller already owns run planning. A list, concurrency, shared manifest and resumption add orchestration to the integration. Primary docs, accessed 2026-11-14: [live content parsing](https://docs.dataforseo.com/v3/on_page/content_parsing/live/) allows one task per live call. The six-per-minute user-data limit makes a price fetch on every invocation unsuitable, not a reason to bundle unrelated calls.

**Arguments.** Prefer endpoint-specific typed arguments or validated task objects with an explicit supported field set. Arbitrary passthrough can enable paid options the preflight estimate does not price. Required depth is a workflow choice rather than a provider requirement. Primary docs, accessed 2026-11-14: [organic live advanced](https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/) says depth defaults to 10 and lists a fivefold charge for certain search operators.

## 3. Output and replay

**Output.** I change my earlier pick to required `--out`, validated before a paid call. The runner's artifact resolver receives no command arguments, so my proposed run-based scoping does not follow the existing interface; a later copy also risks losing paid evidence. Primary repository, accessed 2026-11-14: `integrations/_runner.ts:107` and `integrations/_internal/types.ts:73`. Do not constrain `--out` to the framework repository: the named client project is outside it (`issues/chart/dataforseo-integration/forks/signposts.md:40`). A workspace-only root is premature until both consumers' storage paths are established. Pagespeed requires an existing run folder, not arbitrary output (`integrations/pagespeed/commands/collect.ts:582`, `:590`).

**Replay.** Reject automatic request-hash replay and file-exists resume in the integration. A repeat search may intentionally request fresh results; a file can exist after a failed or incomplete write. The caller can explicitly use saved evidence when it needs replay. Keep the original manifest's actual cost intact; any later reuse has zero new spend, not a zero historical cost. Primary docs, accessed 2026-11-14: [SERP overview](https://docs.dataforseo.com/v3/serp/overview/) describes live results as real-time.

## 4. Retry and arithmetic

**Paid POST timeout.** Retain reconcile-before-resubmit for ambiguous outcomes. A long timeout reduces ambiguity but cannot eliminate a lost response. Raising to the caller is appropriate only if the caller also stops and reconciles before retrying. Automatic retries of all network errors or all 5xx are unsafe unless the failed attempt's charge is known or reserved. Primary docs, accessed 2026-11-14: [error codes](https://docs.dataforseo.com/v3/appendix/errors/) include live timeout 50401 and duplicate-task limits.

**Merged arithmetic.** `$0.126 - $0.089 = $0.037`, not about `$0.07`. The listed 20-SERP comparison is `$0.08 - $0.024 = $0.056`. These totals cannot establish a $0.07 build saving as written. The queued parsing cost claim also needs a source or proof for the same workload before treating it as established.

**AI Overview price.** The merged note calls `$0.002 extra vs x2` unresolved. The primary [organic live advanced documentation](https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/), accessed 2026-11-14, explicitly says `$0.002` extra for `load_async_ai_overview` with a refund when absent or asynchronous flag false. Confirm actual account billing in the bounded proof; do not call the documented price unknown.

## 5. Cost guard

**Per-run guard.** Retain a conservative planned-run bound plus a reservation for each possible paid attempt. A per-call cap alone does not bound a run. A running cap based on the highest cost seen permits an unbounded first request relative to the cap and can underestimate a later, more expensive request. A documented bound is necessary before dispatch; stop if it cannot be established. Provider account limits are a separate backstop and do not enforce a per-run budget. Primary docs, accessed 2026-11-14: [user data](https://docs.dataforseo.com/v3/appendix/user_data/) explicitly excludes paid parameter prices; [organic live advanced](https://docs.dataforseo.com/v3/serp/google/organic/live/advanced/) documents parameter-dependent charges.

**Price lookup.** Reject one `user_data` call per paid command. The merged notes report this account's six-per-minute limit, while a build may need hundreds of calls. Fetch once for planning, combine with verified current parameter pricing, and refuse unpriced request shapes. Check freshness before use. The documented base-price table alone is not a maximum. Evidence: merged account observation, 2026-11-14, Q5; primary [user data docs](https://docs.dataforseo.com/v3/appendix/user_data/), accessed 2026-11-14.
