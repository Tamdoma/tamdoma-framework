# Review A: writers-write-the-spec-sections

check.review, slot A, 2026-11-24. Base 4055186fd7, reviewed head fc7d3737d4.

Verdict: **fix**

## Verification evidence

I ran no new check. The head has no change since implement's runs, and every proof ran on fc7d3737d4 or on a commit whose inputs did not change after it (`implementation/report.md`):
- `akrogon verify` on fc7d3737d4: green.
- `check final-spine: 0`, 194 pass.
- `check spine-spec-sections: 0`, 3 pass.
- `check final-check-writing-pages: 0`, 58 pass.
- C6 scans `removed-heading-pointers-final` and `contracts-templates-pointer-final`: both exit 1, meaning no match.

Paid activity: the kept log shows one `capture-website.ts --case spec-sections` run with three sessions (prep, write-1, verify) and 1.73 USD. The report records the same run, the grant and the cost. Nothing is unexplained.

## Fixes

### F1. core-contact tells the writer to drop the contact facts real prep writes

- Where: `.claude/skills/write-content/subroutines/units/core-contact.md:124`.
- Defect: U3 added "When none of these is present, write no contact detail and invent none." This is not in brief criterion 5, design point 1 or plan D5. "These" means `inputs.offices`, `inputs.email`, `inputs.address` and `inputs.hours`.
- Realistic source: real prep output for a local contact unit, the committed happy recording `.claude/hooks/tests/fixtures/client-voice-spine/website/happy/artifacts/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml`.
  - The contact facts sit at `business.phone` and `business.email` (lines 18-19) and at `location_details.address`, `.phone` and `.hours` (lines 59-62).
  - None of the four named fields exists. `inputs.offices` is absent because that business has no `facts/gbp-profiles.yaml`, and prep's template writes contact data only under `location_details` (`extract-unit-specs.md:417-420`).
- Consequence today: on the next local run, the contact unit sees "none of these is present". Its instruction then says to write no phone, email, address or hours, though the spec holds all of them. The happy contact page, written under the old unit, shows the phone, email and address. This diff removes those details from the site's contact page.
- Criterion hit: brief criterion 5 ("used when present", which adds no ban). It also contradicts writer-brief § 5, which allows facts from the unit spec.
- Repair: delete that last sentence. writer-brief § 5 already forbids invented facts ("No record, no claim"), so nothing else is needed. No locked decision changes. This is a docs fix for B. The reviewing seat reads C5 on the core-contact render, and no test is needed.

## Nits

- N1. The locked core-contact field names (`inputs.email`, `inputs.address`, `inputs.hours`, from brief criterion 5 and design correction point 1) match no field prep writes. Prep writes `business.email` and `location_details.*`. After F1, writer-brief § 5 still lets the writer use those spec facts, so I see no harm today. This seat cannot fix it, because the names are a locked decision. Evidence that would make it a Fix: a recorded contact page that omits a contact fact present in `business.*` or `location_details.*` once F1 is repaired.
- N2. `kit/quickref.md` Quick Checks still says "hook is the display line" and does not name the `hero-minimal` exemption that contracts.md states. The recorded privacy hero is correct (`# Privacy Policy`, then the date), so I see no harm. Evidence that would make it a Fix: a hero-minimal page whose recorded hero gains a hook that its brief did not ask for.
- N3. The unit files list `seo.description` as used-when-present, but contracts.md's custom-page block still lists it as required. A's report already notes this drift. Evidence that would make it a Fix: a custom-page spec without `seo.description` that one of the two documents fails.
- N4. R2: `validate-handoff-schema.ts` still requires `business.usps` for 7 unit types that now treat it as optional. The base already behaved this way, the file is outside the owned surfaces, and this diff does not make it worse. Evidence that would make it a Fix: a real business with no USPs whose write handoff the validator refuses.

## Judged and accepted

- G1 checker (`check-writing-pages.ts`):
  - `heroH1Issues` runs only when the spec's first section matches `^hero(-|$)` and its marker is on the page.
  - A missing marker is already reported as `section-missing`.
  - Comparing the H1 with `inputs.seo.h1` is a literal contract with a named source (design G1), so it is not a proxy for a model's choice.
  - The 12 cases and the CLI step cover a missing H1, a different H1, a missing seo.h1, `hero-minimal` and a non-hero first section.
- writer-brief § 4, § 5 and § 7, contracts.md, quickref.md, templates.md, SKILL.md and the prep paragraph match D1-D9 and the design text.
  - Pointer check: `_shared/subroutines/loading/context-files.md:138` and `kit-quickref.md:89` still list `kit/templates.md`. The file still exists and holds Reusable Blocks, so neither pointer is dead.
- The 17 unit files each have one "Write the Page" step that defers to § 4 and adds no section.
  - The removed non-structural rules listed in the report are D4 removals or are covered by writer-brief § 2, § 5 or § 7.
  - product-page's purchase-fact rules, custom-page's child and status-page rules and commerce-functional's page_function coverage are kept.
- Recording, model-choice reading on the spec-sections run:
  - The service page has all 18 sections in spec order, with content in every one.
  - Its hero has the full form: H1 = seo.h1, then the hook, the value line and the CTA line.
  - It never mentions "Dry needling".
  - The Handoff Notes name the topics the records lack (parking, transit, reviews) instead of inventing them.
  - The privacy hero holds only the H1 and the effective date. This matches C2 and C3.
- The recording is driver-written, and the replay runs after it was committed. The fixture README describes the case and when to recapture it.
- No `AREA.md` is in the diff. Doc page for the changed checker behavior: `test-verify/subroutines/verify/content-writing-coverage.md` describes findings by `check` kind (`structure`) and not by rule, so no documented behavior changed.
