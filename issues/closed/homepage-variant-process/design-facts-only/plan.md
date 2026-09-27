# Plan: design-facts-only (synthesis, slot B)

Direct synthesis. `debate: no`, so no positions or rebuttals exist. Planned from brief.md, design.md, and the live checkout. No brief/design conflict found.

## Read-first

- `docs/reference-index.md` (grounding index)
- `.claude/skills/AREA.md` (skill layout)
- `.claude/skills/design-create-design-system/SKILL.md`
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml`
- `.claude/skills/_principles/principles-design.md`
- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`
- `.claude/skills/test-audit-design-impeccable/SKILL.md`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`
- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts`
- `learnings/LESSONS.md` (nothing in this leaf reuses a recorded mechanism; no new lesson expected)

## Decisions

- D1 Token template shape. Delete `motion:` block (189-203) and `google_fonts_url` (113). Add `primitive.typography.client_fonts: {assets_root, fonts: []}` with the exact 10-field entry from Interfaces. `font_family.heading` and `font_family.body` hold a family only when the client supplies that role, else empty string. `mono` stays a free-form optional string.
- D2 Operator-tooling system mode. Recorded as one `client_fonts.fonts` entry: `source: system`, `access: {status: not-needed, evidence: <operator-tooling note>, owner: operator}`, `embed_url: null`, `files: []`, `font_family` set to the system stacks. `admin-bootstrap-operator-ds-core.ts` is untouched (it only passes `typography_class`).
- D3 Contrast gate unchanged in behavior. `verify-token-contrast.ts` keeps the surface_foreground contract and stamp logic. Self-test gains two cases: a real failing-ratio pair exits non-zero with `CONTRAST_SURFACE_FOREGROUND`, and a new-shape operator-tooling tokens file passes verify after stamping.
- D4 SKILL.md cuts. Delete aesthetic prose (114-150), Design DNA mentions (152, 324), motion-primitive exception (324), motion from tokens list (318). Step 4 records client fonts only from `existing_brand_guidelines` and `brand_assets_path`, and records none when the client supplies none. Catalog row 207 and font validation (401-406) rewritten to match.
- D5 Photo rules. Step 4.5, `media_path` description (94), photo checklist (408-409), `quickref.md:37`, and the commented `photo_treatment` block (205-220) carry no overlay, filter, aspect-ratio, object-fit, or radius values or examples. Step 4.5 writes `photo_treatment` only from client-supplied image rules, each rule naming its source. No client rules means no block.
- D6 Principles rewrite. `principles-design.md` covers only accessibility, brand fidelity, readable content, working interactions, and fidelity to the selected artifact. Taste sections and the "absolute" hard-fail wording go. "Fidelity Over Interpretation" stays verbatim.
- D7 Advisory metadata literal. The five rules get `severity: advisory`, `binds_to_pass: 1`, `failure_output.blocks_phase: false` in both `INDEX.md` (table + YAML) and each `rules/<id>.md` frontmatter. The three density-capped rules are byte-untouched.
- D8 Audit behavior. Severity table says pass-1 `advisory` rules are loaded and reported and never block. Runner `Severity` type gains `advisory`. Blocking stays derived from `failure_output.blocks_phase`, so SKILL Process steps 9/10 and the Failure Record need no new case: advisory findings have `blocking: false` and never trigger step 9.
- D9 Fixture expectations. Fixtures 02, 07, 08, 09, 11 keep their `rule_ids` and flip to `"blocking": false`. Fixture `INDEX.md` purpose lines change from blocking to reported-advisory wording. Density-capped fixtures and `05-waived-finding` are untouched.
- D10 Client-font exemption. `overused-font.md` body exempts families listed in `client_fonts`. Runner `detect()` takes an exemption list read from an optional per-fixture `client-fonts.json` (`{families: string[]}`); an overused-font regex match on a listed family produces no finding. Two new fixtures share one Inter page: with the entry (no finding, `blocking: false`, `rule_ids: []`) and without (advisory finding, `blocking: false`, `rule_ids: ["overused-font"]`).
- D11 Schema-drift check replaces `hardFailBlocks`. No hard-fail rule remains, so the smoke asserts drift still blocks by running `validateRuleShape` against a deliberately mismatched rule object (live advisory rule with `severity` flipped to `hard-fail`) and requiring a `RULE_SCHEMA_MISMATCH` throw. Live `pass1Rules` still validate clean first. No disk mutation.
- D12 Smoke naming. Content-verify is expected at `${stem}-content-verify` where stem is the unit end name minus `-prep`/`-finalize`, the same stem already used for the audit. The smoke list adds `test/blueprint-fixtures/single-phase.md` and `phase-triple.md` (both must pass). The `mockups-prep-content-verify` misname is a separate inverted case: the runner builds that phase list in memory (or a third fixture file) and requires adjacency to fail.
- D13 Google-only removals. `design-system-template.md:102` (font import line), `146-154` (motion rows), deliverable `design.md` 19-26 and 73-75, and both `visual-validation.md` typography rows are rewritten to client-font/delivered-font wording with no Google mandate. Structure and surrounding rows stay.
- D14 E2E log. `bun run test:audit-design-impeccable` output is saved to `.temp/homepage-variant-process/design-facts-only/audit-fixtures.log` and the report names path plus exit code.

## Interfaces

