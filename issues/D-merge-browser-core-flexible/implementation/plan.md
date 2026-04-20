# Browser-Core Runtime-Dir Coupling Implementation Brief

## Inherited Intent Snapshot

- Requested change: execute the `BROWSER_CORE_RUNTIME_DIR`
  override across four surfaces —
  `.claude/browser-core/scripts/cdp-core.mjs`,
  `.claude/browser-core/SKILL.md`,
  a new `.claude/browser-core/tests/unit/runtime-dir.test.mjs`,
  and the repo-root `.env.example`.
- Execution outcome sought: one atomic change that makes the
  runtime-state directory honor `BROWSER_CORE_RUNTIME_DIR` at
  first import, defaults byte-for-byte to
  `~/.tamdoma/browser-core/runtime/` when unset or empty, and
  is documented where operators look for knobs — SKILL.md for
  capability-local docs, `.env.example` for repo-root
  vendoring ergonomics.
- Why this implementation matters now: planning is complete and
  approved. Both implementation consultants converged on the
  same design across two rebuttal rounds with zero unresolved
  design fork. Delay here only lets the placeholder prose in
  this brief (from the skeleton seed) grow more stale against
  the synthesized planning brief.
- Constraints and exclusions: no new env var beyond
  `BROWSER_CORE_RUNTIME_DIR`, no new exports from
  `cdp-core.mjs` or `render.mjs`, no changes to `install.mjs`,
  `uninstall.mjs`, `verify-install.mjs`, or `browser-core.mjs`,
  no change to the default runtime directory, no rename /
  removal / value change for any existing `.env.example`
  variable, no reflow of unrelated SKILL.md sections, no
  live-browser spot-checks required as acceptance gates.
- Complexity posture: Prefer the lowest net complexity change
  that satisfies the issue. Reuse, reshape, or remove existing
  code when safe instead of layering parallel paths. One line
  of source, one `.env.example` knob with two section headers,
  three SKILL.md sentences plus one bullet, one unit-test file.
- Execution trigger: **Fired.** Planning synthesis is complete
  and approved (phase state is `I-synth`, advancing to
  `I-ready` on user approval of this brief). Implementation
  synthesis is complete as of the addendum log entry below.

## Implementation Scope

Four files, one atomic commit.

1. `.claude/browser-core/scripts/cdp-core.mjs` — replace the
   `RUNTIME_DIR` initializer at line 54 with an import-time
   env-aware resolver. No other edits in this file.
2. `.claude/browser-core/SKILL.md` — add one bullet to the
   `Environment knobs` list (lines 94-100) and three short
   sentences to the `Operator state` paragraph (line 92).
3. `.claude/browser-core/tests/unit/runtime-dir.test.mjs` (new)
   — three deterministic test cases asserting default, absolute
   override with directory creation and POSIX `sockPath()`
   rooting, and empty-string fallback. Env save/restore with
   absent-vs-present semantics; cache-busted dynamic imports.
4. Repo-root `.env.example` — add one section header above the
   existing three SEO spider SSH variables, one section header
   for browser-core, and one new `BROWSER_CORE_RUNTIME_DIR=`
   entry with a short comment. No rename, removal, or value
   change to any existing variable.

## Non-Goals

Carried from the synthesized planning brief:

- Publishing `browser-core` as an npm package.
- Changing the default runtime-state directory.
- Changing installer target directories.
- Reopening `browser-core`'s three-module structure, canonical
  op names, or connector contract.
- Generalizing env-var conventions across capabilities beyond
  `browser-core`.
- Any change to CDP discovery logic for live Chrome.
- Adding new exports from `render.mjs` or `cdp-core.mjs` solely
  to make testing easier.
- Requiring live-browser / live-render spot-checks as an
  acceptance contract (live checks are optional operator sanity
  only).
- Renaming, removing, or changing the default values of any
  existing variable in `.env.example`.
- Any regression inspection outside the
  `cdp-core.mjs` → `render.mjs` inheritance path (in particular,
  `browser-core.mjs` contains no `RUNTIME_DIR` surface and is
  out of the inspection scope).

## Deliverables

- One canonical import-time resolver in `cdp-core.mjs:54` that
  trims the env var, treats empty/whitespace as unset, and
  passes non-empty values through `resolve()`.
- Unchanged `mkdirSync` behavior at `cdp-core.mjs:55`.
- One SKILL.md bullet plus three short Operator state sentences,
  where the literal Windows pipe namespace token
  `\\\\.\\pipe\\browser-core-<targetId>` appears verbatim (it is
  the operator-facing grep token for debugging live IPC).
- One new unit-test file with three cases.
- One additive edit to the repo-root `.env.example`.
- One atomic commit covering all four files.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the
issue. The source change is five lines added and one line
removed. The test is a self-contained file (~70 lines). SKILL.md
gains four lines. `.env.example` gains roughly six lines. No
new module, no new export, no new installer target, no new
regression surface beyond the one code-inspection item.

## Risks

Scope-critical risks only. Operational risks are in
`## Rollout Notes`.

