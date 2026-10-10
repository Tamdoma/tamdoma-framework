# Plan: selected-check

Synthesis, slot A, `debate: no` — derived directly from brief.md and the locked design.md (selector-lock Taken 1a/2a/3a, 2026-10-10), verified against the worktree at HEAD `5cb74c3c6` (worktree HEAD == merge-base with origin/main at plan time).

## Decisions

- D1 All changes land in `.claude/workflow/scripts/run-test-changed.ts` and its test file `run-test-changed.test.ts`. `test-changed-ownership.json` is touched only if the new real-scripts test shows a drifted entry; `issues/config.yaml` is a door step on main (not this leaf); no framework:verify script is edited.
- D2 Selection (`selectScripts`): after `normalizeRepoPath` + non-empty filter, drop paths under `issues/` and `learnings/` (`NON_CHANGE_PREFIXES = ['issues/', 'learnings/']`). An empty effective set returns `{selected: []}`. Otherwise select-all iff any effective path starts with none of the owned folders; else the owning-folder filter plus `always` scripts (today's branch minus the "empty set = all" rule). `Selection` gains `causes: Record<name, string[]>` — each selected script's causing effective changed paths (a path counts for a script when it starts with one of that script's folders; `always` and alias-selected scripts may have `[]`).
- D3 CLI (`runCli`): unchanged until selection prints. Then:
  - `selected.length === 0` → `test:changed: nothing selected`, exit 0 (covers empty diff and excluded-only diffs).
  - Selection equals every candidate (`selected.length === leafScriptNames(scripts).length`, order-insensitive) → print the header, the effective changed paths including each unowned one, then run `bun run framework:verify:core` via `spawnSync('bun', ['run', 'framework:verify:core'], {cwd, stdio:'inherit'})`; return its status. This seat-run is the design's sanctioned exception to "seats do not run framework:verify early".
  - Partial selection → header `running N of M leaf scripts`, one line per selected script `  <name> <- <path>[, <path>]` (`(always)` for always-scripts), then the existing `bun run --sequential --no-exit-on-error <selected>`.
  - Unowned check and its "no owner for leaf script … (add an entry to test-changed-ownership.json)" failure stay verbatim and run before any selection logic.
- D4 Fixture discriminator for "select-all runs the alias": a fixture package whose `framework:verify` reaches a leaf `test:all` that `framework:verify:core` does NOT reach; a shared-path change must run core (script visible in `$ bun run framework:verify:core`) without `test:all` running. Proves the alias path, not an expanded leaf list.
- D5 New tests in `run-test-changed.test.ts` (all use existing `mkRepo`/`runSelector`/`selectScripts` helpers; temp git repos, real git/bun):
  1. Empty set selects nothing: pure `selectScripts(..., [])` returns `selected: []`, `unowned: []` (updates the existing "empty set" expectation at ~:182, which asserted the old select-all).
  2. `issues/`/`learnings/` paths select nothing: real-run + pure tests with `issues/open/x/brief.md` and `learnings/LESSONS.md` changes → exit 0, `nothing selected`.
  3. Mixed `issues/` + owned change selects only owned + always, and the print names the owned changed path (asserts cause printing).
  4. Select-all runs the core alias (D4 fixture): shared-path change → output contains `framework:verify:core` run evidence and NOT `test:all` execution; sequential path would have run `test:all`.
  5. Real package scripts have no unowned candidate: `leafScriptNames` + `scriptOwnership` against live `package.json` + live `test-changed-ownership.json` → `unowned` empty (pure, fast).
  6. Existing tests stay (:116 missing-base, :143 owned-folder, unowned-leaf failure, failing-scripts); the shared-path/mixed tests keep passing unchanged because select-all still runs every selected script's check via the alias.
- D6 Live evidence (done-criterion 5), recorded in `implementation/report.md` under the registered checkout's leaf folder (lesson: artifacts live in the authoritative checkout, never the worktree `issues/`):
  - Select-all run: `AKROGON_BASE=<merge-base> bun run test:changed` in the worktree — the leaf's own diff touches `.claude/workflow/scripts/` (unowned) so the real run exercises the alias path end-to-end; record wall time + Bun revision + `/proc/loadavg` and `/proc/pressure` lines (standing design).
  - Owned-folder run: same command with `--repo <fixture-clone>` or a branch state touching an owned folder — fastest is a temp clone of the worktree repo plus one commit under `.claude/skills/test-verify/`; record wall time.

## Read-first

- `.claude/workflow/scripts/run-test-changed.ts` — selector; `selectScripts` ~:91-121 (empty-set→all bug at the `matched.size === 0` clause), `runCli` ~:150-190, `changedPaths` ~:124
- `.claude/workflow/scripts/run-test-changed.test.ts` — fixtures `mkRepo`/`fixtureScripts`/`runSelector`; existing cases to preserve :116, :143, :172; pure test :182
- `.claude/workflow/scripts/test-changed-ownership.json` — live ownership map
- `.claude/workflow/scripts/contracts-verify.ts` — `reachableScriptNames` import
- `.claude/workflow/scripts/shared-utils.ts` — `assert`, `defaultRoot`, `normalizeRepoPath`
- `package.json` :162-166 — `framework:verify:core` (parallel alias), `framework:verify`, `framework:verify:fast`, `test:changed` :11
- `issues/chart/merge-gate/forks/selector-lock.md` — Taken source
- `learnings/LESSONS.md` — leaf-artifacts-authoritative-checkout (write reports under the registered checkout), leaf-worktree-needs-bun-install, bun-test-path-needs-dot-slash (`bun test ./<path>`)

## Interfaces needed (changed)

- `Selection`: `+ causes: Record<string, string[]>`.
- `runCli` output: per-script cause lines `  <name> <- <paths>` / `(always)`; select-all branch announces `framework:verify:core` and lists effective changed paths.
- No package.json script changes; `test:changed` CLI signature unchanged (`--repo`, `--ownership`).

## Checklist by wave

One unit; code, tests and recorded live runs are sequential by nature (evidence requires landed code) and share the worktree.

### Wave 1

- **U1 — selector + tests + live evidence**
  - Owns: `.claude/workflow/scripts/run-test-changed.ts`, `.claude/workflow/scripts/run-test-changed.test.ts`, `.claude/workflow/scripts/test-changed-ownership.json` (only if the real-scripts test requires), `issues/open/merge-gate/selected-check/implementation/report.md` (registered checkout).
  - Shared test resource: none (temp git repos; live run uses the worktree itself).
  - Docs: no agent or human doc is affected — grep shows `test:changed`/`run-test-changed` referenced nowhere outside the two owned files.

## Verification

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 owned-folder run selects folder + always, prints causing paths | `bun test ./.claude/workflow/scripts/run-test-changed.test.ts` (D5 cases 3 + existing :143) | missing cause print, wrong folder filter, broken exclusion interplay | seconds | selector or ownership-map edit |
| 2 empty/issues/learnings selects nothing, exit 0 | same file, D5 cases 1–2 | regression to select-all on empty diff; exclusion typo | seconds | selector edit |
| 3 unowned change runs `framework:verify:core` | same file, D5 case 4 (D4 fixture) | alias bypassed or expanded leaf list instead of one alias run | seconds | selector or package.json verify graph edit |
| 4 unowned registered script fails naming file; real scripts all owned | same file, D5 case 5 + existing unowned test | dropped unowned guard; ownership map drift | seconds | package.json script add/rename, ownership edit |
| 5 one select-all + one owned-folder run with wall time | `implementation/report.md` contains both wall times; select-all run = `AKROGON_BASE=<base> bun run test:changed` in worktree | claim without a real run; missing wall time | select-all: minutes (parallel core; ~141 scripts — previously ~32 min sequential, unknown parallel); owned-folder: seconds | leaf code edits after the recorded run — rerun before implement ends (standing-design final-commit proof) |
| Typecheck | `bun run hooks:typecheck` | type drift in selector | seconds | any edit |

Restart boundary for the slow run: the whole `bun run test:changed` command is the unit — a red or interrupted run is rerun verbatim after the cause is fixed (run_incomplete stages inside `framework:verify:core` are not resumable per stage from this leaf).

Note for review: brief/design agree; no conflicts found. No credentials named by the design; `akrogon status` reported no `Missing:` lines.
