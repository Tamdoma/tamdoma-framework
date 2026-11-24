# Rebuttal, slot B: renewal-shown

Disagreements only. Code read at the working tree on 2026-11-24, paths under `.claude/skills/`. Tier is better-than-training (inspected code) unless a point says otherwise. No Cloudflare API call, no `.env` read, no other slot's notes opened.

## D1. Q1 (b) has a loop with no exit, and its "offline gate" reason does not hold

Wrong: (b) is listed as a live pick with the cost "stored copy ages". The cost is larger. Under (b) a renewal price rise locks the network for good.

- `arch-plan-satellite-network/scripts/init.ts:200-235`: an existing ledger returns before the early check. `:375` is the only `checkEarlyDomains` call and it runs on the fresh-ledger path only.
- So the ledger quote is written once. When the live renewal goes above it, purchase refuses. Re-approval snapshots the same ledger quote. Purchase refuses again. Nothing can rewrite the figure short of a new write path to the ledger, which (b) does not name.
- Under (a) the same event halts as a stale approval and re-approval re-quotes.

Wrong: "gate stays offline and secret-free" as a reason for (b). The tokens are already required one step earlier in the same walk. `init.ts:374-376` runs the early check with no flag or token condition, and a missing token halts `EARLY_CHECK_FAILED`. The purchase command that follows the gate needs them too. (a) adds no new secret exposure. It adds one launch line that loads the env files.

## D2. The point at issue ("which surface is at approval") has an answer inside (a) that the merged file does not carry

C's fact is right and I confirm it: the caps are typed before anything is printed.

- `admin-satellite-approve/scripts/resolve-gate.ts:199-202` caps check, `:205-207` print, `:209-214` resolve.
- `admin-satellite-approve/SKILL.md:44` and `:53`: caps go on the launch line. The section tells nobody to read a price first.

Missing option: read and print the quotes before the caps halt. The gate already halts `PURCHASE_CAPS_MISSING` when a pending `new` site exists and no caps are given. If the quote read sits before that halt, the first run without caps prints registration and renewal per domain and both totals, then halts asking for caps. The operator types caps with the figures on screen. The second run re-quotes and records. No stored copy, no new command, no STATUS change.

This withdraws my own R6, which the merged file repeats as "caps check stays before any quote read (B R6, C unasked 2)". That ordering is what makes the print arrive after the decision. The cost of the new order: the `--from-recorded-intent` path (`resolve-gate.ts:278`, no caps) makes one read call before its halt, and with a missing token it halts on the early-check problem lines instead of `PURCHASE_CAPS_MISSING`. Any test that expects that path to halt with no outside call changes. I did not count them.

## D3. Q2 (a) leaves 7a's "returned" half undelivered, and the merged file does not say so

Missing: signpost 7a says the logs record the renewal "requested and returned". The merged cost line says returned and expiry "stay null on real runs". A field that is always null reads as delivered. It is not.

- `test/fixtures/recorded/registration-status-succeeded.json:6-8`: `context` holds only `domain_name` (recorded 2026-11-11). No `auto_renew`, no `expires_at`.
- `test/fixtures/recorded/README.md:13-17`: the POST body and negative replies are "hand-written in the tests". No recorded POST reply exists.

So the contract should state: "returned" and `expires_at` are cut to Off route with #852 open for them, and `purchase-domains.ts` writes neither key. Do not write `null`.

## D4. "Also read `context.registration` from the POST reply when present (C unasked)" contradicts the merged file's own rule

Wrong: the last pitfall line says readers are written only for a recorded reply shape. No recorded POST reply exists (D3 evidence). A reader for it could only be tested against a fixture shaped from the docs, which is the "documentation-shaped only" pattern this chart is removing in route-preflight. Drop the line.

## D5. The decommission evidence line is imprecise, and its consequence is missing

Imprecise (my own E12 said the same): "`teardown-core.ts` `PurchaseLog` reads top-level `auto_renew_returned`". The type declares it at `admin-satellite-network-decommission/scripts/teardown-core.ts:61-69`. Nothing reads it there.

- `auto_renew_status` reaches the report from the retire-domain connector's output (`teardown-core.ts:790`), whose entrypoint comes from an env variable (`:851`).
- The only code in `.claude/` that derives on, off or unknown is a test mock: `admin-satellite-network-decommission/test/fixtures/peer-skill-mocks/domain-purchaser-mock.ts:31`. Searched `auto_renew_status` and `auto_renew_returned` across `.claude/` in ts, json and md.

Missing consequence: recording `registration_response.auto_renew_requested` in the purchase log does not change decommission's warning. #852 says the gap "also affects decommissioning". The contract should say that half is out of this chart, or name the unit that makes the connector read the live log type (signpost 3a).

## D6. `--max-annual-renewal` flag (C, listed as related to MO1)

Wrong direction. It is a third number the operator types, and under the current order it is typed before any figure is shown. MO1 gets the same bound from the two caps that already exist. If D2 is taken, the operator sees the renewal total before typing either cap.