1. **`implementation/plan.md` placeholder prose conflicted with
   actual phase state.** The skeleton this brief replaced still
   read "placeholder until planning/plan.md reaches P-synth"
   and "Execution trigger: Planning phase must reach I-ready."
   Both were already false when the user approved the planning
   synthesis. **Mitigation:** this synthesis rewrites the brief
   end-to-end, not as a patch. The old placeholder sentences
   are gone; the addendum log preserves the history.

2. **`.env.example` file shape was not directly observed by
   Claude at position-write time.** Codex's live-repo evidence
   (three SEO spider SSH variables only) is the authoritative
   layout; the synthesis adopts that layout. **Mitigation:**
   execution step 5 still reads the file in full before
   editing, and the checklist preserves every existing variable
   byte-for-byte. The diff should contain only additions plus
   the two new section-header comment lines.

## Ordered Execution Structure

Execute in this order. Required steps are gates; optional
ordering preferences live in `## Execution Notes` below.

### Step 1 — Source change (`cdp-core.mjs`)

- Open `.claude/browser-core/scripts/cdp-core.mjs`.
- Replace line 54. Remove:

  ```js
  export const RUNTIME_DIR = resolve(homedir(), '.tamdoma', 'browser-core', 'runtime');
  ```

  Insert:

  ```js
  const envRuntimeDir = (process.env.BROWSER_CORE_RUNTIME_DIR || '').trim();
  export const RUNTIME_DIR = envRuntimeDir
    ? resolve(envRuntimeDir)
    : resolve(homedir(), '.tamdoma', 'browser-core', 'runtime');
  ```

- Leave line 55 (`mkdirSync(RUNTIME_DIR, { recursive: true, mode: 0o700 })` wrapped in `try {} catch {}`) byte-identical.
- Leave line 56 (`PAGES_CACHE`) byte-identical.
- Leave lines 59-63 (`sockPath()`) byte-identical.
- Leave line 542 (screenshot fallback) byte-identical.
- Confirm no new imports are required — `resolve` from
  `node:path` and `homedir` from `node:os` are already imported
  at lines 29-30.

### Step 2 — New unit-test file

- Create `.claude/browser-core/tests/unit/runtime-dir.test.mjs`.
- Use the exact shape below. The shape is normative: it
  captures env hygiene (absent-vs-present), cache-busting per
  case, Windows slash normalization via `sep`, and the POSIX-
  only `sockPath()` branch.

  ```js
  import { test, after } from 'node:test';
  import assert from 'node:assert/strict';
  import { mkdtempSync, rmSync, existsSync } from 'node:fs';
  import { tmpdir } from 'node:os';
  import { resolve, sep } from 'node:path';

  const KEY = 'BROWSER_CORE_RUNTIME_DIR';
  const originalValue = process.env[KEY];
  const originalAbsent = !(KEY in process.env);

  async function loadCore(cacheKey) {
    return import('../../scripts/cdp-core.mjs?t=' + cacheKey);
  }

  function restoreEnv() {
    if (originalAbsent) delete process.env[KEY];
    else process.env[KEY] = originalValue;
  }

  after(restoreEnv);

  test('RUNTIME_DIR falls back to default when env var is unset', async () => {
    delete process.env[KEY];
    try {
      const core = await loadCore('a');
      assert.ok(
        core.RUNTIME_DIR.includes('.tamdoma' + sep + 'browser-core' + sep + 'runtime'),
        `expected default path, got ${core.RUNTIME_DIR}`,
      );
    } finally {
      restoreEnv();
    }
  });

  test('RUNTIME_DIR honors absolute override and creates the directory', async () => {
    const dir = mkdtempSync(resolve(tmpdir(), 'bc-runtime-'));
    process.env[KEY] = dir;
    try {
      const core = await loadCore('b');
      assert.equal(core.RUNTIME_DIR, resolve(dir));
      assert.equal(existsSync(dir), true);
      if (process.platform !== 'win32') {
        assert.ok(
          core.sockPath('abcd1234').startsWith(resolve(dir)),
          `sockPath should be rooted at override on POSIX, got ${core.sockPath('abcd1234')}`,
        );
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
      restoreEnv();
    }
  });

  test('RUNTIME_DIR treats empty string as unset', async () => {
    process.env[KEY] = '';
    try {
      const core = await loadCore('c');
      assert.ok(
        core.RUNTIME_DIR.includes('.tamdoma' + sep + 'browser-core' + sep + 'runtime'),
        `expected default path, got ${core.RUNTIME_DIR}`,
      );
    } finally {
      restoreEnv();
    }
  });
  ```

- Do not assert on `PAGES_CACHE` (not exported). Do not import
  anything from `render.mjs`. Do not add any new `export` in
  `cdp-core.mjs` or `render.mjs` to support testing.

### Step 3 — Verification round 1

- From `.claude/browser-core/`, run
  `node --test tests/unit/runtime-dir.test.mjs`. All three new
  runtime-dir cases green.
- From the repo root, run
  `rg -n "RUNTIME_DIR" .claude/browser-core/scripts`. Matches
  remain limited to the expected `cdp-core.mjs` resolver /
  derivations and the `render.mjs` import + consumer.
- From `.claude/browser-core/`, run:

  ```
  npm run typecheck 2>&1 | Select-String "runtime-dir.test.mjs|scripts/cdp-core.mjs\((54|55|56|57|58|59|60|61|62|63),"
  ```

  Expected result: no output. This confirms the issue does not
  introduce new `checkJs` diagnostics in the new test file or
  in the changed `cdp-core.mjs` line range, even though the
  broader browser-core typecheck remains red for pre-existing
  out-of-scope files.

