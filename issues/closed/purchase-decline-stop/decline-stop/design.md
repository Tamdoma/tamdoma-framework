# Design: decline-stop

## Binding decisions, verbatim

### Operator D1 (issues/chart/form-delivery/forks/signposts.md `## Needs`, N4 late item purchase-decline-stop, answered 2026-11-14T08:38:23Z)

Item: "when a fresh Cloudflare registration ends `failed` (#628: card declined, `billing_auth_failed`), the purchase run stops: the remaining sites are recorded `not_run` and get no further domain-check or POST; the rerun after you review continues them, and the declined site still waits for its failed log to be moved aside by hand, as today. A change to what blocks."

Operator answer, verbatim: "D1 yes any failure". Resolved: any fresh registration workflow `failed` stops the run, not only the code `billing_auth_failed`.

### decline-stop (issues/chart/purchase-decline-stop/forks/decline-stop.md) Taken, A under full autopilot, 2026-11-14

- Q2: 2a. Only the run that first reads a workflow `failed` stops; the stale `failed` log stays site-scoped (lock Q4) and the rerun continues the other sites. "Fresh" is any `failed` read through `settleOutcome`, after this run's POST or on reconcile of an earlier run's `registering` log. Reason: D1's own words ("the rerun after you review continues them"), signposts 3a and 4a (no new record, no unasked change to what blocks). Rejected 2b: a further change to what blocks with no operator answer, blocking targeted runs and other cards. Cost: a rerun before the card is fixed can meet another decline; at most one newly observed workflow `failed` per run.
- Mechanism: `CF_REGISTRATION_REJECTED` joins `RUN_SCOPED_HALTS`; the stale-log branch in `runPurchase` builds the same halt and records it as a failed site outcome without throwing, then continues; the catch block's two outcome pushes and the stale branch build the failed outcome through one function. Membership in `RUN_SCOPED_HALTS` stays the one rule for what stops a run. Reason: fewest parts, keeps lock Q4's code name, and per-network.md section Halts copies the same list (D). Rejected S2, a `fresh_failure` context flag (C, standing dissent: keeps the catch as the only builder of outcomes; answered by the shared function): a second rule the set and docs cannot express. Rejected S3, a new stale code `PURCHASE_LOG_FAILED`: renames the code lock Q4 fixes.
- Binding avoidance: done-criteria pin (1) a fresh `failed` on site-1 with sites 2 and 3 pending gives no further domain-check or POST, sites 2 and 3 `not_run`, the run ends `CF_REGISTRATION_REJECTED`, entered both after a POST and by reconcile; (2) a stale `failed` site-1 with site-2 pending: the rerun domain-checks and POSTs site-2 and ends `NETWORK_INCOMPLETE`.
- `action_required`: not in the stop (A,B,C,D); recorded in Off route.

```text
settleOutcome: failed -> throw CF_REGISTRATION_REJECTED
                         (in RUN_SCOPED_HALTS) -> rest not_run, stop
stale failed log      -> record failed outcome (shared fn), continue
```

### decline-report (issues/chart/purchase-decline-stop/forks/decline-report.md) Taken, A under full autopilot, 2026-11-14

- Q1: 1a. Fresh message: the halt code's text carries the domain, Cloudflare's `error.code` and `error.message` verbatim, a fixed clause that the remaining sites of this run were not run, and the step. `site_halts` entry `<site>: CF_REGISTRATION_REJECTED (<code>)`, code only, bracket only for a non-empty `context.error_code`. Stale message: code and message read back from the last `registration_response.attempts[]` entry whose `raw_reply` parses through the existing `parseRegistrationStatus` to `failed`, verbatim, or "cause not recorded in this log", then the step: review the cause, move `08-domain/purchase_log.json` to `08-domain/superseded-<domain>-<utc>.json`, rerun. No new log field, no bank advice. Docs: per-site.md step 3 says what the command does (no automatic supersede); per-network.md section Halts lists `PURCHASE_CAPS_MISSING`, `CF_REGISTRATION_REJECTED` as run-scoped for a fresh failure and site-scoped for a stale log, and that a declined charge reports as `CF_REGISTRATION_REJECTED` with Cloudflare's code. Reason: the stale text is what the operator reads before rerunning (A,B,C,D); signpost 3a. Rejected 1b: leaves that text causeless.
- Q2: 2a. A non-2xx registration POST stays on lock C2's pending path; the poll still runs, and a workflow `failed` there triggers the stop. Named unproven in the leaf. Reason: signpost 5a, no recorded reply of that shape; `classifyCloudflareError` matches substrings and is shared. Rejected 2b: a substring match in a money path that could write off a real registration. Cost: a POST-level decline with no workflow ends pending and the run continues.
- Binding avoidance: the negative input is a hand-written status reply built from the recorded succeeded envelope plus the #628 `error` fragment, labelled quoted; a criterion covers the `error: null` shape (no bracket, "cause not recorded" when nothing parses); criteria assert code, message and step target appear, not exact sentences; a billing-tagged non-2xx POST followed by a waiting poll stays `CF_REGISTRATION_PENDING`, and followed by workflow `failed` stops the run.

