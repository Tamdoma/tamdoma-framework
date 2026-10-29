# Instruction review: forms-empty-map no-forms statements

Date: 2026-10-29. Head reviewed: `32a1b7cff` (text unchanged by
`cfdfa53cc`, which deletes only the prose pin file).
Extraction: `check forms-empty-instruction-surfaces: 0
implementation/check-forms-empty-instruction-surfaces-1793228573603-2318507.log`
— every line naming forms/no-forms/provision_result in the three files.

Method: each statement that names the no-rendered-forms outcome was read
and judged against the criterion's elements. This review replaces the
deleted substring pin file; the judgment is recorded so a future edit that
reintroduces a skip/no-write claim fails this review on reread.

## Criterion 2 — forms-provision surfaces

Every statement of the no-forms outcome in
`.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`:

| Surface | Line(s) | States the empty map? |
|---|---|---|
| frontmatter `description` | 10–11 | yes — "writes the same file as an empty `form-keys-v1` map (`forms: []`) without a network call" |
| `provision_result` description | 43 | yes — "`null` on the no-forms branch — no provision run happened" |
| Step 3 no-forms bullet | 205–208 | yes — "skip the provision call (zero network), write the empty `form-keys-v1` map (`$schema: form-keys-v1`, `forms: []`) at the same path — a no-forms rerun replaces any earlier map — and return DONE" |
| `## Output` | 215–216 | yes — "always written … the empty `form-keys-v1` map" |
| Checklist line | 229 | yes — "zero network, empty `form-keys-v1` map (`forms: []`) written, DONE" |
| DONE row | 235 | yes — "an empty `form-keys-v1` map (`forms: []`) when no forms are rendered" |
| SKILL.md table row | 410 | yes — "an empty `forms: []` map when no forms render" |

Negative check: no extracted line says the no-forms file is skipped,
absent, unwritten or conditional. The halt rows (INPUT_PROBLEMS,
ACTION_NEEDED, FAILED) name provision-call outcomes, not the no-forms
file; they correctly write no map because halts fire before Step 3.

Result: criterion 2 holds — all surfaces state the empty map, zero
network, DONE, rerun replaces earlier map; `provision_result` is `null`
on the branch.

## Criterion 3 — compute-batch-assignments Step 4.4

Extracted Step 4.4 (see log): a present `form-keys.yaml` whose `forms` is
`[]` "means zero forms: read it and continue normally; no unit is
stamped. The absent case stays the skip." The `FORMSPARK_KEY_MISSING:<route>`
halt text scopes to "form-bearing route[s] with no matching `form-keys.yaml`
entry", so an empty map with a formless inventory produces zero stamps and
no halt. Result: criterion 3 holds.

## What this review does not prove

The `real-landing-noform` live rerun (paid sessions, consumer pool, leaf
`.env`) is unexecuted; its `form-keys-empty` and `batch-assignments`
assertions are locked by the offline check test
(`check forms-empty-proof-verdict-final: 0`).
