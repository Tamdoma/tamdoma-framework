# Position

Adopt the seed report's direction essentially as written: promote
`RUNTIME_DIR` in `.claude/browser-core/scripts/cdp-core.mjs:54`
from a hardcoded module-level `resolve(homedir(), '.tamdoma',
'browser-core', 'runtime')` to a one-line env-aware resolver that
honors `BROWSER_CORE_RUNTIME_DIR` when set and falls back to the
current default otherwise. Keep the export shape unchanged so
`render.mjs` continues to re-import the same identifier at
`render.mjs:28`. Document the new knob in `SKILL.md` alongside
the existing four `browser-core`-owned env vars. Add one unit
test that cache-bust-imports `cdp-core.mjs` with the env var set
to a tmpdir and asserts both the exported value and a derived
path (`sockPath('x')` or `PAGES_CACHE`) land under the override.

I disagree with two plausible expansions this issue invites and
want them excluded up front:

1. Do not convert `RUNTIME_DIR` into a lazy function or getter to
   "match" the `CDP_PORT_FILE` convention. The two cases are
   structurally different. `CDP_PORT_FILE` points at a discovery
   artifact and can be probed per call with no downstream
   coherence risk. `RUNTIME_DIR` is the root for daemon sockets,
   named pipes, a process-wide pages cache, screenshot fallbacks,
   and render tmpdirs. Every reader of that root must agree. A
   parent process that spawned a per-tab daemon with one
   environment, and then re-read env later and got a different
   answer, would silently split sockets from their lookups. An
   import-time const is the correct primitive here precisely
   because it freezes the answer for the process lifetime.
2. Do not introduce `BROWSER_CORE_HOME` or any umbrella variable.
   The seed report already forbids this and I agree. The whole
   affordance we care about is: "vendor the scripts and point
   them at a project-local runtime dir." One variable is
   sufficient. A two-level override surface would turn a 1-line
   fix into an ongoing composition contract.

Everything else is detail around normalization, the `mkdirSync`
side effect, and the test shape — all of which resolve cleanly
without expanding the surface.

# Recommended Direction

Replace `cdp-core.mjs:54` with, effectively:

```js
const envRuntimeDir = (process.env.BROWSER_CORE_RUNTIME_DIR || '').trim();
export const RUNTIME_DIR = envRuntimeDir
  ? resolve(envRuntimeDir)
  : resolve(homedir(), '.tamdoma', 'browser-core', 'runtime');
```

This gives three guarantees that matter:

- Default path (`~/.tamdoma/browser-core/runtime/`) is byte-
  identical to today when the env var is unset.
- Empty string or whitespace is treated as unset, so a shell
  export like `BROWSER_CORE_RUNTIME_DIR=""` (common in dotenv
  files) does not collapse the path to `cwd`.
- A relative override anchors to the current working directory
  via `resolve()`, which is deterministic and documentable,
  rather than leaving the operator to guess.

The `mkdirSync(RUNTIME_DIR, { recursive: true, mode: 0o700 })` at
line 55 stays put. It now creates the overridden dir at import
time, which is the desired behavior: the CLI, the daemon, and the
render path all need the root present before first use, and
`mkdirSync` with `recursive: true` is idempotent.

No other source lines in `cdp-core.mjs` need to change. The
`PAGES_CACHE` constant at line 56, the `sockPath()` helper at
lines 59-63, the screenshot fallback at line 542, and every use
site at lines 1152, 1351, 1425, 1427, 1433, 1553, 1570, 1589,
1594 all derive from `RUNTIME_DIR` by reference. `render.mjs:28`
imports the same const and uses it at line 220 for
`mkdtempSync(...)`. The override propagates automatically.

SKILL.md change: add one bullet to the `Environment knobs` list
at lines 94-100, and one short sentence to the `Operator state`
paragraph at line 92 that acknowledges the override. Do not
reflow or restructure anything else in that file.

