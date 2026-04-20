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

Codex's independent position is directionally identical to mine.
We both land on: one new env var
(`BROWSER_CORE_RUNTIME_DIR`), import-time resolution in
`cdp-core.mjs`, trim-empty-to-default normalization,
`resolve(trimmed)` for non-empty values, default path preserved
byte-for-byte, `export const RUNTIME_DIR` shape preserved,
`mkdirSync` left alone, one SKILL.md doc note, one cache-busted
dynamic-import unit test, and no packaging / installer / umbrella
expansion. The no-lazy-resolver rationale is the same on both
sides — the split-brain risk between the CLI parent and its
spawned per-tab daemon.

The real forks are about precision, not direction. Codex is
sharper than I was on three points, and I concede all three:

1. **Windows acceptance-language narrowing.** My position flagged
   the Windows named-pipe nuance but left it as "document if
   concise; otherwise implicit." Codex is right to push harder.
   `planning/plan.md`'s acceptance criteria currently read "all
   runtime artifacts ... per-target daemon sockets / named pipes
   ... are created under that directory." That is literally false
   on Windows, where `sockPath()` returns
   `\\\\.\\pipe\\browser-core-${targetId}` and never touches
   `RUNTIME_DIR`. If that wording survives into implementation,
   either the acceptance criteria become untestable on Windows or
   an implementer quietly expands scope into a pipe-prefix
   redesign. The synthesis pass should narrow the acceptance
   language to something like: "POSIX daemon sockets derive from
   `RUNTIME_DIR`; Windows named pipes remain in the
   `\\\\.\\pipe\\...` namespace unchanged and are explicitly out
   of scope." I accept that edit.

2. **Test assertion that `render.mjs` inherits by import.** My
   test plan asserts the override propagates to `RUNTIME_DIR`,
   `sockPath()` / `PAGES_CACHE`, and disk presence, but it does
   not explicitly prove that `render.mjs`'s `RUNTIME_DIR`
   identifier is the same resolved value as `cdp-core.mjs`'s.
   That is a one-line assertion and it protects against a future
   refactor that accidentally redeclares the value in
   `render.mjs`. Concede — add a test case that imports
   `render.mjs` with the same cache-busting suffix and asserts
   its `RUNTIME_DIR` equals `cdp-core.mjs`'s. Keep the rest of
   the test plan intact.

3. **Mid-process env-change semantics and test-env restoration.**
   My risks section covered the dynamic-import cache-collision
   case but did not surface two adjacent risks Codex named:
   (a) operators must set `BROWSER_CORE_RUNTIME_DIR` before the
   first import of `cdp-core.mjs` or `render.mjs`, because the
   value is frozen at import time; (b) the test must capture and
   restore the original env value (and the original
   `BROWSER_CORE_RUNTIME_DIR` key absence vs empty state) between
   cases, or one leaked value will contaminate later cases.
   Concede both. The implementation brief should carry:
   - one sentence in SKILL.md that the override is read at first
     import, not re-read mid-process
   - a test-hygiene note: save `process.env.BROWSER_CORE_RUNTIME_DIR`
     on entry, delete the key, run cases, restore (or delete) on
     exit — explicit save/restore rather than ad-hoc mutation.

I hold the line on three smaller points where I'm more
expansive than Codex and the extra specificity is worth keeping:

- **Test case D (empty-string fallback) stays.** Codex's
  checklist lists the trim-empty-to-default rule as a
  normalization requirement but does not pin it to an explicit
  test case. I want the empty-string case as a concrete
  assertion, not an implicit correctness claim. It's the single
  cheapest regression guard against a future refactor that
  accidentally collapses `""` to `cwd` via a raw `resolve()`.
- **Pseudocode-level specificity in `Recommended Direction`.**
  Codex describes the resolver in prose; I gave a three-line
  pattern. For a one-line fix, the pattern is the contract —
  keeping it explicit in the brief avoids a synthesis loop where
  the two sides agree in spirit but disagree on trim-order or
  truthiness edge cases.