### Step 4 — Documentation (`SKILL.md`)

- Open `.claude/browser-core/SKILL.md`.
- In the `Operator state` paragraph at line 92, after the
  existing sentence, append three short sentences that
  communicate:
  1. Operators vendoring the runtime scripts can redirect the
     runtime root with `BROWSER_CORE_RUNTIME_DIR`.
  2. Windows per-tab daemon IPC uses named pipes in
     `\\\\.\\pipe\\browser-core-<targetId>` and is not
     runtime-dir-rooted. (The literal namespace template
     `\\\\.\\pipe\\browser-core-<targetId>` must appear
     verbatim in the sentence so operators can grep for it
     when debugging live IPC.)
  3. The override is captured at first import of `cdp-core.mjs`
     and is not re-read mid-process.

  Exact wording beyond the Windows-pipe template is at the
  implementer's discretion; the synthesis does not prescribe
  verbatim prose for sentences 1 and 3.

- In the `Environment knobs` list (lines 94-100), insert one
  new bullet above the `CHROME_PATH` line:

  `BROWSER_CORE_RUNTIME_DIR — override for the runtime-state directory (default ~/.tamdoma/browser-core/runtime/)`

  Match the existing em-dash character (U+2014) exactly. Copy
  the shape of an adjacent bullet to ensure character parity.

- Do not reflow, reorder, or reformat any other SKILL.md
  section. Review the resulting diff for whitespace noise.

### Step 5 — Documentation (`.env.example`)

- Open repo-root `.env.example`. Read every existing line in
  full.
- Confirm the file contains exactly the three SEO spider SSH
  variables observed by Codex at live-repo position-write time:
  `SEO_SPIDER_SSH_HOST=`, `SEO_SPIDER_SSH_USER=`, and
  `SEO_SPIDER_SSH_KEY_PATH=`. If the file contents differ,
  stop execution, record the divergence in the addendum log,
  and reconcile before proceeding.
- Add a section header `# SEO spider` above the first existing
  SSH variable.
- Add a section header `# Browser core` below the SEO spider
  block (separated by a blank line for readability).
- Add a new entry under `# Browser core`:

  ```
  # Override for the runtime-state directory
  # (default: ~/.tamdoma/browser-core/runtime/).
  # Empty or unset keeps the default.
  BROWSER_CORE_RUNTIME_DIR=
  ```

- Do not invent `# CDP` or `# Chrome binary` headers — those
  variable families do not exist in `.env.example`.
- Preserve every existing variable name, value, and inline
  comment byte-for-byte.
- Run `git diff .env.example` before staging and manually
  confirm: the diff is pure addition plus the two section-header
  comment lines; no existing line is renamed, reordered across
  groups, or value-changed.

### Step 6 — Code-inspection regression

- Read `.claude/browser-core/scripts/render.mjs` lines 23-30.
  Confirm `RUNTIME_DIR` is imported from `./cdp-core.mjs` and
  is not redeclared, re-exported, or reassigned anywhere else
  in the file.
- Do NOT inspect `browser-core.mjs` — it contains no
  `RUNTIME_DIR` surface (verified by live grep during
  implementation consultation).
- Grep `.claude/browser-core/scripts/` for any other
  `RUNTIME_DIR` reference:

  ```
  grep -n "RUNTIME_DIR" .claude/browser-core/scripts/*.mjs
  ```

  Expected matches: `cdp-core.mjs` (the resolver plus the
  `mkdirSync` line plus `PAGES_CACHE` derivation plus the
  `sockPath()` POSIX branch plus the screenshot fallback plus
  its own export), and `render.mjs` (one import plus one
  consumer at line 220). No other matches are permissible.

### Step 7 — Staging and commit

- Run `git status`. Confirm exactly four paths are
  modified / added:
  - `.claude/browser-core/scripts/cdp-core.mjs` (modified)
  - `.claude/browser-core/tests/unit/runtime-dir.test.mjs`
    (added)
  - `.claude/browser-core/SKILL.md` (modified)
  - `.env.example` (modified)
- Run `git diff --stat`. Sanity check line counts:
  - `cdp-core.mjs`: roughly +5 / -1
  - `runtime-dir.test.mjs`: roughly +70 new lines
  - `SKILL.md`: roughly +4 new lines
  - `.env.example`: roughly +6 new lines (two section headers,
    one blank line, three comment lines plus one variable
    line)
- Stage only the four expected files. Do not use `git add -A`
  or `git add .`.
- Commit with a single message. Suggested subject:

  `browser-core: make runtime-state directory configurable via BROWSER_CORE_RUNTIME_DIR`

  Body should:
  - list the four touched files
  - note that `.env.example` is additive only
  - record that `render.mjs` inheritance was verified by code
    inspection per the synthesized planning decision
- Do not use `--no-verify`. If a pre-commit hook fails,
  investigate the underlying issue and fix it in a new commit;
  do not amend.
- Do not use `git commit --amend` for any reason in this issue.

### Step 8 — Verification round 2 (required)

