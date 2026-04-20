# Position

The synthesized planning brief already specifies the design. The
implementation brief's job is to turn that into a deterministic,
single-commit execution that never leaves the tree in a red
state. My independent execution position:

1. **Execute in one commit.** Source change, test file, SKILL.md
   doc, and `.env.example` edit land together. Splitting them
   invites a state where the override is live but the doc is
   stale, or where the test asserts behavior the source cannot
   yet satisfy. The diff is <120 lines; atomicity is cheap.
2. **Test-first within the commit.** Write the test file first,
   then do the source change. The test's Case A (default unset)
   already passes against the current code — that is useful: it
   lets me run the new test against pre-change source, watch
   Cases B and C fail with the specific assertion they fail on,
   then do the one-line source change and watch all three pass.
   This is cheap, local, and proves the test actually exercises
   the override rather than silently passing for the wrong
   reason.
3. **Verify per browser-core-local tooling only.** Run
   `npm test` and `npm run typecheck` from inside
   `.claude/browser-core/`. Do not run repo-root hook commands
   (`bun run hooks:typecheck` targets `.claude/hooks/`, not this
   capability). Do not run live Chrome; `render_html`,
   `list_tabs`, `navigate`, `stop`, `capture_creative` are
   optional operator sanity checks and are not acceptance gates.
4. **Do not grow the surface.** No new exports from
   `cdp-core.mjs` or `render.mjs`. No changes to
   `browser-core.mjs`, `install.mjs`, `uninstall.mjs`, or
   `verify-install.mjs`. No changes to the screenshot-fallback
   path at `cdp-core.mjs:542`, `PAGES_CACHE` at line 56, or
   `sockPath()` at lines 59-63 — all inherit automatically from
   the resolver at line 54.
5. **`.env.example` is additive only.** The edit adds one new
   variable plus section-header comments. It does not rename,
   reorder, or revalue any existing variable. If any existing
   variable's natural group is ambiguous, default to the group
   that matches its prefix (`BROWSER_CORE_*` → `# Browser core`,
   `CDP_*` → `# CDP`, `CHROME_*` → `# Chrome binary`) and leave
   unrelated variables in a trailing general group rather than
   inventing artificial sections.
6. **Windows carveout sentence is non-optional.** SKILL.md:92
   today says "Per-tab daemon sockets and the `pages.json` cache
   live in `runtime/`" without any Windows caveat. An operator
   reading that on Windows is actively misled. Add the carveout
   sentence unconditionally; do not hedge it as "if concise."
7. **Code-inspection is the verification method for
   `render.mjs` inheritance.** Planning resolved this on merit:
   `render.mjs:23-30` imports `RUNTIME_DIR` from `./cdp-core.mjs`
   and does not re-export it, and the consumer at line 220 is
   inside a file-local helper. A runtime assertion would require
   widening `render.mjs`'s public export surface or running live
   Chrome. Instead, the regression checklist reads `render.mjs`
   lines 23-30 and confirms the import remains unchanged. That
   is the floor, not a nice-to-have.

# Recommended Direction

## Ordered execution

Execute in exactly this order, in one branch, with one commit at
the end. Run verification after each source-touching step rather
than batching at the end — the feedback loop is under 15 seconds
per run and catches cascading mistakes before they compound.

1. **Create the test file.**
   Path: `.claude/browser-core/tests/unit/runtime-dir.test.mjs`.
   Contents: four test cases (default unset, absolute override,
   empty-string fallback, plus Case B's POSIX-only `sockPath`
   assertion branched on `process.platform`). Env hygiene
   pattern copied from `tests/unit/discovery.test.mjs`: capture
   original value via `const prev = process.env.BROWSER_CORE_RUNTIME_DIR`,
   delete/mutate inside `try`, restore in `finally` (delete if
   `prev === undefined`, set back otherwise). Cache-bust dynamic
   imports with a unique suffix per case:
   `import('../../scripts/cdp-core.mjs?t=' + cacheKey)`.
   Clean up tmp dirs with `rmSync(path, { recursive: true, force: true })`.

2. **Run the new test against unmodified source.**
   From `.claude/browser-core/`, run
   `npm test -- --test-name-pattern="runtime-dir"` (or just
   `npm test` and inspect the new file). Case A should pass;
   Cases B and C should fail with specific assertions. Record
   the exact failure messages in a temp note to compare against
   post-change behavior. This is a sanity check that the test
   actually exercises the override code path.

3. **Make the source change.**
   `.claude/browser-core/scripts/cdp-core.mjs:54`. Replace:

   ```js
   export const RUNTIME_DIR = resolve(homedir(), '.tamdoma', 'browser-core', 'runtime');
   ```

   with:

   ```js
   const envRuntimeDir = (process.env.BROWSER_CORE_RUNTIME_DIR || '').trim();
   export const RUNTIME_DIR = envRuntimeDir
     ? resolve(envRuntimeDir)
     : resolve(homedir(), '.tamdoma', 'browser-core', 'runtime');
   ```

   No other edits in this file. No new imports (`resolve` and
   `homedir` are already imported at lines 29-30). Line 55
   (`mkdirSync`) and line 56 (`PAGES_CACHE`) stay byte-identical.

