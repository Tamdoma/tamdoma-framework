# Sub-brief 2: composer instruction surfaces for candidate bindings

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/candidate-binding-check-u2

## 1. Goal

Teach the composer to emit a candidate `binding` on every output section, carrying the required-means-shown rule, and add the finalize gate that invokes the check. Implements plan decisions D1, D2, D6 (doc side), D8 (validator/contract wording).

## 2. Numbered acceptance criteria

1. `kit/contracts.md` documents `binding` on both composition-v1 and template-composition-v1 section schemas with the exact shape `{ consumer_id, sources, component, props: { <prop>: { "ref": "<source-id>" | "<source-id>#<h3-slug>" } | { "literal": <value> } }, shown: string[] }` plus `shared_with` for N:1 sources, and one line stating: a prop in `shown` is required on that page; the `shown` list is learned from the approved source (mockup for custom, approved component/design evidence for templates) before output.
2. `subroutines/build/page-composition.md` Step 6b gains shown-prop extraction (which props the approved mockup renders → `binding.shown`) and a rule that sections emit `binding` even when `mockup_path` is absent (sources/props mapping still required; `shown` may be minimal then — state that explicitly).
3. `subroutines/build/template-composition.md` gains a `binding` step: every content-area section carries `binding`; `shown` learned from the approved component evidence and the family's approved design, applying to every `pages[]` member, replacing the 2–3-sample mindset for required fields. Keep sample reading for shape detection.
4. `subroutines/finalize/composition-validator.md` gains a new gate (after Gate 11, numbered Gate 12) that runs `bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js <composition> <content_path> <component_map>` over every composition file and every member page, HALTs listing each finding line (page, consumer, rule, target, producer), and adds a `## Candidate Bindings` section to the `_composition-notes.md` report template and the Validation checklist.
5. Wording edits only — no scripts, no test files, no fixtures.
6. CTA rule documented once: a link CTA needs a bound label and resolvable target; a form CTA needs a submit label and action; a literal href value on a form CTA fails (fake href). Put it in `kit/contracts.md` binding section.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/candidate-binding-check/plan.md` — D1, D2, D5, D6, D8.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/candidate-binding-check/design.md` — "Required fields (14 1a)" and "Design time" bullets (the authoritative wording source).
- Current files: `kit/contracts.md` (validation rules list, section schemas), `page-composition.md` (Step 6b), `template-composition.md` (Steps 3–5), `finalize/composition-validator.md` (gate numbering and report template).
- This skill's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns (edit only these):
- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md`
- `.claude/skills/design-create-compositions/subroutines/build/template-composition.md`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`

Interfaces the docs must match (fixed by U1, do not contradict): module path `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`; CLI path `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`; rules `unbound-unit | broken-relation | n1-unresolved | props-misfit | blank-shown | unresolved-ref`; conditional sections absent on a page are skipped for that page.

No other unit's files. The `binding` field name, `shown`, `sources`, `props`, `consumer_id`, `shared_with` spellings are contract — copy verbatim.

## 5. Do-not, reasons and exceptions

- Do not touch `write-content/`, `extract-unit-specs.md`, or any writer-skill file — hero-role-fields and agent-content-extraction own those.
- Do not touch `dev-build-astro/` — U3 owns it.
- Do not remove sample-reading guidance wholesale; only the required-fields implication changes.
- Do not add new gates for extraction-time behavior; this leaf's validator gate covers design time.
- Do not rename `binding`, `shown`, or the rule names.
- Reasons: locked leaf boundaries; divergent spelling breaks consumers that read `binding.shown` (section-contract.js, extractor). Exception: revised brief from A authorizing the change.

## 6. Ordered steps

1. Read read-first files.
2. `contracts.md`: add `binding` to both section schemas' optional/required field lists, a binding subsection with the shape, the required-means-shown sentence, the CTA rule, and a numbered validation rule appended to the rules list (next number after 20) stating every content-area section carries `binding` keyed by its consumer ID and `props` refs resolve to declared `sources`.
3. `page-composition.md`: extend Step 6b bullet list and add the binding emission line; extend the Step-6 JSON example with a `binding` block.
4. `template-composition.md`: add binding emission to Step 3/5 wording, extend the Step-5 JSON example, add validation checklist lines.
5. `composition-validator.md`: add Gate 12 (candidate binding check) with CLI invocation, finding semantics, per-member-page iteration, conditional-skip rule; update report template and Validation checklist.
6. Re-read each file's own Validation section and tick off added bullets consistently.

Advisory size: 4 files, ~30 turns.

## 7. Commands

Changed-tests command (run in the worktree):
`AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8 bun run hooks:parity && bun run contracts:verify`

Install dependencies first: `bun install --frozen-lockfile` if `node_modules` is absent. Doc-only diffs are also exercised by `bun .claude/hooks/scripts/scan-skill-shape.ts` — run it and report its output.

## 8. Done-when, evidence and report

Four files edited, committed on detached HEAD, commands green. Commit message: `docs(candidate-binding): composer binding emission and finalize gate`. Report the four lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