- From `.claude/browser-core/`, run
  `node --test tests/unit/runtime-dir.test.mjs` one final time
  against the committed tree. All three runtime-dir cases
  green.
- From the repo root, run
  `rg -n "RUNTIME_DIR" .claude/browser-core/scripts` one final
  time and confirm only the expected matches remain.
- From `.claude/browser-core/`, rerun:

  ```
  npm run typecheck 2>&1 | Select-String "runtime-dir.test.mjs|scripts/cdp-core.mjs\((54|55|56|57|58|59|60|61|62|63),"
  ```

  Expected result: no output against the committed tree.
- This post-commit rerun is a required gate, not a choreography
  preference. Its purpose is to catch the rare case where the
  pre-commit working tree is green but the committed tree
  differs (missed stage, merge-conflict residue, or
  hook-injected mutation).

## Review Addendum

- Last review date: 2026-04-20
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5-based; exact variant not exposed in session)
- Addendum authored by: Codex
- Issue state: D-merge-browser-core-flexible
- Summary: Fresh Claude re-check against the amended Path A
  contract is clean. All three scoped gates pass against
  commit `cdb2eaf` on top of `c0d3bde`: runtime-dir unit tests
  3/3 green, scoped typecheck returns no diagnostics against
  the changed runtime-dir surface, and `RUNTIME_DIR` grep
  surfaces only the expected matches. Issue advances to
  `D-merge`.

### Claude check pass — contract review

### Fix Checklist
- [x] Verify the runtime-dir implementation surfaces still match the current brief.
  - [x] `cdp-core.mjs`, `runtime-dir.test.mjs`, `SKILL.md`, and `.env.example` still satisfy the four-file contract.
  - [x] `render.mjs` still imports `RUNTIME_DIR` from `./cdp-core.mjs` without redeclaration.
- [x] Re-run the amended scoped verification gates.
  - [x] `node --test tests/unit/runtime-dir.test.mjs` passes.
  - [x] `rg -n "RUNTIME_DIR" .claude/browser-core/scripts` returns only the expected matches.
  - [x] `npm run typecheck 2>&1 | Select-String "runtime-dir.test.mjs|scripts/cdp-core.mjs\((54|55|56|57|58|59|60|61|62|63),"` returns no output.
- [x] Confirm unrelated browser-core failures remain out of scope under the amended brief.

### Historical Review Context

Commit under review: `c0d3bde browser-core: make runtime-state
directory configurable via BROWSER_CORE_RUNTIME_DIR`.

**Clean against the four-file scope.**

- [x] `.claude/browser-core/scripts/cdp-core.mjs:54-57` —
      resolver matches the normative snippet byte-for-byte;
      `mkdirSync` (line 58), `PAGES_CACHE` (line 59),
      `sockPath()` POSIX branch (line 65), and screenshot
      fallback (line 545) are all byte-identical with pre-
      change source.
- [x] `.claude/browser-core/tests/unit/runtime-dir.test.mjs`
      (new) matches the normative code sketch. The only delta
      from the sketch is a `/** @param {string} cacheKey */`
      JSDoc annotation on `loadCore()` — a legitimate local
      typecheck fix scoped to the new test file itself.
- [x] `.claude/browser-core/SKILL.md` — one new
      `Environment knobs` bullet plus three short
      `Operator state` sentences; the literal Windows pipe
      namespace token `\\.\pipe\browser-core-<targetId>`
      appears verbatim as required; no other section
      reflowed.
- [x] Repo-root `.env.example` — 7 additions, 0 deletions per
      `git diff --stat`. Every existing `SEO_SPIDER_SSH_*`
      variable is byte-identical. Two new section headers
      (`# SEO spider`, `# Browser core`) plus the new
      `BROWSER_CORE_RUNTIME_DIR=` entry match the plan exactly.
- [x] `render.mjs:28` still imports `RUNTIME_DIR` from
      `./cdp-core.mjs`; consumer at `render.mjs:220` unchanged;
      no re-export or reassignment.
- [x] `browser-core.mjs` still has no `RUNTIME_DIR` surface
      (grep confirmed).
- [x] No new `export` statements introduced in either
      `cdp-core.mjs` or `render.mjs`.
- [x] No changes to `install.mjs`, `uninstall.mjs`,
      `verify-install.mjs`, or `browser-core.mjs`.
- [x] Three new runtime-dir unit cases pass locally:
      `RUNTIME_DIR falls back to default when env var is unset`,
      `RUNTIME_DIR honors absolute override and creates the directory`,
      `RUNTIME_DIR treats empty string as unset`.

**Gate failures are pre-existing and traceable to another
issue.**

Full `npm test` yields 92 pass / 2 fail. Both failures surface
at `tests/helpers/render-harness.mjs:21` with:

> `Unable to locate parity fixtures for issue 06-unify-render-engine under <worktree>/issues`

The harness file was last modified in commits `6075779`
(`chore: rename ISSUES folder to issues`) and `1b47c6a`
(`chore: compact local history`), both of which predate commit
`c0d3bde`. This commit does not touch that harness, does not
touch `tests/integration/render.parity.test.mjs`, and does not
touch `tests/integration/render.pipeline.test.mjs`. The failure
is therefore pre-existing and unrelated. The same logic applies
to `npm run typecheck` — the surviving `checkJs` and
dependency-typing errors all sit outside this issue's four-file
scope.

