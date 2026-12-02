# Where the design repair allowance refills (#951)

## Question

### 1 · When should a site get a fresh small design repair?

Each site may get one automatic design repair (`DESIGN_REPAIR_ALLOWANCE = 1`, `_shared/libraries/homepage-design.ts`). The limit stops the review → repair → review loop from running forever. Today the count (`repairs_used` in the site's package manifest) only resets on a full redesign. So a site that used its repair before launch can never get another small fix, in any later update cycle. On sincerelyskin site-5 the operator shipped a visible flaw because the only path left was a full redesign.

Research: better-than-training · `design-prep.ts` D6 block and unit build (`repairsUsed: repair === null ? 0 : ...`), `verify-rendered-review.ts` `mergeVarietyFindings` `holdsAllowance` (second reader of the same limit), `republish.ts` (writes only the ledger), `update-cycle.ts` `openCycleSite` (gives the open cycle's `cycle_id`), `site-design.ts` `sitePackageHash` (hashes the manifest with `acceptance` and `repairs_used` nulled), read 2026-12-01 · the count has no drain except redesign, and two scripts each hold their own copy of the limit check · made "one shared check" part of every option.

- **1a (recommended)** One repair per site per walk. The manifest records which update cycle spent the repair (`repair_cycle_id`, null when no cycle is open). One shared function next to the limit answers "does this site still hold its repair?" for both design-prep and the rendered-review merge: yes when `repairs_used` is under the limit, or when the recorded cycle is not the site's open cycle. Fixes operator and automatic post-launch requests alike, and needs no migration. Cost: one manifest field carried spec → worker → manifest.
- **1b** Republish resets `repairs_used` to 0. No new field, but the deploy lane would write design files, and update cycles opened another way stay blocked.
- **1c** Requests the operator writes skip the limit. Nothing marks a request as the operator's (`source` is free text), so the automatic loop could ride the exemption, and automatic post-launch findings stay blocked.

```text
1a: count per walk                 today
walk 1: repair (stamp=null) ok     walk 1: repair ok
walk 1: 2nd request -> blocked     walk 1: 2nd -> blocked
walk 2: repair (stamp=X) ok        walk 2: -> blocked forever
walk 2: 2nd request -> blocked     only redesign drains
```

Pitfalls avoided: both readers call the one shared function, so they cannot drift (done-criterion covers both). A rebind (home-hero repair, which spends nothing) carries the stamp unchanged, like it carries the count (C, B). The package hash leaves the new field out, so every existing package hash stays the same (C). The model copies the stamp from the spec, so the existing site-package check that already reads the spec (`check-site-design.ts`, beside `SITE_PACKAGE_PINNING`) refuses a manifest whose `cycle`, `revision`, `repairs_used` or `repair_cycle_id` differs from the spec (B R6). With no ledger (`design-prep --root`) the open cycle is null, which keeps today's behavior.

Reply `1a`, or a numbered free-text answer.

Challenge check
A practitioner could ask whether a content-only republish should give the reviewer a fresh repair. Under 1a it does, one per walk. B accepted this (R8): each walk ends in a review, and one bounded repair per walk is the loop the limit was built for. Accepted cost: a site that spent its repair during a first walk still open when this lands, with no stamp on its manifest, can get one more repair in that walk. That happens once per such site. B's preference for no new field: no option meets the per-walk rule without recording which walk spent the repair, and B agreed the stamp is needed once its copy is checked.

### Carries

- Signposts 5a, 4a, 3a, 7a (forks/signposts.md `## Taken`).
- Operator's words: systems thinking, stocks and flows, remove redundancy (INTAKE.md `## Source: operator door message 2026-12-01`).

## Findings

- Map: slots/map-A.md, map-B.md, map-C.md; merged slots/map-merged.md; rebuttals slots/map-rebuttal-B.md (R6–R8), map-rebuttal-C.md (F951 pitfalls 1–2).
- Stock and flow (A,B): `repairs_used` fills on each repair and drains only on redesign. After launch the gate stays shut, and the only exit is the most expensive action.
- Two readers of one limit (A,B,C): design-prep D6 and `mergeVarietyFindings` `holdsAllowance`.
- Manifest consumers to update (B): `site-design.ts` manifest parse (`SITE_PACKAGE_MANIFEST`), `check-design-instructions.ts` `REPAIR_KEYS` if the stamp rides in the spec's repair object, `record-homepage-chain.ts` (asserts `repairs_used === 1`), units/site-design.md and repairs/site-design-repair.md (manifest copy instructions).
- Existing test "a review request after the one cycle repair reports blocked, whatever the revision" (`design-prep.test.ts`) stays true within one walk (A). Signpost 4a: the product contract wins over the old test.
- Blocked rows (A,B): rows hold the gate only through the round's envelope (`rendered-review-verify.md` Gate hold). Under 1a a new walk issues a request instead of a blocked row. Open for the plan: confirm a row from an earlier walk in `homepage-design-blocked.json` does not re-enter the envelope.
- Discard restores the manifest from the deployed snapshot, so the stamp rolls back with it (C).

## Charting proofs

Free observations, A, 2026-12-01, main 01b06a57e2, bun 1.4.5, identity: local checkout, no secrets.

- P4 · `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` → 83 pass, including the blocked-after-one-repair case. Limits: shows today's rule, not the new one.
- P5 · `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` → 30 pass; `holdsAllowance` cases with `repairs_used` 0 and 1 present. Limits: no ledger-cycle input exists there yet. `verify-rendered-review.ts` reads the ledger (`readNetworkLedger`) but does not import `openCycleSite`.
- P6 · `check-site-design.ts` reads `<artifact_root>/00-network/homepage-design-specs/<site>.yaml` for `pinning` (source read). Limits: does not compare bookkeeping fields today.

## Taken

A's pick under Full autopilot, 2026-12-01, not operator words: **1a**. Signpost 5a decided it: fix at the owning boundary (the design lane's own limit check) and remove the second copy (one shared function for both readers). Operator values: systems thinking. The count needs an outflow tied to the walk, not to the most expensive action. Rejected 1b (wrong owner, misses other cycle openers), 1c (no trusted marker, leaves automatic findings blocked), raising the limit (moves the cliff), reset on acceptance (B: repeats inside one walk). Consultants: B 1a with R6/R7 adopted, C 1a with its pitfalls adopted. No standing dissent.

Binding parts: the shared function and its rule above, used by design-prep D6 and `mergeVarietyFindings`; `repair_cycle_id` written for every unit (repair: the site's open cycle id or null; rebind: the manifest's value unchanged; create and redesign: the open cycle id or null with `repairs_used: 0`); an absent field reads as null; `sitePackageHash`/`sitePackageHashSync` leave the field out of the hashed object; `check-site-design.ts` refuses a manifest whose `cycle`, `revision`, `repairs_used` or `repair_cycle_id` differs from its spec; no ledger means no open cycle.

Correction 2026-12-01, A's (final-shape check, slots/map-final-check-B.md D1–D4, map-final-check-C.md 1–2):
- Rule: a site holds its repair when `repairs_used < DESIGN_REPAIR_ALLOWANCE`, or when it has an open cycle and its recorded `repair_cycle_id` (absent reads as null) differs from that cycle's id. No open cycle (a live peer outside the walk, or no ledger) means only the count decides. Reason: `verify-rendered-review.ts` `mergeSites` holds every packaged site; without the guard a closed peer stamped in an earlier cycle would take a request `design-prep.ts` never serves (B D1, C 2).
- Spec agreement in `check-site-design.ts`: compares `cycle`, `repairs_used` and `repair_cycle_id` only when the site's spec exists, its `revision` equals the manifest's `revision` (the package answers that spec), and the key is present in the spec. Otherwise it stands down, like `SITE_PACKAGE_PINNING`. Reason: between emit and save the spec is ahead of the manifest, and ad hoc runs (`dev-render-satellite` contract) must not refuse a sound package (B D2, D3); fixture specs carry no bookkeeping keys (C 1). Accepted limit: a worker that miscopies `revision` itself escapes the comparison.
- Open for the plan: `.claude/workflow/scripts/lib/homepage-lookalike.ts` copies site-1's package to site-2, rewriting `revision` and `repairs_used` but keeping `cycle` and any stamp; it must stay consistent with site-2's spec wherever the save check runs (B D4).

Correction 2026-12-01, A's (leaf review, slots/leaves-review-B.md B5–B8, leaves-review-C.md): `repair_cycle_id` sits at the spec's top level in `SITE_KEYS`, with no copy in `repair` (B6, C); `network-text/index.ts` `SITE_PACKAGE_DECL` gets `repair_cycle_id: 'not text'` (B5); the rule text lives only in the site-design rule list, never in a subroutine (C); the units/site-design.md example manifest carries the field (B8); `record-homepage-chain.ts` stays unchanged (B7); `homepage-lookalike.ts` and its test are conditional owned surfaces (C).
