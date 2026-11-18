# Plan: absolute-handoff-path

Synthesis slot A, phase plan.synthesis. Source: brief.md, design.md (`state-field-fixes-final-shape-r3.md` Q5), live checkout at branch `absolute-handoff-path` (base f6d78babaa).

## Design vs brief

No conflicts. One design inaccuracy, noted for review, not a scope change: design's Leaf architecture says `.claude/hooks/tests/handoff.test.ts` is "the only test importing `infrastructure/handoff`"; live tree shows nine test files importing it (`close-attempt-records`, `fork-terminal-stop`, `phase-advance-decisions`, `phase-close-obligations`, `pruned-child-replay`, `session-lease-replay`, `slot-dispatch`, `spec-sandbox-paths`, `handoff`). The owned file list still applies: new tests land in `handoff.test.ts` only.

## Read-first paths

- `.claude/hooks/infrastructure/handoff.ts` — `resolveRepoPath` (lines ~31-58), `parseHandoffFile`, the convention comment at top.
- `.claude/hooks/infrastructure/paths.ts` — re-exports; `setTestSpecRoot`, `normalizeRepoRelative` (the caller-facing case-insensitive precedent, not reused: match stays case-sensitive per realpath check).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `specBaseDir`/`rootSpecDir` (env-override path), `detectRepoRoot` (env-first, marker walkup fallback), `resolveRepoPathField`, `REPO_ROOT_MARKERS`, `resetRepoRootCache`.
- `.claude/hooks/tests/handoff.test.ts` — the owned test file (7 `extractHandoffPathFromText` tests today).
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` + `bunfig.toml` — every `bun test` process gets `TAMDOMA_TEST_SPEC_ROOT=<tmpdir>`; tests that need the production default must unset and restore it.
- `.claude/hooks/tests/close-attempt-records.test.ts` (lines 20-30) — the env-override-then-require precedent this test file's setup follows.
- `learnings/LESSONS.md` line 243; `learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md`; commit eed335d93c — the `Applied` same-diff form.

## Needed interfaces

- `repoRoot()`, `rootSpecDir()`, `resolveRepoPathField` from `./paths` (handoff.ts already imports the first two; add `rootSpecDir`).
- `resetRepoRootCache` from `../../skills/_shared/libraries/repo-paths` (test-side).
- `fs.realpathSync`, `path.join`, `path.isAbsolute`, `path.sep`, `fs.mkdtempSync`, `fs.symlinkSync`, `fs.rmSync` (stdlib only).

## Decisions

- **D1 — resolveRepoPath branch order**: keep `.spec`-convention regex branch first (non-absolute inputs only reach it, since `p.startsWith('/.spec')` cannot coexist with an OS-absolute `p0` that skips the leading-slash join). Inside a new `path.isAbsolute(p0)` branch placed before the leading-slash join: compute raw boundary match of `p` (forward-slash form) against `repoRoot()` and `rootSpecDir()` with `=== root` or `startsWith(root + '/')` directory boundary; on match, `realpathSync(p0)` and `realpathSync(matchedRoot)`, return `resolved` when it stays inside the matched root (or equals it), else return null on escape or realpath failure; on no match, return the existing leading-slash join `path.join(repoRoot(), p.replace(/^\//,''))`. An absolute path outside both roots and a nonexistent one therefore resolve to a missing file → `parseHandoffFile` null. Try/catch around the realpath calls only; a spec-root `realpath` failure is treated as no containment (null), matching the current absolute branch's fail-closed behavior. The existing `if (p.startsWith('/'))` join stays for nothing new — the absolute branch already absorbed every POSIX `/`-leading input, so the join becomes reachable only for a leading-slash input that is not `path.isAbsolute` (Windows `\\`-style edge after normalization); kept, not removed, so `/`-convention inputs still join. Root match precedence: check the longer of the two roots first when one could contain the other (spec override inside repo). When `rootSpecDir()` equals the production default it sits inside `repoRoot()`; longest-first ordering picks spec for `.spec` paths — behaviorally identical containment, correct root recorded for the realpath check.
- **D2 — tests**: three new tests added to `.claude/hooks/tests/handoff.test.ts`, following `close-attempt-records.test.ts`'s pattern of setting `CLAUDE_PROJECT_DIR`/`TAMDOMA_TEST_SPEC_ROOT` on `mkdtempSync` roots before module-level `require`, plus `resetRepoRootCache()`/`resetWorkspaceCache()` and env restore in `afterAll`. Handoff fixtures are minimal `{"spelling":"…"}` JSON objects; `parseHandoffFile` JSON.parses with no schema gate. Test 1 (criterion 1): temp repo root `tmpA` with marker `.claude/workflow/orchestrator.md`, `TAMDOMA_TEST_SPEC_ROOT` unset so `rootSpecDir()===tmpA/.spec`; write `tmpA/.spec/x.json`; assert `parseHandoffFile(abs)`, `parseHandoffFile('x.json'-relative via repo? no — see below)`. The three spellings for the same spec file: absolute `tmpA/.spec/x.json`, slash-rooted `/.spec/x.json` (spec-join), relative `.spec/x.json` (spec-join). Assert all three return non-null with equal `handoff`. Test 2 (criterion 2): repo root `tmpA`, spec override `tmpB` (sibling temp dir, outside repo); write `tmpB/h.json`; assert `parseHandoffFile(abs tmpB/h.json)` returns the handoff. Test 3 (criterion 3): (a) sibling-root prefix `tmpA2` created beside `tmpA` (`fs.mkdtempSync(path.join(os.tmpdir(),'…')` does not guarantee sibling-adjacency; instead `tmpA2 = tmpA + '2'` created as a real dir) with `tmpA2/h.json`, assert null; (b) `tmpA/outside.json` plus symlink `tmpA/link-escape.json → tmpB/secret.json`, assert null.
- **D3 — lesson retirement**: delete LESSONS.md line 243 (the `2026-10-29` absolute-handoff-path line) and append to `learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md` the line `Applied <date> by .claude/hooks/infrastructure/handoff.ts (resolveRepoPath): in-repo absolute paths resolve to their file` — same-diff form per eed335d93c, same commit as the fix (leaf rule: "the same diff").
- **D4 — comment update**: the file-top convention comment in `handoff.ts` gains one line documenting that OS-absolute in-repo/spec-root paths resolve to themselves. No agent or human doc names this convention (checked `.claude/docs/`, `.claude/workflow/*.md`, `docs/`, `.claude/agents/`); no other doc affected.
- **D5 — runner**: `bun test ./.claude/hooks/tests/handoff.test.ts` (dot-slash prefix per LESSONS.md line 60). Repo configured check `bun run framework:verify:cheap` runs the whole hooks suite including this file — regression contract for the ~17 `parseHandoffFile` callers (no caller changes).

## Criterion → observation → verification

### C1: same handoff for absolute in-repo, repo-relative, slash-rooted spellings

- Observation: `parseHandoffFile` non-null with identical parsed object for three spellings of `tmpA/.spec/x.json`. Boundary: `resolveRepoPath` at the hook boundary (cheapest per standing design).
- Conditions the decision can break: (a) absolute spelling parses the file — case: assert on `abs`; shown red at planning by current code (no temp edit needed — the double-join defect is the red). (b) the two convention spellings still resolve — same test's other asserts; violation would need the branch-order change breaking `/.spec/`/`.spec/` delegation; temp edit making that violation: absolute branch placed before the `.spec` regex *and* swallowing slash-rooted inputs (impossible by construction — a slash-rooted `/.spec/x.json` `p0` is not `path.isAbsolute` on POSIX, so no plausible edit reaches this from D1; recorded as a traced reason: `/`-convention inputs never enter the absolute branch because `path.isAbsolute('/.spec/x.json')` is true on POSIX — wait, it IS absolute on POSIX. Correction: `/.spec/x.json` IS `path.isAbsolute` on POSIX. The `.spec` regex branch must therefore stay ahead of the absolute branch so `/.spec/` still delegates to `resolveRepoPathField` — D1's ordering. Traced violation: move the absolute branch above the `.spec` regex; then `/.spec/x.json` raw-matches repo/spec root only if the joined roots prefix it (they don't — it has no `tmpA` prefix), falls to join → `tmpA/.spec/x.json` — still resolves! So the violation edit for (b) is subtler: make the absolute branch return null (or the repo-join miss) for `/.spec/`-prefixed inputs; red output recorded beside this case.
- Proof command: `akrogon run-check --name handoff-abs-paths -- bun test ./.claude/hooks/tests/handoff.test.ts`. Size: seconds. Rerun trigger: any change to `handoff.ts`, `repo-paths/index.ts`, or `handoff.test.ts`.

### C2: absolute path under a spec root outside the repo resolves to its file

- Observation: `parseHandoffFile(<tmpB>/h.json)` non-null with `TAMDOMA_TEST_SPEC_ROOT=<tmpB>`, `tmpB` outside `tmpA`. Same test run as C1 (separate `test()` case in the same file).
- Condition: containment must check the root that matched, not `repoRoot()` only — a repo-only realpath check rejects every spec-root path. Violation case shown red at planning: current code already violates (its absolute branch realpath-checks `repoRoot()` only and the input never reaches it anyway); plus temp edit on the new code — realpath compare against `repoRoot()` unconditionally → red recorded beside.
- Proof command: same `handoff-abs-paths` run-check. Size: seconds. Rerun trigger: same as C1.

### C3: sibling-root prefix and symlink escape → null

- Observation: `parseHandoffFile(<tmpA2>/h.json)` === null; `parseHandoffFile(<tmpA>/link-escape.json)` === null where the link targets `tmpB`. Same run.
- Condition cases (shown red at planning by temp edit, current code already green so edit emulates the plausible broken fix): (a) sibling-prefix — temp edit: absolute branch returns `realpathSync(p0)` with no directory-boundary check → `tmpA2/h.json` parses → red. (b) symlink escape — temp edit: absolute branch raw-prefix-checks the matched root but returns `resolved` without `realpath` containment → link parses → red. Edits discarded before the test commit.
- Proof command: same run-check. Size: seconds. Rerun trigger: same.

### C4: lesson retired in same diff

- Observation: `git diff $AKROGON_BASE...HEAD` shows LESSONS.md losing only the `2026-10-29-seeded-handoff-path-must-be-repo-relative` line and the history file ending with `Applied 2026-11-18 by .claude/hooks/infrastructure/handoff.ts (resolveRepoPath): in-repo absolute paths resolve to their file`.
- Proof: the diff (review reads it; no test). Command to observe: `git diff "$AKROGON_BASE"...HEAD -- learnings/`. Size: seconds. Rerun trigger: lesson files touched.

### No-regression contract (not a brief criterion; the leaf's kept suite)

- `bun run framework:verify:cheap` covers all hook tests; the leaf adds no merge_checks beyond config. Not a planning proof run.

## File/criterion checklist → waves

Serial-solo: the wave holds one unit (one coherent diff — code, test-adjacent edits and lesson files are interdependent parts of the same criterion set; tests land in an earlier commit on the same branch).

- **Wave 1 (single unit, owner: A inline)** — paths owned: `.claude/hooks/infrastructure/handoff.ts`, `.claude/hooks/tests/handoff.test.ts`, `learnings/LESSONS.md`, `learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md`. No shared test resource (mkdtemp scratch roots only). No prerequisite.
  - [ ] reorder `resolveRepoPath` per D1 (`.spec` regex branch stays first; new `isAbsolute` branch; leading-slash join and final join unchanged)
  - [ ] update convention comment per D4
  - [ ] add tests per D2 (already written and committed red-first by this pass, before product code)
  - [ ] LESSONS.md line removal + history `Applied` line per D3, same commit as the fix
  - [ ] C1/C2/C3 green via `bun test ./.claude/hooks/tests/handoff.test.ts`; C4 via diff; `framework:verify:cheap` at implement end per implement-issue's own rule

Docs affected: none (no agent or human doc names the convention; only the `handoff.ts` code comment — D4).

## Test-red record

All runs: `akrogon run-check --name <label> -- bun test ./.claude/hooks/tests/handoff.test.ts` in the leaf worktree. Logs cited via the `check <label>: <exit> <path>` lines.

- C1 + C2 on unmodified code — `check handoff-abs-red: 1 implementation/check-handoff-abs-red-1794958987742-2013254.log`: test 1 fails `Absolute in-repo spelling should resolve` (abs → null), test 2 fails `Absolute path under the overridden spec root should resolve`; sibling/symlink test passes (current code already returns null for both).
- C3a sibling-prefix condition — temp edit: absolute branch returns `realpathSync(p0)` with no boundary check. `check handoff-abs-sibling-violation: 1 implementation/check-handoff-abs-sibling-violation-1794958993327-2014965.log`: `Sibling-root prefix path ... must not resolve` fails, parsed `{marker:"sibling-root"}` received. Edit discarded.
- C3b symlink-escape condition — temp edit: raw boundary match returns `realpathSync` without realpath containment. `check handoff-abs-symlink-violation: 1 implementation/check-handoff-abs-symlink-violation-1794958999080-2016112.log`: `Symlink inside the repo resolving outside the matched root must not resolve` fails, parsed `{marker:"escape-target"}` received. Edit discarded.
- C1b convention-spelling condition — temp edit: absolute branch ahead of the `.spec` regex returning null for unmatched inputs. `check handoff-abs-convention-violation: 1 implementation/check-handoff-abs-convention-violation-1794959005960-2017151.log`: `Slash-rooted convention spelling should resolve` fails (also breaks C2 and symlink cases). Edit discarded; `git diff` on `handoff.ts` is clean after revert, `git status` shows only the test file.
- Tests committed red-first on the leaf branch: commit `fdc33bcb4` (test file only, `Test-Change` trailer), before any product code.

Setup note: the worktree had no `node_modules`; `bun install --frozen-lockfile --backend=copyfile` (the configured setup) ran before the first successful red run.
