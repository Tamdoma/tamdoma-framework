# Review A: skill-name-index

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: e00ec6cb0 (skill-name-index: nameMap direct lookup, drop unreachable selftest branch)

## Verification evidence

- Diff inspected: `skill-registry.ts` (+nameMap field, first-write-wins populate, `getSkillByName` direct lookup via `nameMap`, `manifest_loading` if/else collapsed), `tests/skill-registry.test.ts` (new, 126 lines), `checksums.json` regenerated.
- `bun test ./.claude/hooks/tests/skill-registry.test.ts`: 1 pass, 0 fail, 18 expects.
- `AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing warnings on `test-audit-backlink-portfolio` outputs_written only).
- `sha256sum` of committed `infrastructure/skill-registry.ts` and `tests/skill-registry.test.ts` match `checksums.json` entries exactly (criterion 6).
- `manifest_loading` collapse verified safe: `SkillInfo.inputs` is `InputManifest | null` (contracts.ts:67); the `find` predicate `inputs !== null` guarantees truthy, so the removed FAIL branch was unreachable. Plan D3 holds.
- No `AREA.md` files in the diff; no area-path check required.
- `debate: "no"` leaf: no positions/rebuttal artifacts expected.

## Findings

### Fix 1: `nameMap` plain-object lookup returns inherited `Object.prototype` members — `getSkillByName` contract broken

`nameMap` is declared `const nameMap: Record<string, SkillInfo> = {}` (skill-registry.ts:243) and `getSkillByName` now returns `registry.nameMap[name]` directly (skill-registry.ts:288). A plain `{}` inherits `Object.prototype`, so any name colliding with an inherited property returns a truthy non-`SkillInfo` value instead of `null`.

Reproduced on head (`e00ec6cb0`):

```text
getSkillByName('toString')       => function toString
getSkillByName('constructor')    => function Object
getSkillByName('__proto__')      => object {}
getSkillByName('hasOwnProperty') => function hasOwnProperty
```

Same probe on base (`e29d584f`, detached worktree): all four return `null`. This is a behavior change introduced by this diff, not a pre-existing condition.

Reachable path: `pretool-skill.ts:46` calls `getSkillByName(skillName)` with the raw Skill tool `skill` input. A truthy non-SkillInfo skips the `exitAllow()` non-framework path and flows into `normalizeInvocation`/`runEnforcement` as a `SkillInfo` with `path === undefined`. `validate-handoff-schema.ts:238` similarly treats truthy as "skill exists", so a handoff naming `skill: "toString"` now passes the existence check and enters subroutine parity validation against a function object.

Defect class: broken `SkillInfo | null` return contract on a user-supplied name, introduced by the indexed lookup. The old `skills.find` path could not hit inherited properties; the alias path downstream is guarded because `aliasMap[name]` feeds `skills.find`, which returns `undefined` for non-string canonical names.

Minimal repair: `const nameMap: Record<string, SkillInfo> = Object.create(null);` (one-line change, keeps first-write-wins and O(1)). Add a probe assertion such as `getSkillByName('toString') === null` to the new test so the contract is pinned.

## Verdict

fix

---

## Re-check after check.fix (round 1)

Prior reviewed head: e00ec6cb0. Repair head: b856201b4 (skill-name-index: null-prototype nameMap, pin Object.prototype lookups).

Repair diff inspected (e00ec6cb0..b856201b4): `nameMap` initialized via `Object.create(null)` (skill-registry.ts:243); test gains `protoToString`/`protoConstructor`/`protoHasOwn` probe fields and three `toBeNull` assertions; `checksums.json` regenerated.

### Evidence

- Live probe on head: `getSkillByName` returns `null` for `toString`, `constructor`, `__proto__`, `hasOwnProperty`, and a nonexistent name — Fix 1 resolved, `SkillInfo | null` contract restored.
- `bun test ./.claude/hooks/tests/skill-registry.test.ts`: 1 pass, 0 fail, 21 expects.
- `AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok (same pre-existing warnings only).
- `sha256sum` of both touched files matches `checksums.json` entries (lines 65, 182).

### Earlier findings

- Fix 1 (inherited `Object.prototype` members returned as truthy non-SkillInfo): confirmed resolved. `Object.create(null)` removes the whole class, including `__proto__` which `hasOwnProperty` guards would miss.

### New findings

None. The repair introduces no new defects.

### Re-check verdict

ready

---

## Merge evidence

- Rebase: `origin/main` advanced to `799ae0e4e` (sibling merges). Rebase conflicted only on `checksums.json` (both sides regenerated); resolved by taking theirs and rerunning `bun .claude/hooks/scripts/generate-checksums.ts`, amended into the top commit. Final head: `e9c18f890`.
- `AKROGON_BASE` refreshed post-rebase: `799ae0e4e39327fd52e7574a249c87b1c0628f34`.
- `bun run hooks:parity`: 13 pass, 0 fail.
- `bun run contracts:verify`: ok (pre-existing `test-audit-backlink-portfolio` warnings only).
- `test_changed` combo (parity + contracts under refreshed AKROGON_BASE): exit 0.
- `bun run hooks:selftest`: 1362 pass, 0 fail across 93 files.
