# Sub-brief 1 — U1: the projection kind in the shared binding parser

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Unit U1 of leaf canonical-list-binding, plan decision D1: `binding.props` values gain a third binding kind, projection, in the shared parser `.claude/skills/_shared/libraries/binding-resolution/index.js`. Beside `ref` and `literal`, a value `{ "projection": "<name>" }` parses to `{ kind: 'projection', projection: '<name>' }`, and `resolvePropValue` resolves it to no writer value without throwing, so every existing consumer (`candidate-binding.js`, `section-contract.js`, `check-extracted-entries.js`) keeps working unchanged.

## 2. Numbered acceptance criteria

1. `propBinding({ projection: 'office-towns' })` returns exactly `{ kind: 'projection', projection: 'office-towns' }` — no `refs`, no `value` key.
2. The projection branch is checked after both `ref` branches and before the `literal` fallback: `{ ref: 'x', projection: 'y' }` still parses as kind `ref` (the dual-key combination is refused in the derivation, which is another unit's scope), and a value whose `projection` is not a string falls to `literal` exactly as before.
3. `resolvePropValue(propSpec, { kind: 'projection', projection: 'office-towns' }, inventory)` returns `{ value: undefined, units: [], dangling: [] }` and never throws — it must not iterate `bound.refs` for this kind.
4. No behavior change for `ref` and `literal` kinds, for `blankShownCovered`, or for any other export. The diff is additive: the new branch and the guard, nothing else.
5. The leaf's planned test `.claude/hooks/tests/projection-extraction.test.ts` stays red in this worktree (the extractor does not know the projection kind yet — that is U3, and the derive wiring is U2). Red is the correct state here; it is not your defect and not your repair.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — the whole file, 277 lines; the `propBinding` comment block at line ~62 documents the normalization and must be extended.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` lines 255-275 — a consumer that branches on `kind !== 'ref'`; it must keep working untouched.
- `.claude/hooks/tests/projection-builder.test.ts` and `.claude/hooks/tests/projection-extraction.test.ts` — the leaf's planned tests; do not edit them.

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `.claude/skills/_shared/libraries/binding-resolution/index.js`

Changes:

1. In `propBinding`, after the two `ref` branches and before the `literal` branch, add: when `typeof value.projection === 'string'`, return `{ kind: 'projection', projection: value.projection }`. Update the function's comment block with one clause describing the projection form.
2. In `resolvePropValue`, at the top beside the literal early return, add the projection early return `{ value: undefined, units: [], dangling: [] }`. Do not restructure anything else.

Interface contract other units rely on (pinned in the leaf plan):

```
propBinding(value) =>
  | { kind: 'ref', refs: string[] }
  | { kind: 'projection', projection: string }
  | { kind: 'literal', value: unknown }
```

Worktree creation commit: 2d98f6fb4c (leaf branch tip holding the committed red tests).

## 5. Do-not, reasons and exceptions

- Do not edit any consumer (`candidate-binding.js`, `section-contract.js`, `check-extracted-entries.js`, `derive.ts`, `extract-template-family.ts`): their compatibility is the acceptance criterion, and they are other units' or other leaves' files. Exception: none — a compatibility problem you cannot solve additively is a mismatch return.
- Do not edit any test or fixture: the leaf's planned tests are A's. A planned test that looks wrong or red returns as a mismatch with evidence, never a test fix.
- Do not add validation of the projection name (a registry lives in `lib/page-data/projections.ts`, U2's file, and the refusal is derive.ts's): the parser is a shape normalizer, and name validation there would couple a shared library to one consumer's registry. Exception: none.
- Do not convert the file to TypeScript, add types, or reformat: minimal additive diff.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: consumers and tests are untouchable because their unchanged behavior is the proof; the name registry is out because this file is a shape normalizer; no stash because the stash is shared across worktrees; scope changes come back as mismatches.

## 6. Ordered steps

1. Read `index.js` whole. Add the projection branch to `propBinding` (criterion 1, 2) and its comment clause.
2. Add the `resolvePropValue` early return (criterion 3).
3. Sanity-probe your acceptance criteria with `bun -e` one-liners (see commands) — the module is plain CommonJS, no build step.
4. Commit your chunk in one commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Targeted probes (run from the worktree root, `cwd` is fine anywhere):

```bash
bun -e "const m = require('./.claude/skills/_shared/libraries/binding-resolution/index.js');
const proj = m.propBinding({ projection: 'office-towns' });
console.log('projection parse:', JSON.stringify(proj));
console.log('dual key still ref:', JSON.stringify(m.propBinding({ ref: 'x', projection: 'y' })));
console.log('non-string projection is literal:', JSON.stringify(m.propBinding({ projection: 42 })));
console.log('resolvePropValue:', JSON.stringify(m.resolvePropValue(undefined, proj, { units: [] })));
console.log('ref unchanged:', JSON.stringify(m.propBinding({ ref: 'a#b' })));
console.log('literal unchanged:', JSON.stringify(m.propBinding({ literal: [1, 2] })));"
```

Expected after your edit: `{"kind":"projection","projection":"office-towns"}`, `{"kind":"ref","refs":["x"]}`, `{"kind":"literal","value":{"projection":42}}`, `{"units":[],"dangling":[]}` (undefined value keys drop out of JSON), `{"kind":"ref","refs":["a#b"]}`, `{"kind":"literal","value":[1,2]}`.

You run no test files. Keep command output through `akrogon run-check --name u1-parser-probe -- <cmd>` and cite the printed `check u1-parser-probe: <exit> <path>` line.

## 8. Done-when, evidence and report

The commit exists, the probe output matches the expected lines, and the diff touches only `index.js`. Report the commit ID, the probe output, and these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
