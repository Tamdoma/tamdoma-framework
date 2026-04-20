# Browser-Core Runtime-Dir Coupling Planning Brief

## User Intent Snapshot

- Requested change: Make `browser-core`'s runtime-state directory
  configurable via an environment variable
  (`BROWSER_CORE_RUNTIME_DIR`) so non-Tamdoma projects can vendor
  the runtime scripts into their own codebase without editing
  source and without runtime-state collisions with a real Tamdoma
  install on the same machine.
- Outcome sought: `browser-core`'s runtime scripts become cleanly
  embeddable in any Node project. Default path stays
  `~/.tamdoma/browser-core/runtime/`. Tamdoma framework
  consumers see no behavior change.
- Why this matters now: `cdp-core.mjs`, `render.mjs`, and
  `browser-core.mjs` import only Node built-ins and optionally
  Playwright. They carry no framework package imports, which
  implicitly invites external reuse. One hardcoded path
  (`RUNTIME_DIR` at `cdp-core.mjs:54`) silently breaks that
  affordance and creates daemon-socket / pages-cache collisions
  when a vendored copy shares a host with a real Tamdoma install.
- Constraints and exclusions:
  - Do not change the default runtime-state directory. Default
    stays `~/.tamdoma/browser-core/runtime/`.
  - Do not alter `browser-core`'s installer target paths
    (`~/.claude/skills/` and `~/.codex/skills/`).
  - Do not remove or rename existing env vars
    (`BROWSER_CORE_PROFILE_DIR`, `BROWSER_CORE_QUIET`,
    `CDP_PORT_FILE`, `CDP_HOST`, `CHROME_PATH`).
  - Do not touch CDP `DevToolsActivePort` discovery order or any
    in-flight render-engine work.
  - Do not bundle an npm-publish workstream into this issue.
  - Do not introduce `BROWSER_CORE_HOME` or any multi-path
    umbrella env var. Only the runtime dir is in scope.
  - Do not widen the public export surface of `cdp-core.mjs` or
    `render.mjs` for test-only reasons.
- Decision trigger: Planning is complete — both consultants
  converged on import-time resolution, trim-empty-to-default
  normalization, the SKILL.md doc shape (including a one-sentence
  Windows carveout), the minimum public-surface test shape, and
  the browser-core-local verification tooling. One remaining
  fork (the `render.mjs` inheritance test) was resolved on merit
  toward Codex's position.
- Complexity posture: Prefer the lowest net complexity change
  that satisfies the issue. Reuse, reshape, or remove existing
  code when safe instead of layering parallel paths.

## Scope

- Promote `RUNTIME_DIR` in
  `.claude/browser-core/scripts/cdp-core.mjs` from a hardcoded
  module-level constant to an import-time env-aware resolver
  that honors `BROWSER_CORE_RUNTIME_DIR` when set and otherwise
  falls back to the existing default.
- Confirm all downstream derivations inherit the override
  without per-site edits. Derivations, grouped by platform:
  - Always (POSIX and Windows):
    - `PAGES_CACHE` (`cdp-core.mjs:56`, file-local constant)
    - Screenshot default output fallback (`cdp-core.mjs:542`)
    - `render.mjs` tmpdir root via re-import
      (`render.mjs:28, 220`, file-local consumer)
    - Import-time directory creation at `cdp-core.mjs:55`
  - POSIX only:
    - `sockPath(targetId)` per-target daemon socket
      (`cdp-core.mjs:59-63`)
  - Windows explicit carveout:
    - `sockPath(targetId)` returns
      `\\\\.\\pipe\\browser-core-<targetId>` and is not
      runtime-dir-rooted. This is existing behavior and remains
      unchanged.
- Document the new env var in `.claude/browser-core/SKILL.md`
  under the existing `Environment knobs` section and add one
  short Windows-carveout sentence to the `Operator state`
  paragraph.
- Document the new env var in the repo-root `.env.example`
  file and, in the same pass, group existing entries in that
  file under labelled section comments so the file is
  readable as the project grows. Preserve every existing
  variable name, value, and relative ordering within its
  group.
- Add one minimum deterministic unit test that exercises the
  override via cache-busted dynamic import of `cdp-core.mjs` and
  asserts only on public surfaces already exported by the module.

