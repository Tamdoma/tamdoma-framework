# How does the placeholder gate recognize a derived artifact?

## Question
Q1: `validate-placeholders.ts` treats every `.spec/**` write as an authored deliverable and blocks placeholders. `/.spec/schema.md` is a mechanical copy of a blueprint that legitimately contains them, and `admin-select-blueprint/SKILL.md:11` already declares it as `derived_schema_path`. Exclude the exact canonical artifact `/.spec/schema.md` from the deliverable placeholder mode at the existing path boundary (A), or introduce typed derived-output metadata that the gate consumes (B)?

Q2: Hand this off as its own leaf (A), or fold it into whatever the live fixer lands for the skill lane, since both are control-plane vs deliverable misclassification (B)?

### Carries
- Operator 2026-09-15: "Look at the new issue that was pulled. Integrate it into the charting and see if you need to redo the charts."
- ../skill-lane-argument-kind/forks/disposition.md: the fixer's scope is unknown to this chart.

## Findings
- (A) Three path modes in `validate-placeholders.ts` header (skip / template requires / deliverable blocks), wired at `hooks/index.ts:68`. Step 3 of the skill (:71) is the copy.
- (A) The `spec-bash-write-unresolved` emitter is `classify-spec-bash-mutation.ts:976` ("Opaque nested interpreter references .spec/; use canonical Write/Edit", the exact text in the report), not `pretool-bash-astro-init.ts`. That block is correct behavior: it pushes the writer to Write/Edit. `cp` succeeded because `getSchemaForPath('/.spec/schema.md')` returns null (`validate-yaml-frontmatter.ts:76-107`: no SCHEMA_MAP entry, not under /blueprints/), so `:944` does not fire. The only wrong gate is the placeholder deliverable mode (`validate-placeholders.ts:135-137`: any `.spec/` path).
- (B) No typed derived-output metadata exists: `admin-select-blueprint/SKILL.md:9-13` is key, path, format and prose. Keying the gate off "declared derived outputs" would be new plumbing for one artifact. Exact canonical-artifact exclusion at the existing path boundary (`validate-placeholders.ts:133`) is smaller. A accepts.
- (B) Q2: change points are independent (`validate-placeholders.ts:133` vs `normalize.ts:66`/`handoff-schema.ts:35`). Own leaf unless the fixer's scope already includes #12, which only the operator knows.
- (B, rebuttal) Q2 needs no operator answer: the change points are independent and the fixer assignment covers argument-kind only. Reconcile only if overlapping ownership is actually reported. A accepts; Q2 is presented as a default, not a question.
- Disagreements: none after B's correction.

## Taken
Operator 2026-09-16: "4a | 5 yes".
- Q1: exclude the exact canonical artifact `/.spec/schema.md` from the deliverable placeholder mode at the existing path boundary (`validate-placeholders.ts:133`). Reason: one file, existing mechanism. Foreclosed: typed derived-output metadata, bare suffix match on any schema.md, any Bash-rule change (`:976` is intended).
- Q2: own leaf. Reason: independent change point from the skill-lane fix. Foreclosed: folding into the fixer's scope.
