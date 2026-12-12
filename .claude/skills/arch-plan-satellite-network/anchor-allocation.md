# Anchor Allocation

## One Link Per Site

Every satellite site carries exactly one client link. The planner never emits
per-page client links beyond the placement rule for the site's assigned
position. Allocation runs on a fresh plan only; an update run keeps each
site's recorded link plan (see `arch-plan-satellite-network` SKILL.md) and
assigns no anchors.

1. `planned_total = site count`: a fresh plan covers every site, one link each.
2. Compute desired final counts by largest-remainder rounding over
   `anchor_distribution[type] * planned_total`. Tie order: `branded`,
   `partial_match`, `naked`, `exact_match`.
3. Assign per placement:
   - `rank` sites take `branded`.
   - `footer` sites take `branded` or `naked`.
   - `partial_match` is valid only on `home` sites.
4. Assignment order: rank first, then `partial_match` to home sites, then
   footer, then the remainder to home. Ties resolve through `hashOrder`.
5. Anything unplaceable (`exact_match > 0`, or `partial_match` with no home
   site) halts `ANCHOR_MIX_UNPLACEABLE` naming needed and available counts.

## Summary

`anchor_summary` in each 0.2.0 link plan sums to 1: the single link the site
received. An update run keeps the recorded summary with the recorded plan.

## Anchor Words

Assignment decides the type; the fit file decides the words. A fresh plan
writes the judged `client_links` words from `dilutor-eligibility.json`
verbatim for every off-rank `branded`/`partial_match` site and refuses
(`MISSING_REQUIRED_INPUT` naming `client_anchor_text`) when they are absent.
Rank sites keep the client's name, naked sites keep the bare host, and
exact_match keeps the page title. An update run carries each body-placed
page's published words into its recorded link plan: the words the deployed
snapshot's page (`04-content/pages/<slug>.md`) links the client host with
become that page's `anchor_text` and `body_link_planning.suggested_anchor`,
beside the retargeted URL. A snapshot page with no client-host link keeps
the plan words, more than one refuses naming the site and page, and footer
links keep the plan words because they render from the plan.
