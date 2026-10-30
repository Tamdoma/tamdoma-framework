# Review A — copy-judgment-bound

Base: `ce988010ebd3bf2fb3b7d7dd042a4f06d08026bc`. Reviewed head: `a80aee2f02` (7 commits, +1379/−43 over 7 files). Initial review, slot A, blind.

## Evidence

- `akrogon verify` green receipt on `a80aee2f02` (implement pass), incl. `test:satellite-content` 529/0, v2-close-order 4/0, gate-repairs adapter + dispositions 30/0, `hooks:typecheck` clean.
- Diff read in full: `verify-network.ts` (+606), `gate-repairs.ts` (+4/−2), `verify.md` (+23/−5), test fixtures and planned cases.
- No `AREA.md` in the diff; `src/test-files.ts` does not exist in this repo (trailer path rule inapplicable; trailers applied anyway — harmless).
- `expected-work.test.ts` unseeded: suite green proves its invocations halt or pass ahead of the copy gate — judgment holds.
- Docs touched: `verify.md` only; behavior claims match the mechanism with one wording nit below. No other doc/index pointers in scope.

## Fixes

### F1 — new findings exempt from the round bound; the loop this leaf exists to close stays open

`verify-network.ts:2407` — `boundEligible` filters to `o.kept`, so at `cycle.rounds >= 2` a verdict whose routable findings are all *new* routes yet another repair wave instead of halting `VERIFY_COPY_BOUND`. Plan D6/N2: "the run that would route while `rounds >= 2` halts `VERIFY_COPY_BOUND`" — the bound is on the wave, not on re-detected findings; the design's purpose is closing the unbounded copy repair loop, and this exemption reopens it through a different door.

- Realistic source: the operator/judging session workflow — repair a wave, re-judge, and the judge returns a new finding on the repaired or another page. Every such verdict routes at `rounds ≥ 2` without bound; the operator can be pushed through repair wave 4, 5, … exactly as before this leaf, because `rounds` keeps incrementing but never gates new-finding waves.
- Consequence today: `VERIFY_COPY_BOUND` never fires for new-finding waves; `repairs.json` emits and the loop continues indefinitely on a live workflow.
- Criterion hit: C3(a) bound semantics per D6 (tested only for kept findings — the test gap is why it shipped).
- Suggested repair: `boundEligible` = routed outcomes with `!o.residual && !o.sentBack` (drop the `o.kept` requirement), plus one planned-test-style case: new finding at `rounds >= 2` halts `VERIFY_COPY_BOUND`. The `sentBack` exemption stays per D8.

## Nits

### N1 — `verify.md` overclaims round charging

Doc says "each run that routes copy repairs charges one round"; code exempts sent-back waves from charging (`rounds` increments only on `!o.residual && !o.sentBack`). Deferred: the bound semantics hold (charged rounds ≤ 2); promoting evidence would be an operator confused by a non-incrementing `rounds` field after a sent-back pass.

### N2 — positional `f<index>` refs collide across snapshot generations

`recordAwaiting` binds refs to the verdict index; a recheck verdict that reorders findings can place a new residual at the same index as an older `repair_again`-consumed or accepted entry. `cycle.awaiting.find(a => a.ref === o.ref)` may then borrow `repaired_once` across findings, and `consumed.some(c.reference === ref)` may skip or conflict against an unrelated earlier decision. Deferred: requires a specific verdict-ordering sequence plus a residual collision to bite; promotion evidence is a real recheck ordering that produces the wrong `repaired_once` inheritance.

### N3 — `repaired_once`/`sent_back` entries persist in state forever after their wave routes

`awaitingNow` filters `sent_back` out for the unanswered check, but `mergeAwaiting`/persist keep the entry in `awaiting`; it stays in the state file indefinitely. Deferred: cosmetic accumulation; promotion evidence is an operator misreading the file as needing a decision.

## Verdict: fix

F1 blocks: a routed wave the plan's bound must stop continues to emit repairs.
