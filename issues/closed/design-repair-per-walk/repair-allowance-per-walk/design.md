# Design: repair-allowance-per-walk

## Binding decisions, verbatim

### repair-allowance-walk (issues/chart/satellite-design-repair/forks/repair-allowance-walk.md)

Question: When should a site get a fresh small design repair?

Answer (A's pick under Full autopilot, 2026-12-01, not operator words): **1a**, one repair per site per walk. Signpost 5a decided it: fix at the owning boundary (the design lane's own limit check) and remove the second copy (one shared function for both readers). Operator values: systems thinking; the count needs an outflow tied to the walk, not to the most expensive action. Rejected 1b (republish resets `repairs_used`: wrong owner, misses other cycle openers), 1c (operator requests skip the limit: no trusted marker, leaves automatic findings blocked), raising the limit (moves the cliff), reset on acceptance (repeats inside one walk). Consultants: B 1a, C 1a. No standing dissent.

Binding parts: the shared function and its rule, used by design-prep D6 and `mergeVarietyFindings`; `repair_cycle_id` written for every unit (repair: the site's open cycle id or null; rebind: the manifest's value unchanged; create and redesign: the open cycle id or null with `repairs_used: 0`); an absent field reads as null; `sitePackageHash`/`sitePackageHashSync` leave the field out of the hashed object; `check-site-design.ts` refuses a manifest whose bookkeeping differs from its spec; no ledger means no open cycle.

Correction 2026-12-01, A's (final-shape check):
- Rule: a site holds its repair when `repairs_used < DESIGN_REPAIR_ALLOWANCE`, or when it has an open cycle and its recorded `repair_cycle_id` (absent reads as null) differs from that cycle's id. No open cycle (a live peer outside the walk, or no ledger) means only the count decides. Reason: `verify-rendered-review.ts` `mergeSites` holds every packaged site; without the guard a closed peer stamped in an earlier cycle would take a request `design-prep.ts` never serves.
- Spec agreement in `check-site-design.ts`: compares `cycle`, `repairs_used` and `repair_cycle_id` only when the site's spec exists, its `revision` equals the manifest's `revision`, and the key is present in the spec. Otherwise it stands down, like `SITE_PACKAGE_PINNING`. Reason: between emit and save the spec is ahead of the manifest, and ad hoc runs must not refuse a sound package; fixture specs carry no bookkeeping keys. Accepted limit: a worker that miscopies `revision` itself escapes the comparison.
- Open for the plan: `.claude/workflow/scripts/lib/homepage-lookalike.ts` copies site-1's package to site-2, rewriting `revision` and `repairs_used` but keeping `cycle` and any stamp; it must stay consistent with site-2's spec wherever the save check runs.

Accepted cost (fork Challenge check): a site that spent its repair during a first walk still open when this lands, with no stamp on its manifest, can get one more repair in that walk, once per such site.

### Session signposts (issues/chart/satellite-design-repair/forks/signposts.md, A's picks)

- 5a: fix at the owning boundary and remove the second copy; the outcome check is fixed before any preflight step is added.
- 4a: the current product contract is truth over old tests. The existing `design-prep.test.ts` case "a review request after the one cycle repair reports blocked, whatever the revision" stays true inside one walk; keep it, add the new-walk case.
- 3a: new suites go in `framework:verify:core`. This leaf adds no suite; its tests live in `test:homepage-design` (via `framework:verify:rest-c`) and `test:audit-satellite-network:unit`, both in core.
- 7a: no live outside changes.
- Excluded: signposts 1, 2, 6, 8 do not apply.

### Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation here: every criterion has one right answer (counts, ids, presence), so scripts decide and tests prove them at the CLI or exported-function boundary with producer-shaped fixtures (a ledger with `update_cycles` built the way `update-cycle.ts` writes it, manifests the way the worker writes them). The bug fix shows its test failing on the base. Writer and checker share one rule: the shared function is the only definition, the worker instructions state the check-site-design rule, and tests keep independent expected values. No model or outside call, no machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/libraries/homepage-design.ts`: export the shared function beside `DESIGN_REPAIR_ALLOWANCE`, taking the manifest's `repairs_used` and `repair_cycle_id` and the site's open cycle id (or null).
- `.claude/skills/_shared/libraries/site-design.ts`: manifest parse accepts optional `repair_cycle_id` (string or null; absent reads as null); `sitePackageHash` and `sitePackageHashSync` drop the key from the hashed object (omit it, never set it to null).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: `readPackage` reads the stamp; the open cycle id comes from `openCycleSite(ledger, siteId)` (already imported; null when `ledger === null`); D6 calls the shared function; the unit spec carries `repair_cycle_id` per kind as bound above.
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`: `mergeSites` carries each site's stamp and open cycle id (from the ledger it already reads with `readNetworkLedger`); `mergeVarietyFindings` `holdsAllowance` calls the shared function.
- `.claude/skills/_shared/scripts/check-site-design.ts`: the spec-agreement rule beside `SITE_PACKAGE_PINNING`, reading the same spec path, with a new violation code and its rule text in the site-design rule list.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` (copy instruction and the example manifest JSON), `subroutines/repairs/site-design-repair.md` (copy instruction). The rule text stays out of both: `site-package-rules-context.test.ts` refuses a designer subroutine holding a copy of the rule list (C, B).
- `.claude/skills/_shared/libraries/network-text/index.ts` `SITE_PACKAGE_DECL`: an entry `repair_cycle_id: 'not text'`. Without it typecheck fails, and a text classification would raise false `SITE_PACKAGE_TEXT_REPEAT` findings, since one walk's cycle id is the same on every site (B).
- Conditional: `.claude/workflow/scripts/lib/homepage-lookalike.ts` and `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts`, when the plan finds the copied package must align `repair_cycle_id` with site-2's spec (C).
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`: `repair_cycle_id` joins `SITE_KEYS` at the spec's top level beside `cycle`, `revision` and `repairs_used`, which every unit (create and redesign included) carries. The `repair` object gets no copy, so `REPAIR_KEYS` is unchanged (B,C).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` step Merge: the allowance sentence names the per-walk rule.
- Tests in the existing suites listed above.

State changes and their consumers:
- New manifest field `repair_cycle_id`: consumers `site-design.ts` parse (`SITE_PACKAGE_MANIFEST` rule text), `sitePackageHash`/`Sync`, `design-prep.ts` `readPackage`, `verify-rendered-review.ts` merge site map. The renderer and build record consume the package hash, which does not change.
- `record-homepage-chain.ts` asserts `manifest.repairs_used === 1` after its repair stage. It stays unchanged: the assertion stays true under the per-walk rule, and signpost 7a keeps that granted paid script from running (B).
- `homepage-lookalike.ts` (see correction): Open for the plan.
- Blocked rows in `00-network/homepage-design-blocked.json` hold the gate only through each round's envelope (`rendered-review-verify.md` Gate hold). Open for the plan: confirm a row from an earlier walk does not re-enter the envelope once the new walk's request is written.
- Discard (`admin-satellite-discard`) restores the site root from the deployed snapshot, so the stamp rolls back with the manifest; no change.

Exclusions: `republish.ts` and `update-cycle.ts` (read only, never write design files); the package `cycle` meaning (redesign generation) is unchanged; `record-design-step.ts` (leaf record-step-from-handoff, issue design-step-record); `DESIGN_REPAIR_ALLOWANCE` value stays 1.