The plan's own `## Non-Goals` section already excludes "any
regression inspection outside the `cdp-core.mjs` → `render.mjs`
inheritance path." Enforcing gate failures that originate from a
different issue slug (`06-unify-render-engine`) contradicts that
non-goal. That is the overscope the check phase is supposed to
surface, per the skill's priority list.

### Decision Resolution

Path A is adopted for this issue. The implementation contract
now requires green verification for the runtime-dir issue's own
surfaces and forbids unrelated failures from a different issue
slug from blocking merge readiness here.

The superseded user-decision fork and Path B checklist are
retained below for traceability only; they are no longer the
active contract for this issue.

- **Path A — Amend and merge.** Update `## Done Means` to say
  `npm test` and `npm run typecheck` pass *for this issue's
  four-file scope* (i.e. the new unit-test file is green and no
  typecheck error is introduced by the committed changes). Then
  advance `C-fix` → `D-merge`. This is the pragmatic,
  overscope-aware path and is Claude's recommendation.
- **Path B — Fix the upstream gate failures first.** Open or
  resume the `06-unify-render-engine` issue, restore the
  parity fixtures under `issues/`, clear the browser-core-wide
  `checkJs` errors, then re-run `npm test` and
  `npm run typecheck` from `.claude/browser-core/` against this
  tree. Once both gates are green, advance `C-fix` → `D-merge`.
  This preserves the plan's literal wording but expands this
  issue's scope to cover work that belongs to a different issue.

### Fix Checklist (Codex self-review — preserved verbatim for
### the Path B case)

### Active Fix Checklist

- [x] Amend the implementation contract so acceptance is scoped
      to the runtime-dir issue's own surfaces.
  - [x] Remove the requirement that unrelated
        `06-unify-render-engine` parity-fixture failures block
        this issue.
  - [x] Replace the browser-core-wide typecheck gate with a
        no-new-diagnostics check for the changed runtime-dir
        surfaces.
- [x] Refresh the verification evidence against the amended
      contract.
  - [x] `node --test tests/unit/runtime-dir.test.mjs` passes.
  - [x] `rg -n "RUNTIME_DIR" .claude/browser-core/scripts`
        returns only the expected matches.
  - [x] `render.mjs` still imports `RUNTIME_DIR` from
        `./cdp-core.mjs` with no redeclaration.
  - [x] `npm run typecheck 2>&1 | Select-String "runtime-dir.test.mjs|scripts/cdp-core.mjs\((54|55|56|57|58|59|60|61|62|63),"` returns no output.

### Historical Path B Checklist

- [ ] Restore the required browser-core verification gates for
      this issue.
  - [ ] `npm test` passes from `.claude/browser-core/`,
        including `tests/integration/render.parity.test.mjs`
        and `tests/integration/render.pipeline.test.mjs`
        without missing-fixture failures from
        `tests/helpers/render-harness.mjs`.
  - [ ] `npm run typecheck` passes from `.claude/browser-core/`
        with zero errors.
- [ ] Refresh the verification evidence after the gates above
      are repaired.
  - [ ] Re-run `node --test tests/unit/runtime-dir.test.mjs`
        and keep all three runtime-dir cases green.
  - [ ] Update the regression checklist below only after the
        full `npm test` and `npm run typecheck` gates pass.
- [ ] Close the remaining independent-review gap for this
      implementation.
  - [ ] Run the required QA reviewer pass in a session that
        allows it, or explicitly refresh the implementation
        contract if degraded self-QA is the intended accepted
        fallback.

## Regression Checklist

Scope-discipline items and verification commands. Run these
during step 3 and step 8 above; do not skip any.

- [x] `.claude/browser-core/`
      `node --test tests/unit/runtime-dir.test.mjs` passes.
- [x] `npm run typecheck 2>&1 | Select-String "runtime-dir.test.mjs|scripts/cdp-core.mjs\((54|55|56|57|58|59|60|61|62|63),"` returns no output.
- [x] `grep -n "RUNTIME_DIR" .claude/browser-core/scripts/*.mjs`
      returns only expected matches (`cdp-core.mjs` resolver
      area and `render.mjs` import + line 220 consumer). No
      stray or new redeclarations.
- [x] `render.mjs:23-30` still imports `RUNTIME_DIR` from
      `./cdp-core.mjs` and does not re-export or reassign it.
- [x] `browser-core.mjs` still has no `RUNTIME_DIR` surface.
      (Verification by grep; no inspection reading required.)
- [x] Canonical op signatures, return shapes, error classes,
      and CLI flags are unchanged.
- [x] Default runtime-state directory is unchanged
      (`~/.tamdoma/browser-core/runtime/`). Case A of the
      unit test asserts this.
- [x] No new `export` statements in `cdp-core.mjs` or
      `render.mjs`.
- [x] No changes to `install.mjs`, `uninstall.mjs`,
      `verify-install.mjs`, or `browser-core.mjs`.
- [x] No rename, removal, or value change to any existing
      variable in `.env.example`.
- [x] No unrelated SKILL.md section reflowed or reformatted.

## Execution Notes

