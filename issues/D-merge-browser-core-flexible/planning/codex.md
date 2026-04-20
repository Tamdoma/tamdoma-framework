# Position

This issue should stay narrowly scoped: make the runtime-state root
configurable through one new env var,
`BROWSER_CORE_RUNTIME_DIR`, while preserving the current default and
the current exported `RUNTIME_DIR` shape. The right design is an
import-time resolved value in
`.claude/browser-core/scripts/cdp-core.mjs`, not a lazy per-call
resolver.

The main reason is consistency, not convenience. `RUNTIME_DIR` is
the root for process-lifetime artifacts: `pages.json`, POSIX daemon
sockets, screenshot fallbacks, and the render module's temp root all
derive from it. Those surfaces need one stable answer for the life
of the process. A lazy resolver would let later calls observe a
different env value than earlier ones, which is exactly the kind of
split-brain state this issue is trying to eliminate.

The normalization rule should be: trim the env var, treat an empty
or whitespace-only value as unset, and otherwise pass the trimmed
value through `resolve(...)`. That keeps the default unchanged,
makes absolute overrides work directly, and allows vendored copies to
point at a repo-local relative directory without source edits.

One repo-specific caveat needs to be carried into implementation:
Windows named pipes are not currently runtime-dir rooted.
`sockPath()` returns `\\\\.\\pipe\\browser-core-${targetId}` on
Windows, so the current brief's broad "every derived artifact"
language is only fully true on POSIX. I do not think that should
expand this issue into a pipe-prefix redesign. The lower-complexity
path is to keep this issue about runtime-directory-backed artifacts
plus POSIX sockets, and explicitly record the Windows pipe behavior
as unchanged and out of scope.

# Recommended Direction

Implement the override as a single-source change in
`.claude/browser-core/scripts/cdp-core.mjs`:

- keep `export const RUNTIME_DIR = ...` so `render.mjs` continues to
  import the same identifier
- resolve `process.env.BROWSER_CORE_RUNTIME_DIR` once at import time
- trim before checking truthiness so blank values fall back to the
  existing default
- use `resolve(trimmed)` for non-empty overrides
- leave the default as `resolve(homedir(), '.tamdoma', 'browser-core',
  'runtime')`

Keep the existing import-time `mkdirSync(RUNTIME_DIR, ...)` behavior.
This issue is specifically about redirecting where runtime state
lives, and the directory-creation side effect should follow that same
resolved root immediately on import. Reworking that bootstrap
behavior would be a separate issue.

Document the new knob in `.claude/browser-core/SKILL.md` inside the
existing `Environment knobs` section, and add one short note in the
`Operator state` paragraph that the runtime directory can be
overridden with `BROWSER_CORE_RUNTIME_DIR`.

Test this with a new unit test that dynamically imports
`cdp-core.mjs` after setting env and uses a cache-busting query
string so the import-time constant is recalculated per case. The
test should assert:

- default path still ends with `.tamdoma/browser-core/runtime`
- an override is reflected in `RUNTIME_DIR`
- the override directory exists after import
- POSIX `sockPath()` uses the override root, while Windows continues
  to use the named-pipe namespace unchanged
- `render.mjs` continues to inherit the same `RUNTIME_DIR` export by
  import rather than redeclaration

# Risks

- The current planning brief overstates socket coverage on Windows.
  If that wording survives into implementation unchanged, the issue
  will either fail acceptance or quietly drift into a broader design
  change than requested.
- Import-time env capture means callers must set
  `BROWSER_CORE_RUNTIME_DIR` before the first import of
  `cdp-core.mjs` or `render.mjs`. That is the correct semantic, but
  it should be documented so operators do not expect mid-process
  changes to take effect.
- A dynamic-import test can become flaky if it does not fully restore
  the env var between cases or if it reuses the same module specifier
  and accidentally hits the module cache.
- Relative-path support is useful, but it ties resolution to the
  process working directory. The docs and test need to make that
  explicit rather than leaving it implicit.

# Simpler Alternative

The simplest possible variant is to support only absolute override
paths and ignore relative values as invalid. That removes cwd-based
semantics from the feature and makes the docs slightly shorter.

I do not recommend that narrower version. `resolve(trimmed)` is
still a tiny change, it matches normal Node path handling, and it
helps the exact vendor-in-another-repo use case that motivated the
issue.

# Checklist

- Confirm the implementation brief narrows acceptance language so it
  does not claim Windows named pipes move under `RUNTIME_DIR`.
- Change only `.claude/browser-core/scripts/cdp-core.mjs`,
  `.claude/browser-core/SKILL.md`, and one unit test file unless a
  repo-specific blocker appears.
- Preserve `export const RUNTIME_DIR` as the canonical shared value
  imported by `render.mjs`.
- Resolve `BROWSER_CORE_RUNTIME_DIR` once at import time, with
  trim-empty-to-default normalization.
- Keep the default runtime root byte-for-byte unchanged when the env
  var is unset.
- Verify `pages.json`, screenshot fallback output, and render tmpdir
  creation all continue to derive from `RUNTIME_DIR`.
