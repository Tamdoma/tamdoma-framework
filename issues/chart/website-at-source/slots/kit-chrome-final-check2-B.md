# kit-chrome final-shape check 2, slot B

Read 2026-11-23. `FW/` = `.claude/skills/`, `BUF/` = the Buffalo walk root. Two defects, two notes. The other lines hold.

## X1 (1a offices) Office ids must not come from the profile file

The correction takes `id` from `facts/gbp-profiles.yaml`. That file is optional and its phone is nullable.
- `FW/test-audit-live-site/scripts/evidence/records.ts` `gbpOffices` returns an empty map when the file is missing.
- `FW/admin-add-business-records/scripts/business-facts.ts` `GbpOffice` has `phone: string | null`.
- Seed #845 names the source as offices under `.spec/shared/business/locations/`.

Consequence: a business with `locations/*/info.md` and no profile file gets zero footer offices, which is the seed's defect again. An office with a null profile phone gets no `phoneHref`. Fix: list offices from `locations/*/`, and join `office_type` and the dial number when a profile exists.

## X2 (1a offices) Phone has two sources and the profile value is not E.164

Display phone comes from `info.md`, `phoneHref` from the profile. Buffalo's profile stores `+1716-800-2847`, with hyphens (`BUF/.spec/shared/business/facts/gbp-profiles.yaml`). The verified footer has `tel:+17168002847` (`BUF/website/src/data/shared/footer.json`).

Consequence: nothing stops the shown and dialed numbers from differing. The leaf should state the normalization and halt when the two records' digits disagree.

## N1 (1a offices, low severity) The heading is not the verified name

`info.md` headings read "Buffalo Office", "Niagara Falls Office", "Sanborn Office". The verified footer shows "Buffalo NY", "Niagara Falls NY", "Sanborn NY". The heading is free text with no schema.

Consequence: new walks render a different label than the verified fix.

## N2 (3a selector, low confidence) CSS cannot express the check's whole-block exemption

The check skips whole-block links. The CSS rule over the same list still styles them. Buffalo's verified rule left `li` out (`BUF/website/src/styles/variant.css:38`). Unproven: a narrow grep found no unclassed link-only `li` in Buffalo.

Consequence: link-only list items gain underline and link color.
