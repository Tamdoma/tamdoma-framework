# High and satellite-low lists, merged (A + B + Fable)

Operator-directed pins, not measured gains. Tags: (A), (B), (F) = Fable subagent.

## H · High list
- All three: `test-audit-journey-strategy` (19 of 21 strategy phases, R0-R7, report synthesis), `arch-create-ia` (website architecture).
- Two of three:
  - `arch-create-wireframe` (B, F; A borderline): the parent decides which sections every page template needs. Per-template fill runs in `arch-template-build-batch`, which stays medium.
  - `admin-design-mini-blueprint` (B, F; A borderline): pure planning of a one-off phase plan.
  - `write-draft-landing-copy` (B, F; A borderline): VOC synthesis and persuasion strategy before drafting.
  - `test-audit-technical-seo` (B, F): diagnoses a live site and ranks fixes. Its batch workers `test-meta-tag-batch` and `test-schema-batch` stay medium.
- One of three, recommended medium:
  - B only: `write-content`, `write-draft-pitch-copy`, `design-create-design-system`, `design-create-mockup`, `design-variant-batch`, `dev-build-astro`, `meta-create-blueprint`, `arch-design-landing-wireframe`.
  - Against: `write-content`'s writing runs in `write-batch`, and pitch copy drafts from an approved outline (F). The design system is shared with the satellite blueprint, and after the homepage chart it holds only client facts (F, A). Variant builds are what the homepage chart just reworked, with no evidence that medium fails.

- H-A (recommended): the 6 skills from "all three" and "two of three".
- H-B: B's 14, which adds the design, build, content and framework skills. More cost on every website run.

## S · Satellite low list ("low effort is enough on satellite websites")
- Low, at least two agree it is safe: `write-satellite-content` (plus its API call, already decided), `arch-differentiate-satellite-anatomy`, `arch-discover-page-schema`, `design-bootstrap-image-slots`, `write-satellite-publish-cadence`, `cast-satellite-status-report`, `admin-satellite-status`.
- Keep medium, all agree: `test-audit-satellite-network` (deploy gate), `dev-cf-domain-purchase`, `dev-cf-pages-deploy`, approve/reject/resume/republish, all decommission skills, `arch-discover-providers` and `write-network-link-plan` (web research with citations).
- Split, recommended medium: `dev-anonymize-dom` (B: must preserve reference integrity; F: deterministic), `admin-satellite-mark-handoff` and `admin-satellite-publish-cadence` (A, B: state changes; F: thin wrappers).
- Shared skills the satellite blueprint reuses (`design-create-design-system`, `dev-build-astro`, `test-audit-design-impeccable`) cannot go low for satellite work only, because effort is one pin per skill. (B, F)

- S-A (recommended): the 7 lows above ship on your call, like the high list, and get checked along the way.
- S-B: only `write-satellite-content` goes low (narrow reading of your note). Others stay medium until a paired check passes.

## Rebuttal resolution (slots/high-list-rebuttal-B.md)
- D1 held: B keeps `arch-design-landing-wireframe`, `meta-create-blueprint` and `write-content` on high. A and F keep them medium. Presented as H-B (9 skills) against H-A (6).
- D2 accepted, corrected positions: low endorsed by A and F for `write-satellite-content`, `arch-differentiate-satellite-anatomy`, `write-satellite-publish-cadence`; by F only, with B calling them conditional candidates, for `arch-discover-page-schema`, `design-bootstrap-image-slots`, `cast-satellite-status-report`, `admin-satellite-status`.
- D3 accepted: shipping satellite lows without a pre-ship check changes W4-A, whose only exception is the high list. Presented as a change for the operator to choose.
