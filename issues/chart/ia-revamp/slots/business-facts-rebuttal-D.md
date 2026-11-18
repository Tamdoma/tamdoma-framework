# Rebuttal: business-facts, slot D

2026-11-15. Disagreements only. Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude/` unless stated. Everything not listed: no disagreement.

## RB1. R2, identity guard (I change position)

P16 breaks my address guard. Phone is the right guard.

Website URL should not be a pass condition. A new client may have no site, and a rebuild changes routes.

Phone has one gap: offices sharing one number. Then the operator confirms the place id by hand.

## RB2. Open questions, "generic categories never become H2" (misattributed)

I proposed no such rule. A rule needs a list of "generic" names, which has no source and no existing pattern. It also contradicts Taken 3a (one lock per secondary category, label word for word).

The fit that needs nothing new: the client deletes the junk category from the profile, then the office is re-read.

## RB3. Q3, halt code is a real difference and is not listed under "Where slots differ"

`MISSING_BUSINESS_DATA` (D) and `MISSING_INPUT` (C) lead to different recoveries.

- `workflow/orchestrator/halt.md`, Missing Business Records: the record lane is named only for `MISSING_BUSINESS_DATA` and `PRODUCT_RECORD_MISSING`. It writes the fact into the business folder.
- Same file, "Example: IA Skill Missing Service Categories": `MISSING_INPUT` re-dispatches "with original inputs + service_categories". The answer travels in the handoff and can miss the business folder, against S4.

## RB4. Q3, missing: the partial-file case (my PF3.2)

When the marks file exists and lacks one mark, the lane cannot add it (same section: "refuses to write a file that already exists"). Agent business writes are closed outside the phase named `info-gathering` (`hooks/validation/business-write-gate.ts`). Only the operator's own edit fixes it. The halt must name the stems. Precedent for that shape: `write-content/subroutines/prep/extract-unit-specs.md`, Ecommerce Purchase Facts Admission, `PURCHASE_FACT_MISSING <unit_id> <fact>`.

## RB5. Q1, "No new part" misses two conditions

- Credentials: the runner reads the `.env` of the project it runs from (signposts N8). A client project without both names cannot run the read. `doctor` reports this first.
- `info-gathering` is a user phase, so no skill runs there (`hooks/infrastructure/enforcement/rules/user-phase-gate.ts`, file header). The read is a main-session command. For a project past that phase, such as the fixture, the merged notes name no runner.

## RB6. Missing question from P16

A hidden address suggests Sanborn is listed as a service-area profile. IA's `business_type` is one value per business today. Does the record need it per office?
