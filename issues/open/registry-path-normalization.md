# Seeded Framework Issue

## User Intent Snapshot

An operator ran `/admin-factory-update` on a Windows consumer project to pull upstream framework changes. The merge, delta scan, and handoff authoring all succeeded, but every attempt to spawn the reconciliation skill through the canonical spawn lane was hard-blocked by PreToolUse enforcement with a `frontmatter-error` diagnostic, stalling the gated update at its final step until the operator's session diagnosed and patched hook infrastructure by hand.

## Observed Symptom

Every canonical spawn-lane invocation of a registered framework skill was blocked at PreToolUse with:

```
[tamdoma][BLOCK][parallel-required] [tamdoma][BLOCK][frontmatter-error] Could not read frontmatter from <skill-name>. Check for YAML syntax errors or encoding issues.
```

The named `SKILL.md` was well-formed: the registry CLI (`skill-registry.ts manifest <skill-name>`) parsed it correctly, and re-running the same hook adapter with the same stdin payload from an interactive shell passed cleanly. The block reproduced only inside the live hook process. A debug capture from that process showed the registry entry's `path` field holding an **absolute** path (`E:/…/.claude/skills/<skill-name>/SKILL.md`) instead of the repo-relative `. claude/skills/<skill-name>/SKILL.md` shape, and the enforcement engine's resolved `skillPath` pointing at the skill **directory** rather than its `SKILL.md`.

Diagnostic chain: `normalizeRegistryPath()` in `.claude/hooks/infrastructure/skill-registry.ts` relativizes scanned paths via `filePath.replace(repoRoot(), '')`. The scanned `filePath` is built with `path.join`, which on Windows emits backslash separators; `repoRoot()` returns `CLAUDE_PROJECT_DIR` verbatim, which the Claude Code host passes with **forward slashes** on Windows. The prefix never matches, `replace` is a no-op, and the registry stores an absolute path. `resolveSkillPath()` in `.claude/hooks/infrastructure/enforcement/normalize.ts` then prefixes that absolute path with `/`, re-joins it under the repo root into a nonexistent doubled path, fails its existence check, and falls back to the flat lookup `resolveInRepo('.claude', 'skills', skillName)` — which resolves to the skill **directory**. The directory passes `fs.existsSync`, `readFileSync` on it throws, and `validate-parallel-execution.ts`'s fail-closed branch reports the throw as a frontmatter/YAML problem.

The symptom is environment-conditional: interactive shells that export `CLAUDE_PROJECT_DIR` with backslashes mask the bug, which makes it look intermittent and steers diagnosis toward YAML/encoding dead ends.

## Expected Behavior

The catalog-only registry stores repo-relative `SKILL.md` paths regardless of which separator style the host environment uses for the project-directory variable. `resolveSkillPath` resolves a registered skill to its `SKILL.md` file, and the enforcement engine reads frontmatter from that file. Canonical spawns proceed to the real gate sequence (handoff validation, parallel policy, spawn confirmation). Path comparison anywhere in hook infrastructure is separator-insensitive: two spellings of the same on-disk location compare equal.

## Violated Framework Intent

- **Catalog-only registry contract** (`.claude/docs/architecture.md`, "Discovery uses direct invocation and a catalog-only registry (`skill-registry.ts`). The registry scans the `/.claude/skills/` filesystem, reads `SKILL.md` YAML frontmatter, and exposes skill contracts."): the registry exposed a contract-violating absolute path, so downstream consumers could not locate the frontmatter the registry itself had already read.
- **Canonical spawn lane** (`.claude/docs/framework-overview.md`, PreToolUse validates the handoff, preserves user authority, and injects required libraries before the forked worker runs): the enforcement lane is the *only* permitted execution path for registered skills — inline execution is explicitly forbidden — so a false-positive block in this lane is a total outage of framework skill execution, not a degraded mode.

## Why This Is Framework-Owned

