# Decline report

## Question

Q1. What do the halt texts carry after a failed registration?
- 1a `error.code` next to the halt code in the fresh site message and in `site_halts` (`site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)`); the stale-log halt reads code and message back from the log's last attempt and names the step (review the cause, move the log to `08-domain/superseded-<domain>-<utc>.json`, rerun); Cloudflare's code and message relayed verbatim, no bank advice the code cannot know. (A,B,C,D on the parts; D the verbatim rule)
- 1b Fresh message and `site_halts` only.

Q2. Does a non-2xx registration POST reply tagged billing count as the same signal?
- 2a No. It stays on the C2 pending path, named unproven in the leaf. (C,D)
- 2b Yes, via `classifyCloudflareError`. No recorded reply shows this shape.

### Carries

- domain-lane purchase-command Taken Q4, C2; signposts 5a (recorded real replies; documented shapes alone never count for success, negative inputs labelled).
- Not a change to what blocks (A,B,C,D).

## Findings

- Opening map: [merged](../slots/map-merged.md) Forks 3 to 5, Proofs.
- Taken after the operator's answer to [decline stop](decline-stop.md) Q1, since the message must name `not_run` sites only if the run stops.
- Fork exchange 2026-11-14: [merged](../slots/decline-forks-merged.md) sections decline-report Q1 and Q2, rebuttals linked from [decline stop](decline-stop.md). Q1 1a (A,B,C,D), Q2 2a (A,B,C,D).
- Rebuttal corrections adopted: `site_halts` still holds other site-scoped codes; only its `CF_REGISTRATION_REJECTED` entries are stale after the change, so the bracket appears only when `context.error_code` is a non-empty string (B F2, D). `settleOutcome` cannot know which sites remain, so the fresh message carries a fixed clause that the rest of the run was not run, and `site_outcomes` names them (C). A test pins the local branch only; the POST-level shape stays unproven, named in the leaf (C).

- Key-part observation, 2026-11-14 (A, free, local): `bun` 1.4.4 at HEAD 5ea2048d4a ran a scratch script (deleted after) that loaded `.claude/skills/dev-cf-domain-purchase/test/fixtures/recorded/registration-status-succeeded.json` (keys completed, context, created_at, error, links, state, updated_at; `error: null`, `state: succeeded`), set `state: failed`, `completed: true` and the #628 fragment `error: { code: "billing_auth_failed", message: "Failed to charge your payment method" }`, and passed it to `parseRegistrationStatus` from `libraries/domain-purchase-core.ts`. Result: `{state: "failed", error: {code: "billing_auth_failed", message: "Failed to charge your payment method"}}`. Also inspected: `pollRegistration` and `reconcileRegistering` push `raw_reply` with `reply_state` on every status attempt (`purchase-domains.ts`), so the stale read-back has its data. Identity: none (no outside call). Cleanup: scratch file removed. Limits: proves the existing parser and fixture accept the quoted fragment; does not prove Cloudflare's live failed envelope beyond that fragment (#628, unverified intake), nor any POST-level decline shape.

## Taken

A's picks under full autopilot, 2026-11-14. Not operator words.

- Q1: 1a. Fresh message: the halt code's text carries the domain, Cloudflare's `error.code` and `error.message` verbatim, a fixed clause that the remaining sites of this run were not run, and the step. `site_halts` entry `<site>: CF_REGISTRATION_REJECTED (<code>)`, code only, bracket only for a non-empty `context.error_code`. Stale message: code and message read back from the last `registration_response.attempts[]` entry whose `raw_reply` parses through the existing `parseRegistrationStatus` to `failed`, verbatim, or "cause not recorded in this log", then the step: review the cause, move `08-domain/purchase_log.json` to `08-domain/superseded-<domain>-<utc>.json`, rerun. No new log field, no bank advice. Docs: per-site.md step 3 says what the command does (no automatic supersede); per-network.md section Halts lists `PURCHASE_CAPS_MISSING`, `CF_REGISTRATION_REJECTED` as run-scoped for a fresh failure and site-scoped for a stale log, and that a declined charge reports as `CF_REGISTRATION_REJECTED` with Cloudflare's code. Reason: the stale text is what the operator reads before rerunning (A,B,C,D); signpost 3a. Rejected 1b: leaves that text causeless.
- Q2: 2a. A non-2xx registration POST stays on lock C2's pending path; the poll still runs, and a workflow `failed` there triggers the stop. Named unproven in the leaf. Reason: signpost 5a, no recorded reply of that shape; `classifyCloudflareError` matches substrings and is shared. Rejected 2b: a substring match in a money path that could write off a real registration. Cost: a POST-level decline with no workflow ends pending and the run continues.
- Binding avoidance: the negative input is a hand-written status reply built from the recorded succeeded envelope plus the #628 `error` fragment, labelled quoted; a criterion covers the `error: null` shape (no bracket, "cause not recorded" when nothing parses); criteria assert code, message and step target appear, not exact sentences; a billing-tagged non-2xx POST followed by a waiting poll stays `CF_REGISTRATION_PENDING`, and followed by workflow `failed` stops the run.

### Correction 2026-11-14 (A under autopilot, leaf review slots/leaf-review-{B,C,D}.md; restatement, no new mechanism)

- Q1 text: the stale read-back prints whichever of `error.code` and `error.message` is a non-empty string, and says "cause not recorded in this log" when no attempt parses to `failed` or the parsed error has neither (B F3, C F3, D F3); the read-back takes any attempt whose `raw_reply` parses to `failed` (C F5); the fresh clause reads "any remaining sites of this run were not run", true for targeted and last-site runs (D F6).
