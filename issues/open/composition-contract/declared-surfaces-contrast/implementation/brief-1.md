# Brief U1 — design-system declared backgrounds

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u1` (run `bun install` there first).

## 1. Goal

design-create-design-system declares any number of named section backgrounds as CSS variables, each with its own text colors, replacing the fixed base/card/elevated trio. Plan decisions: D1 (`bg-surface-<name>` class naming; legacy `bg-surface-base|card|elevated` names stay valid as declared names), D4 (own website reader in verify-token-contrast.ts). Leaf criteria served: brief 1, 8a.

## 2. Acceptance criteria

1. `tokens.yaml` shape: `semantic.colors.<scheme>.surface_foreground` is a map keyed by declared background names (any count), each mapping the five foreground roles `body|heading|muted|link|inverse`.
2. `verify-token-contrast.ts` no longer imports `parseContrastTokens` from `test-audit-satellite-network/scripts/contrast-core.ts`. Its own reader accepts any declared names AND the legacy `base|card|elevated` shape. Numeric helpers still import from contrast-core (`parseColor`, `compositeColor`, `relativeLuminance`, `contrastRatio`, `isLargeText`).
3. The reader verifies completeness/resolvability of every declared pair and WCAG AA on declared pairs; it drops the universal surface-name key assertion (`assertExactKeys` on surface names) and the universal accent-on-every-surface / accent-white-both-ways rules.
4. `stampTokensFile`, `runCases`, and the `--verify/--stamp/--self-test` CLI contract unchanged; `selfTest` fixtures rewritten to the declared-names shape, with ONE legacy base/card/elevated fixture kept proving legacy stamps still verify (satellite pipeline stamps through `stampTokensFile`; `.claude/hooks/tests/verification-gates.test.ts:60-90` asserts `--stamp` on a legacy fixture).
5. color-system.md: link and button text use the text threshold (4.5:1, 3:1 only at ≥18pt or ≥14pt bold) — replacing the blanket "Interactive elements: 3:1".
6. No accent-on-every-surface or accent/white rule remains anywhere in the skill.

## 3. Read-first

- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts` (whole file — main change)
- `.claude/skills/design-create-design-system/subroutines/tokens/color-system.md:31-79`
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml:136-186`
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:70-133,135-219` (what parseContrastTokens enforced; helpers to keep importing)
- `.claude/hooks/tests/verification-gates.test.ts:55-95` (legacy fixture shape the stamp path must keep accepting)
- `ponytail.md` in this skill folder: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `SKILL.md:257` — drop fixed `base, card, elevated` list; "named backgrounds declared by the design, each with its own text colors".
- `subroutines/tokens/color-system.md:31-79` — Surface Colors becomes "named backgrounds, one per surface the approved design uses, each with a full foreground role map"; cross-product line :64 becomes "every declared background × the five roles it uses"; validation checklist drops the fixed trio; thresholds per criterion 5 above.
- `kit/pattern-tokens-template.yaml:136-186` — `surface:` and `surface_foreground:` become maps over declared names (keep the per-background `{body,heading,muted,link,inverse}` row shape).
- `kit/design-system-template.md:51-57,108-120` — surface table generalizes to declared names; :110 and :116 reword "semantic surface" → "declared background"; stamp sentence stays.
- `kit/quickref.md:43-45` — declared names wording.
- `libraries/tailwind-colors.md` — :100-112 surface picks become a declared-name example; DELETE :145 accent-every-surface rule and :151-153 accent/white both-ways rule; :186-193 example reworded.
- `libraries/wcag-contrast.md:111-112` — `bg-surface-*`/`text-role-*` mentions reword to declared carrier + role utilities (names still emitted as `bg-surface-<name>`, so the classes named stay valid; the closed set goes away).
- `scripts/verify-token-contrast.ts` — replace `:10` import; add own reader: parse schemes, accept arbitrary `surface_foreground` keys, require each declared background to define all five roles resolvable through `text.*`/`brand.*` refs, compute ratios for declared pairs, keep digest/`stampTokensFile`/`runCases`/CLI identical; keep `CONTRAST_SURFACE_FOREGROUND`/`CONTRAST_VERIFIED_STALE` codes; selfTest cases: declared-names valid, missing role invalid, edited-after-stamp invalid, stamp-refuses-broken, failing-pair, legacy-shape stamp+verify.

Interface the leaf locks (used by wave 2): section `background` is `undefined|""|"<declared-name>"|{component_owned:{component,variant}}`; emitted class `bg-surface-<name>`.

## 5. Do-not

- Do NOT edit anything under `test-audit-satellite-network/`, `dev-render-satellite/`, `_shared/schemas/semantic-carrier-contract.ts`, `generate-satellite-tokens.ts` — satellite path is locked Q3 3a; the shared numeric helpers stay shared.
- Do NOT change `stampTokensFile`/`runCases` signatures or the verification-gates.json contract.
- Do NOT touch composition/component skills or dev-build-astro — other workers own them.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (advisory: ~8 files, ~35 turns)

1. Read verify-token-contrast.ts + contrast-core.ts; write the own reader (accepts declared + legacy names).
2. Rewrite selfTest fixtures to declared names, add the legacy-acceptance case.
3. Update the seven instruction files.
4. Run `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --self-test` — green.
5. Run the section-7 command; commit.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u1 && bun install && AKROGON_BASE=148482e13f14200191a612a986f774c62574cf7c bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All acceptance criteria green; self-test green; commit on the detached worktree with changed files. If you change an existing test file (see `src/test-files.ts` path rule — `.claude/hooks/tests/**` and `*/test/**`), end the commit message with `Test-Change: <path> <source and reason>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