4. **Re-run the new test.** All four cases must pass. Confirm by
   re-running `npm test` (no filter) that the rest of the unit
   suite is green. Discovery tests in particular must still pass
   — they mutate `process.env.CDP_PORT_FILE`, not
   `BROWSER_CORE_RUNTIME_DIR`, so there should be no interaction.

5. **Run typecheck.** From `.claude/browser-core/`, run
   `npm run typecheck`. Must pass with zero errors. The change
   adds one local `const` with inferred `string` type; `tsc`
   should not complain.

6. **Update SKILL.md.**
   `.claude/browser-core/SKILL.md`. Two edits:
   - **Operator state paragraph (line 92).** Append three short
     sentences after the existing one:
     > Operators vendoring the runtime scripts into non-Tamdoma
     > projects can redirect this root with `BROWSER_CORE_RUNTIME_DIR`.
     > On Windows, per-tab daemon IPC uses named pipes in
     > `\\\\.\\pipe\\browser-core-<targetId>` and is not
     > runtime-dir-rooted. The override is captured at first
     > import of `cdp-core.mjs` and is not re-read mid-process.
   - **Environment knobs list (between lines 99 and 100).**
     Insert one bullet above `CHROME_PATH`:
     > `BROWSER_CORE_RUNTIME_DIR` — override for the
     > runtime-state directory (default
     > `~/.tamdoma/browser-core/runtime/`)

   Preserve bullet style and indentation of the surrounding
   entries. Do not reflow any other section.

7. **Update the repo-root `.env.example`.** Two edits in one
   pass:
   - Add a section header comment `# Browser core` above the
     first `BROWSER_CORE_*` entry, `# CDP` above the first
     `CDP_*` entry, `# Chrome binary` above `CHROME_PATH` (if
     present), and so on. If the file already has section
     grouping via blank lines but no comment headers, add the
     headers above each group. If variables are intermixed, move
     related variables under their correct header using the
     smallest moves that achieve coherent grouping — but only
     when the planning brief's "additive only" constraint
     permits. When unsure, prefer leaving order identical and
     adding only the headers.
   - Add a new entry under `# Browser core`:
     ```
     # Override for the runtime-state directory
     # (default: ~/.tamdoma/browser-core/runtime/).
     # Empty or unset keeps the default.
     BROWSER_CORE_RUNTIME_DIR=
     ```

   Confirm via `git diff .env.example` that no existing variable
   name, value, or comment is renamed or removed. The diff should
   contain only additions (`+` lines) plus, where existing lines
   needed to be grouped differently, exactly balanced
   move-reports.

8. **Code-inspection check on `render.mjs`.** Read
   `.claude/browser-core/scripts/render.mjs:23-30` and confirm
   the import statement still reads
   `import { ..., RUNTIME_DIR, ... } from './cdp-core.mjs';` and
   that `RUNTIME_DIR` is not redeclared or reassigned anywhere
   else in the file. Document the check in the commit message
   body.

9. **Full regression run.** From `.claude/browser-core/`, run
   `npm test` one more time and `npm run typecheck` one more
   time. Both green.

10. **Commit.** One commit. Suggested subject:
    `browser-core: make runtime-state directory configurable via BROWSER_CORE_RUNTIME_DIR`.
    Body should list the four touched files, note the additive
    `.env.example` edit, and record that `render.mjs` inheritance
    was verified by code inspection per the planning decision.

## Test file shape (concrete)

