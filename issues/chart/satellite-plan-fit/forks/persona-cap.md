# Persona cap

## Question
Q-cap (#281): `tone_of_voice` (200) and `writing_instructions` (400) cap rendered text that the operator's inputs size, and valid inputs fail the schema. What replaces the cap?
- 1a. Remove both rendered maxima and keep the meaningful-content minimum.
- 1b. Keep the maxima.

## Findings
The schema bounds rendered strings (`persona.schema.json:57`, `:62`). The generator interpolates unbounded inputs before validation (`generate-persona.ts:255`, `:427-428`, `:576`). No inspected reader needs the bound (A,B). A higher maximum or truncation fails some valid input (B R1). The cross-chart rule says only the operator retires a check (`issues/chart/framework-update-clean/slots/sysmap-merged.md:94`).

## Taken
Operator answer 2026-10-18 (not autopilot), verbatim: "q3 - remove both caps", confirmed 06:10Z "Q3 1a". 1a: remove the `maxLength` on rendered `tone_of_voice` and `writing_instructions` and keep the meaningful-content minimum. The persona-text-bounds leaf is now written.

Earlier: 2026-10-17, held for the operator. A and B recommend 1a. A withdrew its fixed-template cap because moving the bound still retires the rendered check (B R1, A adopts). The persona-text-bounds leaf is not written until the operator answers. The rest of the chart hands off without it.