## Non-Goals

- Publishing `browser-core` as an npm package.
- Changing the default runtime-state directory.
- Changing installer target directories.
- Reopening `browser-core`'s three-module structure, canonical
  op names, or connector contract.
- Generalizing env-var conventions across capabilities beyond
  `browser-core`.
- Any change to the CDP discovery logic for live Chrome.
- Adding new exports from `render.mjs` or `cdp-core.mjs` solely
  to make testing easier.
- Requiring live-browser / live-render spot-checks as part of
  the acceptance contract.
- Renaming, removing, or changing the default values of any
  existing variable in `.env.example`. The file change is
  additive (new knob plus section comments) only.

## Deliverables

- One canonical resolver in `cdp-core.mjs` that trims the env
  var, treats empty/whitespace as unset, and passes non-empty
  values through `resolve()`.
- One canonical `mkdirSync` behavior at `cdp-core.mjs:55`,
  unchanged, that now creates the resolved override path at
  import time.
- A one-bullet addition to the SKILL.md `Environment knobs` list
  plus one short sentence in the `Operator state` paragraph,
  plus a one-sentence Windows named-pipe carveout.
- An execution brief skeleton in `implementation/plan.md` with
  concrete target lines and verification steps using browser-
  core-local scripts.
- Acceptance criteria covering every runtime artifact path,
  default-behavior preservation, and the explicit Windows
  carveout.

## Inputs Reviewed

- Seed report:
  `issues/P-draft-browser-core-runtime-dir-coupling.md` (source
  artifact; retained for traceability).
- `.claude/browser-core/scripts/cdp-core.mjs` lines 1-65 (the
  runtime-dir declaration and helper), line 542 (screenshot
  fallback), and every use site at lines 1152, 1351, 1425, 1427,
  1433, 1553, 1570, 1589, 1594.
- `.claude/browser-core/scripts/render.mjs` lines 23-30 (import
  statement; `RUNTIME_DIR` is imported but not re-exported) and
  line 220 (consumer usage inside a file-local helper).
- `.claude/browser-core/SKILL.md` lines 88-100 (the `Operator
  state` and `Environment knobs` sections; current Operator
  state text says per-tab daemon sockets and `pages.json` live
  in `runtime/` with no Windows carveout).
- `.claude/browser-core/package.json` — defines
  `npm test` = `node --test --test-concurrency=1` and
  `npm run typecheck` = `tsc --noEmit -p jsconfig.json`. These
  are the browser-core-local verification commands.
- `.claude/browser-core/tests/unit/discovery.test.mjs` — shows
  the existing pattern for in-process env manipulation
  (`CDP_PORT_FILE`), useful as a test template.

## Findings

- The runtime dir has one canonical source-of-truth line:
  `cdp-core.mjs:54`. `render.mjs` consumes it by import, not by
  redeclaration, so the single-source fix at line 54 propagates
  automatically to every consumer.
- `mkdirSync(RUNTIME_DIR, { recursive: true, mode: 0o700 })` at
  `cdp-core.mjs:55` runs at module-import time. Replacing the
  line-54 constant with an import-time resolver causes the
  overridden directory to be created as soon as the module is
  imported, which is the desired behavior.
- The existing env-var convention is mixed:
  - `CDP_PORT_FILE`, `CDP_HOST`, `BROWSER_CORE_QUIET` are read
    lazily at call sites.
  - `BROWSER_CORE_PROFILE_DIR` and `CHROME_PATH` are operator
    paths that do not need mid-life reread.
  - `RUNTIME_DIR` is structurally a process-lifetime value.
    Every daemon, cache, and tmpdir under it must use the same
    root. Rereading env per call would actively invite socket
    mismatches between the CLI parent and a spawned per-tab
    daemon if env shifted between imports.
- `RUNTIME_DIR` is the only public export related to the
  runtime directory. `PAGES_CACHE` at `cdp-core.mjs:56` is a
  file-local `const` (no `export`). `render.mjs` does not
  re-export `RUNTIME_DIR`. The public test surface is therefore
  the `RUNTIME_DIR` export from `cdp-core.mjs`, `sockPath()`,
  and disk-level observations (directory existence).