These are recommended execution practices, not required
workstream gates. Apply them when useful; skip them when they
would slow down a clean single-pass execution.

- **Test-first ordering.** Before doing the source change, run
  `npm test` against the new test file alone. Case A (default
  unset) should pass, Cases B and C should fail with specific
  assertion messages. Record the exact failures, then do the
  source change, then re-run. If Cases B and C suddenly pass
  before the source change, something is wrong with the
  cache-bust — investigate rather than proceed. This discipline
  proves the test actually exercises the override code path
  rather than silently passing for the wrong reason.
- **Incremental verification between steps.** The feedback loop
  for `npm test` + `npm run typecheck` is under 15 seconds.
  Running after each source-touching step catches cascading
  mistakes before they compound across multiple files.

## Rollout Notes

Operational risks surfaced during implementation consultation.
None block acceptance; each has a known mitigation.

1. **Windows test-runner temp-dir deletion.**
   `rmSync(dir, { recursive: true, force: true })` is the
   standard pattern. If Windows CI ever surfaces `EBUSY`, add
   `maxRetries: 3, retryDelay: 50` to the `rmSync` options —
   but do not add preemptively.
2. **Cache-bust query-string stability.** `?t=<key>` suffixes
   work on Node 20+ and are the standard ESM dynamic-import
   cache-bust. The repo targets Node 22+. If a future Node
   release tightens this, swap to `import.meta.resolve()` plus
   distinct on-disk file copies, but that is a future concern.
3. **Git-diff noise on `.env.example`.** The file's existing
   layout should not require reorders, only additions. If a
   diff review surfaces unexpected moves, stop and reconcile
   — moves indicate the existing layout diverged from what
   Codex observed.
4. **Pre-commit hook scope rejection.** One commit covers four
   files across two broad areas (`.claude/browser-core/` and
   repo root). If a pre-commit hook enforces per-area commits
   and rejects, investigate the hook's rationale before
   splitting. A split into two commits
   (`browser-core` + `.env.example`) is acceptable if the hook
   is itself authoritative; document the split in the addendum
   log. Do not use `--no-verify`.
5. **Operator sets override mid-process and observes no
   change.** The override is captured at first import and
   frozen for the process lifetime. This is the correct
   semantic for a root-of-state value but must be communicated
   to operators — hence the SKILL.md first-import-timing
   sentence.

## Judge Synthesis

Both consultants converged on the same design across the entire
decision surface: resolver shape, normalization rules,
single-source placement at `cdp-core.mjs:54`, preserved
`mkdirSync`, Windows named-pipe carveout, test-surface
discipline, verification tooling, and scope discipline. Two
rebuttal rounds refined the implementation brief without
opening a single unresolved design fork. Five micro-forks were
resolved on merit; four Claude-held expansions were kept
because they pay operational dividends without fighting
Codex's direction.

### Micro-forks resolved

1. **`.env.example` grouping.** Claude's independent position
   defaulted to prefix-family headers (`# Browser core`,
   `# CDP`, `# Chrome binary`). Codex's independent position
   observed the live file and reported only three SEO spider
   SSH variables. **Codex won** on facts. Synthesis adopts the
   `# SEO spider` + `# Browser core` contract.
2. **Implementation-brief placeholder prose.** Claude did not
   flag the skeleton's "Placeholder until planning/plan.md
   reaches P-synth" language as a rewrite requirement.
   Codex did. **Codex won.** Synthesis performs a full
   rewrite, not a patch.
3. **Test-first as required contract.** Claude's independent
   position and round-1 rebuttal locked test-first ordering
   into Ordered Execution Structure as required steps. Codex's
   rebuttal argued the brief should specify required outcomes,
   not required choreography. **Codex won.** Synthesis moves
   test-first to `## Execution Notes` as a recommended
   practice.
4. **`browser-core.mjs` inheritance inspection.** Claude's
   round-1 position added a defensive read of `browser-core.mjs`
   to check for `RUNTIME_DIR` redeclaration. Codex grep'd live
   and found no `RUNTIME_DIR` surface there. **Codex won.**
   Synthesis drops that inspection line entirely.
5. **Verbatim SKILL.md prose.** Claude's round-1 position
   prescribed near-verbatim sentences. Codex argued for
   semantic requirements. **Codex won mostly.** Synthesis
   specifies semantic requirements for the override-redirect
   sentence and the first-import-timing sentence, but keeps
   the literal Windows pipe namespace template
   `\\\\.\\pipe\\browser-core-<targetId>` as required verbatim
   prose because it is the operator-facing grep token for
   live IPC debugging.

### Claude-held expansions kept

1. **Concrete test-file code sketch in the brief itself.**
   Reduces synthesis-to-execution translation error. Kept
   verbatim under `## Ordered Execution Structure` step 2.
2. **Commit-scope and hook discipline.** One atomic commit,
   stage only the four expected files, no `--no-verify`, no
   `--amend`. Kept under step 7.
3. **Post-commit verification rerun.** Distinct from test-first
   choreography — catches the tree-drift case where the
   pre-commit working tree is green but the committed tree
   differs. Kept as a required gate under step 8.
4. **Operational risk register.** Four operational risks
   (Windows `rmSync` EBUSY, cache-bust stability, git-diff
   noise, commit-scope hook rejection) demoted from first-class
   risks to `## Rollout Notes` per Codex's scope-discipline
   framing, plus one additional first-import-timing note for
   operator communication.

