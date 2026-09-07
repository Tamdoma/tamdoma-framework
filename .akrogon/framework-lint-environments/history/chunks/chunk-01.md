# Chunk 01: Include nested browser-policy fixtures in the lint project

## Goal

Fix membership for each of the four nested fixture files while retaining typed analysis and their scanner behavior. Establish the configuration prerequisite before source repairs.

Plan directly from brief.md and design.md. No consult or approval hold. Implement only this chunk's bounded group, inspect each changed artifact and its consumer before advancing, and preserve earlier completions and QA evidence. Required independent machinery review remains in force.

All commands run from the worktree root unless stated otherwise. Verification input declarations are intentionally omitted because these commands have transitive repository, dependency, and process inputs. Machinery must treat their inputs as unknown and rerun them at each completed repair snapshot. No live or paid checks belong in Verification.

Read first: `issues/.scripts/quality/diff-scope.ts`, `quality-effective-config.ts`, `quality-discovery.ts`, `diff-gate.ts`, `eslint.config.mjs`, and `tsconfig.json` under the same quality directory, `issues/.scripts/quality.ts`, `issues/config.yaml`, `.claude/hooks/tests/default-browser-policy.test.ts`, `.claude/hooks/infrastructure/default-browser-policy.ts`, and each fixture below.

Symbols to change: `effectiveTsconfigContent` and its full-project callers `writeEffectiveConfigs` and `cruiseDependents` as needed, plus `runEffectiveConfigSelfTest` and `runDiffScopeSelfTest`. Trace `runLint` and `runScopedLint` through generated configs. The narrowed files-selection route must retain its existing semantics.

D1 (advisory): Reuse `sourceFiles`/`walkFiles` and the existing explicit `files` selection if TypeScript's wildcard treatment of hidden directories explains the mismatch. A shared selection mechanism should give full lint and diff lint the same membership without a second crawler. Inspect installed TypeScript's config parser and test actual parsed membership, not just serialized glob strings. Keep filesystem discovery at the existing effectful boundary.

## Owned paths

- `issues/.scripts/quality/diff-scope.ts`
- `issues/.scripts/quality/quality-effective-config.ts`
- `issues/.scripts/quality/diff-gate.ts`
- `.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/scripts/red-team.ts`
- `.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/workspaces/site/scripts/red-team.ts`
- `.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts`
- `.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts`
- `.akrogon/framework-lint-environments/chunk-01.md`
- `.akrogon/framework-lint-environments/qa/chunk-01.md`

## Must not change

Keep all nine produced-code scopes plus machinery, thresholds, exclusion policy, lane attribution, untouched-complexity policy, knip behavior, import resolution and compiler strictness. Do not disable typed lint, ignore the fixtures, install Playwright/Puppeteer merely to satisfy intentionally forbidden fixture imports, or turn negative fixtures into valid examples. Keep source discovery's dependency/worktree exclusions. Do not change `issues/config.yaml` or generated run configs as the fix.

## Verification

- `bun -e 'import { runEffectiveConfigSelfTest } from "./issues/.scripts/quality/quality-effective-config.ts"; runEffectiveConfigSelfTest()'`
- `bun -e 'import { runDiffScopeSelfTest } from "./issues/.scripts/quality/diff-scope.ts"; runDiffScopeSelfTest()'`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/default-browser-policy.test.ts`

## Acceptance criteria

A1. Test actual TypeScript project membership separately for each owned fixture: positive scripts/red-team, positive workspaces/site/scripts/red-team, negative browser-core/internal, negative kit/pattern-playwright.config.template. Check both full and diff full-project config routes. Include ordinary TS, nested hidden TS, TSX when selected by existing discovery, excluded dependency/worktree paths, and the existing narrow selection in configuration regression coverage. The test must fail on the original membership defect.

A2. Capture targeted ESLint JSON using the regenerated effective config and existing rules. All four files appear exactly once with zero fatal parser-project errors. Inspect newly exposed ordinary findings for each file. Preserve forbidden imports and require expressions and their scanner expectations. Resolve incidental mechanical findings locally. If a rule flags deliberately invalid fixture syntax, use only a justified statement-specific directive for that rule, never a file-wide disable or pretend runtime dependency.

A3. The scanner-positive cases remain violations, scanner-negative cases remain clean, and malformed MCP input remains a path-specific failure. Updated quality code passes existing touched-code mechanical rules and its focused tests. No green full-gate claim follows from a passing lane-scoped lint result.

Mandatory leaf checks:

- `bun -e 'import { runDiffGateSelfTest } from "./issues/.scripts/quality/diff-gate.ts"; await runDiffGateSelfTest()'`

The implementer fills Completion only after implementation, with `### Premises to examine, weakest first`, `### Preserved invariants`, `### Alternatives rejected`, `### Decisions made` (reasons shared with the checkpoint), `### Done`, `### Next`, `### Surprises and gotchas`, `### Verification state` (one Status/Proof row per work item), and a harness-sourced `spend:` line. Keep the decisions record within 8192 bytes. Commit the machinery QA certificate with the completed chunk. Do not fabricate approval or spend.

