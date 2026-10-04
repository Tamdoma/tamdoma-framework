# Brief U2: fix alias traversal in contracts-verify.ts (plan U2, D4)

## 1. Goal

`collectFrameworkVerifyEvidence` in `.claude/workflow/scripts/contracts-verify.ts` (~line 674) visits script names via `/\bbun\s+run\s+([A-Za-z0-9:_-]+)/g`, which captures a flag like `--sequential` as a name and misses every script inside `bun run --sequential|--parallel --no-exit-on-error` lists. Fix it (plan D4) and export what tests need.

## 2. Acceptance criteria

- Scripts listed after `bun run --sequential --no-exit-on-error` and `bun run --parallel --no-exit-on-error` are traversed.
- `bun run contracts:verify` and `bun run hooks:parity` stay green in your worktree.
- `collectFrameworkVerifyEvidence` is exported; also export a pure `reachableScriptNames(scripts: Record<string, string>, rootScript: string): Set<string>` that returns the transitive `bun run` closure (the traversal's name set) so tests can reuse it. `collectFrameworkVerifyEvidence` should be built on the same closure.

## 3. Read-first

- `.claude/workflow/scripts/contracts-verify.ts` — `collectFrameworkVerifyEvidence` ~L674, `collectScriptPathsFromCommand` ~L663 (unchanged), `CROSS_CHECK_MATRIX` consumer ~L124, export style at ~L611/L634.
- `.claude/hooks/tests/contracts-verify.test.ts` — existing fixture that exercises the traversal via `framework-verify` evidence (must keep passing).
- `ponytail.md` in this skill folder.

## 4. Change list and interfaces

Owns: `.claude/workflow/scripts/contracts-verify.ts` only.

- Replace the single-name regex inside `visit` with list-aware parsing. Suggested shape: for each `/\bbun\s+run\b([^&|;]*)/g` segment, split on whitespace, drop `--*` flag tokens, visit each remaining token. Non-script tokens (e.g. `>` in redirects) are harmless: `visit` ignores names absent from `scripts`.
- Keep `collectScriptPathsFromCommand` exactly as is.
- Export `collectFrameworkVerifyEvidence` and `reachableScriptNames`.

## 5. Do-not

- Do not edit `package.json`, any test file, or `run-with-root-state-guard.ts` — owned by other units; a change there is a mismatch return.
- Do not change evidence collection, predicates, or report shapes — traversal scope only.
- Interface conflict or scale mismatch: return a mismatch with evidence instead of re-scoping.

## 6. Ordered steps (~1 file, <10 turns)

1. `bun install` in the worktree.
2. Rewrite the traversal per §4.
3. Run the §7 commands; both green.

## 7. Commands

- `export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence, report

Commit only `contracts-verify.ts` on a detached HEAD in your worktree; return the commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