### Direction summary

One atomic commit. Source change at `cdp-core.mjs:54`. One new
test file with three cases. One SKILL.md bullet plus three
short sentences. One additive `.env.example` edit with two
section headers plus the new knob. Verification is
`.claude/browser-core/`-local `npm test` and `npm run typecheck`,
run once before commit and once after. `render.mjs` inheritance
verified by code inspection; `browser-core.mjs` not inspected
(no surface). No live-browser spot-checks as acceptance gates.

## Done Means

Implementation is done when all of the following hold:

- The single atomic commit described in step 7 is on the
  feature branch.
- `.claude/browser-core/`
  `node --test tests/unit/runtime-dir.test.mjs` passes against
  the committed tree.
- `npm run typecheck 2>&1 | Select-String "runtime-dir.test.mjs|scripts/cdp-core.mjs\((54|55|56|57|58|59|60|61|62|63),"` returns no output against the committed tree.
- Known unrelated failures tied to missing parity fixtures for
  issue `06-unify-render-engine` or pre-existing browser-core
  `checkJs` debt outside this issue's changed surfaces do not
  block acceptance here.
- The four deliverable files (and only those four files) show
  in `git status` as added or modified.
- `.env.example` contains only additive edits (one new knob,
  two new section headers); all existing variables are
  byte-identical.
- SKILL.md contains the new bullet and the three-sentence
  Operator-state extension; no other section is reflowed.
- The commit body documents the `render.mjs` code-inspection
  result.
- The issue phase advances from `I-synth` to `I-ready` via
  user approval, and from `I-ready` to `C-ready` once this
  commit lands.

## Addendum Log

- Skeleton created alongside the planning brief for issue
  `P-draft-browser-core-runtime-dir-coupling`.
- 2026-04-20: user-directed scope addition pre-loaded into
  `## Implementation Scope`. Repo-root `.env.example` became an
  execution target for Step 5 (documentation). Edit is
  additive: new `BROWSER_CORE_RUNTIME_DIR=` entry with a short
  comment plus labelled section-header comments grouping
  existing variables. No rename, removal, or value change to
  existing variables.
- Implementation consultation completed 2026-04-20.
  - Claude's independent implementation position and Codex's
    independent implementation position converged on design.
  - Claude's round-1 rebuttal conceded `.env.example`
    prefix-family headers (Codex's factual observation: file
    contains only three SEO spider SSH variables) and flagged
    the placeholder-prose rewrite requirement. Three
    execution-discipline additions held: test-first ordering,
    concrete test-file code sketch, commit-scope and hook
    discipline. Four operational risks flagged as Rollout Notes
    candidates.
  - Codex's round-1 rebuttal pushed back on test-first as
    phase contract (wants required outcomes, not choreography),
    on the defensive `browser-core.mjs` inspection (no surface
    there — verified by live grep), and on verbatim SKILL.md
    prose (semantic requirements preferred).
  - Claude's round-2 rebuttal (at user's explicit request for
    a second debate round) conceded the `browser-core.mjs`
    inspection fully, partially conceded test-first ordering
    by moving it to `## Execution Notes` while keeping the
    post-commit verification rerun as a required gate, and
    partially conceded verbatim SKILL.md prose by keeping only
    the Windows pipe namespace template as required verbatim
    text.
- Implementation synthesis 2026-04-20: judge pass produced
  this merged brief. Five micro-forks resolved toward Codex
  (`.env.example` grouping, placeholder-prose rewrite,
  test-first framing, `browser-core.mjs` inspection, verbatim
  SKILL.md prose). Four Claude-held expansions preserved
  (concrete test-file code sketch, commit-scope and hook
  discipline, post-commit verification rerun, operational-risk
  register under `## Rollout Notes`). No unresolved design
  fork. Brief is rewritten end-to-end to replace skeleton
  placeholder prose with real execution content. The
  `Inherited Intent Snapshot` block now reads as post-trigger
  ("Execution trigger: Fired") rather than
  planning-pending.
- Implementation pass 2026-04-20:
  - Applied the four scoped source/doc/test changes from this
    brief with no added exports and no edits to installer,
    adapter, or render logic.
  - Focused verification succeeded:
    `node --test tests/unit/runtime-dir.test.mjs`
    (`3` passing tests).
  - Full `npm test` remains red for two pre-existing
    integration tests that require missing parity fixtures for
    issue `06-unify-render-engine` in this worktree.
  - Full `npm run typecheck` remains red for existing
    browser-core-wide `checkJs` / dependency typing failures
    outside this issue's four touched files.
  - QA reviewer-agent pass degraded to self-QA because current
    session policy does not permit spawning sub-agents without
    explicit user delegation.
- Review pass 2026-04-20:
  - Checked by agent: Codex
  - Checker LLM: Codex (GPT-5-based; exact variant not exposed
    in session)
  - Addendum authored by: Codex
  - Result: issue moved from `C-ready-browser-core-flexible`
    to `C-fix-browser-core-flexible`.
  - Findings: the implementation diff is scoped correctly, but
    the required `.claude/browser-core/` verification gates are
    still failing in the current worktree (`npm test` fails in
    parity/pipeline integration tests because
    `tests/helpers/render-harness.mjs` cannot find issue
    `06-unify-render-engine` parity fixtures, and
    `npm run typecheck` still reports zero-error gate failures
    across existing browser-core files). The independent QA
    reviewer pass is also still missing.
