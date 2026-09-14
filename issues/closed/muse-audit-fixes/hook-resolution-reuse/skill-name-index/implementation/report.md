# Implementation report: skill-name-index

## Acceptance criteria

1. Duplicate-name first-wins and alias copy: `skill-registry.test.ts` registers `test-dup-alpha`/`test-dup-beta` (both `name: test-dup-skill`) plus `test-alias-target` (aliases `test-alias-entry`, `test-dup-skill`) in a `CLAUDE_PROJECT_DIR` fixture and asserts `getSkillByName`/`nameMap` return the same entry as `skills.find` first, alias lookup returns a copy with `resolvedFromAlias`, the registry entry carries no marker, and direct name beats the alias. PASS.
2. Cache invalidation rebuilds `nameMap`: same probe invalidates, writes `test-late-skill`, invalidates again, asserts the late skill resolves through `nameMap` and the duplicate still returns first-registered. PASS.
3. `runSelfTest` manifest-check output unchanged: `bun .claude/hooks/infrastructure/skill-registry.ts selftest` before and after produce identical output (`manifest_loading: admin-bootstrap-operator-ds manifest loaded`, 3 passed 0 failed); `diff -u` empty. PASS.
4. `hook-syntax`, `registry-path-normalization`, `write-lane-reachability`, `validate-handoff-schema` pass under `bun test --isolate` (349 pass, 0 fail). PASS.
5. `bun run hooks:parity` (13 pass, 0 fail) and `bun run contracts:verify` (ok; pre-existing warnings on `test-audit-backlink-portfolio` outputs_written) exit 0. PASS.
6. `generate-checksums.ts` ran as the last write; `checksums.json` diff touches only `skill-registry.ts`'s hash, the new test file entry, and `_generated`. PASS.

## Evidence

- Red before code: `TypeError: undefined is not an object (evaluating 'freshBefore.nameMap["test-dup-skill"]')`, 0 pass 1 fail — `.temp/skill-name-index/test-red.txt`
- Green after code: 1 pass, 18 expects — `.temp/skill-name-index/test-green.txt`
- Selftest before/after: `.temp/skill-name-index/selftest-before.txt`, `selftest-after.txt` (identical)
- Four named files: `.temp/skill-name-index/four-isolate2.txt`
- Changed-test command (`AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity && bun run contracts:verify`): exit 0 — `.temp/skill-name-index/changed-test.txt`
- Full suite as B: `bun run hooks:selftest` — 1351 pass, 0 fail across 92 files
- Blocking checks as B: `bun run hooks:parity` 13 pass 0 fail; `bun run contracts:verify` ok

## Nits

- `write-lane-reachability.test.ts` has a flaky Bash timeout and the four files run together without `--isolate` show pre-existing cross-file pollution; both reproduce on the clean tree (worker verified on base). `--isolate` is the project standard (`hooks:selftest` uses it).

## Known limitations

- `getSkillByExactName` still does a linear `skills.find`; out of scope per plan's open limitation.
- tmpfs `readdirSync` order is not alphabetical, so the test asserts first-registered dynamically against `skills.find` rather than hardcoding alpha — same guarantee, no filesystem assumption.

## Repair round 1 (check.fix)

Review A Fix 1: `nameMap` as plain `{}` inherited `Object.prototype`, so `getSkillByName('toString')`/`'constructor'`/`'hasOwnProperty'` returned truthy non-SkillInfo values instead of `null`.

Repair: `Object.create(null)` for `nameMap` (skill-registry.ts:243) plus three pinning assertions in `skill-registry.test.ts` (21 expects now). Verified: `bun test ./.claude/hooks/tests/skill-registry.test.ts` 1 pass 0 fail; `hooks:parity` 13 pass; `contracts:verify` ok; `hooks:selftest` 1351 pass 0 fail; checksums regenerated last.

Before/after commits: e00ec6cb0 (reviewed head) → repair commit on this branch.

## Unverified criteria

None.