- On Windows, `sockPath()` returns
  `\\\\.\\pipe\\browser-core-<targetId>` and never consults
  `RUNTIME_DIR`. The override therefore cannot and should not
  move Windows daemon IPC under the runtime root. Current
  SKILL.md prose does not capture this nuance, so the
  documentation change must do it explicitly.
- Import-time resolution implies operators must set
  `BROWSER_CORE_RUNTIME_DIR` before the first `import` of
  `cdp-core.mjs` or `render.mjs`. Mid-process env changes do
  not take effect. This is the correct semantic for a
  root-of-state value but must be documented.

## Judge Synthesis

Both consultants converge on direction. The disagreements
across two rebuttal rounds are about precision and scope
discipline, not design. The synthesis below names each
resolved point and the one fork judged on merit.

### Convergent decisions

1. **Resolution timing.** Import-time const, not lazy. A lazy
   resolver would let the CLI parent and the spawned per-tab
   daemon observe different env states and split sockets from
   their lookups. Import-time freezes one answer for the
   process lifetime.
2. **Normalization.** Trim the env var. Treat empty and
   whitespace-only values as unset so a shell `export
   VAR=""` does not collapse the path to `cwd`. Non-empty
   trimmed values go through `resolve()`, which anchors
   relative paths to the current working directory
   deterministically.
3. **Single-source placement.** The resolver lives at
   `cdp-core.mjs:54` and keeps the existing
   `export const RUNTIME_DIR` shape. Every downstream
   derivation (`PAGES_CACHE`, `sockPath()`, screenshot
   fallback, render tmpdirs) inherits by reference. No other
   source-line edits are required.
4. **Directory creation.** The existing `mkdirSync(RUNTIME_DIR,
   { recursive: true, mode: 0o700 })` at `cdp-core.mjs:55`
   stays untouched. With `recursive: true` it is idempotent and
   now creates the overridden directory at import time.
5. **Windows named-pipe carveout.** `sockPath()` on Windows
   returns `\\\\.\\pipe\\browser-core-<targetId>` and does not
   derive from `RUNTIME_DIR`. The planning brief's acceptance
   language must explicitly exclude Windows named pipes from
   "every derived artifact." The SKILL.md change must add one
   short sentence making this explicit rather than relying on
   existing prose to cover it.
6. **Documentation shape.** One new bullet in the
   `Environment knobs` list. One short sentence in the
   `Operator state` paragraph that names the override. One
   short sentence explaining that Windows named pipes remain in
   the `\\\\.\\pipe\\` namespace. One short sentence explaining
   that the override is captured at first import and is not
   re-read mid-process. No reflow of unrelated sections.
7. **Test surface discipline.** Tests assert only on existing
   public exports and disk-level observations. `PAGES_CACHE` is
   not exported and is not a test surface. Do not export new
   symbols solely for testing.
8. **Verification tooling.** Use `.claude/browser-core/`-local
   commands: `npm test` (= `node --test --test-concurrency=1`)
   and `npm run typecheck` (= `tsc --noEmit -p jsconfig.json`).
   Repo-root hook commands such as `bun run hooks:typecheck`
   are the wrong scope for this capability.
9. **Live-browser spot-checks are optional.** `list_tabs`,
   `navigate`, `stop`, `render_html`, and `capture_creative`
   exercise live Chrome and are not required acceptance gates.
   They may appear in the implementation brief as optional
   operator sanity notes.
10. **Test-env hygiene.** The unit test captures the original
    `process.env.BROWSER_CORE_RUNTIME_DIR` (including its
    absent-vs-empty distinction), mutates it per case, and
    restores or deletes the key on exit. Cache-busts the
    dynamic import with a unique query-string suffix per case.
11. **Windows coverage is lighter than POSIX by design.** On
    Windows the only runtime-dir-rooted artifacts are the
    file-local `PAGES_CACHE`, live-render tmpdirs, and the
    screenshot fallback. None are cheaply observable without
    widening the surface or running Chrome. The minimum
    acceptable Windows assertions are `RUNTIME_DIR` equality
    and directory existence after import.

### Resolved fork — `render.mjs` inheritance test

**Decision: no required unit assertion.** Treat the claim
"`render.mjs` consumes `RUNTIME_DIR` by import, not by
redeclaration" as a code-inspection acceptance criterion.

