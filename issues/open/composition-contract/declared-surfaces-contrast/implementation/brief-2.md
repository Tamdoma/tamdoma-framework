# Brief U2 — composition three-state contract + parity removal

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u2` (run `bun install` there first).

## 1. Goal

Section `background` in compositions becomes three states (D2) and every parity/alternation enforcement is removed (D3). Leaf criteria served: brief 2, 3, 8b.

## 2. Acceptance criteria

1. Contract text: `background` is `undefined|""|"<declared-name>"|{component_owned:{component:"<comp-*>",variant:"<variant>"}}`. Omitted/empty = inherit; a string must name a design-system declared background; `component_owned` records the painting component and variant, and the build adds no background. `bodyBackground` accepts only a declared name.
2. Legacy strings `bg-surface-base|card|elevated` remain valid and resolve to declared backgrounds `base|card|elevated` by name match (class is still emitted as `bg-surface-<name>` — D1). An unmatched string is a validation error.
3. DELETED: rule 20 (contracts.md:322, tail rule — no renumbering), Gate 6 item 1 HALT + its checklist line (composition-validator.md; the gate keeps items 2-3 as warnings), `validateBackgroundParity` + its call loop + the `BACKGROUND_PARITY` docs-code entries (verify-composition-rules-fixtures.js, verify-canonical-section-coherence-fixtures.js:179), all alternation instructions (quickref.md:36-42, page-composition.md:100-106 + :207 checklist, template-composition.md:242, SKILL.md:232/241/254 examples).
4. `kit/fixtures/composition-rules/*.json`: all 13 rewritten off `bg-surface-*` to the three-state form; `background-parity-negative.json` becomes a PASS fixture (adjacent same-named backgrounds are now legal); add one `component_owned` positive and one undeclared-name negative.
5. `bun run test:composition-rules` and `bun run test:canonical-section-coherence` green in the worktree.

## 3. Read-first

- `.claude/skills/design-create-compositions/kit/contracts.md:40-100,120-230,310-330`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:140-160,330-345`
- `.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js` (whole file)
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:160-190`
- `.claude/skills/design-create-compositions/kit/fixtures/composition-rules/` (all 13)
- `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `kit/contracts.md`: :45 example value → the three-state description; :61 and :177 `bodyBackground` → declared name; :80 `background` field → D2 contract text; example JSON values (:96,:119,:136,:158) show declared names, one omitted background (inherit) and one `component_owned` across examples; :322 rule 20 deleted.
- `kit/quickref.md:36-42` — "Background Rhythm" section becomes "Section background: inherit (omit), a declared background name, or component_owned {component, variant}".
- `SKILL.md:232,241,254` — example `background` values updated.
- `subroutines/build/page-composition.md`: :100-106 Step 4 rewritten to three-state assignment (agent judges rhythm per the standing lens — no alternation mandate); :186 example; :207 checklist item removed.
- `subroutines/build/template-composition.md:242` — checklist item removed.
- `subroutines/finalize/composition-validator.md`: :144-151 delete Gate 6 item 1 (keep gate + items 2-3 warnings); :339 checklist line removed.
- `scripts/verify-composition-rules-fixtures.js`: delete `validateBackgroundParity` (:146-157), its loop (:190-194), `BACKGROUND_PARITY` in the docs-code list (:228); fixture list entry for `background-parity-negative` — the file stays, renamed expectation to pass (or rename the file `background-adjacent-positive.json` if the runner keys pass/fail by filename — check the runner's fixture contract first).
- `scripts/verify-canonical-section-coherence-fixtures.js:179` — remove the `BACKGROUND_PARITY` docs-code entry.
- `kit/fixtures/composition-rules/*.json`: rewrite background fields; see AC4.

## 5. Do-not

- Do NOT touch `dev-build-astro/scripts/lib/architecture/composition-checks.js` (Check 16 Check 3) — wave 2 owns it.
- Do NOT touch design-create-design-system or design-create-components files — other workers own them.
- Do NOT add a runtime validator for `component_owned` beyond what the fixture runner already exercises (docs-code/expectedHalt mechanism); new scripting outside the runner is out of scope.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (advisory: ~20 files, ~70 turns)

1. Read runner to learn the fixture pass/fail contract and docs-code list mechanics.
2. Rewrite contracts.md sections, quickref, SKILL.md examples, page/template composition, validator gate.
3. Delete parity code + docs-code entries in the two verify scripts.
4. Rewrite all 13 fixtures; rename/convert background-parity-negative to a pass case; add component_owned positive + undeclared-name negative.
5. Run `bun run test:composition-rules && bun run test:canonical-section-coherence` — green.
6. Run the section-7 command; commit.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u2 && bun install && AKROGON_BASE=148482e13f14200191a612a986f774c62574cf7c bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All acceptance criteria green; composition fixture suite green; commit on the detached worktree. If you change an existing test file, end the commit message with `Test-Change: <path> <source and reason>` (fixture .json files changed/added — cite the brief outcome: declared-backgrounds contract, brief criteria 2-3).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
