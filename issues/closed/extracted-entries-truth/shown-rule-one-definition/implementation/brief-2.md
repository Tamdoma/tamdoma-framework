# Sub-brief 2: entry-checker exemption (unit U2)

Worktree: /home/ivan/.akrogon/worktrees/framework/shown-rule-one-definition-u2
Creation commit: 49cd951cf0f4972a6da09b0a5d0e854354f5b28f

## 1. Goal

`check-extracted-entries.js` drops a `blank-shown` finding when the new shared predicate approves it — plan decisions D2 and D7. A ref-bound shown prop rendered blank stays unflagged only when the same writer source renders non-heading body text through another prop and its H1/H2 text sits in an entry prop outside `blocks`.

## 2. Acceptance criteria

1. `synthesize` returns a third field `claimedByProp`: `Map<entryKey, Set<unitId>>` inverted from `matched` (each `info.key` accumulates its unit ids). The existing `binding`/`direct`/`roles` fields are unchanged.
2. In `main()`'s `sectionFindings` loop, after the existing `norm(rawEntry[finding.target])` skip: `finding.rule === 'blank-shown'` findings are skipped when `blankShownCovered(finding.target, { props, render: claimedByProp, units: inventory, evidence })` is true, where:
   - `props` = `bindingPropsOf(entry.section.binding)` — the composition binding, NOT the synthesized `binding` (synthesized props literalize blanks; using them defeats the predicate).
   - `evidence` = `{ sourceHeadings: null, bodyTexts: null, entry: rawEntry }` — `sourceHeadings: null` derives H1/H2 from `inventory.units` inside the predicate; `bodyTexts: null` selects render-claim coverage.
3. Require `blankShownCovered` and `bindingPropsOf` from `../_shared/libraries/binding-resolution/index.js` (relative to `.claude/skills/dev-build-astro/scripts/`).
4. Fixture results: `ref-list-or-prose` runs `page-prose` and `page-list` pass; `page-heading-only` fails with `blank-shown items` (1 finding); `page-blank-heading-prose` fails with both `blank-shown heading` and `blank-shown items`; `page-blank-heading-list` fails with `blank-shown heading` only; `page-wrong-heading` and `page-intro-repeat` fail `blank-shown items`; `ref-list-or-prose-wrong-source` fails `blank-shown items` on `types`; `ref-list-or-prose-literal` fails `blank-shown items`; `ref-list-or-prose-outside` passes.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `synthesize` (~line 338, `matched` map ~line 416, return ~line 560); `main()` findings loop (~line 997, the existing `norm(rawEntry[...])` skip ~line 1002).
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — the new `blankShownCovered` export (landed by U1) and `bindingPropsOf`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` only. The fixtures under `test/check-extracted-entries/ref-list-or-prose*/` are committed already — do not touch them.
- Prerequisite: U1's `blankShownCovered` export (already on the lane your worktree was created from).
- `blankShownCovered(prop, { props, render, units, evidence }) -> boolean`; `render` accepts a `Map<prop, Set<unitId>>`; `units` is `{units:[...]}`; evidence `bodyTexts: null` selects render-claim coverage, `sourceHeadings: null` derives `kind==='heading' && level<=2` from `units`.

## 5. Do-not, reasons and exceptions

- Do not edit fixture files or expectations — they encode the plan; a red fixture after correct code is a mismatch return, not a fixture edit.
- Do not change `checkBinding`, `synthesize`'s matching rules, `direct`, or the `binding`/`roles` return — only add `claimedByProp` and the filter line.
- Do not scope the exemption by `source_ref` yourself — the predicate does it; duplicate filtering is drift.
- Never run `git stash`; WIP goes in a commit, then `git reset --soft <creation commit>` before the returned commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Add `claimedByProp` in `synthesize`: a `Map` filled in the same pass that writes `matched` (invert `matched` at return: `for (const [id, info] of matched)` accumulate `info.key`), return it in the result object.
3. Spread `claimedByProp` through the `synthesized` map (`...synthesize(...)` already spreads — the field arrives free); in the findings loop add the `blank-shown` skip per criterion 2.
4. Run the command in section 7; the fixture expectations are the verdict.

Advisory size: 1 file, under 10 turns.

## 7. Commands

`akrogon run-check --name u2-entries -- bun run test:check-extracted-entries`

## 8. Done-when, evidence and report

`check u2-entries: 0` with every `ref-list-or-prose*` dir at its committed expectation. One commit, message `feat(shown-rule-one-definition): entry-checker blank-shown exemption`; report commit ID, the `check u2-entries:` line, files changed, limitations.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
