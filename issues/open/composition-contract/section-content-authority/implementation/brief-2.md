# Sub-brief 2 — Declaration surface: composer docs, validator, slot-audit, composition fixtures (U2)

## 1. Goal

Every prose/code surface that defines or validates a composition section's content authority uses the shared normalizer semantics (plan.md D1–D3, D6): `content_source`/`content_mapping` accept `"<id>" | ["<id>", ...] | "props"`; exactly one branch beside `dataSource`; optional `consumer` override ID.

## 2. Acceptance criteria

1. `design-create-compositions/kit/contracts.md` rule 13 rewritten: three exclusive branches, list syntax ordered+nonempty, `"props"` literal = props-only (never in a list, never mixed with `dataSource`), optional `consumer: "<kebab-id>"` field (unique per page; required for multi-source and props-only sections; bare source ID is the default for 1:1).
2. `kit/quickref.md` gains a compact "Content authority" summary of the three forms.
3. `subroutines/build/page-composition.md` (:176 example, :203 checklist) and `subroutines/build/template-composition.md` (:100-154) state the accepted forms; template examples keep scalar `content_mapping` (existing compositions unchanged — criterion 7 of the brief).
4. `subroutines/finalize/composition-validator.md`: Gate 4 items 5-6 extended to "exactly one authority branch" incl. props marker; NEW numbered item under Gate 8 (props-only branch per plan D6): a props-only section must emit a normal component entry (consumer key, component, resolved props, `blocks` may be empty) and its resolved props must satisfy the component's required item fields and count — an empty stats payload HALTs `SECTION_FIELD_EMPTY` naming the missing item fields/count. Related-links `props.links` ban and Gate 9 framing rules unchanged. Gate 11 extended: a referenced marker must match ANY listed source, and a listed source with no writer marker is `ORPHAN_SECTION`-family named error (`CONTENT_SOURCE_UNKNOWN` naming page+source+section order).
5. `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (:64-75): checklist rows cover the props marker as a filled authority slot; add one row/line distinguishing `missing` vs `conflicting` authority findings (two branches declared = conflicting source finding, distinct from absent).
6. `scripts/verify-composition-rules-fixtures.js` requires `../../dev-build-astro/scripts/lib/composition/content-authority.js` (assert the module file exists; if Wave-1 hasn't landed it yet, wait flag — A guarantees it has) and its orphan/source checks treat list sources via `normalizeContentAuthority`; new fixture cases prove: ordered two-source positive, `CONTENT_SOURCE_DUPLICATE`, `CONTENT_SOURCE_EMPTY_LIST`, mixed writer+`dataSource` → `CONTENT_AUTHORITY_AMBIGUOUS`, orphan-by-removed-assignment (one listed source removed → orphan reports that section).
7. `bun run test:composition-rules` and `bun run test:canonical-section-coherence` pass; deleted fixture(s), if any, named with reason. None of the existing fixtures should break — if one encodes single-source-only, delete it with a one-line reason recorded in the report and a `Test-Change:` trailer.

## 3. Read-first

- `issues/open/composition-contract/section-content-authority/{brief,design,plan}.md`
- `.claude/skills/dev-build-astro/scripts/lib/composition/content-authority.js` — the module being imported (read it first; its error surface is binding)
- `.claude/skills/design-create-compositions/{kit/contracts.md, kit/quickref.md, subroutines/build/page-composition.md, subroutines/build/template-composition.md, subroutines/finalize/composition-validator.md, scripts/verify-composition-rules-fixtures.js}`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`
- `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/` — fixture conventions
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list / owned paths

`design-create-compositions/kit/{contracts.md,quickref.md}`, `subroutines/build/{page-composition.md,template-composition.md}`, `subroutines/finalize/composition-validator.md`, `test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`, `design-create-compositions/scripts/verify-composition-rules-fixtures.js`, `design-create-compositions/kit/fixtures/{composition-rules,canonical-section-coherence}/`. Landed prerequisite: U1 normalizer (already on lane HEAD).

## 5. Do-not

- No changes to `dev-build-astro/**` (U3's surface), `dev-assemble-batch/**`, `.claude/hooks/tests/**` (U4), or `content-authority.js` itself. Reason: disjoint ownership; a defect in the normalizer is a mismatch return, not a local fix.
- Do not weaken rule 13's exclusivity or Gate 8's canonical checks; extension only.
- Do not change `dataSource` semantics.
- Do not renumber existing Gates (4.5/4.6 keep names; add items inside Gates 4, 8, 11 rather than new gate headings, except the props-only rule may be one added numbered item under Gate 8).
- Return a mismatch with evidence rather than widening scope; exception: a revised brief from A.

## 6. Steps

1. Read `content-authority.js` to learn the exact export names + error surface; read `verify-composition-rules-fixtures.js` fully.
2. Update contracts.md rule 13 + add `consumer` field docs; quickref; both composer subroutines.
3. Update validator Gates 4/8/11 text.
4. Update slot-audit checklist/finding wording.
5. Update `verify-composition-rules-fixtures.js` to normalize via the shared module and add fixtures per §2.6.
6. Run §7 commands; paste output.
Advisory size: ~8 files + ~6 fixtures, ~35 turns.

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun run test:composition-rules
bun run test:canonical-section-coherence
```

## 8. Done-when, evidence, report

All §2 criteria green; commands pass; one commit in the given worktree. Fixture files under `kit/fixtures/` match the test-file path rule: commits touching them need `Test-Change: <path> <source and reason>` trailers only for *changed existing* fixtures; brand-new fixtures need no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
