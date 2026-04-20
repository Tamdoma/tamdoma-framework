# Browser-Core Runtime-Dir Coupling Planning Brief

## User Intent Snapshot

- Requested change: Make `browser-core`'s runtime-state directory
  configurable via an environment variable
  (naming candidate: `BROWSER_CORE_RUNTIME_DIR`) so non-Tamdoma
  projects can vendor the runtime scripts into their own codebase
  without editing source and without runtime-state collisions with
  a real Tamdoma install on the same machine.
- Outcome sought: `browser-core`'s runtime scripts become cleanly
  embeddable in any Node project. Default path stays
  `~/.tamdoma/browser-core/runtime/`. Tamdoma framework consumers
  see no behavior change.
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
  - Do not introduce `BROWSER_CORE_HOME` or any multi-path umbrella
    env var. Only the runtime dir is in scope here.
- Decision trigger: Planning is complete when both consultants
  agree on override resolution semantics (import-time vs lazy),
  the exact surface coverage (every derived artifact), the
  documentation placement, and the minimum test shape.
- Complexity posture: Prefer the lowest net complexity change that
  satisfies the issue. Reuse, reshape, or remove existing code
  when safe instead of layering parallel paths.

## Scope

- Promote `RUNTIME_DIR` in
  `.claude/browser-core/scripts/cdp-core.mjs` from a hardcoded
  module-level constant to an env-aware resolver that honors
  `BROWSER_CORE_RUNTIME_DIR` when set and otherwise falls back to
  the existing default.
- Confirm all downstream derivations inherit the override without
  per-site edits. Known derivations:
  - `PAGES_CACHE` (`cdp-core.mjs:56`)
  - `sockPath()` per-target daemon socket / named-pipe
    (`cdp-core.mjs:59-63`)
  - Screenshot default output fallback (`cdp-core.mjs:542`)
  - `render.mjs` tmpdir root via re-import (`render.mjs:28, 220`)
- Decide override semantics: import-time read vs lazy resolver.
  Note that `CDP_PORT_FILE` currently reads env at call time
  (see `devToolsCandidatePaths()`), while the seed report's
  recommended direction suggests import-time for `RUNTIME_DIR`.
- Document the new env var in `.claude/browser-core/SKILL.md`
  under the existing `Environment knobs` section (SKILL.md:94-100).
- Add one minimum test that exercises the override and asserts
  runtime artifacts land at the overridden path.

## Non-Goals

- Publishing `browser-core` as an npm package.
- Changing the default runtime-state directory.
- Changing installer target directories.
- Reopening `browser-core`'s three-module structure, canonical op
  names, or connector contract.
- Generalizing env-var conventions across capabilities beyond
  `browser-core`.
- Any change to the CDP discovery logic for live Chrome.

## Deliverables

- A canonical decision on resolver semantics (import-time const
  vs lazy function) with explicit reasoning.
- A canonical decision on how the override interacts with the
  import-time `mkdirSync` at `cdp-core.mjs:55`.
- An execution brief skeleton in `implementation/plan.md` with
  concrete target lines and verification steps.
- Acceptance criteria covering every runtime artifact path and
  default-behavior preservation.

## Inputs Reviewed

- Seed report: `issues/P-draft-browser-core-runtime-dir-coupling.md`
  (source artifact; retained for traceability).
- `.claude/browser-core/scripts/cdp-core.mjs` lines 1-65 (the
  runtime-dir declaration and helper) plus every usage site at
  lines 54, 55, 56, 62, 542, 1152, 1351, 1425, 1427, 1433,
  1553, 1570, 1589, 1594.
- `.claude/browser-core/scripts/render.mjs` lines 28 (import) and
  220 (usage) — `RUNTIME_DIR` is re-imported, so the single-source
  fix propagates automatically.
- `.claude/browser-core/SKILL.md` lines 90-100 (the existing
  `Operator state` and `Environment knobs` sections).
- `.claude/browser-core/tests/unit/discovery.test.mjs` — shows the
  existing pattern for in-process env manipulation
  (`CDP_PORT_FILE`), useful as a test template.

## Findings

- The runtime dir has one canonical source-of-truth line:
  `cdp-core.mjs:54`. `render.mjs` consumes it by import, not by
  redeclaration. That makes the single-source fix real, not
  aspirational.
- `mkdirSync(RUNTIME_DIR, { recursive: true, mode: 0o700 })` at
  `cdp-core.mjs:55` runs at module import time. Changing the
  source to `process.env.BROWSER_CORE_RUNTIME_DIR ?? default`
  will cause the overridden directory to be created as soon as
  the module is imported, which is the desired behavior (the
  daemon, the CLI, and the render path all need the directory
  present before use).
- The existing env-var convention is mixed:
  - `CDP_PORT_FILE`, `CDP_HOST`, `BROWSER_CORE_QUIET` are read
    lazily at call sites.
  - `BROWSER_CORE_PROFILE_DIR` and `CHROME_PATH` are operator
    paths that do not need mid-life reread.
  - `RUNTIME_DIR` is structurally a process-lifetime value; every
    daemon, cache, and tmpdir under it must use the same root.
    Rereading env per call would actively invite socket mismatches
    between the CLI parent and a daemon child if env shifted
    between imports.
- `RUNTIME_DIR` is currently `export`-ed. Any resolution strategy
  must preserve the ability for `render.mjs` (and tests) to import
  the same value.
- The `Environment knobs` list in SKILL.md currently documents
  four `browser-core`-owned knobs plus `CHROME_PATH`. Adding one
  line is a non-structural documentation change.

## Decision Framing

Three real planning forks:

1. **Resolution timing — import-time const vs lazy function.**
   Import-time const is the smallest diff, matches the current
   shape, guarantees a single root for the process lifetime, and
   is what the seed report explicitly recommends. Lazy resolver
   matches the `CDP_PORT_FILE` / `CDP_HOST` convention more
   literally but multiplies risk: the CLI parent and the spawned
   per-tab daemon would each independently resolve env, so a
   difference between the two environments would silently produce
   sockets in one directory and lookups in another. Recommend
   import-time const.
2. **Override normalization.** If the operator sets the env var to
   a relative path or an empty string, what happens? `resolve()`
   collapses an empty string to `cwd`, which is surprising.
   Options: (a) accept any non-empty value and pass through
   `resolve()` so relative paths anchor to cwd; (b) reject empty
   strings by falling back to the default; (c) require absolute
   and throw otherwise. Recommend (a) + (b) combined — treat
   empty/whitespace as unset, otherwise `resolve()` the supplied
   value. Document that relative paths anchor to cwd.
3. **Test shape.** Options: (a) an in-process test that mutates
   env before dynamically `import()`-ing `cdp-core.mjs` with a
   cache-busting query string, asserting `RUNTIME_DIR` and
   `sockPath('x')` reflect the override; (b) a child-process test
   that spawns `node` with `BROWSER_CORE_RUNTIME_DIR` set and
   inspects an observable artifact; (c) both. Recommend (a) for
   speed and determinism; add (b) only if the in-process test
   cannot cover the `mkdirSync` side effect, which it can via
   `existsSync` on the override path after import.

## Detailed Checklist

### Workstream 1 — Source change

- [ ] `.claude/browser-core/scripts/cdp-core.mjs:54`: replace
      `export const RUNTIME_DIR = resolve(homedir(), '.tamdoma',
      'browser-core', 'runtime');` with a resolver that:
      - reads `process.env.BROWSER_CORE_RUNTIME_DIR`
      - trims the value; treats empty/whitespace as unset
      - when set, returns `resolve(trimmed)` so relative paths
        anchor to `cwd`
      - when unset, returns
        `resolve(homedir(), '.tamdoma', 'browser-core', 'runtime')`
      - preserves the `export const RUNTIME_DIR` shape so
        `render.mjs:28` still imports the same identifier
- [ ] Verify `mkdirSync(RUNTIME_DIR, ...)` at line 55 still runs
      at import time and now creates the overridden dir.
- [ ] Verify `PAGES_CACHE` (line 56), `sockPath()` (line 62), and
      the screenshot fallback (line 542) inherit the new root
      without further edits.
- [ ] Confirm `render.mjs:28` import still resolves to the single
      canonical value.

### Workstream 2 — Documentation

- [ ] `.claude/browser-core/SKILL.md`: under `Environment knobs`
      (currently lines 94-100), add:
      `BROWSER_CORE_RUNTIME_DIR — override for the runtime-state
      directory (default ~/.tamdoma/browser-core/runtime/)`.
- [ ] In the `Operator state` paragraph (line 92), add one short
      sentence noting the override.
- [ ] Do not reflow or restructure unrelated SKILL.md content.

### Workstream 3 — Test coverage

- [ ] Add `.claude/browser-core/tests/unit/runtime-dir.test.mjs`
      (or append a case to an existing discovery-style file).
- [ ] Test 1: with `BROWSER_CORE_RUNTIME_DIR` unset, imported
      `RUNTIME_DIR` ends with `.tamdoma/browser-core/runtime`.
- [ ] Test 2: with `BROWSER_CORE_RUNTIME_DIR` set to a tmpdir,
      re-import `cdp-core.mjs` (cache-busted) and assert
      `RUNTIME_DIR` equals the override and `sockPath('abcd1234')`
      is rooted at the override.
- [ ] Test 3: the override directory exists on disk after import
      (import-time `mkdirSync` side effect).
- [ ] Cleanup: `rmSync` the temp override dir on test end.

### Workstream 4 — Regression and preservation

- [ ] `list_tabs`, `open_tab`, `navigate`, `stop`, and daemon
      attach all continue to work with the default (unset) env.
- [ ] `render_html` and `capture_creative` continue to find
      `RUNTIME_DIR`-rooted tmpdirs when the override is unset.
- [ ] No existing test regresses.
- [ ] Canonical op signatures, return shapes, error classes, and
      CLI behavior unchanged.
- [ ] No new env var beyond `BROWSER_CORE_RUNTIME_DIR`.

## Acceptance Criteria

- [ ] With `BROWSER_CORE_RUNTIME_DIR` set to an absolute
      directory, all runtime artifacts (`RUNTIME_DIR` export,
      per-target daemon sockets / named pipes, `pages.json`
      cache, screenshot default fallback, render tmpdirs) are
      created under that directory.
- [ ] With `BROWSER_CORE_RUNTIME_DIR` unset, behavior is
      byte-identical to today: state lives under
      `~/.tamdoma/browser-core/runtime/`.
- [ ] With `BROWSER_CORE_RUNTIME_DIR` set to a relative path,
      the value anchors deterministically (documented as `cwd`-
      relative via `resolve()`).
- [ ] With `BROWSER_CORE_RUNTIME_DIR` set to an empty or
      whitespace-only string, the default path is used.
- [ ] `SKILL.md` documents the override in the existing
      `Environment knobs` list without restructuring.
- [ ] At least one unit test exercises the override path.
- [ ] No existing consumer of the runtime scripts breaks.

## Done Means

Planning is done when both consultants converge on resolver
timing, override normalization, and test shape, and the
implementation brief is concrete enough that the one-line source
change, the one-line SKILL.md change, and the single-file test
can be executed without further design work.

## Addendum Log

- Seeded 2026-04-20 from
  `issues/P-draft-browser-core-runtime-dir-coupling.md`.
  That flat report is the source artifact and is retained
  alongside this folder for traceability.