```js
import { test, after, beforeEach } from 'node:test';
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
      core.RUNTIME_DIR.endsWith(
        resolve('.tamdoma', 'browser-core', 'runtime').replace(/^.*?(\.tamdoma)/, '$1'),
      ) ||
        core.RUNTIME_DIR.includes('.tamdoma' + sep + 'browser-core' + sep + 'runtime'),
      `expected default path suffix, got ${core.RUNTIME_DIR}`,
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

Notes on this shape:
- `originalValue` / `originalAbsent` capture precisely once at
  module load, before any case mutates env. Matches the
  `discovery.test.mjs` restore pattern.
- `beforeEach` isn't strictly required because each case has its
  own `try/finally restoreEnv()`. Dropping it keeps the shape
  minimal.
- Case A asserts the default suffix rather than the full path so
  the test works on any home-dir shape (including CI runners
  where `homedir()` may be unusual).
- Case B uses `resolve(dir)` on both sides of the equality to
  normalize any Windows short-path / long-path drift.
- Case B's `sockPath` assertion runs only on POSIX per the
  resolved planning fork — Windows pipes are not runtime-dir-
  rooted.

# Risks

Ordered by likelihood × impact.

1. **`.env.example` existing layout is unknown at write time.**
   I was denied read access to the file during position-writing.
   If the file's existing variable set is richer than
   `BROWSER_CORE_*` + `CDP_*` + `CHROME_*`, the section-header
   scheme I proposed may leave orphan variables under a mislabeled
   header. **Mitigation:** during execution step 7, read the file
   first, list every existing variable by prefix, pick section
   names that cover all of them without requiring reorders, and
   defer to the smallest legal grouping. If a variable does not
   fit any existing category, create one section for it rather
   than forcing it into an unrelated group. Abort the step and
   flag the issue if the file is .gitignore'd or otherwise not
   under version control — the user's intent assumes an editable,
   tracked file.

2. **Windows test-runner temp-dir deletion race.**
   `rmSync(dir, { recursive: true, force: true })` on Windows can
   fail with `EBUSY` if `mkdirSync` created a handle the test
   process still holds. In this specific test, `mkdirSync` at
   `cdp-core.mjs:55` is synchronous and releases the handle
   before the test body runs, so the risk is low. **Mitigation:**
   `force: true` already suppresses ENOENT and most transient
   Windows errors. If `EBUSY` appears in CI, add a `maxRetries: 3,
   retryDelay: 50` option. Do not add this preemptively — it is
   scope creep unless failure actually shows up.

3. **Cache-bust query-string stability across Node versions.**
   Node's ESM loader has historically accepted `?t=` query
   suffixes for cache-busting, but the behavior is undocumented.
   **Mitigation:** the repo targets Node 22+ (per
   `cdp-core.mjs:6`'s banner comment). The query-string pattern
   works on Node 20+ and is what the existing test ecosystem
   uses. If a future Node release tightens this, swap to
   `import.meta.resolve()` + distinct file copies — but that is
   a future concern.

4. **Symlinked override path.** If an operator points the
   override at a symlink, `resolve()` does not canonicalize. The
   test uses `mkdtempSync`, which on some Windows CI environments
   returns a path under a junction (e.g.
   `C:\Users\RUNNER~1\AppData\Local\Temp\...`). `resolve(dir) ===
   resolve(dir)` still holds, so the equality assertion passes.
   **Mitigation:** none needed; behavior is deterministic and
   matches Node conventions. If the operator wants canonicalized
   paths they can pass `realpath()` output themselves.

5. **Cross-platform path-separator drift in Case A's assertion.**
   The "default path suffix" check must account for Windows
   (`\`) vs POSIX (`/`). I used `sep` from `node:path` in the
   test sketch above to avoid this trap. **Mitigation:** already
   applied in the test shape.

6. **SKILL.md bullet-style drift.** The existing `Environment
   knobs` list uses a specific em-dash pattern
   (`VAR_NAME — description`). The new bullet must match that
   exact character (em-dash U+2014, not hyphen). **Mitigation:**
   copy an existing bullet and edit it rather than typing from
   scratch.

7. **Git noise from `.env.example` grouping moves.** If the
   existing file has variables in a natural order that differs
   from my proposed grouping, moving lines will show as deletes
   plus adds in the diff. **Mitigation:** prefer adding headers
   above whatever order the file already has. Reorder only when
   the existing order is literally random (no apparent grouping)
   and even then with the smallest legal moves. The planning
   brief's "additive only" constraint applies here.

8. **Operator sets override before first import, but imports
   happen transitively.** `cdp-core.mjs` is imported by
   `render.mjs`, `browser-core.mjs`, and the test files. If an
   operator imports `browser-core.mjs` first in their own vendor
   script, that import transitively pulls in `cdp-core.mjs`,
   which freezes `RUNTIME_DIR` at that moment. **Mitigation:**
   documented in the SKILL.md "first import" sentence. No code
   change.

9. **`.env.example` not actually loaded anywhere in the repo.**
   If no part of the framework parses `.env.example`, editing it
   is purely documentary. That is fine — the user's stated
   intent is that vendoring consumers copy `.env.example` to
   `.env` and fill values. **Mitigation:** during step 7, verify
   via `grep .env.example .` (at repo root) whether any tool
   reads it. If no tool does, the file is a manifest for humans
   and the edit remains documentary-only.

10. **Commit scope.** One commit covers four files. If the
    pre-commit hook enforces per-area commits, the hook may
    reject. **Mitigation:** verify with a dry-run commit first.
    If rejection happens, split into two commits (source+test+
    `SKILL.md`; `.env.example`) and document the split in the
    addendum log. Do not use `--no-verify`.

# Simpler Alternative

Skip the `.env.example` edit and land only the source change,
test, and SKILL.md update. The user's explicit request at the
planning phase was to include `.env.example`, so this is not an
option I would default to. But if step 7 turns out to be
blocked (e.g. the file is .gitignored, or the project does not
in fact have a root `.env.example`), then defer the
`.env.example` scope to a follow-up issue and complete the
runtime-dir coupling fix independently. The technical coupling
between the two parts is zero — the override works identically
with or without the `.env.example` entry.

A second simpler alternative I reject: skip the `.env.example`
section-header grouping and only add the new variable. The
headers are trivial to add and directly improve vendoring
ergonomics, which is the whole motivation for the issue. Adding
just the variable without the grouping would be a half measure.

# Checklist

## Workstream 1 — Preparation

- [ ] Verify branch is `main` or a dedicated feature branch; do
      not commit directly to `main` unless the framework
      convention explicitly allows it.
- [ ] Confirm `.env.example` exists at the repo root and is
      tracked by git. If not, flag to user before proceeding.
- [ ] Read `.env.example` in full to inventory existing
      variables and their natural grouping.

## Workstream 2 — Test file first

- [ ] Create `.claude/browser-core/tests/unit/runtime-dir.test.mjs`
      with four cases (default, absolute override, empty string,
      POSIX-only sockPath branch inside absolute-override case).
- [ ] Use the env-hygiene pattern from
      `tests/unit/discovery.test.mjs` — capture `prev` and
      absent-state at module load, restore in `finally` per
      case plus a final `after()` hook.
- [ ] Use cache-busted dynamic import with
      `?t=${cacheKey}` suffix, one unique suffix per case.
- [ ] Use `mkdtempSync(tmpdir(), 'bc-runtime-')` for the
      override path in Case B.
- [ ] Use `rmSync(dir, { recursive: true, force: true })` for
      cleanup.
- [ ] Do not import or assert on `PAGES_CACHE`. Do not import
      anything from `render.mjs`.
- [ ] Use `sep` from `node:path` for any path-suffix assertion
      to avoid Windows slash drift.

## Workstream 3 — Test sanity check against unmodified source

- [ ] From `.claude/browser-core/`, run `npm test`. Record which
      cases pass and which fail. Cases B and C should fail
      because the current source ignores the env var.
- [ ] If Case A also fails, stop and investigate — the test or
      the existing behavior is off before the fix is even in.

## Workstream 4 — Source change

- [ ] Open `.claude/browser-core/scripts/cdp-core.mjs`.
- [ ] Replace line 54 exactly:
      - Remove:
        `export const RUNTIME_DIR = resolve(homedir(), '.tamdoma', 'browser-core', 'runtime');`
      - Insert:
        ```js
        const envRuntimeDir = (process.env.BROWSER_CORE_RUNTIME_DIR || '').trim();
        export const RUNTIME_DIR = envRuntimeDir
          ? resolve(envRuntimeDir)
          : resolve(homedir(), '.tamdoma', 'browser-core', 'runtime');
        ```
- [ ] Leave line 55 (`mkdirSync(RUNTIME_DIR, ...)` wrapped in
      try/catch) byte-identical.
- [ ] Leave line 56 (`PAGES_CACHE`) byte-identical.
- [ ] Leave lines 59-63 (`sockPath()`) byte-identical.
- [ ] Leave line 542 (screenshot fallback) byte-identical.
- [ ] Confirm no new imports are required — `resolve` from
      `node:path` and `homedir` from `node:os` are already
      imported at lines 29-30.
- [ ] Grep for stray `RUNTIME_DIR` redeclarations in
      `.claude/browser-core/scripts/`:
      `grep -n "RUNTIME_DIR" .claude/browser-core/scripts/*.mjs`.
      Confirm no redefinition exists anywhere.

## Workstream 5 — Re-run verification

- [ ] From `.claude/browser-core/`, run `npm test`. All cases
      green, including the three that previously failed.
- [ ] From `.claude/browser-core/`, run `npm run typecheck`.
      Zero errors.

## Workstream 6 — SKILL.md doc

- [ ] Open `.claude/browser-core/SKILL.md`.
- [ ] In the Operator state paragraph at line 92, after the
      existing sentence, append three short sentences:
      - override-redirect via `BROWSER_CORE_RUNTIME_DIR`
      - Windows named-pipe carveout (IPC in `\\\\.\\pipe\\...`
        not runtime-dir-rooted)
      - override captured at first import, not re-read
        mid-process
- [ ] In the Environment knobs list (lines 94-100), insert one
      new bullet above `CHROME_PATH`:
      `BROWSER_CORE_RUNTIME_DIR — override for the runtime-state
      directory (default ~/.tamdoma/browser-core/runtime/)`.
- [ ] Match the existing em-dash character (U+2014) exactly —
      copy an adjacent bullet if uncertain.
- [ ] Do not reflow, reorder, or reformat any other SKILL.md
      section. Review the resulting diff for whitespace noise.

## Workstream 7 — .env.example edit

- [ ] Open `.env.example` at repo root.
- [ ] Read every existing line. Build a plan of section headers
      derived from existing variable prefixes. Do not invent
      headers for variables that do not exist.
- [ ] Insert `# Browser core` above the first `BROWSER_CORE_*`
      entry.
- [ ] Insert `# CDP` above the first `CDP_*` entry (if any).
- [ ] Insert `# Chrome binary` above `CHROME_PATH` (if present).
- [ ] Insert additional headers for any other existing prefix
      family.
- [ ] Add the new entry under `# Browser core`:
      ```
      # Override for the runtime-state directory
      # (default: ~/.tamdoma/browser-core/runtime/).
      # Empty or unset keeps the default.
      BROWSER_CORE_RUNTIME_DIR=
      ```
- [ ] Preserve every existing variable name, value, and comment
      byte-for-byte. The diff should contain only
      additions plus, where strictly necessary, minimal moves
      to bring same-prefix variables under one header.
- [ ] Run `git diff .env.example` and manually confirm: no
      existing variable renamed, no existing value changed, no
      existing inline comment lost.

## Workstream 8 — Code-inspection regression

- [ ] Read `.claude/browser-core/scripts/render.mjs` lines
      23-30. Confirm `RUNTIME_DIR` is imported from
      `./cdp-core.mjs` and NOT re-declared, re-exported, or
      reassigned anywhere else in the file. Record the check
      in the commit message body.
- [ ] Read `.claude/browser-core/scripts/browser-core.mjs` for
      any `RUNTIME_DIR` redeclaration (expect none). Record
      result.

## Workstream 9 — Full regression

- [ ] From `.claude/browser-core/`, run `npm test` one final
      time. All green.
- [ ] From `.claude/browser-core/`, run `npm run typecheck` one
      final time. Zero errors.
- [ ] Run `git status` and confirm exactly four files are
      modified/added:
      - `.claude/browser-core/scripts/cdp-core.mjs` (modified)
      - `.claude/browser-core/tests/unit/runtime-dir.test.mjs`
        (added)
      - `.claude/browser-core/SKILL.md` (modified)
      - `.env.example` (modified)
- [ ] Run `git diff --stat` and sanity-check line counts: the
      source change is ~5 lines added / 1 removed; the test is
      ~60-80 lines added; SKILL.md is ~4 lines added; `.env.example`
      depends on existing layout.

## Workstream 10 — Commit

- [ ] Stage only the four expected files. Do not use
      `git add -A`.
- [ ] Commit with a single message. Suggested subject:
      `browser-core: make runtime-state directory configurable via BROWSER_CORE_RUNTIME_DIR`.
- [ ] Commit body lists the four files, notes `.env.example`
      is additive only, and records the `render.mjs` inheritance
      code-inspection result.
- [ ] Do not use `--no-verify`. If a pre-commit hook fails,
      investigate and fix the underlying issue; do not create
      a new commit that amends the previous one — make a fresh
      commit once the hook passes.
- [ ] After commit, run `npm test` and `npm run typecheck` one
      last time from `.claude/browser-core/` to confirm the
      post-commit tree is still green.

## Workstream 11 — Optional operator sanity (NOT required)

- [ ] (Optional) With env unset, run `list_tabs` or `navigate`
      locally and confirm state still lands at
      `~/.tamdoma/browser-core/runtime/`.
- [ ] (Optional) With env set to a tmp dir, run `render_html`
      locally and confirm the render tmpdir lands under the
      override.
- [ ] These are not acceptance gates. Their absence does not
      block I-ready advancement.

## Workstream 12 — Scope discipline

- [ ] No new env var beyond `BROWSER_CORE_RUNTIME_DIR`.
- [ ] No new `export` from `cdp-core.mjs` or `render.mjs`.
- [ ] No changes to `install.mjs`, `uninstall.mjs`,
      `verify-install.mjs`, or `browser-core.mjs`.
- [ ] No changes to default runtime-state directory.
- [ ] No reflow of unrelated SKILL.md sections.
- [ ] No rename, removal, or value change to any existing
      `.env.example` variable.

## Rebuttal Addendum

Codex's independent implementation position is directionally
identical to mine across the whole design surface. We both land
on: one-line import-time resolver at `cdp-core.mjs:54` with
trim-empty-to-default normalization and `resolve()` on non-empty
overrides; `export const RUNTIME_DIR` shape preserved;
`mkdirSync` and every downstream derivation (`PAGES_CACHE`,
`sockPath()`, screenshot fallback, `render.mjs` tmpdir) left
byte-identical; no new exports; four surfaces touched
(`cdp-core.mjs`, `SKILL.md`, new `runtime-dir.test.mjs`,
repo-root `.env.example`); tests asserting only on public
surfaces and disk-level observations with env save/restore
(including absent-vs-present semantics) and cache-busted dynamic
imports; POSIX `sockPath()` asserted, Windows `sockPath()`
intentionally skipped; `PAGES_CACHE` not a test surface;
`render.mjs` inheritance verified by code inspection;
browser-core-local `npm test` and `npm run typecheck` as the
verification floor. The doc contract is identical: one
`Environment knobs` bullet plus three short `Operator state`
sentences covering the override, the Windows named-pipe carveout,
and first-import-timing semantics.

There is no unresolved design fork. The real contrast sits in
two places where Codex supplies facts or calls out brief-state
problems that my position missed, and in three places where my
position adds execution discipline Codex does not pin down. I
concede the first category in full and hold the second.

### Concessions — Codex is right on the facts

1. **`.env.example` actually contains only three SEO spider SSH
   variables.** This is the single most consequential correction
   in Codex's position. My Workstream 7 defaulted to
   prefix-family section headers (`# Browser core`, `# CDP`,
   `# Chrome binary`) and said "insert `# CDP` above the first
   `CDP_*` entry (if any)" and "insert `# Chrome binary` above
   `CHROME_PATH` (if present)." Those variables do not exist in
   `.env.example`. My read of the file was denied at
   position-writing time, and my position explicitly flagged
   this gap as Risk #1 with the mitigation "during execution
   step 7, read the file first, list every existing variable by
   prefix, pick section names that cover all of them." Codex
   read the file and confirmed the contents. I accept the
   factual correction unconditionally.

   The correct `.env.example` edit is therefore:
   - one section header (e.g. `# SEO spider`) above the existing
     three SSH variables
   - one section header `# Browser core` for the new entry
   - one new `BROWSER_CORE_RUNTIME_DIR=` entry with the short
     comment from my position's step 7
   - no `# CDP` header (there are no `CDP_*` vars in the file)
   - no `# Chrome binary` header (there is no `CHROME_PATH` in
     the file)
   - no invention of categories for variables that do not exist

   Synthesis should rewrite my Workstream 7 checklist to drop
   the unused prefix-family headers and name `# SEO spider` (or
   a better label matching the actual variables Codex
   observed) as the single existing-section header.

2. **`implementation/plan.md` still contains planning-era
   placeholder prose.** Codex's Risk #1 is exactly right. The
   brief at
   `issues/I-draft-browser-core-flexible/implementation/plan.md`
   currently says things like:
   - "Placeholder until `planning/plan.md` reaches `P-synth`."
     (line 16)
   - "Execution trigger: Planning phase must reach `I-ready`
     before this brief is finalized." (lines 23-24)
   - "Placeholder — will be filled out during the implementation
     consultation phase." (line 28)
   - "Placeholder — will inherit non-goals from
     `planning/plan.md`." (line 57)
   - "Placeholder — will be filled after planning synthesis."
     (lines 61, 71, 75, 83, 87)

   Planning synthesis is already complete and approved
   (the root is `I-draft-browser-core-flexible`, the planning
   brief is the authoritative decision document, and the user
   explicitly approved it). That placeholder prose now reads as
   contradictory and will mislead any implementer who opens the
   brief. My position did not flag this. Concede. Synthesis
   must perform a full rewrite of `implementation/plan.md`,
   not a patch — every "Placeholder — will be filled" section
   needs real content carried forward from the synthesized
   planning brief plus the ordered execution steps from whichever
   consultant position the synthesis judge picks (likely
   Merged). The `Inherited Intent Snapshot` block should also
   drop its "Execution trigger: Planning phase must reach
   `I-ready`" sentence since that trigger has already fired.

### Hold — three execution-discipline additions worth keeping

These are not disagreements with Codex; they are places where my
position is more specific and the extra specificity earns its
keep at the implementation phase.

1. **Test-first ordering within the commit.** Codex's step 6 of
   7 puts the test-file creation after the source change, the
   SKILL.md update, and the `.env.example` edit. My position
   flips that: create the test first, run it against unmodified
   source (Case A passes, Cases B and C fail with specific
   assertion messages), then do the one-line source change and
   watch all three pass. This catches a specific failure mode
   that Codex's order does not guard against: a test that
   silently passes for the wrong reason — for example, because
   a case mutates env but cache-bust is broken and the assertion
   sees the already-loaded `RUNTIME_DIR` from an earlier case.
   Running the test against unmodified source where Cases B and
   C must fail proves the test actually exercises the override
   code path. The feedback loop is under 15 seconds; the
   discipline is cheap. Keep this as an execution ordering note
   in the synthesized brief. It is not a fork — both orderings
   produce the same final tree — but the test-first discipline
   is a free quality gate.

2. **Concrete test-file shape in the brief itself.** Codex
   describes the test contract in bullets; my position includes
   a ~70-line code sketch with the exact import list,
   `originalValue`/`originalAbsent` capture, `after(restoreEnv)`
   hook, per-case `try/finally`, `mkdtempSync` + `rmSync`
   cleanup, `sep` from `node:path` for Windows slash
   normalization, and the Windows branch inside Case B. This
   level of specificity reduces the chance of a synthesis-to-
   execution translation error and is the natural payload of
   an implementation brief (vs a planning brief, where bullets
   are appropriate). Keep the code sketch verbatim in
   `implementation/plan.md`, or at minimum preserve the
   specific shape of the import list, the env-restore helper,
   and the case bodies.

3. **Commit-scope and hook discipline.** My position's
   Workstream 10 names one commit for all four files, names a
   suggested subject line, forbids `--no-verify`, forbids
   amending, and notes "if the pre-commit hook fails,
   investigate and fix the underlying issue." Codex does not
   specify commit scoping. The user's global rules in
   `~/.claude/CLAUDE.md` already forbid `--no-verify` and amend,
   but restating in the implementation checklist is useful
   because the execution phase is where a tired operator is
   most tempted to reach for those shortcuts. Keep
   Workstream 10 as written.

### Expansions not contradicted but not strictly necessary

My position's Risk 2 (Windows temp-dir deletion `EBUSY`), Risk 3
(cache-bust query-string stability across Node versions), Risk 7
(git noise from `.env.example` grouping moves), and Risk 10
(commit-scope hook rejection) are not in Codex's risk list. None
contradict Codex. They are useful operational notes but are not
acceptance-blocking. Synthesis can carry them forward under a
"Rollout Notes" section rather than as first-class risks, to
avoid making the brief feel heavier than the change warrants.

### Net effect on synthesis

One full rewrite of `implementation/plan.md` is required (not a
patch), structured as follows:

- Replace the placeholder-laden sections with real content
  derived from the synthesized `planning/plan.md` and the two
  consultant positions.
- Adopt Codex's factual correction on `.env.example` — single
  existing-section header (e.g. `# SEO spider`) plus
  `# Browser core` — and drop my proposed `# CDP` and
  `# Chrome binary` headers. Update Workstream 7's checklist
  text to match.
- Adopt my ordered-execution sequence (test-first within one
  atomic commit; run after each source-touching step) as the
  "Ordered Execution Structure" section of the brief.
- Adopt my concrete test-file shape verbatim in the brief so the
  execution translation is mechanical.
- Adopt my Workstream 10 commit-scope and hook discipline
  verbatim.
- Carry the four Codex checklist items identical to mine into
  one merged Scope Discipline section.
- Fold my extra risks into a "Rollout Notes" section so the
  brief's Risks section stays focused on scope-critical risks.
- Drop the "Execution trigger: Planning phase must reach
  `I-ready`" sentence from Inherited Intent Snapshot — that
  trigger already fired.
- Verify synthesis does not introduce any novel scope beyond
  what both positions agreed on.

No new fork. Synthesis is ready whenever both rebuttal addendums
are written and the judge pass runs.

### Round 2 — Rebuttal of Codex's Rebuttal

Written at the user's explicit request for a second debate round
beyond the standard single-round contract. Codex's
`## Rebuttal Addendum` in `implementation/codex.md` lines
169-220 raises three pushback points plus one smaller
refinement against my independent position. Each was re-verified
against live repo state before responding. I concede two in
full, concede one partially with a refined distinction, and
concede the smaller refinement partially.

1. **`.env.example` grouping — not a new fork; already
   resolved in round 1.** Codex's pushback point #1 restates the
   factual observation that `.env.example` currently contains
   only three lines (`SEO_SPIDER_SSH_HOST=`,
   `SEO_SPIDER_SSH_USER=`, `SEO_SPIDER_SSH_KEY_PATH=`) and
   therefore rejects my independent position's prefix-family
   default scheme (`# CDP`, `# Chrome binary`). This is a fair
   pushback against my independent position, but it is already
   fully conceded in my round-1 rebuttal above — the section
   titled "Concessions — Codex is right on the facts" item #1
   explicitly adopts the `# SEO spider` + `# Browser core`
   contract and explicitly withdraws the `# CDP` and
   `# Chrome binary` invented headers. No fork; both rebuttals
   converge on the same `.env.example` contract. Synthesis can
   treat this as a settled fact.

2. **Test-first ordering as contract vs recommended
   practice — concede partially.** Codex's pushback point #2
   argues that my "test-first against unmodified source,"
   "record failing assertions before the fix," and "post-commit
   rerun" steps should not be locked into the phase contract as
   required obligations. The distinction Codex draws is sharp
   and correct: an implementation brief should specify the
   required outcome (source changed, test file present, all
   tests green, typecheck zero errors) and the acceptance
   criteria, not the execution choreography. Mandating a
   deliberately red intermediate state turns a good engineering
   habit into a phase gate.

   I concede the framing. Synthesis should move the "test-first"
   sequence out of the Ordered Execution Structure section and
   into a separate `## Execution Notes` or `## Rollout Notes`
   section, described as a recommended practice with its
   rationale (it proves the test actually exercises the
   override rather than silently passing for the wrong reason)
   rather than as a required workstream step.

   I hold one narrower piece: the **post-commit verification
   rerun** (`npm test` and `npm run typecheck` one final time
   from `.claude/browser-core/` after the commit lands). This
   is not a choreography preference — it is a cheap guarantee
   that the committed tree is actually green as distinct from
   the pre-commit working tree. A file the operator forgot to
   stage, a merge conflict artifact, or a stray hook-injected
   change can make those two differ. Keep the post-commit
   rerun in the required verification contract; move
   test-first-against-unmodified-source to execution notes.

3. **`browser-core.mjs` inspection step — concede fully.**
   Codex's pushback point #3 says I added a defensive
   inspection of `.claude/browser-core/scripts/browser-core.mjs`
   for `RUNTIME_DIR` redeclaration that pays no risk dividend.
   I verified with live grep: no `RUNTIME_DIR` or
   `BROWSER_CORE_RUNTIME_DIR` surface exists in that file at
   all. The inheritance path this change needs to protect is
   `cdp-core.mjs:54` → `render.mjs:23-30, 220`, full stop. The
   extra inspection was defensive waste and I withdraw it.
   Synthesis should drop the `browser-core.mjs` inspection
   line from Workstream 8 entirely; the `render.mjs:23-30`
   inspection alone is the complete regression gate for
   inheritance.

4. **Verbatim SKILL.md prose — concede partially.** Codex's
   smaller refinement argues the SKILL.md contract should
   specify "three short sentences covering override-redirect,
   Windows named-pipe carveout, and first-import-timing" as
   semantic requirements rather than as near-verbatim prose.
   I concede the general framing. Prescribing verbatim prose
   in the brief risks the implementer pasting it without
   verifying it fits the surrounding paragraph style or reads
   naturally after the existing sentence at line 92.

   I hold one small piece: the Windows pipe namespace token
   `\\\\.\\pipe\\browser-core-<targetId>` must appear verbatim
   in the SKILL.md addition because it is the operator-facing
   pipe name pattern, not just an illustrative shape. A
   semantic rephrasing like "uses Windows named pipes" without
   naming the actual namespace template could leave an
   operator debugging live IPC without the string to grep for.
   Keep the verbatim namespace token; let the implementer
   write the surrounding prose.

**Net effect on synthesis after round 2.** Round 1 already
locked in: factual `.env.example` correction, rewrite-vs-patch
treatment of `implementation/plan.md`, test-first ordering,
concrete test-file code sketch, Workstream 10 commit discipline,
four risks demoted to Rollout Notes. Round 2 tightens three
things further:

- Drop the `browser-core.mjs` inheritance inspection from
  Workstream 8. `render.mjs:23-30` inspection is the complete
  inheritance regression gate.
- Move "test-first against unmodified source" and "record
  failing assertions before fix" from the Ordered Execution
  Structure (required workstream steps) into a `## Execution
  Notes` section as recommended practice with rationale. Keep
  the post-commit verification rerun in the required contract.
- Replace verbatim SKILL.md prose prescriptions with semantic
  requirements (three short sentences, topics enumerated),
  while keeping the literal Windows pipe namespace template
  `\\\\.\\pipe\\browser-core-<targetId>` as required prose
  because it is an operator-facing debuggable token.

No new fork. Both consultants converge on identical design,
identical doc contract, identical `.env.example` contract, and
identical verification tooling. Synthesis is ready.

## Addendum Log

- Initial independent implementation position written 2026-04-20
  from `implementation/plan.md` (skeleton), `planning/plan.md`
  (authoritative decision brief, already synthesized and
  approved), and live repo surfaces:
  `.claude/browser-core/scripts/cdp-core.mjs:1-65`,
  `.claude/browser-core/SKILL.md:85-109`, and
  `.claude/browser-core/tests/unit/discovery.test.mjs:1-60`.
  Codex's implementation-phase file (`implementation/codex.md`)
  was not read. Repo-root `.env.example` read was denied; the
  position acknowledges this and mitigates via Workstream 1
  preparation step and Workstream 7 read-first-then-edit
  sequencing. The position adds execution ordering (test-first
  within one commit), concrete test-file shape, a specific
  `.env.example` grouping strategy defaulted to variable-prefix
  families, and risk analysis for Windows temp-dir deletion,
  ESM cache-bust semantics, and commit scoping.
- Rebuttal addendum written 2026-04-20 against Codex's
  independent implementation position in
  `implementation/codex.md` lines 1-167. Codex's
  `## Rebuttal Addendum` (line 169) was still pending and was
  not read. Conceded fully on two points: (1) `.env.example`
  contents — Codex read the file and observed only three SEO
  spider SSH variables, so the prefix-family headers I defaulted
  to (`# CDP`, `# Chrome binary`) are invalid; the correct edit
  is one header for the existing SEO spider variables plus one
  header for `# Browser core` plus the new entry; (2)
  `implementation/plan.md` placeholder prose — Codex correctly
  flagged that the brief still contains planning-era "placeholder
  until planning/plan.md reaches P-synth" language that
  contradicts the current phase state, so synthesis must rewrite
  the brief end-to-end rather than patching sections. Held
  three execution-discipline additions: test-first ordering
  within the commit, the concrete test-file code sketch in the
  brief, and Workstream 10's commit-scope and hook-discipline
  rules. Flagged four operational risks (Windows `rmSync` EBUSY,
  ESM cache-bust stability, git-diff noise, commit-scope hook
  rejection) as candidates for a Rollout Notes section rather
  than first-class risks. No new fork; synthesis is ready once
  both rebuttal addendums exist.
- Round-2 rebuttal addendum written 2026-04-20 against Codex's
  `## Rebuttal Addendum` in `implementation/codex.md` lines
  169-220, at the user's explicit request for a second debate
  round beyond the standard single-round contract. Re-verified
  Codex's factual claim on `browser-core.mjs` with live grep
  (no `RUNTIME_DIR` or `BROWSER_CORE_RUNTIME_DIR` surface
  exists in that file). Noted that Codex's `.env.example`
  pushback (point #1) was already conceded in round 1 so it
  adds nothing new. Conceded fully on dropping the
  `browser-core.mjs` inheritance inspection from Workstream 8.
  Conceded partially on test-first ordering: the discipline
  moves from required Ordered Execution Structure into
  recommended Execution Notes, while the post-commit
  verification rerun stays in the required contract (it
  catches post-commit/pre-commit tree drift, distinct from
  test-first choreography). Conceded partially on verbatim
  SKILL.md prose: the brief should specify semantic
  requirements for three short sentences, but the literal
  Windows pipe namespace template
  `\\\\.\\pipe\\browser-core-<targetId>` must remain verbatim
  because it is an operator-facing debuggable token. No new
  design fork; synthesis is ready.