### Locks carried (issues/chart/domain-lane/forks/purchase-command.md `## Taken`)

- Q4, in part: "`failed` -> halt `CF_REGISTRATION_REJECTED` on every run until the operator, after the review Cloudflare requires, moves it to `08-domain/superseded-<domain>-<utc>.json`. ... `failed` is written only from a workflow `failed` reply. ... Never a second POST for one site without an operator step between." This leaf keeps all of it; the stale halt stays site-scoped and is recorded instead of thrown.
- C2, in part: "Reconcile from a live `registering` log: one status GET on the log's account. ... `failed` -> log `failed`, halt `CF_REGISTRATION_REJECTED`. Any other outcome (a non-2xx reply including not found, a transport error, a body the parser cannot read) halts `CF_REGISTRATION_PENDING` with the log kept `registering` and counted, never `failed`, never a POST". Unchanged; the reconcile `failed` now stops the run.
- Q2, in part: "Sites run sequentially; a site halt is recorded and the next runs; a failed record write stops the run; any work-set site left unready ends `NETWORK_INCOMPLETE`." Unchanged except that a fresh `CF_REGISTRATION_REJECTED` is now a run-scoped halt (operator D1).

### Session signposts (issues/chart/form-delivery/forks/signposts.md `## Taken`, A's picks)

