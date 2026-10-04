# Plan: area-selector

Scope: `bun run test:changed` selects area suites by folder ownership (design: area-selection Q1 1a, Q2 2a). Merge still runs the full `framework:verify` (gate-composition 2c); this leaf adds no `merge_checks` requirement.

## Read-first

- `brief.md`, `design.md` (this leaf folder)
- `package.json` — live `framework:verify`, `framework:verify:fast`, `framework:verify:core` alias bodies
- `.claude/workflow/scripts/contracts-verify.ts` — exports `reachableScriptNames` (lines ~665–696); reuse, do not re-implement traversal
- `.claude/workflow/scripts/shared-utils.ts` — `defaultRoot`, `normalizeRepoPath`, `assert`
- `.claude/hooks/tests/verify-aliases.test.ts` — fixture `package.json` + temp-dir + `spawnSync` pattern, `isCompositionAlias` definition, sequential failure-reporting proof
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — temp git repo construction pattern
- `.claude/workflow/scripts/run-satellite-update-replay.test.ts` — colocated `*.test.ts` convention under `workflow/scripts/`
- `learnings/LESSONS.md` — no selector-specific lesson; general: test each shipped caller's exact arguments and repo state (2026-10-01 legacy entrypoints)

## Decisions

- D1: New script `.claude/workflow/scripts/run-test-changed.ts`, run by new `package.json` alias `"test:changed": "bun .claude/workflow/scripts/run-test-changed.ts"`. No shell env assert in the alias; the script checks `AKROGON_BASE` itself so missing env names the variable and exits non-zero (criterion 4).
- D2: Changed paths = `git diff --name-only "$AKROGON_BASE"` (two-dot: committed-since-base plus staged and unstaged) ∪ `git ls-files --others --exclude-standard` (untracked). Design prose says `$AKROGON_BASE...HEAD`, which misses uncommitted work; criterion 4 requires uncommitted and untracked selection, so the brief's command wins. Note for review: design wording is looser than its criterion.
- D3: Area-script set = `reachableScriptNames(scripts, 'framework:verify')` minus `reachableScriptNames(scripts, 'framework:verify:fast')` minus `'framework:verify'` itself minus pure composition aliases (command whose every `&&`-segment is only `bun run` invocations; same definition as `isCompositionAlias` in `verify-aliases.test.ts`, re-derived inline — `contracts-verify.ts` is not edited). Result at HEAD is the `framework:verify:core` member list.
- D4: Ownership, exactly one source per script (single rule per standing design): command text match `\.claude/skills/([^/\s'"&|]+)/` collecting distinct segments; a segment starting `_` (`_shared`, `_principles`, `_template`, `_tools` if present) is ignored. Exactly one non-underscore segment → auto-owner `.claude/skills/<seg>/`. Zero or several → must resolve in `.claude/workflow/scripts/test-changed-ownership.json`; unresolved → stderr names the script, exit non-zero, before running anything.
- D5: Ownership file is JSON `{ "<script>": "always" | "<owned-folder>/" | ["<folder>/", ...] }`, a single map, no code. `always` = selected on every pass; folder entries = owned folders the auto-scan cannot see. `always` applies to all-skills scanners (`skills:scan`, `sections:scan`) and leaves whose script file or target lives in shared dirs (`.claude/hooks/`, `.claude/skills/_shared/`); folder entries apply to `integrations/` verifiers and satellite-workspace scripts (e.g. `.claude/workspaces/seo/satellite-network/`). Multi-skill commands (`test:motion-coverage`, `test:redirect-continuity`, `test:ahrefs-client`, plus whatever the audit finds, today ~4 multi-skill and ~8 non-skill per the 2026-10-03 measurement, but the run-time audit is authoritative) get folder lists or `always`.
- D6: Selection: owned folders = every auto-owner plus every folder entry in the ownership file. If no changed path starts with any owned folder → select every leaf script (covers `_shared/`, `.claude/hooks/`, `.claude/workflow/`, `.claude/browser-core/`, schemas, `docs/`, `package.json`, `bun.lock`, all root files). Else select `always` scripts plus leaves owning a matched folder.
- D7: Run selected scripts as one `bun run --sequential --no-exit-on-error <names...>` child at the repo root, output streamed, exit status propagated (proves criterion 5 naming of multiple failures).
- D8: Ownership file path defaults to `test-changed-ownership.json` beside the script (`path.join(__dirname, ...)`), overridable via `--ownership <path>` so tests inject fixture maps without touching the real file; `--repo <path>` overrides the root (default `defaultRoot()`) for temp-repo fixtures.
- D9: One unit, wave 1. Selector, ownership map, tests, and alias are one coupled change; splitting buys no parallelism inside a 3-file surface.

## Interfaces

- Reused: `reachableScriptNames(scripts: Record<string, string>, rootScript: string): Set<string>` and `defaultRoot()`, `normalizeRepoPath()`, `assert()` from `./contracts-verify` / `./shared-utils`.
- New exports from `run-test-changed.ts` for tests: `changedPaths(root, base): string[]` (or fixture tests may drive the binary end-to-end; exporting the pure select step `selectScripts(scripts, ownership, changed): string[]` keeps the unowned-refusal and selection cases unit-testable without git).
- CLI: `run-test-changed.ts [--repo <path>] [--ownership <path>]`; env `AKROGON_BASE` required, exit non-zero naming it when unset/empty.

## Checklist

### Wave 1

- U1 `run-test-changed.ts`, `test-changed-ownership.json`, `run-test-changed.test.ts`, `package.json` — own all four paths; no shared test resource; no prerequisite inside this leaf. Implements D1–D8; the ownership map must cover every leaf the audit reports as zero/multi-skill, verified by running the selector dry against the real `package.json`.

### Docs

No agent or human doc affected: `docs/reference-index.md` and `.claude/README.md` name no per-script aliases; `skill-shape-contract.md` mentions `framework:verify` only as the `skills:scan` host. `issues/config.yaml` `test_changed` repoint is the operator's post-merge step (design, off route).

## Verification

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 skill change selects only its scripts | `bun test .claude/workflow/scripts/run-test-changed.test.ts -t "dev-cf-workers-deploy"` | wrong folder mapping, unfiltered run | seconds | selector or ownership diff |
| 2 `_shared/`/`package.json`/`bun.lock` change selects all | same file, `-t "shared"` | owned-folder leak onto shared paths | seconds | selector diff |
| 3 unowned script refuses, names it | same file, `-t "unowned"` | silent skip of new scripts | seconds | selector diff |
| 4 unset `AKROGON_BASE` exits non-zero; uncommitted+untracked selected | same file, `-t "base"` | env swallow, diff mode missing dirty work | seconds | selector diff |
| 5 two failing scripts both named, exit non-zero | same file, `-t "failing"` | early-abort runner, dropped exit code | seconds | runner flags diff |
| 6 baselines | `bun run contracts:verify && bun run hooks:parity` | contract/parity regressions | minutes | any diff |

Tests build temp git repos and fixture `package.json` files with real `git`/`bun run` calls (standing design; pattern from `verify-aliases.test.ts`). Leaf proof is `bun test` on the new test file plus criterion-6 commands; no `framework:verify` or whole-suite requirement is added per the leaf-criteria ruling.

## Blockers

None. `akrogon status area-selector` prints no `Missing:` lines; design names no credentials. Prerequisite `verify-aliases` output (`framework:verify:fast`) is present in the worktree `package.json` at HEAD (`e4176f287`).