spend: 748740 tokens; harness field `event_msg.payload.info.total_token_usage.total_tokens`; snapshot `2026-09-06T23:56:24.766Z` from session `01a07922-87cf-7920-bc1d-73cf1dfd21dc`. This is recorded token usage at planning finalization, not a dollar estimate.

## Ownership

agent-owned

## Completion

### Premises to examine, weakest first

- TypeScript wildcard `include` should discover nested hidden directories: disproved against TypeScript 5.9.3, which omitted all four fixtures.
- The existing `sourceFiles` walk is the intended full-project source set: confirmed at `quality-discovery.ts`, including hidden directories and `.ts`/`.tsx` selection.
- Explicit `files` selection must retain the narrow diff route: confirmed by the scoped self-test and unchanged target list behavior.

### Preserved invariants

- All nine configured quality scopes, strict compiler options, path rebasing, thresholds, scanner allowlists, dependency/worktree exclusions, Knip patterns, and diff attribution remain unchanged.
- Full configs now use discovered explicit files. Narrow configs still use the caller-provided explicit files without full-project filtering.
- The four scanner imports and require expression remain present. The fixture-only TypeScript directives and `void` uses address missing dependencies and unused bindings without changing scanner outcomes.

### Alternatives rejected

- Wildcard include patterns: rejected because the installed TypeScript parser omits nested hidden directories.
- Installing Playwright or Puppeteer: rejected because the imports are intentional scanner fixtures, not runtime dependencies.
- File-wide lint disables or changing scanner allowlists: rejected because they would hide findings or alter scanner behavior.

### Decisions made

- D1: Full-project generated configs use `sourceFiles` as an explicit `files` list because it shares the existing effectful discovery and includes hidden `.ts` and `.tsx` files.
- D2: Full-project config generation filters the existing node_modules, `.build-check`, worktree, and payload exclusions because TypeScript does not apply `exclude` to explicit `files` entries.
- D3: Fixture repairs use statement-scoped `@ts-expect-error` directives and exact inline `require` declaration because missing optional packages must not become dependencies and scanner text must remain unchanged in meaning.

### Done

- Updated full and diff full-project generated tsconfig callers and added parser-level membership regression coverage.
- Repaired all four nested fixtures for typed analysis while preserving positive and negative scanner cases.
- Completed independent machinery QA. The reviewer found no code or behavior defect after the completion-artifact finding was resolved.

### Next

- Run the independent check phase on the committed chunk.

### Surprises and gotchas

- A comment containing the scanner marker `forbidden` suppressed a positive fixture through the scanner's adjacent-line context rule. The final directive wording avoids scanner markers.
- Repository-wide typecheck remains red on inherited files outside this chunk. No full-gate pass is claimed.

### Verification state

| Work item                                         | Status | Proof                                           |
| ------------------------------------------------- | ------ | ----------------------------------------------- |
| Full generated-config membership                  | PASS   | QA report, V1/V6                                |
| Diff full-project membership and narrow selection | PASS   | QA report, V2/V4/V6                             |
| Four fixture typed analysis and scanner behavior  | PASS   | QA report, V3/V7/V9                             |
| Changed quality machinery lint                    | PASS   | QA report, V8                                   |
| Required self-tests and diff gate                 | PASS   | QA report, V1/V2/V4                             |
| Repository-wide typecheck                         | FAIL   | QA report, inherited errors explicitly recorded |

spend: 748740 tokens (harness field `event_msg.payload.info.total_token_usage.total_tokens`, session `01a07922-87cf-7920-bc1d-73cf1dfd21dc`, snapshot `2026-09-06T23:56:24.766Z`)