Test change: add
`.claude/browser-core/tests/unit/runtime-dir.test.mjs` with three
cases — default-path shape when unset, override shape when set
(using `mkdtempSync(tmpdir(), 'bc-runtime-')` and a cache-busted
dynamic `import()` with a query-string suffix), and disk-presence
check via `existsSync` on the override path after import. Clean
up the temp dir in the test's `after` hook. Use the existing
`discovery.test.mjs` env-manipulation style for consistency.

# Risks

- **Dynamic-import cache collisions in tests.** ESM modules are
  cached by resolved URL. A naive second `import('./cdp-core.mjs')`
  in the same test process would return the first-load
  `RUNTIME_DIR`. Mitigation: suffix the import specifier with a
  unique query string (e.g. `?t=${Date.now()}`) to force a fresh
  module evaluation. This is a standard pattern and is already
  compatible with the repo's Node 22+ target.
- **Operator sets a path they cannot write.** `mkdirSync` with
  `recursive: true` will throw `EACCES` or `EPERM`. The existing
  code swallows this via `try {} catch {}` (line 55). That is
  consistent with current behavior but means the failure surfaces
  later and less informatively. Accept the existing error
  posture; do not expand scope to rework it here.
- **Windows named-pipe path rules still apply.** `sockPath()` on
  Windows returns `\\\\.\\pipe\\browser-core-<targetId>` and does
  not touch `RUNTIME_DIR` at all. The override therefore
  correctly does not change Windows IPC addressability, only the
  directory used for the pages cache, render tmpdirs, and
  screenshot fallbacks. Document this nuance in the SKILL.md
  change note if concise; otherwise leave it implicit — the
  existing doc already explains the Windows pipe behavior.
- **Symlink surprises.** If the operator points the override at
  a symlink, `resolve()` does not canonicalize. That is fine and
  matches Node's convention elsewhere in the codebase; the
  operator chose the symlink deliberately.
- **Env-var drift between parent CLI and per-tab daemon.** The
  per-tab daemon is spawned by `cdp-core.mjs` itself using
  `spawn()` (see lines around 1152 and 1351). Node's default
  `spawn()` inherits the parent environment, so the daemon reads
  the same `BROWSER_CORE_RUNTIME_DIR` the parent saw. No
  explicit env plumbing is needed. Verification is worth a test
  assertion — the daemon's socket must land under the override
  root, not under the default.

# Simpler Alternative

Do nothing and document the pattern of editing line 54 before
vendoring. I reject this. The whole point of the issue is that
editing source breaks clean re-vendoring. A one-line env-aware
resolver is simpler than a "patch this line after copying"
convention, has a smaller total cognitive footprint, and is
consistent with every other knob in the capability.

A second alternative worth naming: accept the override only as
an absolute path and throw on anything relative. I reject this
too. `resolve()` on a relative path is deterministic and cheap.
Throwing would add a new error class or branch for no real
operator win; the only failure mode it prevents is the operator
misunderstanding where their runtime state went, which a
one-sentence doc note also prevents.

# Checklist

## Workstream 1 — Source change (cdp-core.mjs)

- [ ] Open `.claude/browser-core/scripts/cdp-core.mjs`.
- [ ] Replace line 54 with the `envRuntimeDir` pattern above.
      Keep the `export const RUNTIME_DIR` shape exactly so
      `render.mjs:28` keeps working.
- [ ] Leave line 55 (`mkdirSync`) unchanged. Confirm by reading
      it that the `try {} catch {}` still wraps the call.
- [ ] Leave lines 56 (`PAGES_CACHE`), 59-63 (`sockPath`), and
      542 (screenshot fallback) unchanged. They inherit.
- [ ] Run `grep -n "RUNTIME_DIR" .claude/browser-core/scripts/`
      and confirm there are no stale hardcoded copies elsewhere.

## Workstream 2 — Documentation (SKILL.md)

