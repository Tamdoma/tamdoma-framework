# Brief 8 — check.fix F6: composition discovery scoped to custom/ and templates/

## 1. Goal
`check-section-shape-membership.js <dir>` reads compositions only from `custom/*.json` and
`templates/*.json` under the directory — the discovery contract `family-membership.ts` already
implements — so companion artifacts (`_vocabulary-manifest.json`, `_navigation-spec.json`,
anything else beside them) never reach `shapeMembershipHalt`. Worktree:
`/home/ivan/.akrogon/worktrees/framework/shape-membership-u8`. Created at commit
`d5e3d95fb2149a21e90353706542b688dbb9768f`.

## 2. Acceptance criteria
- Directory arg: reads `custom/*.json` and `templates/*.json` (recursive within those two dirs is
  fine; mirroring `loadCompositions`' two-dir rule is the intent — root-level JSONs ignored).
- File arg: unchanged behavior (the file is the composition).
- All committed tests green, incl. the recorded declared-surfaces output-dir case.
- `composition-validator.md` Gate 4.7 line ~L211 updated: `<compositions>` description becomes
  "one composition file or the compositions output directory (compositions are read from its
  `custom/` and `templates/` directories)".

## 3. Read-first
- `.claude/skills/design-create-compositions/scripts/check-section-shape-membership.js` `compositionFiles`/`walkJson`/`main`
- `.claude/skills/_shared/scripts/family-membership.ts` `loadCompositions` (~L260-280) — the two-dir contract
- `.claude/hooks/tests/section-shape-membership-gate.test.ts` — the committed spec (companion
  JSONs beside `custom/`, recorded root case)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces
Owns: `check-section-shape-membership.js`, `composition-validator.md` (one line).
Interface unchanged: `shapeMembershipHalt(compositions, components)`.

## 5. Do-not
- Do not edit the test or fixtures; a red is a bug in your change, not theirs.
- Do not broaden the scan to skip files by name — scope by directory (the contract), not by a
  `_`-prefix filter that would also hide a stray real composition.
- Never `git stash`; WIP commit then `git reset --soft d5e3d95fb2149a21e90353706542b688dbb9768f` into one.

## 6. Steps
1. Replace `walkJson`/`compositionFiles`'s recursive walk with the two-directory read (file arg
   unchanged).
2. Update the Gate 4.7 description line.
3. Run section 7.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/section-shape-membership-gate.test.ts` — 5/5 green.
- `bun run test:composition-rules` — green.

## 8. Done-when / report
One commit; both commands green. Report commit id + results.

Changed files and reasons: <>
Tests run: <>
Known limitations: <>
Unverified criteria: <>
