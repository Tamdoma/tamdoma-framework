# Brief-2: lane split in package.json (U2, wave 1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verify-lanes-u2` (detached at leaf HEAD, unlaned base).

## 1. Goal

Rewrite `framework:verify:core` into the five-lane parallel list and add `framework:verify:rest`, the code side of C1 and C3. Plan decisions: D1 (rest = implementation-base core members minus the four heavies, same order, derived at implement time), D2 (literal shapes; `framework:verify` and `framework:verify:fast` untouched), D11 (pile-rules rebase: the four pile names stay out of whichever list holds them if that sibling landed first).

## 2. Numbered acceptance criteria

- AC1: `framework:verify:core` is exactly `bun run --parallel --no-exit-on-error test:render-satellite test:variant-review test:cf-workers-deploy test:audit-satellite-network framework:verify:rest`.
- AC2: `framework:verify:rest` is exactly `bun run --sequential --no-exit-on-error` plus the base core member list minus the four heavies, in base order; member count equals base count minus 4, verified programmatically.
- AC3: `framework:verify` and `framework:verify:fast` bodies are byte-identical to base.
- AC4: The derivation base is recorded: the core list is read from this worktree's `package.json` at the leaf HEAD, and the report notes whether the four `verify-pile-rules` names (`test:content-prep-live-plan`, `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency`) are present (sibling not landed) or absent (sibling landed; they stay out per D11).
- AC5: The existing alias tests pinning neighboring shape stay green: fast-body, base-closure, sequential-reporting, traversal, and guard-wrapper tests in `verify-aliases.test.ts` all pass (the new lane assertions live in U1 and are proven green by A after both land).

## 3. Read-first list

- `package.json` (`framework:verify`, `framework:verify:fast`, `framework:verify:core` bodies)
- This brief's AC1/AC2 literals (binding; copied from plan D1/D2, not pointed at)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the current core body is the `--sequential --no-exit-on-error` template for rest. Open the docs index only for a gap in this list.

## 4. Change list and needed interfaces

- `package.json`: rewrite the `framework:verify:core` value; insert the `framework:verify:rest` key adjacent to it. No other key changes.
- Derivation (run, do not hand-copy): read the base core body, split on whitespace after the flags, drop the four heavies, join after `bun run --sequential --no-exit-on-error`. Verify with set arithmetic: `set(rest members) | set(4 heavies) == set(base members)` and `len(rest) == len(base) - 4`, pasted.
- Owned paths: `package.json` only. Shared test resource: none. Lands first: none (A cherry-picks U1 first, then this unit).

## 5. Do-not, reasons and exceptions

- Do not touch any other file: the test file is U1's owned path and anything else widens the diff. Exception: none.
- Do not reorder, drop, or duplicate members beyond removing the four heavies: order changes break the emdash assertion and drops break the base-closure test. Exception: the D11 pile-names case, recorded under AC4.
- Do not touch `framework:verify` or `framework:verify:fast`: the brief keeps fast-before-core inside the root-state guard as is. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.
- Restated: one file changes so the pick is conflict-free; membership is derived so nothing is hand-dropped; fast/verify stay byte-identical so neighboring guards hold; scope changes come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Read the three `framework:verify*` bodies; record the base member list and count (AC4).
2. Run the derivation script; paste the set-arithmetic verification (AC2).
3. Write the two script bodies (AC1, AC2).
4. Diff `framework:verify` and `framework:verify:fast` bodies against base for byte identity (AC3).
5. Run `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`; all five existing tests pass (AC5).
6. Run the section 7 command; commit per section 8.

Advisory size: about 1 file and under 6 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root with the base exported:

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted runs of the neighboring-shape tests use `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` (the `./` prefix and `--isolate` are required).

## 8. Done-when, evidence and report

Done when AC1-AC5 hold, section 7 is green, and only `package.json` is committed as one commit:

```
feat(verify): split framework:verify:core into five lanes
```

No co-author line and no `Test-Change` trailer (`package.json` is not a test file). The report links C1/C3 to the derivation proof with pasted verification output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
