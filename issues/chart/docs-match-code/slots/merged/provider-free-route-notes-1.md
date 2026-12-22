# Merged: provider-free-route-notes-1

Skipped relabelling: one consultant return. Seat B, address t6qp, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-46-28-055Z_fbcc21a2-2d14-4bbe-b950-0f3d8fbb9f68.jsonl, collected 2026-12-17T22:48:26Z. A's note: slots/provider-free-route-notes-1-A.md. Points tagged [A] and [B].

## Q1. Does #1079 get any change in the framework?

### Options
- 1a [A][B] Change nothing. Close #1079 with two outcomes: lists and keyword language fixed on main; a new local site without DataForSEO stays unsupported, declined as a feature. Cost: an operator can set up the project and gather records before meeting the requirement in Phase 1 step 4.
- 1b [A][B] One prerequisite line under `## Prerequisites`. Cost [A]: a second copy of the fact at `:767`, the only integration line in a section that lists skills and folders. Cost [B]: `admin-select-blueprint` lists names and copies the chosen file (SKILL.md:59-65), so the section is not shown before selection and gives no earlier notice.
- 1c [A][B] A second route. Cost: a replacement source would have to supply validated facts, place mappings and keyword evidence through four phases and their checks. No such source is named in the report.

### Facts
- F1 [B] The requirement sits in Phase 1 Info Gathering step 4 (`local-business-website.md:757`, `:767`), not Phase 0. Carried; the fork's Question is corrected.
- F2 [A][B] Country lists follow `--country` (`:768`; `integrations/dataforseo/commands/locations.ts:32-47,77`), keyword language comes from records or the operator (`arch-research-keywords/subroutines/prep/language.md:9-16,22-26`). Read at origin/main 77388da279 [A] and b897f90183 [B], 2026-12-17.
- F3 [B] Downstream phases do not call DataForSEO; they check files it produced (`check-business-facts.ts:37-46,53-54,84-91`, `arch-create-ia/SKILL.md:259-263,334-354`, `arch-create-wireframe/SKILL.md:72-88,96-99,266`). Competition reads Google in the operator's Chrome (`arch-extract-competition-data/SKILL.md:69`).

### Pitfalls
- [A] A close that reads as "won't fix" with no path. Removed by the close comment naming what is fixed, where the requirement is stated, and that Croatia is covered.
- [B] P1 Claiming a Croatian office lookup works because the Croatian lists download. Removed by limiting the close to configurable country and keyword language; the English business-info lookup stays untested.
- [B] P2 Suggesting a jump to wireframing. Removed by not suggesting it: re-entry selects a phase, not its inputs.
- [B] P3 Saying every phase calls DataForSEO. Removed by wording per F3.

### Open question
- [B] Q2 Did a Croatian office lookup fail with English business-info on a credentialed run? Not carried as a fork. Ground: INTAKE.md #1079 says DataForSEO "was unavailable and the operator had chosen not to use it", so no lookup ran; no record of a failure exists. It goes in the close comment as untested.

### A's leaning
1a, with B's F1, F3 and pitfalls P1 to P3 in the close comment.

### Not carried
- [A] "Phase 0 step 4": wrong phase, replaced by F1.
- [A] "every local-site phase reads DataForSEO output" (fork Question research line): imprecise, replaced by F3 wording.

### Positions differ
None on the pick.

## Rebuttal: provider-free-route-rebuttal-1 (2026-12-17)

Seat B, address t6qp, relabelling skipped, return slots/provider-free-route-rebuttal-1-B.md, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-46-28-055Z_fbcc21a2-2d14-4bbe-b950-0f3d8fbb9f68.jsonl, collected 22:49:03Z.

- [B] D1 against A's pitfall wording "Croatia is covered": carried. The close names the supported inputs (country lists, keyword language) and leaves the English business-info office lookup unverified.
- [B] D2 against F3 "files it produced": carried. DataForSEO supplies source data; the keyword skill writes `phrases.yaml`, competition writes its report from Google reads, IA writes the page plan. A replacement would have to supply those artifacts' inputs, and downstream checks enforce artifacts, not the provider.
- [B] D3 against the Q2 ground "no lookup ran": carried. The ground becomes "no failed lookup was reported".
