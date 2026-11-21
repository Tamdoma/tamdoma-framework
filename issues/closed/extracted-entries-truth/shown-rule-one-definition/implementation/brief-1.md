# Sub-brief 1: `blankShownCovered` predicate (unit U1)

Worktree: /home/ivan/.akrogon/worktrees/framework/shown-rule-one-definition-u1
Creation commit: 46e16776d2367f53fb3a207311144eb1651d45d7

## 1. Goal

Export one predicate `blankShownCovered(prop, { props, render, units, evidence })` from `.claude/skills/_shared/libraries/binding-resolution/index.js` — plan decisions D1 and D7's helper `normText`. True means a blank `shown` prop stays covered (its blank-shown finding is dropped); false means the finding stands. This is the shared definition two callers wire in separately; this unit owns only the library.

## 2. Acceptance criteria

1. `blankShownCovered` is a named export of `binding-resolution/index.js`, pure, no I/O.
2. Returns `false` when `props[prop]` is absent or its `propBinding` kind is not `'ref'` (literal, `outside` producer props appear as whatever shape the caller passes).
3. Returns `false` when the prop's own ref-claimed units (the union of `resolveRefTargets(ref, inventory)` over the prop's refs) are non-empty and every one is heading-kind — a blank shown heading prop is never covered.
4. Body coverage, evidence-null form (`evidence` falsy): returns `true` only when at least one other prop in `props` is ref-bound AND its `render` claim set contains a unit whose `normText(unit.text)` is non-blank, whose `source_ref` lies within the blank prop's ref sources, which is not heading-kind, and whose normalized text differs from the normalized text of every heading unit sharing that `source_ref`.
5. Body coverage, evidence form (`evidence.bodyTexts` a `Map`): same outcome via `propTexts ∩ bodyTexts` — `propTexts` is built from `evidence.entry`: for every top-level entry key except `blocks`, each non-blank normalized scalar leaf plus each normalized joined top-level value; a propText matches a bodyText on normalized equality or either-way `includes` where the shorter side is at least 8 chars.
6. Heading requirement, only when `evidence` is present (any non-null evidence): every H1/H2 text of every ref source of the blank prop must appear among `propTexts`. `evidence.sourceHeadings === null` means derive them from `units` (`kind === 'heading' && unit.level <= 2`, grouped by `source_ref`); a `Map` is used as given; entry-inventory units have no `level` so the derive path is only used by callers holding writer units.
7. `normText`: markdown inline strip — `![alt](u)` → `alt`, `[label](u)` → `label` — then emphasis/backtick/underline strip, whitespace collapse, lowercase. Module-internal helper (not exported) unless the file's export list makes exporting trivially cleaner.
8. `render` accepts `Map<prop, Iterable<unitId>>` or a plain object `prop -> unitId[]`; normalize internally.

## 3. Read-first

- `.claude/skills/_shared/libraries/binding-resolution/index.js` — the file; copy its style (plain functions, `module.exports` block at bottom).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `checkBinding`'s blank-shown rule the definition mirrors.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/_shared/libraries/binding-resolution/index.js` only.
- Add `normText` helper and `blankShownCovered`, append `blankShownCovered` to `module.exports`.
- `units` argument is `{ units: Unit[] }` (inventory-shaped, matching `resolveRefTargets`'s second parameter).
- No prerequisites; this unit lands first.

## 5. Do-not, reasons and exceptions

- Do not edit any caller (`check-extracted-entries.js`, `section-contract.js`, `extract-template-family.ts`) — other units own them; a signature you need but can't express is a mismatch return, not a caller edit.
- Do not write or edit tests — the planned fixtures are committed already and red on purpose until the callers land; a red planned test returns as a mismatch.
- Do not touch `resolveRefTargets`, `propBinding`, `resolvePropValues` — callers depend on current semantics; needed behavior goes in the new function.
- Never run `git stash`; to set work aside commit as WIP, then `git reset --soft <creation commit>` and make the returned commit once before returning.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the library end to end; add `normText` and `blankShownCovered`; export.
3. Run the smoke check in section 7; confirm the cases behave per criterion 2–6.

Advisory size: 1 file, under 8 turns.

## 7. Commands

`akrogon run-check --name u1-smoke -- node -e '<script below>'` — self-contained exercise of the export (construct an inventory `{units:[heading 'Property Types' level 2 source types, paragraph 'Ants nest in kitchens' source types, paragraph 'Call the office.' source cta, blank-text paragraph]}`, props `{heading:{ref:'types'}, intro:{ref:'types'}, items:{ref:'types'}}`, render where `intro` claims the types paragraph and `items` claims nothing; assert: `blankShownCovered('items', …, evidence:null)` is true; with `render` where `intro` claims only the cta paragraph it is false; `blankShownCovered('title', …)` on `title:{literal:[]}` is false; evidence `{sourceHeadings:null, bodyTexts:null, entry}` with `heading:'Different Heading'` is false (H2 missing from propTexts) and with `heading:'Property Types'` true).

## 8. Done-when, evidence and report

All section-2 criteria hold; the smoke command prints `check u1-smoke: 0`. Commit exactly one commit on top of the creation commit with message `feat(shown-rule-one-definition): blankShownCovered shared predicate` and report: commit ID, the `check u1-smoke:` line, files changed, limitations.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