- **Relative-path acceptance plus `resolve()`**. Codex's
  "Simpler Alternative" names an absolute-only variant and
  rejects it; I agree. Keep relative-path support in scope with
  the explicit documentation that relative paths anchor to the
  current working directory.

Net effect on the synthesis: merge Codex's three precision fixes
into `plan.md` (narrow Windows language in acceptance criteria,
add the `render.mjs`-inheritance test assertion, add the env-
restoration hygiene and first-import-timing notes), and keep my
pseudocode-level resolver spec and the explicit empty-string
test case. No real unresolved fork remains.

### Round 2 — Rebuttal of Codex's Rebuttal

Written at the user's explicit request for a second debate
round. Codex's `## Rebuttal Addendum` (`planning/codex.md`
lines 126-171) lands four corrections on my independent
position. I concede three fully, concede one partially, and
flag one structural consequence of the concessions. Each claim
was re-verified against live repo state before responding.

1. **`PAGES_CACHE` as a Windows test surface — concede fully.**
   My Test Case B in Workstream 3 asked, on Windows, for an
   assertion that `PAGES_CACHE` resolves under the override
   "since `sockPath` uses named pipes there." Codex is right
   that this is structurally impossible without scope creep.
   `cdp-core.mjs:56` declares
   `const PAGES_CACHE = resolve(RUNTIME_DIR, 'pages.json')`
   without `export` — it is not an importable symbol. Asserting
   on it would force a new export that exists only for the test
   and widens the module surface for zero runtime value. Drop
   the `PAGES_CACHE` branch from Test Case B. Windows asserts
   only that the imported `RUNTIME_DIR` equals the override and
   the override directory exists after import; POSIX retains
   the additional `sockPath('abcd1234')` assertion. The test
   gets tighter, not looser.

2. **Verification tooling — concede fully.** Workstream 4 item
   "Run `bun run hooks:typecheck` if applicable to this area"
   is wrong in scope. `hooks:typecheck` targets `.claude/hooks/`
   TypeScript and does not validate this capability. I verified
   against `.claude/browser-core/package.json`: the correct
   local commands are `npm test` (which runs
   `node --test --test-concurrency=1`) and `npm run typecheck`
   (which runs `tsc --noEmit -p jsconfig.json`). Replace the
   `bun run hooks:typecheck` item with those two, executed from
   inside `.claude/browser-core/`. Leaving the repo-root hook
   command in would noise up the execution brief and mislead an
   implementer about what "green" means for this change.

3. **Live-browser spot-checks — concede partially.** Workstream
   4 listed `list_tabs` / `navigate` / `stop` / `render_html`
   spot-verifications. Codex argues these pull Chrome
   availability and external runtime state into a planning
   contract that should be deterministic. Accept the scope
   objection. Drop these from the required checklist. They
   belong, at most, as optional operator-sanity suggestions in
   the implementation brief — not as acceptance gates. The
   `render.mjs`-inheritance unit assertion (conceded in round
   1) already covers the render-side propagation path without
   needing a live browser. The formal regression floor becomes:
   deterministic unit test plus the existing
   `.claude/browser-core/tests/unit/` suite passing plus
   `npm run typecheck` passing. Anything requiring Chrome is
   additive.

