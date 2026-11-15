# Leaf review D: decline-stop

Slot D, 2026-11-14, HEAD 5ea2048d4a. Read: the five draft files, both fork files (section Taken), shapes.md section Leaf files, standing-design.md, `purchase-domains.ts` (`settleOutcome`, `runPurchase`, the `import.meta.main` block), `domain-purchase-core.ts` (`cfApiRequest`, `ParsedRegistrationStatus`), `purchase-domains.test.ts` (helpers `runHalt`, `runSiteHalt`, `registrarStub`, `statusWith`, tests C4 and F11), per-site.md, per-network.md, quickref.md section Resume.

## F1. Criterion 1's managed CLI clause cannot pass as the design describes

Criterion 1 asks for the managed CLI log body's `summary` and `site_outcomes` after a fresh failure. The `import.meta.main` block calls `runPurchase` with no `fetcher`, `resolveToken` or `sleep`, so the spawned script uses `cloudflareTransport().fetch` and `resolveSecret`. A fresh failure through that block needs a real Cloudflare reply. The existing F11 test reaches the CLI only with logs that make no call (`registered`, `failed`). The design says "No live Cloudflare call; no machinery is added" and "at the CLI and file boundary the existing F11 test already uses", which together leave the implementer no way to produce the fresh case.

Fix: in criterion 1, replace "The halt message and the managed CLI log body's `summary` contain ... and that body's `site_outcomes` lists sites 2 and 3 as `not_run`" with "The halt's message contains `billing_auth_failed`, `Failed to charge your payment method` and `08-domain/superseded-`, and its `site_outcomes` lists sites 2 and 3 as `not_run`". Move the CLI-boundary proof to criterion 3, where no call is needed for site-1: "run through the managed CLI with only site-1 on the surface, the log body's `summary` contains `site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)` and its `site_outcomes[0].message` contains the three substrings". The CLI block writes `halt.message` and `halt.site_outcomes` unchanged for every `DomainPurchaseHalt`, so this covers the pass-through.

## F2. The design's signpost 3a line names the wrong half of the C4 test

Design, section Session signposts, 3a: "asserts that the rerun throws `CF_REGISTRATION_REJECTED`; its rerun expectation changes to a recorded site outcome with the run continuing." Both calls in "C4: workflow failed writes failed and reruns halt until superseded" use `runSiteHalt`, which expects the run to end `NETWORK_INCOMPLETE` with site-1's outcome code `CF_REGISTRATION_REJECTED`. After the change the first call breaks (the reconcile read is fresh, so the run itself ends `CF_REGISTRATION_REJECTED`). The second call, the rerun over the stale log, still passes unchanged.

Fix: "The existing test ... expects the first run, which reads the failure on reconcile, to end `NETWORK_INCOMPLETE`; that expectation changes to the run ending `CF_REGISTRATION_REJECTED`. Its rerun expectation stays."

## F3. Read-back is undefined when the attempt parses to `failed` with no error

Brief, section What, third bullet: "cause not recorded in this log" applies "when none does" parse to `failed`. `ParsedRegistrationStatus.error` is `{ code: string | null; message: string | null } | null`. A log whose last failed attempt has `error: null` parses to `failed` with nothing to print. That log is what the first half of criterion 4 leaves behind, and what the current C4 fixture (`statusWith('failed', ...)`, `error: null`) writes. The implementer has to guess the text.

Fix: brief bullet and design Q1 text say "cause not recorded in this log" when no attempt parses to `failed`, or when the parsed error has neither a code nor a message. When only one of the two exists, print that one.

## F4. Criterion 4 asserts `site_halts` for a case that never builds it

"Neither adds a bracket to `site_halts`." The fresh failure stops the run through the run-scoped branch of the catch block, which rethrows before the `NETWORK_INCOMPLETE` aggregate is built. A fresh failure has no `site_halts` to inspect.

Fix: "A fresh failure whose reply has `error: null` gives a halt message with no empty bracket. A rerun over that log, and a rerun over a `failed` log with no attempt that parses to `failed`, say the cause is not recorded, name the `08-domain/superseded-` step, and give `site_halts` the entry `site-1: CF_REGISTRATION_REJECTED` with no bracket."

## F5. Criterion 3's exact `site_halts` depends on an unstated outcome

"Its `site_halts` reads `site-1: CF_REGISTRATION_REJECTED (billing_auth_failed)`" holds only if every other site registers. Criterion 3 says site-2 is domain-checked and POSTed but not how it ends, and says nothing of site-3, which criterion 1 left `not_run`.

Fix: "sends no request for site-1, registers sites 2 and 3, and ends `NETWORK_INCOMPLETE`", or change "reads" to "contains".

## F6. The fixed "remaining sites" clause is false for a targeted or last-site run

Brief, section What, second bullet: the fresh halt "says the remaining sites of this run were not run". `settleOutcome` cannot see the work set (decline-report Findings, rebuttal C). On a `site_id` run or when the failed site is last, no site remains.

Fix: word the clause as conditional in the brief and design, for example "any remaining sites of this run were not run".
