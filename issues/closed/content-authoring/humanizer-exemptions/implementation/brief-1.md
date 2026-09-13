# Sub-brief 1: validator blockquote kind + declared exemptions

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/humanizer-exemptions`

## 1. Goal

Plan decisions D1-D3: the splitter emits `kind: 'blockquote'`, rules declare `exempts` in YAML, and `rule-runner` filters per rule instead of hardcoding the table skip.

## 2. Acceptance criteria

1. `types.ts` exports `ParagraphKind = 'table' | 'blockquote'`; `Paragraph.kind?: ParagraphKind`; `RuleAdapter.exempts?: ParagraphKind[]`.
2. `paragraph-splitter.ts` `flush()` tags a pending paragraph `blockquote` when every pending line's trimmed text starts with `>`; the `>` marker (plus one optional following space) is stripped from the carried text; sentences split normally via `sentencesFor`. A paragraph mixing `>` and non-`>` lines stays prose.
3. `paragraph-structure.yaml` declares `exempts: [table, blockquote]`; all nine humanizer YAMLs declare `exempts: [blockquote]` (field placed after `binds_to_pass` or at end — match file style).
4. `rule-runner.ts` filters each rule's paragraph set by `rule.exempts` before dispatch (composing with the existing `!paragraph.skip` filter); the `kind === 'table'` early return inside `runParagraphStructure` is deleted. Density denominators in `runPatternRule` use the rule's evaluated set.
5. New fixture `kit/fixtures/edge/blockquote/` with `sample.md` (frontmatter `title`, a blockquote of 3+ sentences and 45+ words that would trip `paragraph-structure` as prose, plus one clean prose paragraph) and `expected.json` `{"exit_code":0,"status":"pass","violation_rules":[]}` — copy the shape from `edge/fenced-code/`.

## 3. Read-first

- `issues/open/content-authoring/humanizer-exemptions/plan.md`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts`
- `.claude/skills/_shared/libraries/humanizer-validator/kit/rules/paragraph-structure.yaml` and `kit/rules/em-dash.yaml`
- `.claude/skills/_shared/libraries/humanizer-validator/kit/fixtures/edge/fenced-code/` (fixture shape to copy)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and interfaces

- `types.ts`: add union + two fields.
- `paragraph-splitter.ts`: blockquote tagging inside `flush()` only.
- `rule-runner.ts`: `const evaluated = paragraphs.filter((p) => !(p.kind && rule.exempts?.includes(p.kind)))` applied per rule inside the existing flatMap; remove the table early-return.
- 10 YAML files under `kit/rules/`.
- New fixture directory.

## 5. Do-not

- Do not change skip-marker, markdown-body, report-emitter, validator-core, run-validator, or verify scripts.
- Do not strip `>` from non-blockquote paragraphs or change list/table handling.
- Do not touch `test-content-quality` or `render-ready-*` files — that is brief-2.
- Do not add `exempts` to humanizer-contract frontmatter or `INDEX.md`.
- Mismatch: return evidence to B instead of changing scope or interfaces; the exception is a revised brief from B.

## 6. Ordered steps

1. Write the fixture first (red: blockquote currently trips `paragraph-structure` — verify by running the validator on it before code changes if useful).
2. `types.ts` — union and fields.
3. `paragraph-splitter.ts` — blockquote tag in `flush()`.
4. `rule-runner.ts` — per-rule exempts filter; delete table early-return.
5. YAMLs — `exempts` on all 10.
6. Run `bun run validators:verify-fixtures` — green.

Size: ~14 files, under 40 turns.

## 7. Commands

`bun run validators:verify-fixtures` (from the worktree root). Also run `bun run validators:rule-consistency` once after YAML edits.

## 8. Done-when, evidence and report

All criteria green with pasted command output.

Changed files and reasons:
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/types.ts` — added `ParagraphKind` union, `Paragraph.kind?: ParagraphKind`, `RuleAdapter.exempts?: ParagraphKind[]` (criterion 1).
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts` — `flush()` tags all-`>` pending paragraphs `blockquote` and strips the marker plus one optional space per line (criterion 2).
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts` — per-rule `exempts` filter composed with `!paragraph.skip` inside the flatMap; deleted the `kind === 'table'` early return (criterion 4).
- `kit/rules/paragraph-structure.yaml` — `exempts: [table, blockquote]` after `binds_to_pass` (criterion 3).
- `kit/rules/{banned-words,chatbot-artifacts,em-dash,formatting-tells,formulaic-sentences,hedging,knowledge-cutoff,promotional-tone,vague-attribution}.yaml` — `exempts: [blockquote]` after `binds_to_pass` (criterion 3).
- `kit/fixtures/edge/blockquote/{sample.md,expected.json}` — new fixture: 4-line blockquote (52 words, 4 sentences) that tripped `paragraph_structure` pre-change, plus one clean prose paragraph (criterion 5).

Tests run:
- `bun run-validator.ts .../edge/blockquote/sample.md` before changes — FAIL with `paragraph_too_long:52` and `too_many_sentences:4` (red confirmed).
- `bun run validators:verify-fixtures` — all 31 fixtures + 2 CLI cases PASS, including `edge/blockquote`.
- `bun run validators:rule-consistency` — PASS.
- `bun x tsc --noEmit --strict --skipLibCheck` on the three edited lib files — clean.

Known limitations: `bun run hooks:typecheck` cannot run in this worktree (no `tsc` in node_modules; `bun x tsc` fetches a version that rejects the repo's `moduleResolution=node10` tsconfig). Targeted strict typecheck of the edited files passed instead.

Unverified criteria: none.
