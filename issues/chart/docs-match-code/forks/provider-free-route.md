# Provider-free route for #1079

## Question

Q1. Does #1079 get any change in the framework, now that the country lists and the search language are fixed on main?
Research: better-than-training. Read 2026-12-17 at origin/main 77388da279: `.claude/workspaces/website/blueprints/local-business-website.md:767` (Phase 1 Info Gathering step 4: both DataForSEO names must be in the project `.env`, run `doctor` first), `:768` (`--country <country the research covers>`), `:843` (keyword research is paid DataForSEO), `:1795` (Prerequisites lists skills and folders, no integrations); `.claude/skills/admin-add-business-records/scripts/check-business-facts.ts` needs both location lists and profiles (map B T8/Q9); `arch-create-ia` refuses a missing phrases file (map B Q9). Finding: every local-site phase from business facts to IA reads DataForSEO output, and the blueprint already says so in Phase 1 Info Gathering before any paid step. It changed the question from "build a route" to "close, or add one more statement of the requirement".
- 1a. Change nothing. Close #1079: country and language fixed on main (chart research-language, #1076), the provider-free route declined because profiles, coordinates, location codes and volumes all come from DataForSEO, which covers Croatia, and the requirement is already stated at Phase 1 step 4. Reason: signposts 4a and 3a. Cost: a project that refuses DataForSEO still cannot walk the blueprint.
- 1b. Add one prerequisite line under `## Prerequisites` naming DataForSEO and the stop when the operator declines it. Reason: the operator sees it at blueprint selection, before Phase 0. Cost: a second copy of a fact already at line 767, which has to be kept in step.
- 1c. Build a route without DataForSEO through business facts, keywords, competition and IA. Reason: the reporter's expected behaviour. Cost: a second path through four phases and their checks, kept in step forever (signpost 4a).

### Carries

- Signposts (A's picks, full autopilot): 3a remove the cause with what the repo has, prefer deleting a second copy over adding; 4a close a report when main already fixes it or the only fix is a second path beside a working one; 5a free local proofs only.
- Map: issues/chart/site-check-truth/slots/merged/map.md P30, P31, P32 and its rebuttal section (nothing disputed on P24 to P32).
- Operator, switch-on 2026-12-17: "Easiest, most elegant solutions that won't pollute the codebase. Simplicity, clarity, elegance."

## Findings

- Merged notes and rebuttal: slots/merged/provider-free-route-notes-1.md (batch provider-free-route-notes-1, relabelling skipped, seat B; rebuttal provider-free-route-rebuttal-1, seat B). Both seats pick 1a.
- [B] The requirement sits in Phase 1 Info Gathering step 4 (`local-business-website.md:757`, `:767`). Carried; the Question above is corrected.
- [B] `admin-select-blueprint` lists names and copies the chosen file (SKILL.md:59-65), so a line under `## Prerequisites` gives no earlier notice. Second ground against 1b.
- [B] Downstream phases check artifacts, not the provider: the keyword skill writes `phrases.yaml`, competition reads Google in the operator's Chrome, IA writes the page plan; DataForSEO supplies the source data for facts and keywords.
- [B] The close must not claim a Croatian office lookup works: the Croatian lists download free, but the English `business-info` lookup is untested here, and no failed lookup was reported. Business-info `language_code en` stays (map B Q8).
- No standing dissent.

## Taken

A's pick under Full autopilot, 2026-12-17, not operator words: 1a.

Reason: signpost 4a (main already fixes the lists and the keyword language; the only remaining fix is a second path beside a working one) and 3a (1b adds a second copy of the requirement already stated at Phase 1 step 4, and the selector does not show that section first). Rejected: 1b for the second copy and no earlier notice; 1c for a new feature through four phases with no named replacement source.

Close comment for Tamdoma/tamdoma-framework#1079 at the handoff review, carrying B's wording corrections: country lists and keyword language fixed on main; a local site without DataForSEO declined as a feature, with where the requirement is stated; the English business-info lookup untested.
