# Seeded Framework Issue

## User Intent Snapshot

- Requested change: Make `browser-core`'s runtime-state directory
  configurable via an environment variable so non-Tamdoma projects
  can vendor the scripts into their own codebase without editing
  source and without runtime-state collisions with a real Tamdoma
  install on the same machine.
- Outcome sought: `browser-core`'s runtime scripts become cleanly
  embeddable in any Node project. Tamdoma framework consumers see
  no behavior change.
- Why this matters: The `browser-core` runtime scripts
  (`cdp-core.mjs`, `render.mjs`, `browser-core.mjs`) import only
  Node built-ins and optionally Playwright. They have no framework
  package imports. That implicitly invites external reuse. One
  hardcoded path silently breaks that affordance.

## Observed Symptom

- `.claude/browser-core/scripts/cdp-core.mjs` declares the runtime
  directory as a module-level constant resolved to
  `~/.tamdoma/browser-core/runtime/` at import time.
- Downstream derivations in the same file (per-target daemon socket
  paths and the pages-cache path) inherit that constant.
- Consequences for a non-Tamdoma consumer who vendors the scripts:
  - Runtime state is written under a `.tamdoma`-branded path that
    has no connection to the consumer's project.
  - On a machine that also has a real Tamdoma install, the vendored
    copy and the installed copy share daemon sockets and pages
    cache, which can cause collisions or confusion.
  - Redirecting the path requires editing source, which breaks
    clean re-vendoring and any upstream update cadence the
    consumer might attempt.

## Expected Behavior

- An environment variable (naming candidate: `BROWSER_CORE_RUNTIME_DIR`)
  overrides the runtime-state directory.
- When the env var is unset, the default
  (`~/.tamdoma/browser-core/runtime/`) is used, preserving current
  Tamdoma-consumer behavior exactly.
- The override propagates to every runtime artifact the scripts
  write: per-target daemon sockets, the pages cache, and any future
  per-instance state rooted at the runtime dir.
- The override is documented alongside `browser-core`'s other
  operator-configurable env vars.

## Violated Framework Intent

- `browser-core`'s SKILL.md positions the skill as a shared,
  framework-facing capability with a stable contract. The runtime
  scripts are authored as self-contained Node modules, with no
  framework package imports, which signals that the capability is
  intended to be reusable beyond its installer's two target
  directories.
- `browser-core` already establishes a convention that operator-
  visible configuration flows through environment variables:
  `BROWSER_CORE_PROFILE_DIR`, `BROWSER_CORE_QUIET`, `CDP_PORT_FILE`,
  `CDP_HOST`. The runtime-state directory is the only operator-
  visible path that does not respect an override. That is a gap in
  an otherwise-consistent env-var contract.
- The installer exists to serve framework consumers (Claude Code
  and Codex). Operators who bypass the installer — intentionally or
  because they are outside the framework entirely — should still be
  first-class citizens at the script level.

## Why This Is Framework-Owned

- The defect is entirely inside
  `.claude/browser-core/scripts/cdp-core.mjs` (one constant
  declaration plus its downstream derivations).
- No consumer-app internals, file paths, or build configuration are
  required to diagnose or fix the issue.
- The fix is a small, well-scoped change: promote the constant to
  an env-aware resolver, and document the new override in
  `SKILL.md`.

## Broken Systemic Contract

`browser-core` offers an implicit contract: "every operator-visible
state path the scripts touch can be overridden without editing
source." The scripts partially honor that contract (CDP port file,
CDP host, profile dir, quiet flag) but leave the runtime state
directory hardcoded. The contract is the consistency; the breakage
is the single hardcoded path.

## Scope Of The Framework Problem

In scope:

- Make the runtime-state directory in
  `.claude/browser-core/scripts/cdp-core.mjs` respect a new env-var
  override (naming candidate: `BROWSER_CORE_RUNTIME_DIR`).
- Confirm that per-target daemon socket paths and the pages-cache
  path continue to derive from that single source so the override
  propagates automatically.
