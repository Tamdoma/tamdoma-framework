# Brief U3 — components surfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u3` (run `bun install` there first).

## 1. Goal

design-create-components consumes the three-state background contract: a component-owned section records `{component_owned: {component, variant}}`, and the closed `bg-surface-base|card|elevated` vocabulary becomes declared names emitted as `bg-surface-<name>`. Plan decisions D1, D2, D3 (alternation instructions removed). Leaf criteria served: brief 2, 8c.

## 2. Acceptance criteria

1. `kit/contracts.md` `background` row (:462) describes the three states; `bodyBackground` row (:451) accepts a declared name; the pageComposition example (:430-445) shows declared names plus one `component_owned` entry.
2. `libraries/tailwind-rule.md:26-27`: text-role list unchanged; surface-token line becomes "the `bg-surface-<name>` class of a background the design system declares; component-owned sections paint their own surface".
3. No alternation mandate remains: component-construction.md:187, whole-skill-default.md:280/361, section-extraction.md:113, contracts.md:466 reworded or removed.
4. whole-skill-default.md :280 subsection-variant rule — keep the form preference as guidance if the text supports it, but remove any hard requirement keyed to the closed vocabulary; the standing lens makes it a judgment, not a gate.
5. `client-gallery.md:63`, `service-area-grid.md:83` canonical examples use a declared name or `component_owned` matching what those components actually paint.
6. `bun run test:local-business-coverage` and `bun run test:ecommerce-coverage` green (canonical-section fixtures still validate).

## 3. Read-first

- `.claude/skills/design-create-components/kit/contracts.md:180-190,340-350,425-470`
- `.claude/skills/design-create-components/libraries/tailwind-rule.md` (whole file — short)
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md:145-160,275-365`
- `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md:55-75`, `service-area-grid.md:75-95`
- `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `kit/contracts.md`: :184 example already shows `""` inherit — keep; :430-445 example values → declared names + one `component_owned`; :451 row → "a declared background name"; :462 row → three-state contract (empty inherits, `"<name>"` declared, `{"component_owned":{component,variant}}` component-painted, build adds nothing); :466 "alternating backgrounds" phrase → "background rhythm chosen by the design".
- `libraries/tailwind-rule.md:26-27` per AC2.
- `subroutines/phases/whole-skill-default.md`: :152 keep (background class captured from context); :280 per AC4; :308 `"wrapperClasses"` example → `bg-surface-<declared>` style name that the example's design would declare; :345-353 example values → declared names/component_owned; :361 remove the "alternating pattern" sentence.
- `subroutines/analysis/section-extraction.md`: :92 reword "Background class for this section (from variant HTML parent/adjacent elements)" → add "or `component_owned` when the component paints its own surface"; :113 → "Assigned per the three-state contract (inherit / declared name / component_owned)".
- `subroutines/build/component-construction.md:187` — delete "Alternate backgrounds between adjacent sections" (parity-era instruction).
- `libraries/canonical-sections/client-gallery.md:63`, `service-area-grid.md:83` — composition example `background` → declared name or `component_owned` as fits the component (these components paint content; check the file to decide).

## 5. Do-not

- Do NOT touch dev-build-astro, design-create-compositions, design-create-design-system — other workers own them.
- Do NOT change component prop contracts or add fields beyond the `component_owned` shape in example/contract text.
- Do NOT invent a validator; this unit is instruction text + examples.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (advisory: ~9 files, ~40 turns)

1. Read contracts.md rows + canonical sections; decide declared vs component_owned for each canonical example from what the component actually renders.
2. Edit all files per the change list.
3. Run `bun run test:local-business-coverage && bun run test:ecommerce-coverage` — green.
4. Run the section-7 command; commit.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u3 && bun install && AKROGON_BASE=148482e13f14200191a612a986f774c62574cf7c bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All acceptance criteria green; coverage tests green; commit on the detached worktree. If you change an existing test file, end the commit message with `Test-Change: <path> <source and reason>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
