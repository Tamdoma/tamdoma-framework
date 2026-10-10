# Brief 1 (U1): the shared log-facts reader

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/log-facts-reader-u1`

## 1. Goal

Create the single shared log-facts reader (plan D1, D2, D3, D6, N1, N2): a new `.claude/hooks/infrastructure/log-facts.ts` owning the frontmatter facts contract, the parser, the disk wrapper, the context resolver, the old-format conversion boundary, and the contract-text renderer. Delete `.claude/hooks/infrastructure/log-coverage.ts`. Generate `.claude/skills/_shared/log-facts-contract.md` from the renderer. Prove the reader with `bun:test` in a new `.claude/hooks/tests/log-facts.test.ts`.

## 2. Numbered acceptance criteria

1. `parseLogFacts(content, context)` on a frontmatter log carrying `skill`, `result`, `coverage`, `units`, `inventory`, `local_plans` returns `LogFacts` with those values; body text is ignored entirely.
2. A log missing `coverage`, with an empty `coverage`, or with `residue` carrying no obligations throws `UnresolvedLogFacts` whose message names the fact and the repair.
3. Contradictions throw `UnresolvedLogFacts` naming both facts: `coverage: complete` with `result: PARTIAL|FAILED` or `status: partial|failed`; `coverage: residue` without `result: PARTIAL`. `result` is read case-insensitively, trimmed, and must be one of `DONE|PARTIAL|FAILED`.
4. With a non-null context: `facts.skill` must equal `context.skill`; `units[].unit_id` as a set must equal `context.unit_ids` — one missing or one extra id throws naming the differing ids; `units[].result` outside `done|failed|not_run` throws; each `local_plans[]` id must resolve to a subroutine file of `context.skill` (flat `subroutines/<id>.md`, then nested `subroutines/<id>/SKILL.md`, using `resolveInClaude`).
5. With `context: null`, context-dependent checks (skill equality, unit-id set, local_plans) are skipped; all schema/shape checks still run.
6. `readLogFacts(logPath, context)` reads the file (resolve repo-relative `/…` or `…` fields through `resolveRepoPathField` first) and calls `parseLogFacts`; `UnresolvedLogFacts` propagates unchanged.
7. `logFactsContextForLogPath(logPath)` finds the handoff: search `active_declared_output_windows` for a window whose `exact_paths` include the normalized log path, else `skill_dispatches` matching `log_path`; read the handoff JSON at `handoff_path`; return `contextFromHandoff(handoff, handoff.skill)`. No match returns `null`.
8. Conversion boundary: a log with no facts frontmatter but the old body shape (frontmatter `status`/`result` + `## Summary` region ending in `Coverage: complete|residue: <obligation>[; …]`, optional `Route:` line) converts to facts: coverage from the Coverage line (`residue:` splits obligations on `;`), outcome from `result`/`status`, `local_plans` from `Route: local-plan:`, `units` from `- Written units: <id> -> <path>` and `- Failed: <id>: <reason>` lines when the context names unit ids (`done`/`failed`/`not_run`). A log in neither format throws `UnresolvedLogFacts` saying neither format was recognized.
9. `renderLogFactsContract()` returns deterministic Markdown describing keys, value forms, vocabulary, contradiction rules and the free-prose body note; `.claude/skills/_shared/log-facts-contract.md` contains exactly that text (generate it once by running the renderer; it is refreshed by a later unit's freshness check).
10. `bun test ./.claude/hooks/tests/log-facts.test.ts` passes covering 1-8. `bun run hooks:typecheck` is clean for the new module.

## 3. Read-first list

- `.claude/hooks/infrastructure/log-coverage.ts` (module being replaced; its `removeFrontmatter` usage pattern)
- `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `removeFrontmatter`, `isFrontmatterError`)
- `.claude/hooks/infrastructure/handoff-route.ts:100-112` (`resolveHandoffRouteEntries` — takes `{handoff, skillName}` and returns `{route, entries}`)
- `.claude/hooks/infrastructure/hook-state.ts` / `hook-state-tracking.ts:30-80,580-640` (`DeclaredOutputWindow` shape, `exact_paths`, `handoff_path`, `skill_dispatches` records)
- `.claude/hooks/infrastructure/paths.ts` (`resolveInClaude`, `resolveRepoPathField`, `normalizeRepoRelative`)
- `.claude/hooks/types/index.ts` (`ParsedHandoff`)
- `.claude/hooks/tests/harness/temp-project-root.ts` + `.claude/hooks/tests/declared-output-window.test.ts:390-460` (window setup pattern)
- `.claude/hooks/tests/fixtures/batch-logs/{complete,partial,failed}.md` (old-format sample logs to convert)
- `.claude/hooks/validation/validate-log-route.ts` (`subroutineFileExists` logic to reuse — the flat then nested check; import nothing from it, write the same two-line `fs.existsSync` pair or export it if already exported)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New `.claude/hooks/infrastructure/log-facts.ts`:

```ts
export class UnresolvedLogFacts extends Error { name = 'UnresolvedLogFacts'; repair: string }
export interface LogFactsContext { skill: string; route: string | null; entries: string[]; unit_ids: string[] }
export interface LogFactsUnit { unit_id: string; result: 'done'|'failed'|'not_run'; outputs: string[]; findings: string[] }
export type LogCoverage = { kind: 'complete' } | { kind: 'residue'; obligations: string[] }
export interface LogFacts { skill: string; outcome: 'DONE'|'PARTIAL'|'FAILED'; coverage: LogCoverage; units: LogFactsUnit[]; inventory: string[]; local_plans: string[] }
export function parseLogFacts(content: string, context: LogFactsContext | null): LogFacts
export function readLogFacts(logPath: string, context: LogFactsContext | null): LogFacts
export function logFactsContextForLogPath(logPath: string): LogFactsContext | null
export function contextFromHandoff(handoff: ParsedHandoff, skillName: string): LogFactsContext
export function renderLogFactsContract(): string
```

`contextFromHandoff`: `resolveHandoffRouteEntries(handoff, skillName)` for route+entries; `unit_ids` from `handoff.work?.items?.[].unit_id` filtered to strings (`ParsedHandoff` carries no typed `work` — index the unknown-keyed field defensively; absent items → `[]`).

`parseLogFacts` order: parse frontmatter once; when the frontmatter carries `coverage` or `units` or `local_plans`, validate strictly; otherwise try the old-body conversion; neither throws. Keep one `Frontmatter` read — no second YAML parse.

New `.claude/hooks/tests/log-facts.test.ts` using `createTempProjectRoot`, `openDeclaredOutputWindow` for the context lookup case, and fixtures copied into the temp root. Old-format conversion cases use the committed `batch-logs` fixtures (read from SOURCE_ROOT, cwd of the test runner) plus an inline `#136-style` compact batch body and a neither-format string.

New `.claude/skills/_shared/log-facts-contract.md` = exact output of `renderLogFactsContract()` (write it by running a `bun -e` snippet after the module compiles; do not hand-type it).

Delete `.claude/hooks/infrastructure/log-coverage.ts` LAST in your commit sequence — first add a commit, then check nothing in the worktree imports it (`git grep -l log-coverage .claude/` must list only paths another wave owns; you still delete it because wave-2 units migrate those call sites in parallel worktrees and the leaf will break until they land — do the deletion but expect selftest red until the wave merges).

## 5. Do-not, reasons and exceptions

- Do NOT modify `skill-completion.ts`, `validate-phase-sequence.ts`, `validate-log-route.ts`, `batch-lane.ts`, `context-build.ts`, `contracts-verify.ts`, any SKILL.md, or `checksums.json` — they belong to wave-2/3 units. Exception: none; a call-site need means a brief gap, return a mismatch.
- Do NOT touch files under `issues/` (leaf artifacts are written by A in the registered checkout).
- Do NOT run `bun run hooks:selftest` or the whole suite — shared test files outside your unit will fail against the new module until wave 2 lands. Run only your own test file plus `bun run hooks:typecheck` and `bun run hooks:parity` (parity compares profiles, not log behavior).
- Do NOT invent extra fields, compat shims, or fallbacks. If `resolveHandoffRouteEntries` or the window shape does not match what you need, return a mismatch with evidence.
- Do not add broad try/catch: the parser throws `UnresolvedLogFacts` for user log errors and lets real IO errors surface. `js-yaml` load errors inside `extractFrontmatter` already produce `_error` — treat an error frontmatter as missing facts.

Reasons restated: later waves own the call sites, and the reader must be one precise module consumers trust.

## 6. Ordered steps

1. Write `log-facts.test.ts` cases 1-8 first (they will fail — module absent).
2. Write `log-facts.ts` until the tests pass.
3. Generate `log-facts-contract.md` via `bun -e` importing `renderLogFactsContract` and writing the file; add a test asserting the committed file matches the renderer output byte-for-byte.
4. Delete `log-coverage.ts`.
5. Run `bun test ./.claude/hooks/tests/log-facts.test.ts`, `bun run hooks:typecheck`, `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`. `contracts:verify` may already include no check for your doc — fine.
6. Commit one commit; message `log-facts-reader U1: shared log-facts reader, context resolver, conversion boundary, contract renderer`. No Test-Change trailer needed (new test file only).

Advisory size: ~3 files, under 30 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/log-facts.test.ts
bun run hooks:typecheck
AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify
```

Install deps first if `node_modules` is absent: `bun install --frozen-lockfile`.

## 8. Done-when, evidence and report

Acceptance outcomes and pasted command results; the report links each criterion to its test. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