- `primitive.typography.client_fonts = {assets_root: string (relative to the tokens file dir), fonts: FontEntry[]}`. `FontEntry` has exactly: `family: string`, `roles: string[]`, `faces: {weight_min: int, weight_max: int, style: normal|italic|oblique}[]`, `variable_axes: {tag: string, min: number, max: number}[]`, `language_coverage: string[]`, `source: local|provider-embed|google|system`, `files: {path: string (relative to assets_root), weight_min: int, weight_max: int, style}[]`, `embed_url: string|null`, `license_evidence: string`, `access: {status: granted|missing|not-needed, evidence: string, owner: client|operator}`. Same literals as isolated-variant-workers and client-font-delivery.
- Taste rule metadata: `severity: advisory`, `binds_to_pass: 1`, `failure_output.blocks_phase: false`.
- `photo_treatment` in `tokens.yaml` is optional, holds only client-supplied image rules each naming its source, and is absent when there are no client rules.
- Fixture `client-fonts.json`: `{families: string[]}`. Absent file means no exemptions.
- No `motion:` block in `tokens.yaml`.

## Acceptance criteria (from brief, grouped)

- C1 Tokens template matches D1; `reduced_motion`, color, and contrast blocks stay; `bun run test:token-contrast` exits 0.
- C2 Self-test keeps a failing-contrast non-zero case and gains the D3 operator-tooling pass case.
- C3 SKILL.md matches D4; system-font mode matches D2.
- C4 Owned-files grep for Google-only strings returns nothing.
- C5 Principles match D6.
- C6 Rule metadata matches D7; density-capped rules unchanged.
- C7 Audit SKILL + runner Severity match D8.
- C8 Fixtures match D9; new client-font fixtures match D10; missing-`severity` drift still throws `RULE_SCHEMA_MISMATCH` per D11.
- C9 Photo surfaces match D5; no-`photo_treatment` without client rules.
- C10 Smoke matches D12 on live plus new fixture blueprints; misnamed triple fails.
- C11 `bun run test:audit-design-impeccable`, `test:token-contrast`, `skills:scan`, `contracts:verify`, `hooks:verify` exit 0; E2E log per D14.

## Checklist (ordered file/criterion)

1. `kit/pattern-tokens-template.yaml`: D1 client_fonts, delete motion + google key, strip photo example values (C1, C9).
2. `design-create-design-system/SKILL.md`: D4 cuts + Step 4 rewrite, D5 photo wording, D2 system-mode rows (C3, C4, C9).
3. `subroutines/tokens/typography-scale.md`: rewrite to record client fonts + system mode (C3, C4).
4. `kit/quickref.md`: typography + photo lines (C4, C9).
5. `kit/design-system-template.md`: D13 font import + motion rows (C4).
6. `_principles/principles-design.md`: D6 rewrite (C5).
7. `impeccable-design-contract/INDEX.md` + 5 rule files: D7 metadata; `overused-font.md` body exemption (C6, C8).
8. `test-audit-design-impeccable/SKILL.md`: D8 severity table (C7).
9. `test/run-fixtures.ts`: D8 Severity, D10 exemption read, D11 drift check, D12 stem naming + smoke list (C7, C8, C10).
10. Fixtures 02/07/08/09/11 `expected.json` + fixture `INDEX.md` (C8).
11. New client-font fixtures with/without `client-fonts.json` (C8).
12. `test/blueprint-fixtures/single-phase.md` + `phase-triple.md` + inverted misname case (C10).
13. `test-audit-deliverable/libraries/rules/design.md` + both `visual-validation.md`: D13 (C4).
14. `verify-token-contrast.ts` self-test: failing-pair + operator-tooling cases (C2).
15. Run C11 gates; save E2E log per D14.

## Docs affected

- Agent: `design-create-design-system/SKILL.md` (prose/step/checklist rewrite).
- Agent: `design-create-design-system/kit/pattern-tokens-template.yaml` (token shape).
- Agent: `design-create-design-system/kit/design-system-template.md` (font import, motion rows).
- Agent: `design-create-design-system/kit/quickref.md` (typography, photo lines).
- Agent: `design-create-design-system/subroutines/tokens/typography-scale.md` (rewrite).
- Agent: `_principles/principles-design.md` (function-only rewrite).
- Agent: `impeccable-design-contract/INDEX.md` + 5 rule files (advisory metadata).
- Agent: `impeccable-design-contract/fixtures/INDEX.md` (purpose lines).
- Agent: `test-audit-design-impeccable/SKILL.md` (severity table).
- Agent: `test-audit-deliverable/libraries/rules/design.md` (Google-only removal).
- Agent: `design-create-mockup/.../visual-validation.md` (typography row).
- Agent: `design-create-components/.../visual-validation.md` (typography row).
- Human docs: none affected.

## Verification

- `bun run test:token-contrast` (C1, C2).
- `bun run test:audit-design-impeccable` (C8, C10), output to `.temp/homepage-variant-process/design-facts-only/audit-fixtures.log`.
- `grep -nE "Google Fonts only|Must be a Google Font|google_fonts_url|Google Fonts enforcement|Google Fonts import|Google Fonts in HTML|Correct fonts loaded \(Google Fonts\)"` over owned files returns nothing (C4).
- `bun run skills:scan && bun run contracts:verify && bun run hooks:verify` (C11).
- Read-check owned photo lines for invented defaults (limitation L1).
- Read-check `variant-assembler.md` Step 6.5 and `media-asset-integration.md:188-195` still function without `photo_treatment` (untouched, C9 edge).

## Open limitation

- L1 Photo instruction change is verified by reading the owned lines, not by a script (agent-step wording has no executable harness).

## Dependencies and credentials

- Dependencies: none. Smoke passes on both phase shapes, so no merge order.
- Credentials: none. No env check required.