The defect lives entirely in framework-owned hook infrastructure (`skill-registry.ts`, `enforcement/normalize.ts`) and is triggered by the host environment, not by consumer content. No consumer file, state, or configuration participates: a fresh consumer checkout on Windows with a forward-slash `CLAUDE_PROJECT_DIR` (the shape the Claude Code host actually passes to hooks) reproduces the block against every registered skill. The framework can fix, test, and regression-guard it without any consumer-app internals — a one-line change (normalize both sides before the prefix replace: `normalizePath(filePath).replace(normalizePath(repoRoot()), '')`) was verified to restore correct behavior in the affected environment.

## Broken Systemic Contract

Path identity in hook infrastructure is being computed by raw string-prefix comparison between values from two different producers (`path.join` output vs. a host-provided environment variable) with no shared normalization boundary. The systemic contract that broke: **any framework code that compares, relativizes, or prefixes filesystem paths must normalize both operands through the same canonicalization (`normalizePath` in `.claude/hooks/infrastructure/paths.ts`) before comparing.** `normalizeRegistryPath` is the proven instance; the same raw-`repoRoot()`-string pattern is a latent hazard wherever else it appears.

Two secondary contract gaps amplified the outage and belong in scope:

1. **Silent contract-shape degradation:** `normalizeRegistryPath` cannot fail loudly — when relativization silently no-ops it emits an out-of-contract absolute path instead of halting or warning, so the defect surfaces far downstream with a misattributed diagnostic.
2. **Misleading fail-closed diagnostic:** the enforcement engine's fail-closed branch attributes *any* frontmatter read failure to "YAML syntax errors or encoding issues," but a directory-not-file `skillPath` is a resolution failure, not a parse failure. The fail-closed posture is correct; the diagnostic should distinguish unreadable-path from unparseable-content so operators are not sent to audit healthy YAML.

## Scope Of The Framework Problem

- Affects every Windows consumer install where the host passes `CLAUDE_PROJECT_DIR` with forward slashes to hook processes — the observed default for the current Claude Code host — and by extension any environment where the variable's separator style differs from `path.join` output.
- Blast radius when triggered: **every** registered framework skill is unspawnable through the canonical lane (the registry mis-relativizes all scanned paths, not just one), and inline execution is forbidden, so all Blueprint-mode and Direct-mode skill work halts.
- The masking behavior (interactive shells with backslash-style variables pass) defeats the natural verification loop: reproducing "the same" hook invocation manually shows green while the live lane stays red.

## Recommended Direction

1. Fix `normalizeRegistryPath` to normalize both operands before relativizing (verified one-line change), and sweep hook infrastructure for other raw `repoRoot()` / env-path string comparisons, routing them through the same canonicalization boundary in `paths.ts`.
2. Make registry-path relativization fail loudly: if the computed path is still absolute after relativization, emit a structured warning or halt rather than storing an out-of-contract value.
3. Split the enforcement engine's frontmatter fail-closed diagnostic into path-resolution failure vs. YAML parse failure so the block message names the actual fault domain.
4. Add a regression test that runs registry scan + `resolveSkillPath` under a forward-slash project-directory variable on a Windows-style path (and the mixed-separator permutations), asserting repo-relative registry paths and a `SKILL.md`-terminated resolution.
5. Reconsider the flat-lookup fallback in `resolveSkillPath`: it resolves to a directory that can never satisfy a frontmatter read, so it converts one failure into a differently-shaped failure; either point it at the directory's `SKILL.md` or drop it.

## Acceptance Criteria

- [ ] Registry entries expose repo-relative `SKILL.md` paths when `CLAUDE_PROJECT_DIR` uses forward slashes, backslashes, or mixed separators on Windows.
- [ ] `resolveSkillPath` returns the `SKILL.md` file path (never a directory) for every registered skill in all separator permutations.
- [ ] A canonical spawn of a registered skill under a forward-slash project-directory variable passes the enforcement engine's frontmatter read and reaches the ordinary gate sequence.
- [ ] Relativization failure inside the registry is loud (structured warning or halt), never a silently stored absolute path.
- [ ] The fail-closed frontmatter block distinguishes path-resolution failure from YAML parse failure in its diagnostic.
- [ ] A regression test covers the separator-mismatch matrix and runs in the framework verification suite.

## Constraints And Exclusions