**Why Codex won.** Claude's round-1 rebuttal conceded to the
peer position that the test plan should explicitly prove
`render.mjs` inherits `RUNTIME_DIR` from `cdp-core.mjs`. Codex's
round-2 response corrected the concession on factual grounds
verified in live repo: `render.mjs:23-30` imports `RUNTIME_DIR`
from `./cdp-core.mjs` but does not re-export it. The downstream
consumer (`mkdtempSync` at `render.mjs:220`) is inside a
file-local helper. A runtime assertion on `render.mjs`'s
`RUNTIME_DIR` therefore requires one of two moves that the
issue's complexity posture explicitly forbids: widen
`render.mjs`'s public export surface solely for the test, or
call `renderHtml()` / `captureCreative()` and drag Chrome
availability into the acceptance contract. The smaller risk
Claude was trying to guard against (a future refactor
redeclaring `RUNTIME_DIR` inside `render.mjs`) is much more
cheaply caught by code review plus the explicit
code-inspection acceptance criterion, without widening surface.

## Decision

Implement a one-line env-aware resolver at `cdp-core.mjs:54`
that trims `BROWSER_CORE_RUNTIME_DIR`, treats empty or
whitespace as unset, and passes non-empty values through
`resolve()`. Preserve the `export const RUNTIME_DIR` shape and
the import-time `mkdirSync` behavior. Propagate through
existing import/reference paths with no other source edits. Add
one bullet to SKILL.md `Environment knobs`, one sentence each
to `Operator state` covering override usage, Windows
named-pipe carveout, and first-import-timing semantics. Add
one deterministic unit test file asserting on public surfaces
only. Verify with browser-core-local `npm test` and
`npm run typecheck`. No live-browser spot-checks required.

## Detailed Checklist

### Workstream 1 — Source change (`cdp-core.mjs`)

- [ ] At `.claude/browser-core/scripts/cdp-core.mjs:54`,
      replace the hardcoded constant with an import-time
      resolver that:
      - reads `process.env.BROWSER_CORE_RUNTIME_DIR`
      - trims the value
      - treats empty/whitespace as unset
      - when set, returns `resolve(trimmedValue)`
      - when unset, returns
        `resolve(homedir(), '.tamdoma', 'browser-core',
        'runtime')`
      - preserves `export const RUNTIME_DIR` so
        `render.mjs:28` still imports the same identifier.
      Illustrative sketch (semantics are normative; exact
      variable spelling is not):

      ```js
      const envRuntimeDir =
        (process.env.BROWSER_CORE_RUNTIME_DIR || '').trim();
      export const RUNTIME_DIR = envRuntimeDir
        ? resolve(envRuntimeDir)
        : resolve(homedir(), '.tamdoma', 'browser-core',
                  'runtime');
      ```

- [ ] Leave line 55 (`mkdirSync(RUNTIME_DIR, ...)` wrapped in
      `try {} catch {}`) unchanged.
- [ ] Leave `PAGES_CACHE` (line 56), `sockPath()` (lines 59-
      63), and the screenshot fallback (line 542) unchanged.
      They inherit automatically.
- [ ] Do not add any new `export` from `cdp-core.mjs` or
      `render.mjs`.
- [ ] Grep `RUNTIME_DIR` under `.claude/browser-core/scripts/`
      and confirm no stale hardcoded copy exists anywhere else.

### Workstream 2 — Documentation (`SKILL.md` and `.env.example`)

- [ ] In `.claude/browser-core/SKILL.md`, under
      `Environment knobs` (currently lines 94-100), insert one
      new bullet above `CHROME_PATH`:
      `BROWSER_CORE_RUNTIME_DIR — override for the runtime-
      state directory (default ~/.tamdoma/browser-core/runtime/)`.
- [ ] In the `Operator state` paragraph (line 92), append
      three short sentences covering:
      - that operators vendoring the scripts can redirect the
        runtime root with `BROWSER_CORE_RUNTIME_DIR`
      - that on Windows per-tab daemon IPC uses named pipes in
        `\\\\.\\pipe\\` and is not runtime-dir-rooted
      - that the override is captured at first import of
        `cdp-core.mjs` and is not re-read mid-process