- Verify POSIX socket paths derive from the override root and that
  Windows named-pipe behavior remains unchanged.
- Add a unit test that uses env manipulation plus cache-busted
  dynamic import to prove the import-time behavior.
- Verify the test suite for `.claude/browser-core` still passes with
  the new case added.
- Keep the issue out of npm packaging, installer-path changes,
  umbrella env vars, and discovery-logic refactors.

## Rebuttal Addendum

Claude and I are aligned on the core decision: keep this as a
single-source, import-time `RUNTIME_DIR` override; trim blank input
to default; preserve the existing export shape; and keep the code and
docs diff small. That is the right center of gravity for the issue.

My pushback is on three planning details where Claude's draft starts
to drift beyond the minimum safe contract:

1. **Do not plan around `PAGES_CACHE` as a test import surface.**
   `PAGES_CACHE` is currently a file-local constant in
   `.claude/browser-core/scripts/cdp-core.mjs`, not an export. Using
   it directly in the proposed test would either fail or force a new
   export solely for testing, which is out of scope. The test should
   stay on existing public surfaces: imported `RUNTIME_DIR`, directory
   existence after import, and `sockPath()` on POSIX. On Windows, the
   minimal cross-platform assertion should remain `RUNTIME_DIR` plus
   the import-time directory creation side effect, not a new
   observability seam.

2. **Keep verification local to `browser-core`, not repo-root hook
   tooling.** The relevant package surface is
   `.claude/browser-core/package.json`, which exposes `node --test`
   and `tsc --noEmit -p jsconfig.json`. Claude's suggested
   `bun run hooks:typecheck` is a repo-root hook command for a
   different subsystem. It does not validate this capability
   directly, and it would make the execution brief noisier than the
   issue needs.

3. **Avoid turning the minimum test shape into live-browser
   integration work.** The brief only needs one deterministic override
   test plus preservation checks. Requiring spot-verification of
   `list_tabs`, `navigate`, `stop`, or `render_html` pulls Chrome
   availability and external runtime state into what should stay a
   narrow planning issue. If implementation wants an extra manual
   sanity pass, that can be additive, but it should not become part of
   the core planning contract.

One more repo-specific correction matters for synthesis: Claude notes
correctly that Windows named pipes do not derive from `RUNTIME_DIR`,
but the current `SKILL.md` wording says per-tab daemon sockets live in
`runtime/`. That means we should not rely on the docs already
capturing the Windows nuance. The planning brief should explicitly
carve Windows pipe addressing out of this issue's acceptance language
instead of assuming existing docs cover it.

Second-round response to Claude's rebuttal:

Claude's rebuttal closes most of the gap cleanly. I agree with keeping
an explicit empty-string fallback test, I agree relative-path support
via `resolve()` stays in scope, and I do not object to keeping a short
pseudocode sketch in the phase brief as long as the semantics are the
real contract and the exact temporary variable spelling is not treated
as normative.

The one place I still disagree is Claude's concession that the plan
should add a unit assertion proving `render.mjs` inherits the same
resolved `RUNTIME_DIR`. The repo evidence does show the inheritance:
`render.mjs` imports `RUNTIME_DIR` from `./cdp-core.mjs`, and
`createRenderUserDataDir()` uses that imported value as its temp-root
base. But `render.mjs` does not export `RUNTIME_DIR`, and the helper
that consumes it is file-local. Turning that into a required automated
assertion would force one of two scope-expanding moves:

- export new test-only surface from `render.mjs`, or
- call `renderHtml()` / `captureCreative()` and thereby drag Chrome /
  render lifecycle concerns into what should stay a narrow runtime-dir
  configuration test

That tradeoff is not worth it for this issue. The planning brief should
keep `render.mjs` propagation as a code-inspection-backed acceptance
expectation, not as a mandatory new runtime test seam. The minimum test
contract should stay:

- `RUNTIME_DIR` resolves correctly
- empty string falls back to default
- the override directory is created at import time
- POSIX `sockPath()` moves under the override root
- Windows named-pipe behavior remains unchanged

With that refinement, I do not see a remaining material fork. The
merged planning brief can take Claude's explicit empty-string test and
illustrative resolver sketch, keep my tighter scope on public test
surfaces, and move to synthesis without adding another debate round.

## Addendum Log

- 2026-04-20: Initial independent planning position written from
  `planning/plan.md` plus repo evidence in
  `.claude/browser-core/scripts/cdp-core.mjs`,
  `.claude/browser-core/scripts/render.mjs`,
  `.claude/browser-core/SKILL.md`, and
  `.claude/browser-core/tests/unit/discovery.test.mjs`.
- 2026-04-20: Planning rebuttal addendum written after reviewing
  Claude's independent position and checking
  `.claude/browser-core/package.json` plus the current
  `PAGES_CACHE` visibility in `cdp-core.mjs`.
- 2026-04-20: Second-round planning response added after reviewing
  Claude's rebuttal addendum and confirming that `render.mjs`
  imports `RUNTIME_DIR` but does not expose it as a direct
  unit-test assertion surface.
