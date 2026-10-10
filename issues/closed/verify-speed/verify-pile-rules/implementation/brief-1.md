# Brief U1: core composition plus alias checks (plan U1, criteria 1-3)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verify-pile-rules-u1
Leaf plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-pile-rules/plan.md

## 1. Goal

Plan D1-D4. `framework:verify:core` drops four double-run script names while the scripts stay runnable standalone, and `verify-aliases.test.ts` gains two blocking assertions: no test file sits under two core scripts, and a dropped script orphans no test file.

## 2. Numbered acceptance criteria

- AC1: `framework:verify:core` in `package.json` no longer lists `test:content-prep-live-plan`, `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency`. All four script entries still exist.
- AC2: Each of the four test files is reached by exactly one core script: `prepare-briefs-live-plan.test.ts` via `test:satellite-content`, the three `satellite-ledger-*.test.ts` files via `test:satellite-network`.
- AC3: A new once-per-file assertion fails when one test file sits under two core scripts, naming the file and both scripts. Shown red on a planted double-coverage, then green.
- AC4: The rewritten base-closure test fails when a dropped script's test files are reached by no remaining core script. Shown red on a planted drop, then green. Scripts that are not `bun test` keep script-name closure.
- AC5: `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` passes with `AKROGON_BASE` exported.

## 3. Read-first list

- The leaf plan (U1 plus verification rows C1-C3).
- `package.json`: `framework:verify:core` line, the four scripts, `test:satellite-content`, `test:satellite-network`, `test:variant-review`.
- `.claude/hooks/tests/verify-aliases.test.ts` whole file. Copy its `fixtureRoot` plus `manifestAt` pattern: drive negative tests from fixture manifests, as the traversal test does.
- `.claude/workflow/scripts/contracts-verify.ts`: `reachableScriptNames` only.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `package.json` (`framework:verify:core` line only) and `.claude/hooks/tests/verify-aliases.test.ts`. Chunks landing first: none. Shared test resource: none.

Binding facts, copied not pointed at:

- The four scripts and their files: `test:content-prep-live-plan` runs `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts`; the three ledger scripts each run `bun test` on one file under `.claude/workspaces/seo/satellite-network/test/`. The broad scripts `test:satellite-content` (`bun test` on the `write-satellite-content/test/` dir) and `test:satellite-network` (`bun test` on the `satellite-network/test/` dir) already cover those same files. `AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e`.
- `test:variant-review` is `bun .../review-variants.mjs --self-test && bun .../check-review-summary.ts --self-test && bun .../check-refine-freshness.ts --self-test && bun test ./.claude/skills/design-create-mockup/test/refine-freshness.test.ts`. The expansion must find the `bun test` arg in the fourth `&&` segment.
- The test file already has `manifestAt('worktree')`, `manifestAt(akrogonBase)` (env `AKROGON_BASE`, default `HEAD`), `effectiveSteps`, `isCompositionAlias`, `reachableScriptNames`.
- Required algorithm: split each core script body on `&&`; in segments starting with `bun test`, take path args (skip flags); resolve a file arg to itself and a dir arg to the test files under it (worktree side: fs walk matching `*.test.*`; base side: `git ls-tree -r --name-only <base> -- <dir>` with the same filter). Map each file to its covering scripts. Conflict means more than one covering script. Closure: every base effective step that is a `bun test` script must have each expanded base file covered by at least one current core script; other steps keep name closure.
- Keep the expansion helpers pure functions of manifest plus tree-lister so fixture manifests drive the negative tests. If the `*.test.*`-only match is kept, mark it with a `ponytail:` comment naming the ceiling.

## 5. Do-not, reasons and exceptions

- Do not touch any other `package.json` line: sibling `verify-lanes` owns the surrounding composition, and stray edits collide at rebase. Exception: none.
- Do not delete the four script entries: the brief requires them runnable standalone. Exception: none.
- Do not touch `contracts-verify.ts` or any other test file: this unit owns one test file. Exception: none.
- Do not add new core scripts or new test files: extend the owned test file. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing that change.
- Restated: owned lines only, scripts stay, one test file, no new files, mismatch on conflict unless A revises the brief.

## 6. Ordered steps

1. Read the section 3 files (all ACs).
2. Write the pure expansion helpers plus fixture-driven negative tests for AC3 and AC4 first; run the file test and confirm the new tests fail before the assertions exist (AC3, AC4).
3. Implement both assertions. Show each live red once: temp-edit the worktree `package.json` core list (duplicate coverage for AC3, dropped coverage for AC4), capture the failing output, revert (AC3, AC4).
4. Remove the four D1 names from `framework:verify:core` (AC1, AC2).
5. Run the section 7 commands and commit (AC5).

Advisory size: 2 files, under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root, in order:

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red then green output for AC3 and AC4, the section 7 commands pass, and the chunk is committed. Link each criterion to its test or evidence. Name limitations and unverified criteria explicitly.

The commit message ends with one trailer line in the final trailer block (this commit changes an existing test file):

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts brief C2-C4 adds once-per-file assertion and rewrites base closure from script names to expanded test files
```

End the return with these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