- [ ] Do not reflow or restructure unrelated SKILL.md content.
- [ ] In the repo-root `.env.example`, add a new entry for
      `BROWSER_CORE_RUNTIME_DIR` with:
      - a short commented description above it that states the
        default path (`~/.tamdoma/browser-core/runtime/`) and
        explains that leaving the value empty or unset keeps
        that default
      - an empty default assignment
        (`BROWSER_CORE_RUNTIME_DIR=`) so vendoring consumers
        copy the file and uncomment / fill as needed
- [ ] In the same `.env.example` edit pass, group the file's
      existing variables under labelled section-header
      comments (for example `# Browser core`, `# CDP`, `# Chrome
      binary`, plus any other natural groupings already present
      in the file). Section choices should follow the variables
      already in the file; do not invent sections for
      non-existent variables.
- [ ] Preserve every existing `.env.example` variable name,
      value, and relative ordering within its section. The
      edit is additive only: add section comment headers, add
      the new variable, do not rename or reorder existing
      entries across groups except as needed to bring related
      variables under the same section header.

### Workstream 3 — Test
(`.claude/browser-core/tests/unit/runtime-dir.test.mjs`)

- [ ] Create a new unit test file using the same
      env-manipulation style as
      `tests/unit/discovery.test.mjs`.
- [ ] Import `test` from `node:test` and `assert` from
      `node:assert/strict`. Import `mkdtempSync`, `rmSync`,
      `existsSync` from `node:fs`, `tmpdir` from `node:os`,
      `resolve` from `node:path`.
- [ ] Helper: `async function loadCore(cacheKey) {
      return import('../../scripts/cdp-core.mjs?t=' +
      cacheKey); }`.
- [ ] Env hygiene: before running cases, capture the original
      `process.env.BROWSER_CORE_RUNTIME_DIR` (noting
      absent-vs-empty), and in `after` restore it precisely
      (delete the key if it was absent; set it back to its
      original string if it was present).
- [ ] Case A — default unset: delete the env key, call
      `loadCore('a')`, assert `RUNTIME_DIR` ends with
      `.tamdoma/browser-core/runtime`.
- [ ] Case B — absolute override: create a tmp dir via
      `mkdtempSync(tmpdir(), 'bc-runtime-')`, set
      `process.env.BROWSER_CORE_RUNTIME_DIR` to it, call
      `loadCore('b')`, assert `RUNTIME_DIR` equals
      `resolve(tmpDir)` and that `existsSync(tmpDir)` is
      `true`. On POSIX, additionally assert that
      `sockPath('abcd1234')` starts with the tmp dir. On
      Windows, skip the `sockPath` assertion (pipes are not
      runtime-dir-rooted).
- [ ] Case C — empty string: set
      `process.env.BROWSER_CORE_RUNTIME_DIR = ''`, call
      `loadCore('c')`, assert `RUNTIME_DIR` falls back to the
      default path.
- [ ] Cleanup: `rmSync(tmpDir, { recursive: true,
      force: true })` per case.
- [ ] Do not assert on `PAGES_CACHE`, and do not assert on
      any symbol imported from `render.mjs`. Both would
      require widening the public surface.

### Workstream 4 — Regression and preservation

- [ ] From `.claude/browser-core/`, run `npm test` and confirm
      every case (new file and existing suite) passes.
- [ ] From `.claude/browser-core/`, run `npm run typecheck`
      and confirm it passes.
- [ ] Code-inspection acceptance: read `render.mjs:23-30` and
      confirm `RUNTIME_DIR` is imported from `./cdp-core.mjs`
      and is not redeclared or re-assigned inside
      `render.mjs`.
- [ ] Confirm canonical op signatures, return shapes, error
      classes, and CLI behavior are unchanged.
- [ ] Confirm no new env var beyond `BROWSER_CORE_RUNTIME_DIR`.

### Workstream 5 — Scope discipline

- [ ] No new env vars beyond `BROWSER_CORE_RUNTIME_DIR`.
- [ ] No new `export` from `cdp-core.mjs` or `render.mjs`.
- [ ] No changes to `install.mjs`, `uninstall.mjs`, or
      `verify-install.mjs`.
- [ ] No changes to canonical op signatures or the adapter
      dispatch in `browser-core.mjs`.
