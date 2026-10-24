# Intake: business-write-orchestrator

## Scope

Destination: a business record that a later blueprint phase requires (for example `team/overview.md` or product records at `content-writing-prep`) can be added after operator approval without bypassing the business-write hook or re-approving earlier phases (#333). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#333
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#333

# write-content prep halts on missing team and product records, but the user-phase-write hook blocks business writes in content-writing-prep, so the records cannot be added

Source: Tamdoma/tamdoma-framework#333
URL: https://github.com/Tamdoma/tamdoma-framework/issues/333

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

In blueprint `ecommerce-website`, phase `content-writing-prep`, `write-content` prep halted with `MISSING_BUSINESS_DATA: team` because `team/overview.md` was absent. 69 of 84 catalog products also had no record under `products/sample-products/`, so their unit specs would fail with `PRODUCT_RECORD_MISSING`. The operator approved adding the missing records. Writing `team/overview.md` was blocked:

```
[tamdoma][BLOCK][user-phase-write] Phase content-writing-prep does not allow business writes. Business writes open only during info-gathering (plus blank-template writes during project-init).
```

The only sanctioned route back to info-gathering, `enter-blueprint.ts --at <phase>`, refuses while blueprint-mode records are open and resets the progression tuple. Taking it would mean approving IA, wireframes and SEO again just to add three data files. No lane exists for adding a business record that a later phase requires but info-gathering never asked for.

## Location

Consumer Tamdoma/korvat, workspace `website`, blueprint `ecommerce-website`, phase `content-writing-prep` (index 6), 2026-10-20.
- `.claude/hooks/validation/business-write-gate.ts` (permission is `info-gathering` or `project-init` only; every other phase is `denied`)
- `.claude/skills/write-content/SKILL.md:315` and `subroutines/prep/extract-unit-specs.md:189` (`MISSING_BUSINESS_DATA: team`)
- `subroutines/prep/extract-unit-specs.md:683` and `kit/contracts.md:212` (`PRODUCT_RECORD_MISSING`)
- `.claude/workflow/scripts/enter-blueprint.ts` (refuses while records are open)

## Reproduction

Pass info-gathering with no `team/overview.md` and product records for only part of the catalog. Reach `content-writing-prep` and run `write-content` prep. It halts on team. Write `team/overview.md` from the orchestrator and the hook blocks it. Happens every time.

## Expected behavior

A business record that a later phase requires can be added after operator approval, without bypassing the hook or re-approving earlier phases.

## Urgency

High for this run. Content writing cannot start. Workaround: the operator writes the records outside the agent (for example with a `!` shell command) and reruns prep.

## Suspected cause

Supported hypothesis (agent): `business-write-gate.ts` ties business writes to the phase name only. Downstream skills keep hard requirements on business records (`team` is mandatory for in-scope content types, and every in-scope product needs a record), but no phase after info-gathering can satisfy them. Contributing: info-gathering does not check that the records later phases will require are present, so the gap only shows up at prep.
Whose view: agent, from the reporter's statement plus the inspected files.
Files read: `.claude/hooks/validation/business-write-gate.ts`, `.claude/skills/write-content/SKILL.md`, `subroutines/prep/extract-unit-specs.md`, `kit/contracts.md`, `.claude/workflow/scripts/enter-blueprint.ts` (header and refusal path). These are the consumer's installed framework copies, not the destination source.
Not inspected: whether a newer release adds an operator lane. A release that lets operator-approved business writes through in later phases would disprove this.
Related reports: Tamdoma/tamdoma-framework#179 (closed), the same hook blocking a business file that `arch-create-analytics-config` requires in a later phase. This report is a different skill and record. Tamdoma/tamdoma-framework#109 (closed), no sanctioned lane for operator-authorized business writes during info-gathering. Searched Tamdoma/tamdoma-framework, all states, for "business-write-gate", "business writes info-gathering", "MISSING_BUSINESS_DATA team", "PRODUCT_RECORD_MISSING" and "business writes after info-gathering" (limit 8-10), plus own reports from the last 2 days (limit 20).