- Keep the enforcement engine fail-closed: none of the fixes may convert a genuine unreadable/unparseable skill into an allowed spawn.
- Do not change the registry's catalog-only discovery model or its repo-relative path contract shape; the fix makes the existing contract hold, not a new contract.
- Consumer-side workarounds (locally patching a consumer checkout, shell-specific environment shims) are out of scope; the fix must land in framework hook infrastructure.
- The separately observed test-suite hazard (hook regression tests mutating real `.spec` state with a delete-on-missing-backup restore path) is a distinct framework issue and is intentionally not folded into this one.

## Sanitized Evidence Summary

During a gated framework update on a Windows consumer install, the canonical spawn lane blocked the reconciliation skill with a frontmatter-error diagnostic while the target `SKILL.md` was demonstrably well-formed. A debug capture inside the live hook process showed the skill registry exposing an absolute path (forward-slash project root) instead of a repo-relative one; path resolution then degraded to the skill directory and the enforcement engine's fail-closed branch misreported the directory read as a YAML problem. Manually re-running the identical hook payload from interactive shells (which supplied a backslash-style project-directory variable) passed, confirming the trigger is the separator style of the host-provided environment variable, not the skill content. A one-line both-operands normalization in the registry's relativization restored correct resolution, after which the same spawn proceeded to the normal handoff-validation and spawn-confirmation gates and the update completed.

## Framework Context Anchors

### Skills
- `.claude/skills/admin-factory-update/SKILL.md` — the gated update flow whose final reconciliation step exposed the block
- `.claude/skills/admin-apply-framework-update/SKILL.md` — the spawn target whose frontmatter the enforcement engine could not read

### Documentation
- `.claude/docs/reference-index.md` — lookup map; hooks-infrastructure section (umbrella row for `.claude/hooks/infrastructure/`, rows for `enforcement/normalize.ts`, `enforcement/rules/parallel-execution.ts`, `validation/validate-parallel-execution.ts`)
- `.claude/docs/architecture.md` — catalog-only registry contract (`skill-registry.ts` scans `/.claude/skills/`, reads frontmatter, exposes skill contracts)
- `.claude/docs/framework-overview.md` — canonical spawn lane and PreToolUse enforcement intent
- `.claude/docs/validation.md` — hook and enforcement layer reference (related doc for the enforcement engine rows)

### Workflow
- `.claude/workflow/orchestrator.md` — runtime model: handoff → canonical spawn lane → PreToolUse enforcement; inline execution never a fallback
- `.claude/workflow/orchestrator/invoke-contract.md` — Step 6 spawn procedure the block interrupted

### Principles
- None consulted.

### Root Artifacts
- Live surfaces examined: `.claude/hooks/infrastructure/skill-registry.ts` (`normalizeRegistryPath`, `buildSkillRegistry`), `.claude/hooks/infrastructure/enforcement/normalize.ts` (`resolveSkillPath`), `.claude/hooks/infrastructure/paths.ts` (`detectRepoRoot`, `normalizePath`, `resolveInRepo`), `.claude/hooks/validation/validate-parallel-execution.ts` (fail-closed frontmatter branch), `.claude/hooks/infrastructure/enforcement/rules/parallel-execution.ts`

## Doc/Code Tensions

- `.claude/docs/architecture.md` states the registry "exposes skill contracts" from scanned frontmatter, and every registry consumer (`resolveSkillPath`, manifest lookups) assumes the exposed `path` is repo-relative — but no doc or schema states the repo-relative path contract explicitly, and the live code cannot detect or report violating it. The implicit contract should be made explicit alongside the fix.
- The enforcement engine's fail-closed block text ("Check for YAML syntax errors or encoding issues") claims a parse-domain fault for what can be a resolution-domain fault; the diagnostic contract and the code's actual failure modes have drifted apart.
- `.claude/docs/reference-index.md` has no dedicated row for `.claude/hooks/infrastructure/skill-registry.ts` even though `.claude/docs/architecture.md` names it as the owner of skill discovery; it is reachable only through the umbrella infrastructure row, which slowed doc-first lookup for this issue.
