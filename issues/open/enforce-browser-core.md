# Seed — enforce-browser-core

## User Intent Snapshot

- **Requested change**: Make browser-core the framework's only browser mechanism: purge every remaining reference to the legacy `dev-browser` Playwright relay skill, then enforce — statically and at runtime — that all framework-driven browser work routes through browser-core.
- **Outcome sought**: A repo where no artifact teaches or resolves to the legacy mechanism, and where an agent that tries to browse outside browser-core (bash-launching an engine, invoking a legacy browser skill, registering a browser MCP) is deterministically stopped.
- **Why this matters now**: `dev-browser` resolves only through a machine-local symlink (`~/.claude/skills/dev-browser` → `~/.agents/skills/dev-browser/`) and does not exist under `~/.codex/skills/`, so Codex-side runs of `skill: dev-browser` declarations point at a missing skill. Enforcement today is static/test-time only with scan-scope blind spots; nothing blocks a live violation.
- **Constraints and exclusions**: All dev-browser capabilities are covered by browser-core ops — no capability port. Machine-local cleanup (symlink + `~/.agents/skills/dev-browser/`) is operator rollout, not repo work. Enforcement must not spam the codebase: extend the existing scanner and add one runtime rule; no per-file annotations.

## Observed Gap

1. **Stale legacy references.** Five files still declare `skill: dev-browser` in browser-pack phase snippets (`.claude/browser-packs/local-business-competitor-search/pack.md:42`, `.claude/docs/browser-packs.md:45`, `.claude/docs/browser-pack-authoring.md:523+558`, `.claude/hooks/tests/test-blueprint-pack-refs.ts:136+165+226`, `.claude/hooks/tests/test-browser-packs-phase-field.ts:91+128+169` plus the literal assertion at line 148). Two relay-era prose remnants: `.claude/scripts/preview-server.ts:34` (comment citing dev-browser's `relay.ts:1345`) and `.claude/skills/design-create-components/subroutines/validation/visual-validation.md:66` ("relay rootDir limitation").
2. **Enforcement blind spots.** `scanDefaultBrowserPolicy` (`.claude/hooks/infrastructure/default-browser-policy.ts`) scans skill markdown (SKILL.md + subroutines), hook TS, workflow files, skill scripts, and `pack.yaml` — but not blueprints (`.claude/workspaces/*/blueprints/`), workspace scripts (`.claude/workspaces/**/scripts/`), `.claude/scripts/`, or `pack.md` prose; `.claude/docs/` is fully allowlisted. No PreToolUse enforcement rule covers browser work at all (`.claude/hooks/infrastructure/enforcement/rules/` has no browser rule), so a live agent can bash-launch Playwright, invoke a legacy browser skill, or register a browser MCP without being stopped.

## Expected Behavior

- `rg -i 'dev-browser'` over `.claude/` returns nothing; the pack, docs, fixtures, and prose all teach the browser-core-era pattern (connector-first per `.claude/docs/browser-default.md`).
- The static scanner covers the added surfaces and the repo-tree zero-violations test still passes.
- A runtime enforcement rule denies, with a typed halt naming the canonical replacement, any framework-context Bash browser-engine launch, non-browser-core browser skill invocation, or browser-shaped MCP registration — subject to the carve-out registry.

## Constraints And Operator-Locked Decisions

1. **Layer**: both static scanner extension and one runtime PreToolUse enforcement rule.
2. **Scanner scope**: add blueprints, `.claude/workspaces/**/scripts/`, `.claude/scripts/`, and `pack.md`; keep `.claude/docs/` allowlisted only for negation-context/teaching prose.
3. **No legacy blocklist maintenance**: delete everything old and keep everything on the new pattern; enforcement relies on engine-level and mechanism-level patterns, not a curated legacy-name list.
4. **Issue shape**: series of two — purge first, enforcement second.
5. **Runtime rule surfaces**: Bash commands, Skill invocations, MCP registrations. Not file writes (static scanner owns committed files).
6. **Boundary**: framework-driven work only, per `browser-default.md` carve-outs; user-level tools (chrome-cdp, claude-in-chrome) stay usable for non-framework session work the operator requests directly.
7. **Proof bar**: red-team fixtures (known violations must be caught by scanner and runtime rule unit tests) plus the repo-tree zero-violations test, all running inside `hooks:verify`.
8. **Playwright**: allowed only where needed — `.claude/browser-core/` internals, `dev-build-astro`'s product E2E test tooling (config template, testing-setup library, generated site test suites), and any future integration that declares an engine need. Agent-driven Playwright browsing is blocked (hard block with carve-out registry).

## Recommended Direction

Two sequential leaves. Leaf one purges every legacy reference and rewords the two relay-era remnants, choosing replacement `skill:` values consistent with the blueprint `skill:` convention and browser-default tiering. Leaf two extends `default-browser-policy.ts` scan scope, adds one enforcement rule under `.claude/hooks/infrastructure/enforcement/rules/`, wires red-team fixtures and tests, and encodes the carve-out registry — reusing the existing enforcement engine (`engine.ts`/`normalize.ts`) and scanner architecture rather than introducing any parallel mechanism.

## Series-Wide Acceptance Criteria

- Zero dev-browser/relay-era references under `.claude/` (teaching negation-prose in the connector doc and policy hook stays).
- Scanner covers the added surfaces; repo-tree zero-violations test passes.
- Runtime rule blocks red-team fixture violations on all three surfaces and permits carve-out consumers.
- `bun run hooks:verify` passes end to end.
- Operator rollout note recorded: remove `~/.claude/skills/dev-browser` symlink and `~/.agents/skills/dev-browser/` after merge.

### Issue Series Breakdown

```yaml
series_slug: enforce-browser-core
phases:
  - phase_folder: 01-purge-legacy
    parallelization_claim:
      files_disjoint: Leaf 01 touches only the pack doc, two framework docs, two hook test fixture files, one script comment, and one subroutine doc — none of which leaf 02 edits.
      runtime_independent: Reference purging changes no runtime behavior; nothing in leaf 02 executes against these files at runtime.
      acceptance_independent: Leaf 01 is accepted by a zero-hit dev-browser search plus passing existing hook tests, independent of any enforcement work.
    dependency_barrier: Leaf 02's repo-tree zero-violations test over extended scan scope requires leaf 01's purge to have landed.
    is_integration_phase: false
    leaves:
      - leaf_slug: purge-dev-browser
        leaf_file: 01s-purge-dev-browser.md
        execution_mode: sequential
        summary: Purge every remaining dev-browser and relay-era reference so the framework teaches only the browser-core mechanism.
        scope: The five files declaring `skill: dev-browser` (pack.md, two docs, two hook test files) plus the two relay-era prose remnants.
        observed_symptom: Five files still declare `skill: dev-browser`, which resolves only through a machine-local legacy symlink and is absent on the Codex side.
        expected_behavior: A repo-wide dev-browser search returns nothing; every example and fixture uses a replacement consistent with blueprint skill conventions and browser-default tiering.
        recommended_direction: Replace the phase-declaration values per a settled convention decision, update the lockstep fixture assertion, and reword the two relay-era remnants without losing the constraints they documented.
        acceptance_criteria: Zero dev-browser hits under .claude/, both touched hook test files pass, and hooks typecheck passes.
        constraints_and_exclusions: No schema changes, no capability port, no enforcement work, no machine-local deletion; docs teaching-prose negation contexts stay.
  - phase_folder: 02-enforce-policy
    parallelization_claim:
      files_disjoint: Leaf 02 touches only default-browser-policy.ts, a new enforcement rule file, enforcement wiring, fixtures, and tests — none of which leaf 01 edits.
      runtime_independent: The enforcement layer runs independently of leaf 01's doc/fixture edits.
      acceptance_independent: Leaf 02 is accepted by its own red-team fixture tests and rule unit tests; only the repo-tree zero-violations sweep depends on leaf 01 via the declared barrier.
    is_integration_phase: false
    leaves:
      - leaf_slug: enforce-policy
        leaf_file: 02s-enforce-policy.md
        execution_mode: sequential
        summary: Extend static scanning to the uncovered surfaces and add one runtime PreToolUse rule so framework browser work outside browser-core is deterministically blocked.
        scope: default-browser-policy.ts scan scope and patterns, one new rule under .claude/hooks/infrastructure/enforcement/rules/, red-team fixtures, and hooks:verify wiring.
        observed_symptom: Blueprints, workspace scripts, .claude/scripts/, and pack.md are unscanned, and no PreToolUse rule blocks live browser-engine launches, legacy browser skill invocations, or browser MCP registrations.
        expected_behavior: Scanner covers the added surfaces with the repo-tree zero-violations test green, and the runtime rule hard-blocks violations on Bash, Skill, and MCP surfaces while permitting carve-out consumers.
        recommended_direction: Reuse the existing scanner architecture and enforcement engine; encode a small explicit carve-out registry (browser-core internals, dev-build-astro product E2E tooling, manifest-declared integration needs) instead of per-file annotations.
        acceptance_criteria: Red-team fixture violations are caught on all three runtime surfaces and by the extended scanner, carve-out consumers pass, and bun run hooks:verify passes end to end.
        constraints_and_exclusions: Framework-work boundary only per browser-default.md; no file-write inspection; no legacy-name blocklist maintenance; Playwright allowed only for the carve-out consumers.
```