- [ ] No change to default runtime-state directory.
- [ ] Live-browser spot-checks are not required; if included
      in the implementation brief at all, they are explicitly
      optional.

## Acceptance Criteria

- [ ] With `BROWSER_CORE_RUNTIME_DIR` set to an absolute
      directory before first import, the imported `RUNTIME_DIR`
      equals the resolved override, the directory is created on
      disk at import time, `PAGES_CACHE` resolves under the
      override, the screenshot fallback resolves under the
      override, `render.mjs`'s `mkdtempSync` call at line 220
      anchors to the override, and on POSIX `sockPath(id)`
      resolves under the override.
- [ ] Windows named-pipe behavior is unchanged:
      `sockPath(id)` returns
      `\\\\.\\pipe\\browser-core-<id>` regardless of
      `BROWSER_CORE_RUNTIME_DIR`. This is explicitly out of
      scope for the override and documented as such in
      SKILL.md.
- [ ] With `BROWSER_CORE_RUNTIME_DIR` unset, behavior is
      byte-identical to today: state lives under
      `~/.tamdoma/browser-core/runtime/`.
- [ ] With `BROWSER_CORE_RUNTIME_DIR` set to a relative path,
      the value anchors to the current working directory via
      `resolve()`, documented explicitly.
- [ ] With `BROWSER_CORE_RUNTIME_DIR` set to an empty or
      whitespace-only string, the default path is used.
- [ ] `SKILL.md` documents the override, the Windows
      named-pipe carveout, and the first-import-timing
      semantic, without reflowing unrelated sections.
- [ ] The repo-root `.env.example` contains a
      `BROWSER_CORE_RUNTIME_DIR=` entry with a short
      explanatory comment, and existing variables in the file
      are grouped under labelled section-header comments. No
      existing variable is renamed, removed, or has its value
      changed.
- [ ] The new unit test file asserts only on public surfaces
      (`RUNTIME_DIR`, `sockPath()` on POSIX) and disk-level
      observations; no new export is introduced to support
      testing.
- [ ] `render.mjs` continues to consume `RUNTIME_DIR` by
      import from `./cdp-core.mjs` without redeclaration. This
      is verified by code inspection, not by a runtime
      assertion.
- [ ] `.claude/browser-core/` `npm test` and
      `npm run typecheck` both pass.
- [ ] No existing consumer of the runtime scripts breaks.

## Done Means

Planning is done. The implementation brief in
`implementation/plan.md` can be written directly from this
document: the one-line source change at `cdp-core.mjs:54`, the
three-sentence SKILL.md doc change, and the single-file unit
test described in Workstream 3 are fully specified with no
remaining design decisions. Verification runs locally via
`npm test` and `npm run typecheck` from
`.claude/browser-core/`.

## Addendum Log

- Seeded 2026-04-20 from
  `issues/P-draft-browser-core-runtime-dir-coupling.md`. That
  flat report is the source artifact and is retained alongside
  this folder for traceability.
- Synthesized 2026-04-20 after two rebuttal rounds across
  `planning/claude.md` and `planning/codex.md`. Convergent on
  direction throughout. Synthesis adopted Codex's precision
  fixes (Windows acceptance-language narrowing; PAGES_CACHE as
  non-exported; `bun run hooks:typecheck` wrong scope; SKILL.md
  Windows carveout required; live-browser spot-checks
  optional), adopted Claude's precision fixes (explicit empty-
  string fallback test; pseudocode-illustrative resolver in the
  brief; env-restoration hygiene and first-import-timing
  documentation), and resolved the one remaining fork (`render
  .mjs` inheritance test assertion) on merit toward Codex — the
  assertion would require widening `render.mjs`'s public surface
  or running live Chrome, both excluded by the complexity
  posture. Treating `render.mjs` inheritance as a
  code-inspection acceptance criterion preserves the scope while
  closing the stated gap.
- User-directed scope addition 2026-04-20: extend Workstream 2
  to cover the repo-root `.env.example`. Additive edit only
  (new `BROWSER_CORE_RUNTIME_DIR` entry plus labelled section-
  header comments grouping existing variables). No rename,
  removal, or value change to any existing variable. Execution
  deferred to the implementation phase per user direction.
