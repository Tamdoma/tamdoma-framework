# Review B: contact-page

Base: f79182091c11429755a51b822ce6e0030ec5f6c5. Reviewed head: 5502ea85a7a57fa9d6093eea90b23caa3b3c0c14.
Debate: no (no positions/rebuttals expected). Blind: peer review not read.

## Coverage

408 files changed, no AREA.md in the diff. Checked the diff's key hunks directly:
vocabulary profiles/layouts, planner halts and draws, sitemap emission, brief
join, form module, footer variants, sitemap/nav gates, pool sizing, both
writing docs, the anatomy fixture and schema, mapping cells, frozen closures,
and the e2e for mocks (zero). Suite evidence below is the implementation
report's, run on this exact head with no code change since; nothing rerun.

- C1: mix/rules/kinds admit contact; slug draw without replacement with peer
  reservation; halts name pool path, required, available; pool sized to the
  network sum. Verified in code plus build-pools tests (29 pass).
- C2: renderer-owned form, method get, thank-you action, zero name attributes,
  required plus typed inputs, no script or third-party URL. Verified in code.
- C3: thank-you entries nested under contact with noindex; schema gain;
  sitemap.xml/nav exclusion plus robots meta; per-site copy; thank_you through
  all seven vocabulary surfaces. Verified in code plus green suites.
- C4: contact link in both footer variants via the shared module (covers
  thank-you and 404). Verified in code plus e2e.
- C5: 3 profiles each with a textarea, 2 layouts; draw without replacement
  with peer reservation following the seed-fed-blacklist lesson shape;
  persisted on sitemap entry and brief (initial and update); oversize halts
  naming both numbers; rerun byte-identical in the e2e.
- C6: doc defects below; schema mapping correct; partner_business contact
  byte-identical; no invented facts.
- C7: 1.2.0 frozen via the sanctioned script with passing expectations;
  old closures carry data-mirror syncs only (render.js untouched, verified);
  recorded-version logic untouched.
- C8: e2e runs the real pool build, plan, brief prep, assemble CLI, frozen
  render, and build over five sites; 4 pass, 394 expects; temp root kept.
- C9: parity, contracts, and selftest green on this head.

Docs: footer behavior has no enumerating doc page (slot name only), so no
stale footer claim exists. `process.md` enumerates no cells. Dispatch rows,
quickref count, and batch units all updated.

## Findings

F1: `page-kind-contact.md` step 3 says the form "sends the message on to the
site's owners". The form sends nothing anywhere by QU-O1 (no named fields,
recorded silence limitation). A writer following this doc prints a false
delivery promise. Cites C6 and design QU-O1. Repair: reword step 3 to describe
filling in the page's form without claiming transmission or delivery.

F2: `page-kind-contact.md` references
`page_kind_anatomy.contact.conditional_sections`, a path that does not exist.
The anatomy schema allows required/optional sections only, and the fixture
correctly lists nap-block/hours/map-placeholder under optional_sections.
Cites C6 and `page-kind-anatomies.schema.json`. Repair: follow the about-doc
pattern — drop the conditional_sections line, keep the entity_intake gating
prose over optional_sections.

N1: the e2e negative case titled "halts CONTACT_POOL_TOO_SMALL at pool build"
halts at plan, not at pool build (pool built, then truncated). The pool-build
stage is covered separately — short observations halt POOL_COUNT_INSUFFICIENT
in the pool tests. Rename the case or extend it with the short-observations
shape. Behavior is correct and covered; title only.

N2: `renderer_upgrade` of a pre-contact sitemap halts CONTACT_PAGE_MISSING.
Loud and safe, and pre-contact upgrades belong to the unsettled migration
outside locked scope. Recorded; no action required.

## Verdict

fix — F1 and F2 are one-file doc repairs with no further verification burden
beyond the existing suites.
