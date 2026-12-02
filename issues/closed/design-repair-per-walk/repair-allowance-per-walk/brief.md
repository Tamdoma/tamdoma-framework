# Brief: repair-allowance-per-walk

## What

The one-design-repair allowance counts per walk (update cycle) instead of per package lifetime. The site package manifest records the update cycle its repair was spent in (`repair_cycle_id`). One exported function beside `DESIGN_REPAIR_ALLOWANCE` in `_shared/libraries/homepage-design.ts` decides whether a site holds its repair, and both readers use it: `design-prep.ts` (the D6 block) and `verify-rendered-review.ts` `mergeVarietyFindings`. `check-site-design.ts` refuses a saved package whose bookkeeping fields disagree with the spec it answers. A launched site in a new update cycle with a pending design review request gets a scoped repair unit, not a blocked row.

## Why

Tamdoma/tamdoma-framework#951: `repairs_used` only resets on a full redesign, so a site that used its repair before launch is blocked from any small post-launch fix (sincerelyskin site-5 shipped a visible flaw). The allowance exists to bound the review → repair → review loop inside one walk; its count needs to drain when the walk ends. The same limit is checked by two scripts with their own copies, which a one-sided fix would split.

## Done-criteria

1. #951's reproduction passes: a ledger with an open update cycle `C2` for site X, X's manifest `repairs_used: 1` with `repair_cycle_id` absent or naming an earlier cycle, and a pending `design-review-request.json` → `design-prep.ts` emits a repair unit for X whose spec carries `repairs_used: 1` and `repair_cycle_id: C2`, and writes no blocked row for X. Proven by the leaf's own test, failing on the base first.
2. Inside one walk the bound holds: X's manifest `repairs_used: 1, repair_cycle_id: C2` with C2 still open and a new request → a blocked row and no unit. With no ledger (`--root`) or no open cycle for X, `repairs_used: 1` → a blocked row, whatever the stamp. Proven by the leaf's own test.
3. A home-hero rebind in a new walk carries the manifest's `repairs_used` and `repair_cycle_id` unchanged into its spec and is not blocked. Proven by the leaf's own test.
4. `mergeVarietyFindings` gives the same answers through the same function: a same-design pair where member A has an open cycle and an earlier-cycle stamp with `repairs_used: 1` puts the request on A; a peer with no open cycle and `repairs_used: 1` (any stamp) never takes the request and gets a blocked row when no member holds. Proven by the leaf's own test.
5. `design-prep.ts` and `verify-rendered-review.ts` hold no comparison of `repairs_used` against `DESIGN_REPAIR_ALLOWANCE` outside the shared function (writing `repairs_used` values and type checks stay) (B). Shown by the diff.
6. Every package hash stays the same: `sitePackageHash` and `sitePackageHashSync` give identical digests for a manifest with no `repair_cycle_id` and the same manifest with any `repair_cycle_id` value, and the digest of a manifest without the field equals the base's digest. Proven by the leaf's own test.
7. `check-site-design.ts` refuses, with a named violation code, a package whose manifest `cycle`, `repairs_used` or `repair_cycle_id` differs from its site spec when the spec exists, its `revision` equals the manifest's, and the key is present in the spec; it passes the same package when they agree, and does not compare when the spec is absent, the revisions differ or the key is absent. One deliberate break (a mismatched `repair_cycle_id`) turns its test red. Proven by the leaf's own test.
8. The design worker instructions (`subroutines/units/site-design.md`, including its example manifest, and `subroutines/repairs/site-design-repair.md`) tell the worker to copy `repair_cycle_id` from the spec beside `cycle`, `revision` and `repairs_used` (B). The new check-site-design rule text lives only in the site-design rule list in `_shared/libraries/site-design.ts`, which reaches both subroutines through the existing context delivery; no subroutine holds a copy (C).