- Document the new env var in `.claude/browser-core/SKILL.md`
  under the existing Environment knobs section.
- Add minimal coverage that a set `BROWSER_CORE_RUNTIME_DIR`
  redirects runtime artifacts to the specified location.

Out of scope:

- Publishing `browser-core` as an npm package. That is a separate,
  larger commitment — semver, public API contract, release workflow
  — and should be weighed in its own issue when concrete outside-
  consumer demand materializes rather than speculatively.
- Changing the default path. It stays `~/.tamdoma/browser-core/runtime/`.
  Only the override is added.
- Changing the installer's target directories (`~/.claude/skills/`
  and `~/.codex/skills/`). Non-framework consumers bypass the
  installer entirely; that is not in scope here.
- Reopening `browser-core`'s three-module structure, the canonical
  op names, or the connector contract.
- Any cross-capability work (e.g. generalizing the env-var
  vocabulary beyond `browser-core`).

## Recommended Direction

- Introduce `BROWSER_CORE_RUNTIME_DIR` as the env-var override for
  the runtime-state directory. Resolve to `process.env.BROWSER_CORE_RUNTIME_DIR`
  when set; fall back to `resolve(homedir(), '.tamdoma', 'browser-core', 'runtime')`
  otherwise.
- Apply the change at the single source (`RUNTIME_DIR` declaration)
  so all downstream derivations inherit without further edits.
- Update `SKILL.md`'s Environment knobs section to list the new
  variable alongside the existing four.
- Leave the default branded path intact so existing Tamdoma
  consumers see no behavior change whatsoever.
- Treat npm packaging as a deferred, separately-scoped
  consideration. Open a dedicated issue for it only when a second
  or third real external consumer appears and justifies the
  ongoing maintenance cost.

## Acceptance Criteria

- When `BROWSER_CORE_RUNTIME_DIR` is set to a directory, all
  runtime artifacts (per-target daemon sockets, pages cache, any
  other state rooted at the runtime dir) are created under that
  directory.
- When `BROWSER_CORE_RUNTIME_DIR` is unset, behavior is identical
  to today's behavior: runtime state lives under
  `~/.tamdoma/browser-core/runtime/`.
- No existing consumer of the `browser-core` runtime scripts
  breaks. Canonical op signatures, return shapes, error classes,
  and CLI behavior are unchanged.
- `SKILL.md` documents `BROWSER_CORE_RUNTIME_DIR` in the existing
  Environment knobs list.
- A minimal test exercises the override and confirms runtime
  artifacts land at the overridden path.

## Constraints And Exclusions

- Do not change the default runtime-state directory. The default
  stays `~/.tamdoma/browser-core/runtime/`.
- Do not alter `browser-core`'s installer target paths.
- Do not remove or rename existing env vars
  (`BROWSER_CORE_PROFILE_DIR`, `BROWSER_CORE_QUIET`,
  `CDP_PORT_FILE`, `CDP_HOST`).
- Do not touch the CDP control path's discovery logic for the
  operator's live Chrome (`DevToolsActivePort` file search order)
  or the active issue-06 render-engine rewrite; this is orthogonal.
- Do not bundle an npm-publish workstream into this issue. That is
  a separate decision.
- Do not expand the env-var surface beyond the runtime dir.
  Specifically, do not introduce `BROWSER_CORE_HOME` or any
  multi-path umbrella variable as part of this change.

## Sanitized Evidence Summary

`browser-core`'s runtime-state directory is a module-level constant
resolved at import time, not an env-var-aware resolver. This is the
sole remaining framework-branding coupling inside the runtime
scripts; all other framework-specific concerns (installer target
paths, `SKILL.md` skill-metadata frontmatter, the dev-home /
shipped-payload split) live outside the runtime code and are
already bypassable for operators who vendor the scripts directly.
The existing env-var conventions within `browser-core` make the fix
shape obvious — add one override, document it alongside the others,
leave defaults alone.
