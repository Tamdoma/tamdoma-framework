# Final-shape check, slot B: renewal-shown

Code read at the working tree on 2026-11-24, paths under `.claude/`. No Cloudflare API call, no `.env` read, no other slot's notes opened. Five defects. X1 breaks every purchase as written.

## X1. Q2: writing `auto_renew_requested` with the first `registering` log fails the log schema

The shape puts `registration_response.auto_renew_requested` in the log written before the POST. That write cannot pass.

- `skills/dev-cf-domain-purchase/data/purchase-log.schema.json`, `registration_response`: `required: ["terminal_status", "attempts"]`, and `terminal_status` is an enum of `succeeded`, `failed`, `action_required`, `blocked`, `timeout`. No value fits a request not yet sent.
- `skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` `writeLivePurchaseLog`: validates every write and throws `POST_PURCHASE_VALIDATION_FAILED`.
- Today the pre-POST log carries no `registration_response` (`scripts/purchase-domains.ts`, the `liveLog` literal in `runPurchase`).

Result as written: every registration halts before its POST.

Smallest fix: drop "with the first `registering` log, before the POST". Write the field wherever `registration_response` is built. There are four literals in `purchase-domains.ts` (success, failed, action-required, timeout). One small builder that adds the constant serves all four, and the reconcile path goes through the same writers. This corrects my own R9.

## X2. Q1: "tests inject the early check" names no seam, and five files call the gate without one

- `skills/admin-satellite-approve/scripts/resolve-gate.ts` `approveSatelliteGate(networkId, nowIso, caps?)` has no dependency parameter. `approveSatelliteGateFromIntent` calls it the same way.
- Callers: `hooks/tests/resolve-gate.test.ts` (more than fifteen calls, several with caps on networks that have `new` sites, and one that expects `PURCHASE_CAPS_MISSING` with no caps), `hooks/tests/manual-gate-entry.test.ts`, `workspaces/seo/satellite-network/test/run-fixture-network.ts`, `workflow/scripts/test-satellite-network-blueprint.ts`, `skills/dev-cf-domain-purchase/test/purchase-approval.test.ts`.

With the read placed before the caps check and no token in the test environment, each of those calls on a network with a pending `new` site ends in a `missing_token` problem instead of its expected result.

Smallest fix: name the seam in the shape, a fourth `deps` parameter with `earlyCheck` as `init.ts` has it, and list these files as in scope.

## X3. Q1: the launch-line test cannot pass on the current `SKILL.md` line, and the script name collides

- `skills/dev-cf-domain-purchase/test/check-domains.test.ts`, "every markdown launch line ...": a line counts only when it contains the script string and `bun`, and it must carry all three `--env-file` flags. A script with zero counted lines fails as uncovered.
- `skills/admin-satellite-approve/SKILL.md` `## Process` step 1: "Run `scripts/resolve-gate.ts <network_id> ...`". No `bun`, no skill path.
- `skills/admin-satellite-reject/SKILL.md` `## Process` step 1 also runs a `scripts/resolve-gate.ts`.

Smallest fix: the list entry is `admin-satellite-approve/scripts/resolve-gate.ts`, and the approve `## Process` line becomes a full `bun` launch line with the three flags and that path. An entry of `scripts/resolve-gate.ts` would catch the reject skill's line.

## X4. Q1: nothing tells the session to run without caps first, so the figures can still arrive after the decision

The shape makes a no-caps run print the figures. It does not change who runs it. `SKILL.md` `## Process` step 1 still shows one run with the caps on it. A session that asks the operator for caps and runs once prints the figures and resolves in the same call, which is the case signpost 7a was taken to remove.

Smallest fix: one sentence in `## Process`: when a pending site is `new`, run without caps, show the printed figures, then ask for the caps and run again.

## X5. Q1: the gate records an approval it can see the purchase will refuse

With caps given, the gate holds the quotes and the caps in the same call. The shape prints the totals and "records approval as today". The renewal and registration totals are compared to the caps only at purchase.

- `resolve-gate.ts` `approveSatelliteGate`: after the print it resolves the gate and writes state `approved`. The function needs an open `network-human-gate` checkpoint to run at all (`SATELLITE_APPROVAL_GATE_MISSING` otherwise).

So caps below the printed totals produce a recorded approval and a zero-spend halt at purchase. I found no stated way to reopen the gate after it resolves, and I did not trace one.

Smallest fix: the totals check that the purchase preflight uses is one exported function. The gate calls it before `resolveCheckpointGate` and refuses with the figures on screen. One definition, two callers (signpost 3a). The purchase call stays, because prices can move after approval.

## Guess points (small)

- G1. The shape names `RegistrableQuote` for the renewal figure. The gate and the preflight read `VerifiedName` (`skills/dev-cf-domain-purchase/libraries/early-check.ts`), which has `price` as a string and no renewal. Say that `VerifiedName` carries renewal too.
- G2. "Compare in cents" conflicts with route-preflight's "through the existing caps helper". `enforceSpendCaps` in `domain-purchase-core.ts` compares dollar floats (`matrix.total_cost > maxNetworkSpend`). Say which one holds. See route-preflight X2.
- G3. The shape does not say which live-log set the gate passes to `checkEarlyDomains`. Init passes an empty set (`skills/arch-plan-satellite-network/scripts/init.ts`, the `earlyCheck` call). `check-domains.ts` derives it from the log files. A site with a `registering` log from a crashed run would read as taken at the gate under the empty set. Name one exported derivation for the gate, `check-domains.ts` and the purchase preflight.
- G4. `earlyCheckProblemLines` takes a mode, `'init'` or `'manual'`. Say `'manual'` for the gate.