- 3a: replace a fragile part with one simpler part; a doc or test that encodes the defect is changed with the fix. The existing test "C4: workflow failed writes failed and reruns halt until superseded" expects its first run, which reads the failure on reconcile, to end `NETWORK_INCOMPLETE` through `runSiteHalt`; that expectation changes to the run ending `CF_REGISTRATION_REJECTED`. Its rerun expectation (`NETWORK_INCOMPLETE` with site-1's outcome code `CF_REGISTRATION_REJECTED`) stays; continuation to other pending sites is proven by criterion 3. (A,B,C,D)
- 4a: every change to what blocks is the operator's; this leaf makes exactly the one D1 approved.
- 5a: documented shapes alone never count; negative inputs are labelled.

### Excluded binding decisions

- Stopping on `action_required` or on a same-run `CF_REGISTRATION_PENDING`, automatic supersede, card inventory, pacing: CHART.md Off route; not this leaf.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

- Each criterion is proven by the cheapest sufficient test: the existing in-process `registrarStub`-based tests in `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`, run with `bun test` on that file. The managed CLI block calls `runPurchase` with no fetcher, so it is reached only by a run that makes no Cloudflare call, as the existing F11 test does; criterion 3's CLI clause uses that shape (only site-1 pending, its log `failed`). The CLI block copies `halt.message` to `summary` and `halt.site_outcomes` unchanged, so criterion 1's in-process assertions cover the fresh summary content. No live Cloudflare call; no machinery is added. (A,C,D)
- Bug fixes show red at HEAD first: criteria 1 and 3 name what HEAD does.
- The negative reply is hand-written from the recorded `test/fixtures/recorded/registration-status-succeeded.json` with `state: failed`, `completed: true` and the #628 `error` fragment, labelled in the test as quoted from #628 (unverified intake), never presented as a recording.
- Tests assert substrings (code, message, step path), never whole sentences.
- No test keeps a hand-copied list of `RUN_SCOPED_HALTS`; criterion 6 is a doc statement quoted in the report.
- The test helper `statusWith` keeps its shape for other tests; the fresh-failure tests build the `result.error` shape.

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts`: `settleOutcome` (fresh halt text), `runPurchase` (`RUN_SCOPED_HALTS`, the stale `failed` branch, the catch block, the `NETWORK_INCOMPLETE` aggregate), one new function that builds a failed `SiteOutcome` from a site id and a `DomainPurchaseHalt`, and one function that reads the last failed cause from a log's `registration_response.attempts`.
- `.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`.
- `.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-site.md` step 3 and `per-network.md` section Halts.

States and consumers the change alters:

- A fresh `CF_REGISTRATION_REJECTED` becomes run-scoped. Consumer: the catch block in `runPurchase`, which already marks the rest `not_run`, sets `error.site_outcomes` and rethrows; and the managed CLI block at the end of `purchase-domains.ts`, which writes `summary: halt.message` and `site_outcomes` for any `DomainPurchaseHalt`. Both reusable unchanged; preconditions checked (they key only on `RUN_SCOPED_HALTS.has(error.code)` and `instanceof DomainPurchaseHalt`).
- The stale branch no longer throws. Consumer: the `NETWORK_INCOMPLETE` aggregate, which reads every `result: "failed"` outcome; the recorded outcome carries `code`, `message` and `context` exactly as the catch block records them today, through the shared function.
- `CF_REGISTRATION_REJECTED` throwers inside the loop: exactly `settleOutcome` after the change. `cloudflareErrorToHaltCode` in `libraries/domain-purchase-core.ts` also returns that code, but its only caller is `adoptExistingZone`, which `purchase-domains.ts` does not call (checked 2026-11-14 at 5ea2048d4a). Open for the plan: confirm no other throw of the code reaches the catch block at the leaf's base.
- The stale read-back takes the last attempt whose `raw_reply` parses to state `failed` (A,C), using `parseRegistrationStatus` from `libraries/domain-purchase-core.ts` (lock Q1: one parser per reply). Logs written by `settleOutcome` hold those attempts (`pollRegistration` and `reconcileRegistering` push `raw_reply` on every status read).
- When the parsed error has neither a non-empty code nor a non-empty message, the stale text says "cause not recorded in this log"; when only one is present it prints that one (A,B,C,D). The fresh text likewise prints only the parts present, and "any remaining sites of this run were not run" holds for a targeted or last-site run (A,D).
- `context.error_code` on the fresh halt stays as today (`error?.code ?? ""`); the stale outcome's context gains `error_code` from the read-back so the aggregate's bracket rule reads one field. Open for the plan: whether `site_halts` text and the `NETWORK_INCOMPLETE` message share one builder (they are the same string today).

Exclusions:

- `classifyCloudflareError`, `cloudflareErrorToHaltCode` and `cfApiRequest` stay unchanged (decline-report Q2).
- The log schema and `TerminalPurchaseLog` gain no field.
- `CF_REGISTRATION_ACTION_REQUIRED` and `CF_REGISTRATION_PENDING` stay site-scoped.
- Live networks: fix forward (signpost 6a); the change reaches consumers through `framework:update` like every skill script, and no live network holds a run in progress that this changes.

Unproven, named: a Cloudflare decline answered at POST level with no workflow (no recorded reply has that shape). The run then ends that site `CF_REGISTRATION_PENDING` and continues, as criterion 5 pins.

### Leaf review corrections, 2026-11-14 (slots/leaf-review-{B,C,D}.md; restatements and undefined cases, no new mechanism)

- The C4 test's reconcile run, not its rerun, changes expectation (B F1, C F2, D F2).
- The opening promise is scoped: fresh halt message and stale site message carry code, message and step; the aggregate carries the code (B F2).
- Cause absent includes a failed attempt whose error is null or empty; print whichever part exists (B F3, C F3, D F3).
- Criterion 1's CLI clause moved to criterion 3, the only case the CLI reaches without a Cloudflare call (C F1, D F1).
- Criterion 4 split into the fresh message and the stale reruns; no `site_halts` claim for a fresh failure (C F3, D F4).
- Criterion 6 also requires that per-network.md Halts no longer lists workflow failures without qualification as site-scoped (C F4).
- The read-back takes any attempt, not only `registration-status`, matching the binding text (C F5).
- Criterion 3 registers sites 2 and 3 and `site_halts` "contains" (D F5); the not-run clause says "any remaining sites" (D F6).