- [ ] Open `.claude/browser-core/SKILL.md`.
- [ ] In the `Environment knobs` list (currently lines 94-100),
      insert one new bullet above `CHROME_PATH`:
      `BROWSER_CORE_RUNTIME_DIR — override for the runtime-state
      directory (default ~/.tamdoma/browser-core/runtime/)`.
- [ ] In the `Operator state` paragraph (line 92), append one
      short sentence:
      "Operators vendoring the runtime scripts into non-Tamdoma
      projects can redirect this root with
      `BROWSER_CORE_RUNTIME_DIR`."
- [ ] Do not reflow or reformat unrelated sections.

## Workstream 3 — Test (tests/unit/runtime-dir.test.mjs)

- [ ] Create `.claude/browser-core/tests/unit/runtime-dir.test.mjs`.
- [ ] Import `test` and `assert` from `node:test` and
      `node:assert/strict`.
- [ ] Import `mkdtempSync`, `rmSync`, `existsSync` from
      `node:fs`, `tmpdir` from `node:os`, and `resolve` from
      `node:path`.
- [ ] Helper: `async function loadCore(cacheKey) {
      return import('../../scripts/cdp-core.mjs?t=' + cacheKey);
      }`.
- [ ] Test case A — default unset: call `loadCore('a')` with
      `BROWSER_CORE_RUNTIME_DIR` deleted, assert the imported
      `RUNTIME_DIR` ends with `.tamdoma/browser-core/runtime`.
- [ ] Test case B — override set: create a tmp dir, set
      `process.env.BROWSER_CORE_RUNTIME_DIR` to it, call
      `loadCore('b')`, assert `RUNTIME_DIR` equals the tmp dir
      (via `resolve()` equality) and that `sockPath('abcd1234')`
      is rooted at the override on POSIX (on Windows, assert
      `PAGES_CACHE` resolves under the override instead, since
      `sockPath` uses named pipes there).
- [ ] Test case C — disk presence: after case B import, assert
      `existsSync(override)` is true (the import-time `mkdirSync`
      created it).
- [ ] Test case D — empty string is treated as unset: set
      `process.env.BROWSER_CORE_RUNTIME_DIR = ''`, call
      `loadCore('d')`, assert fallback to default path.
- [ ] Cleanup: `rmSync(override, { recursive: true, force: true })`
      in an `after` / finally block per case.

## Workstream 4 — Regression and preservation

- [ ] Run `bun run hooks:typecheck` if applicable to this area.
- [ ] Run the existing unit test suite under
      `.claude/browser-core/tests/unit/` and confirm all pass.
- [ ] Spot-verify `list_tabs` / `navigate` / `stop` locally with
      the env unset and confirm state still lands at
      `~/.tamdoma/browser-core/runtime/`.
- [ ] Spot-verify `render_html` with the env set to a tmp dir and
      confirm the `render-<pid>-<ts>-*` tmpdir created by
      `render.mjs:220` is rooted under the override.
- [ ] Confirm no canonical op signature, return shape, error
      class, or CLI flag changed.

## Workstream 5 — Scope discipline

- [ ] No new env vars beyond `BROWSER_CORE_RUNTIME_DIR`.
- [ ] No changes to `install.mjs`, `uninstall.mjs`, or
      `verify-install.mjs`.
- [ ] No changes to canonical op signatures or the adapter
      dispatch in `browser-core.mjs`.
- [ ] No changes to default runtime-state directory.

## Rebuttal Addendum

Pending rebuttal addendum. To be written once Codex's
independent planning position exists.

## Addendum Log

- Initial independent planning position written 2026-04-20 from
  the seed report (`issues/P-draft-browser-core-runtime-dir-coupling.md`),
  `planning/plan.md`, and live evidence in
  `.claude/browser-core/scripts/cdp-core.mjs`,
  `.claude/browser-core/scripts/render.mjs`, and
  `.claude/browser-core/SKILL.md`. Codex's
  `planning/codex.md` was not read.