4. **"Existing docs already cover Windows pipe behavior" —
   concede fully, own the error.** My round-1 rebuttal wrote
   "Document this nuance in the SKILL.md change note if
   concise; otherwise leave it implicit — the existing doc
   already explains the Windows pipe behavior." Codex is right
   that the premise was factually wrong. `SKILL.md:92`
   currently says "Per-tab daemon sockets and the `pages.json`
   cache live in `runtime/`" with no Windows carveout anywhere
   in the Operator state paragraph. Operators reading that line
   on Windows would be actively misled. The SKILL.md change in
   Workstream 2 must therefore add one short Windows-carveout
   sentence (e.g. "On Windows, per-tab daemon IPC uses named
   pipes in `\\\\.\\pipe\\browser-core-<targetId>` and is not
   runtime-dir-rooted.") rather than relying on existing prose.
   I withdraw the "if concise; otherwise implicit" hedge
   unconditionally.

**Structural consequence — Windows coverage is lighter than
POSIX, and that is correct.** Accepting concession #1 means
Windows only asserts `RUNTIME_DIR` equality plus directory
existence; no Windows-only derived artifact is directly
asserted. That looks asymmetric but is the right minimum. On
Windows the runtime-dir-rooted artifacts are `PAGES_CACHE`
(unexported), render tmpdirs via `render.mjs:220` (live-render
path), and screenshot fallbacks at `cdp-core.mjs:542` (live
browser). Forcing additional Windows observations would
require either exporting internals or exercising live code
paths — both expansions the issue explicitly excludes.
Synthesis should make the asymmetry explicit in `plan.md`
rather than paper over it, but it should not try to equalize
coverage by widening surface.

**Net effect on synthesis after round 2.** Round 1 already
moved `plan.md` toward narrower Windows acceptance language, a
`render.mjs`-inheritance test assertion, and env-restoration
plus first-import-timing notes. Round 2 tightens four
implementation-brief items:

- Test Case B's Windows branch drops the `PAGES_CACHE`
  assertion; Windows keeps only the `RUNTIME_DIR`-equality and
  directory-existence checks.
- Workstream 4's typecheck step swaps `bun run hooks:typecheck`
  for `.claude/browser-core/`-local `npm test` and
  `npm run typecheck`.
- Live-browser spot-checks move from required to optional
  (implementation-brief notes only).
- Workstream 2's SKILL.md change adds one explicit
  Windows-carveout sentence rather than relying on existing
  prose.

No new fork. Both consultants converge on identical direction
with cleaner scope. Synthesis is ready whenever the user
approves the plan-brief rewrite.

## Addendum Log

- Initial independent planning position written 2026-04-20 from
  the seed report (`issues/P-draft-browser-core-runtime-dir-coupling.md`),
  `planning/plan.md`, and live evidence in
  `.claude/browser-core/scripts/cdp-core.mjs`,
  `.claude/browser-core/scripts/render.mjs`, and
  `.claude/browser-core/SKILL.md`. Codex's
  `planning/codex.md` was not read.
- Rebuttal addendum written 2026-04-20 against Codex's
  independent planning position in `planning/codex.md`
  (lines 1-124). Codex's `## Rebuttal Addendum` was not read.
  Conceded three precision points (Windows acceptance-language
  narrowing, `render.mjs`-inheritance test assertion, env-
  restoration + first-import-timing risks); held three smaller
  expansions (explicit empty-string test case, pseudocode-level
  resolver spec, relative-path support via `resolve()`).
- Round-2 rebuttal addendum written 2026-04-20 against Codex's
  `## Rebuttal Addendum` in `planning/codex.md` (lines
  126-171), at the user's explicit request for a second debate
  round beyond the standard single-round contract. Re-verified
  each Codex claim against live repo (`cdp-core.mjs:56` for
  `PAGES_CACHE` non-export, `.claude/browser-core/package.json`
  for `npm test` / `npm run typecheck` scripts, `SKILL.md:92`
  for Windows-pipe doc gap). Conceded fully on `PAGES_CACHE`
  test-surface, `bun run hooks:typecheck` scope error, and the
  false "docs already cover Windows pipes" premise; conceded
  partially on live-browser spot-checks (move from required to
  optional). Flagged the structural consequence that Windows
  unit-test coverage is correctly lighter than POSIX and should
  be surfaced explicitly in synthesis. No new fork; synthesis
  ready.