- Claude check pass 2026-04-20:
  - Checker LLM: Claude Opus 4.7 (1M context) in Claude Code.
  - Verified the four-file contract is byte-correct against
    `c0d3bde`: `cdp-core.mjs` resolver matches the normative
    snippet, `mkdirSync` and `PAGES_CACHE` byte-identical,
    `sockPath()` POSIX branch byte-identical, screenshot
    fallback byte-identical, `SKILL.md` carries the verbatim
    Windows pipe namespace token
    `\\.\pipe\browser-core-<targetId>`, and `.env.example`
    shows 7 additions / 0 deletions with all three existing
    `SEO_SPIDER_SSH_*` variables byte-identical.
  - Ran `npm test` locally from `.claude/browser-core/`:
    92 pass, 2 fail (`tests/integration/render.parity.test.mjs`
    and `tests/integration/render.pipeline.test.mjs`, both at
    `tests/helpers/render-harness.mjs:21` — missing parity
    fixtures for issue `06-unify-render-engine`). The harness
    was last modified in commits `6075779` and `1b47c6a`,
    which predate `c0d3bde`; the failure is therefore pre-
    existing and unrelated to this commit.
  - Flagged the strict interpretation of `## Done Means` as
    overscope: enforcing gate failures that originate from a
    different issue slug contradicts the plan's own
    `## Non-Goals` clause ("Any regression inspection outside
    the `cdp-core.mjs` → `render.mjs` inheritance path").
  - Did not apply a state rename. State stays at
    `C-fix-browser-core-flexible` until the user picks between
    Path A (amend `## Done Means` and advance to `D-merge`) or
    Path B (fix the `06-unify-render-engine` upstream first,
    then advance). Decision fork is recorded in the active
    `## Review Addendum`.
- Contract amendment 2026-04-20 (commit `cdb2eaf`): user
  adopted Path A. `## Done Means` narrowed to issue-local
  verification — runtime-dir unit tests green, scoped
  typecheck returns no diagnostics against the changed
  surfaces, `RUNTIME_DIR` grep is clean. Pre-existing
  `06-unify-render-engine` parity-fixture failures and
  browser-core-wide `checkJs` debt are explicitly no longer
  acceptance blockers for this issue. Active Fix Checklist
  items satisfied under the amended contract; Path B
  checklist retained for traceability only.
- Claude re-check pass 2026-04-20 (post-amendment):
  - Checker LLM: Claude Opus 4.7 (1M context) in Claude Code.
  - Ran the three amended gates fresh:
    - `node --test tests/unit/runtime-dir.test.mjs` → 3/3
      green (RUNTIME_DIR default, absolute override, empty
      string).
    - `npm run typecheck 2>&1 | grep -E "runtime-dir\.test\.mjs|scripts/cdp-core\.mjs\((54|55|56|57|58|59|60|61|62|63),"`
      → no output; no diagnostics against the runtime-dir
      surface.
    - `rg -n "RUNTIME_DIR" .claude/browser-core/scripts` →
      only expected matches (`cdp-core.mjs` resolver area
      plus `render.mjs` import and line 220 consumer).
  - Verified worktree `git ls-files --stage` shows exactly
    one tracked root for this slug
    (`C-fix-browser-core-flexible/`) at check time; main
    checkout filesystem matches.
  - Advanced state from `C-fix-browser-core-flexible` to
    `D-merge-browser-core-flexible` in both checkouts.
- Implementation follow-up 2026-04-20:
  - Acting on Claude's review findings, this issue adopts Path
    A. The implementation brief now scopes acceptance to the
    runtime-dir change itself instead of unrelated failures
    caused by missing parity fixtures for issue
    `06-unify-render-engine` or broader browser-core `checkJs`
    debt outside the changed surfaces.
  - Refreshed scoped verification:
    `node --test tests/unit/runtime-dir.test.mjs` passed,
    `rg -n "RUNTIME_DIR" .claude/browser-core/scripts`
    returned only expected matches, `render.mjs:23-30` still
    imports `RUNTIME_DIR` from `./cdp-core.mjs`, and
    `npm run typecheck 2>&1 | Select-String "runtime-dir.test.mjs|scripts/cdp-core.mjs\((54|55|56|57|58|59|60|61|62|63),"` returned no output.
- Review pass 2026-04-20:
  - Checked by agent: Codex
  - Checker LLM: Codex (GPT-5-based; exact variant not exposed
    in session)
  - Addendum authored by: Codex
  - Result: issue advanced from
    `C-fix-browser-core-flexible` to
    `D-merge-browser-core-flexible`.
  - Findings: none. Re-check clean against the amended
    issue-local contract. The four implementation surfaces
    still match the brief, and the scoped verification gates
    (`node --test tests/unit/runtime-dir.test.mjs`,
    `rg -n "RUNTIME_DIR" .claude/browser-core/scripts`, and the
    runtime-dir-surface `typecheck` grep) all passed.
