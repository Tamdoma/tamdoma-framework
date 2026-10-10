# Brief-1: alias tests for the lane split (U1, wave 1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verify-lanes-u1` (detached at leaf HEAD, unlaned base).

## 1. Goal

Add the lane assertions to `.claude/hooks/tests/verify-aliases.test.ts` proving the test side of C1, C2, C3. Plan decisions: D3 (criteria 1-3 proven in this file under `hooks:selftest`), D4 (each-once counts within the current core closure; drops stay guarded by the existing base-closure test), D5 (a lane is the `reachableScriptNames` closure of each of the five lane roots; each script in exactly one; heavies are direct tokens of the core body), D6 (emdash is `test:emdash-kit` + `test:e2e:emdash-kit`, both in rest, today's relative order, `test:emdash-kit` body unchanged), D8 (surgical `checksums.json` update).

## 2. Numbered acceptance criteria

- AC1: A new test asserts the five lane closures (four heavies plus `framework:verify:rest`) union to exactly the current `framework:verify:core` closure, each script name in exactly one lane closure, and the four heavy names (`test:render-satellite`, `test:variant-review`, `test:cf-workers-deploy`, `test:audit-satellite-network`) as direct tokens of the core body.
- AC2: A new fixture test builds a scratch `package.json` with `bun run --parallel --no-exit-on-error lane-a lane-b` over two `--sequential --no-exit-on-error` lanes with a failing middle script each, runs it, and asserts exit non-zero, both failing script names in the output, and the post-failure scripts in each lane ran.
- AC3: A new test asserts `test:emdash-kit` and `test:e2e:emdash-kit` are both in the rest closure with `test:emdash-kit` ordered before `test:e2e:emdash-kit`, and that the `test:emdash-kit` body still runs install before unit (`bun install` segment precedes the `bun test` segment).
- AC4: The AC1/AC3 tests fail on this unlaned worktree (red evidence pasted); AC2 passes here (it pins `bun` behavior, not repo shape). One deliberate break with red output pasted: temporarily append a `test:render-satellite` token to the rest body uncommitted, show the AC1 test red, then revert with `git checkout -- package.json`.
- AC5: No existing assertion, fixture, or recorded output changed; `checksums.json` carries a fresh hash for `tests/verify-aliases.test.ts` only.

## 3. Read-first list

- `.claude/hooks/tests/verify-aliases.test.ts` (reuse `reachableScriptNames`, `isCompositionAlias`, `effectiveSteps`, `fixtureRoot` already in the file)
- `package.json` (`framework:verify:core` member list; live count is 131)
- `.claude/workflow/scripts/contracts-verify.ts` (`reachableScriptNames`: follows `bun run` tokens, skips `--flags`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `sequential no-exit-on-error run names every failing step` fixture test. Open the docs index only for a gap in this list.

## 4. Change list and needed interfaces

- `.claude/hooks/tests/verify-aliases.test.ts`: add new `test(...)` blocks inside the existing `describe`; no new files. Parse the core body tokens with the same `bun run` token rule (`reachableScriptNames` plus a small direct-token reader for the heavies-direct assertion).
- `.claude/hooks/checksums.json`: refresh only the `tests/verify-aliases.test.ts` entry using the exported `generateChecksum` from `.claude/hooks/scripts/generate-checksums.ts` (import it in a one-off `bun -e` script; never full-regen).
- Owned paths: the two files above. Shared test resource: none (`mkdtemp` fixtures). Lands first: none. No consumed worker output.

## 5. Do-not, reasons and exceptions

- Do not commit any `package.json` change: it is U2's owned path; a committed edit here collides at cherry-pick. Exception: the AC4 temporary break, reverted before returning.
- Do not change existing assertions: they guard the fast baseline, base closure, traversal, and guard wrapper, all still required. Exception: none.
- Do not full-regenerate `checksums.json`: regen rewrites all 300 entries and commits upstream drift on a stale base. Exception: none.
- Do not add a new test file: the plan extends the existing file. Exception: a mismatch return with evidence if the file cannot host an assertion.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.
- Restated: `package.json` stays committed-clean (temp break reverted) so the U2 pick applies; existing assertions stay green so no guard is weakened; one checksum entry so no drift is committed; scope changes come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Read the test file and `package.json` core list (all ACs).
2. Add the AC1 lane-union/each-once/heavies-direct test; run `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`, paste the red failure (AC1, AC4).
3. Add the AC3 emdash test; rerun, paste the red failure (AC3, AC4).
4. Add the AC2 parallel fixture test; rerun, confirm it passes (AC2).
5. Perform the AC4 temporary break (red), revert, rerun to confirm the file is green except the AC1/AC3 reds expected on the unlaned base (AC4).
6. Refresh the one checksum entry; confirm `git status` shows only the two owned files (AC5).
7. Run the section 7 command; commit per section 8.

Advisory size: about 2 files and under 10 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root with the base exported:

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted red/green runs of the owned test file use `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` (the `./` prefix and `--isolate` are required).

## 8. Done-when, evidence and report

Done when AC1-AC5 hold, section 7 is green, and exactly the two owned files are committed as one commit:

```
test(hooks): assert verify lane split in verify-aliases

Test-Change: .claude/hooks/tests/verify-aliases.test.ts added lane-union, parallel-reporting and emdash cases; no existing expectation changed
```

No co-author line. The report links C1/C2/C3 to the new tests with pasted red/green output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
