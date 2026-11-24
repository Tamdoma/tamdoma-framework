# Final-shape check, slot B: route-preflight

Code read at the working tree on 2026-11-24, paths under `.claude/skills/dev-cf-domain-purchase/` unless stated. No Cloudflare API call, no `.env` read, no other slot's notes opened. Four defects, all in how Q1 is built.

## X1. "Every site reports `not_run`" is false for a halt thrown before the loop

- `scripts/purchase-domains.ts` `runPurchase`: only the run-scoped branch inside the site loop fills `not_run` for the remaining sites and sets `error.site_outcomes`.
- The CLI's catch writes `site_outcomes: halt?.site_outcomes ?? []`. A halt thrown before the loop, such as the approval check today, reports an empty list.

This sentence came from my blind note and I did not check it then.

Smallest fix: the preflight halt sets `site_outcomes` to `not_run` for every work-set site before it throws, the same way the run-scoped branch does. Or drop the sentence and accept the empty list.

## X2. "Through the existing caps helper" and "halts `EARLY_CHECK_FAILED`" contradict each other, and the helper cannot sum renewal

- `libraries/domain-purchase-core.ts` `assertPurchaseWithinCaps(prior, quote, accountId, caps)` takes one quote and adds `quote.registration_cost`. It has no renewal input.
- It calls `enforceSpendCaps`, which returns `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` for the network cap and for the account cap, with the messages "Network total spend cap exceeded." and "Per-account spend cap exceeded."
- `enforceSpendCaps` compares dollar floats. renewal-shown says "compare in cents".

An implementer must guess three things: which function, which halt code, and which unit.

Smallest fix, stated in the shape:

- Build one matrix for registration (prior spend plus verified quotes) and one for renewal, and pass each to `enforceSpendCaps`.
- A cap failure keeps `NETWORK_TOTAL_SPEND_CAP_EXCEEDED`. It is already run-scoped and operators know its fix. `EARLY_CHECK_FAILED` is for early-check problems only.
- The renewal failure says "yearly renewal" in its message, or the operator cannot tell which total failed.
- Say whether the sums are in cents. If the helper stays as it is, drop "compare in cents" from renewal-shown.

## X3. The renewal total has no prior part, so "the caps bind every year" holds per run only

The shape says "from the verified quotes plus prior spend". `sumPriorSpend` sums registration cost from the logs. Nothing sums renewal for sites already registered.

- Run 1 registers six sites and stops. Run 2's preflight checks the renewal of the remaining four against the full cap.

Smallest fix: say it. Either the renewal bound is per run, or prior renewal is summed from the `approval.renewal_cost` the logs now carry. The second needs a rule for logs written before this change, which have no such field. I would take per run and write that sentence.

## X4. "Sites without a live log, as init and `check-domains.ts` use it" is wrong for init, and the derivation has no shared home

- `arch-plan-satellite-network/scripts/init.ts`, the `earlyCheck` call: `liveLogSiteIds: new Set<string>()`.
- `scripts/check-domains.ts` `runCheckDomains`: builds the set inline from `existsSync` on each site's `08-domain/purchase_log.json`.

An implementer who follows init passes an empty set. On a rerun after a crashed run, a site with a `registering` log reads as taken and the preflight locks the network. An implementer who copies the `check-domains.ts` lines makes a second definition (signpost 3a).

Smallest fix: the shape names one exported function for the set, in `libraries/early-check.ts`, called by `check-domains.ts`, the purchase preflight and the gate.

## Guess points (small)

- G1. Placement. "After the existing empty-work-set return" is before the approval is read. The caps come from the approval. Say: after the approval check, inside the purchase lock, before the site loop.
- G2. An approval for existing-mode sites only has no caps (`resolve-gate.ts` prints `caps network=none`). Say the totals check runs only when a `new` site is in the verified set.
- G3. `earlyCheckProblemLines` takes a mode. Say `'manual'`.
- G4. `preflight_notes` stays declared in `data/purchase-log.schema.json` and `libraries/domain-purchase-core.ts` with no writer, after the file that described it is deleted. The merged notes listed its removal. The shape drops it without saying so.

## Checked and found clean

- `MULTI_ACCOUNT_PREFLIGHT_PARTIAL_FAILURE` appears only in `libraries/domain-purchase-core.ts`, `test/run-fixtures.ts` and the deleted `preflight.md`.
- `empirical-verification-decisions` appears only in its schema, `connectors/cf-zone-resolve.md` and the deleted `preflight.md`.
- `EARLY_CHECK_FAILED` is already in the halt-code list in `domain-purchase-core.ts`.
- Q2 as written matches the loop as it stands. The `approval` block needs the schema property the shape already names.
