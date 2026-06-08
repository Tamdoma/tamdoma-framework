# Planning Brief

## User Intent Snapshot

**Requested change:** Remove the `cast-broadcast-framework-update` skill from the Tamdoma framework entirely and stand up a self-contained, framework-independent global skill named `broadcast-issue` that performs the Discord broadcast with no dependency on framework deterministic code.

**Outcome sought:** One global broadcaster (`~/.claude/skills/broadcast-issue/` and the matching `~/.codex/` copy) that any repo can use, with the Discord secret living in the skill's own subfolder, and a framework left clean — no orphaned validation rules, enforcement entries, checksums, registry mappings, docs rows, or test references pointing at the deleted skill. The already-edited global `merge-issue` (which now resolves any `*broadcast*` skill, preferring an exact `broadcast-issue`) must pick the new skill up automatically.

**Why this matters now:** The broadcaster's Discord-sending core is already nearly standalone (one framework import), but it is wrapped in ~8 framework deterministic subsystems plus docs and tests. As long as it lives in the framework, every broadcast is gated by framework-internal validation/enforcement and cannot run from another repo. Detangling makes broadcasting portable and removes dead coupling once the skill leaves.

**Constraints and exclusions:**
- Option B only: full removal from the framework AND deterministic-code cleanup. Not the additive-only Scope A.
- The framework must stay green: `bun run hooks:verify` and the broader `framework:verify` chain must pass after removal. No stale references that fail a verify gate may remain.
- Do not silently weaken or delete unrelated rules, profiles, or taxonomy beyond what removing this one skill requires.
- Discord secret handling moves into the global skill subfolder; never print or commit the webhook value.
- The global skill is LLM-run (no `disable-model-invocation` handoff lane, no PreToolUse library injection, no enforcement rule) — it must be self-contained.

**Decision trigger:** Approve the planning direction (especially the `cast`-prefix taxonomy fork below) so implementation planning can begin.

## Scope

In scope:
- Author a new global skill `broadcast-issue` under `~/.claude/skills/broadcast-issue/` (and mirror to `~/.codex/skills/broadcast-issue/`), self-contained: a `discord-send.js` with no framework import, a `SKILL.md` rewritten as a plain LLM-run skill, a setup guide, and its own `.env` in the skill subfolder.
- Remove the framework skill folder `.claude/skills/cast-broadcast-framework-update/` and every deterministic-code, settings, docs, and test reference to it.
- Keep the framework's verify chain green after removal.

Out of scope:
- The broader `cast` prefix taxonomy MAY be touched only if the chosen fork (below) requires it; default leaning is to keep the taxonomy and neutralize only the example references.
- Reworking how `merge-issue` discovers the broadcaster — that lookup was already generalized in a prior change and only needs the new skill to exist.
- Any change to Discord message format/wording beyond what is needed to drop the framework handoff/log contract.

## Non-Goals

- Not building a generic notification framework or multi-service broadcaster.
- Not preserving the framework handoff-v1 / subroutine / workspace-log contract in the global skill.
- Not migrating historical broadcast logs under `.spec/broadcasting/`.

## Deliverables

1. `~/.claude/skills/broadcast-issue/SKILL.md` — plain LLM-run skill (inputs `summary` + `whats_new`; runs the script; optional local log).
2. `~/.claude/skills/broadcast-issue/scripts/discord-send.js` — self-contained sender (no `hooks/infrastructure/paths` import).
3. `~/.claude/skills/broadcast-issue/setup-guide.md` and `~/.claude/skills/broadcast-issue/.env` (secret home).
4. `~/.codex/skills/broadcast-issue/` — byte-identical mirror.
5. Framework removal commit(s): skill folder deleted; all deterministic-code/settings/docs/test references removed; verify chain green.

## Inputs Reviewed

- `.claude/skills/cast-broadcast-framework-update/SKILL.md`, `scripts/discord-send.js`, `kit/`, `libraries/setup-guide.md`, `subroutines/`.
- `.claude/hooks/infrastructure/paths.ts` (the one runtime import: `claudeDir()`, `repoRoot()`).
- `.claude/hooks/validation/validate-broadcaster.ts`; `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts`; `engine.ts` (`RULE_PRIORITIES['broadcaster-config']=31`, `ALLOWED_RULE_IDS` allowlist, `loadRules()`).
- `.claude/hooks/infrastructure/validation-profile.ts` (`broadcaster` BLOCK/WARN/OFF + `'broadcaster':'quality'`).
- `.claude/hooks/infrastructure/skill-registry.ts` (`SKILL_NAME_PATTERN`, `PREFIX_TO_CATEGORY` `cast:'broadcasting'`).
- `.claude/hooks/validation/skill-naming.ts`, `validate-spec-path.ts`, `infrastructure/phase-actor.ts` (`broadcasting` category lists).
- `.claude/settings.json` (permissions allow + autoMode pre-approval text).
- `.claude/hooks/checksums.json` (entries for `validation/validate-broadcaster.ts`, `infrastructure/enforcement/rules/broadcaster-config.ts`); `checksum-utils.ts`, `scripts/generate-checksums.ts` (not in the package.json verify chain).
- `.claude/docs/reference-index.md` (rows 44, 128), `llm-context.md:82`, `naming-convention.md:25,55`, `workflow/orchestrator/domain-routing.md:60`, `hooks/tests/context-loading-coverage.md:36`.
- `.claude/hooks/tests/scan-context-loading.ts` (hooks:verify-libraries — walks real skills vs `context-loading-coverage.md`: a HARD gate).
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts` (`happy:broadcast` token uses `\bbroadcast\b` fallback — resilient).
- `.claude/hooks/tests/test-git-messages.ts:77` (`resolveBranchType('cast-broadcast-update')==='chore/'`), `test-merge-docs-scripts.ts` (inline `split broadcast | D8` fixtures — self-contained).
- `.claude/skills/test-audit-deliverable/libraries/rules/broadcasting.md` (per-skill audit rules keyed on `cast-broadcast-framework-update`).
- `.claude/skills/_principles/principles-cast.md` (referenced by `orchestrator.md`).
- `~/.claude/skills/merge-issue/SKILL.md` + `~/.codex/` copy (already generalized to resolve any `*broadcast*` skill).

## Findings

The Discord engine is trivially portable; the cost is entirely in the framework scaffolding around it. Coupling falls into four tiers:

**Tier 1 — runtime code coupling (must be replaced in the global skill):**
- `discord-send.js:32` `require('../../../hooks/infrastructure/paths')` for `claudeDir()`/`repoRoot()`, used only to locate `.env`. The global skill replaces this with self-contained `.env` discovery rooted at the skill's own dir.

**Tier 2 — deterministic enforcement (must be removed, or verify/engine breaks):**
- `validate-broadcaster.ts` (BLOCK validation) → delete.
- `broadcaster-config.ts` enforcement rule → delete; AND remove `'broadcaster-config': 31` from `engine.ts` `RULE_PRIORITIES`. The two are coupled: `ALLOWED_RULE_IDS` is built from `RULE_PRIORITIES`, and `test-rule-pipeline-order.ts` likely asserts the loaded-rule set; deleting the file but leaving the priority (or vice versa) risks an inconsistency. Remove both.
- `validation-profile.ts` `broadcaster` entries (3 phase profiles + `'broadcaster':'quality'`) → remove; they become dead once the rule/validation are gone.

**Tier 3 — hard verify gates (removal REQUIRED to stay green):**
- `context-loading-coverage.md:36` — `scan-context-loading.ts` (hooks:verify-libraries) walks the real skills dir and compares to this doc. Removing the skill folder WITHOUT removing this row, or vice versa, fails the scan. Must remove the row in the same change as the folder.

**Tier 4 — references that are stale-but-not-fatal, cleaned for correctness:**
- `settings.json`: permissions `allow` Bash entry + autoMode pre-approval sentence → remove both.
- `checksums.json`: two hook-file entries → regenerate/remove. NOTE: no package.json verify script consumes these hook checksums (only astro checksum verify exists), so these are likely non-blocking, but should be cleaned for hygiene.
- `reference-index.md:44` (skill row) → remove. Row 128 (`principles-cast.md`) is tied to the prefix fork.
- `llm-context.md:82` (skill list entry) → remove.
- `domain-routing.md:60` (broadcast domain row) → remove.
- `naming-convention.md:25` (`cast` row, example column names the skill) and `:55` (`broadcast` verb row) → tied to the prefix fork.
- `check-merge-recipe-coverage.ts:27` `happy:broadcast` regex literally lists `cast-broadcast-framework-update` but ORs with `\bbroadcast\b`; the global merge-issue keeps the word "broadcast", so coverage still passes. Optional cleanup to drop the dead literal.
- `test-audit-deliverable/libraries/rules/broadcasting.md` — audit rules keyed on the skill name; orphaned once the skill is gone. Decide: delete the broadcasting rules file or leave it inert (it only applies when `target_skill = cast-broadcast-framework-update`, which can no longer occur).
- `test-git-messages.ts:77` and `test-merge-docs-scripts.ts` — both use the `cast`/`broadcast` tokens as generic examples, not the real skill; only affected if the prefix taxonomy is removed.

## Decision Framing

**Primary fork — the `cast` prefix taxonomy.** `cast-broadcast-framework-update` is the only `cast`-prefixed skill. The `cast` prefix is a first-class taxonomy entry across `skill-registry.ts` (`SKILL_NAME_PATTERN`, `PREFIX_TO_CATEGORY`), `skill-naming.ts`, `validate-spec-path.ts`, `phase-actor.ts`, `naming-convention.md`, `principles-cast.md`, and `test-git-messages.ts`. Two paths:

- **Path A — keep the `cast` taxonomy, remove only the skill.** Leave the prefix, category, `broadcasting` workspace, and `principles-cast.md` in place; neutralize only the example reference in `naming-convention.md` (swap the named example to a generic placeholder). Smallest blast radius; lowest regression risk; leaves a defined-but-unused prefix.
- **Path B — also retire the `cast` prefix taxonomy.** Remove `cast` from the pattern/category maps, the `broadcasting` category lists, `principles-cast.md`, and update `test-git-messages.ts`. Cleaner end-state with no dead taxonomy, but a much larger, riskier diff touching the naming/validation core for a skill that is leaving anyway.

This is the single decision that turns Option B from "medium" into "large." Default recommendation leans Path A unless the user wants the taxonomy fully retired.

**Secondary decision — `.env` location.** Secret moves to `~/.claude/skills/broadcast-issue/.env`. The self-contained sender reads its own-dir `.env` first, then falls back to an env var / input. This removes the `repoRoot`/`claudeDir` dependency entirely and satisfies the user's "secret in the global skill subfolder" requirement.

**Tertiary decision — sequencing/atomicity.** Stand up and live-verify the global skill FIRST, then remove from the framework as one self-consistent commit set (folder + Tier 2 + Tier 3 + Tier 4 together) so the verify chain never observes a half-removed state.

## Detailed Checklist

### Workstream 1 — Author the global `broadcast-issue` skill
- [ ] Copy `discord-send.js` into `~/.claude/skills/broadcast-issue/scripts/`; replace the `require(paths)` import with self-contained `.env` discovery (own-dir `.env` → env var → input `webhook_url`).
- [ ] Preserve the resilient behavior already in the sender: multi-webhook (`DISCORD_WEBHOOK_URL[_N]`), URL validation, retry/backoff, 2000-char guard, `--dry-run`, exit 0/1.
- [ ] Rewrite `SKILL.md` as a plain LLM-run skill: inputs `summary` (<200 chars) + `whats_new` (≥3); run the script; optional local log. Drop handoff-v1 BLOCKING, subroutine/dispatch contracts, `_shared` refs, `workspace: broadcasting`, `.spec/...` output paths, `disable-model-invocation`.
- [ ] Add `setup-guide.md` and create the `.env` home (document the var; do not commit a real secret).
- [ ] Mirror byte-identical to `~/.codex/skills/broadcast-issue/`.

### Workstream 2 — Live verification of the global skill (gate before removal)
- [ ] Run a real `--dry-run` then a live broadcast through the global skill, reading the secret from its own `.env`, confirming delivery.
- [ ] Confirm the already-generalized global `merge-issue` resolves `broadcast-issue` (exact-name tie-break) from a non-framework repo context.

### Workstream 3 — Remove from the framework (single self-consistent change)
- [ ] Delete `.claude/skills/cast-broadcast-framework-update/`.
- [ ] Delete `.claude/hooks/validation/validate-broadcaster.ts`.
- [ ] Delete `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts` AND remove `'broadcaster-config': 31` from `engine.ts` `RULE_PRIORITIES`.
- [ ] Remove `broadcaster` entries from `validation-profile.ts` (3 phase profiles + category map).
- [ ] Remove the row from `context-loading-coverage.md` (Tier-3 hard gate — same change).
- [ ] Remove `settings.json` permissions allow entry + autoMode pre-approval sentence.
- [ ] Remove the two `checksums.json` entries (regenerate via `generate-checksums.ts` if that is the canonical path).
- [ ] Remove `reference-index.md:44`, `llm-context.md:82`, `domain-routing.md:60`.
- [ ] Resolve `naming-convention.md` per the prefix fork (Path A: swap example; Path B: remove `cast` row).
- [ ] Resolve `test-audit-deliverable/.../broadcasting.md` (delete vs leave inert).
- [ ] Optional: drop the dead `cast-broadcast-framework-update` literal in `check-merge-recipe-coverage.ts:27`.
- [ ] Apply the prefix fork outcome to `skill-registry.ts`, `skill-naming.ts`, `validate-spec-path.ts`, `phase-actor.ts`, `principles-cast.md`, `test-git-messages.ts` ONLY if Path B is chosen.

### Workstream 4 — Verify framework green
- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, then `bun run framework:verify` (or its broadcast-relevant sub-targets: `hooks:verify-libraries`, `docs:check-merge-recipe-coverage`, `hooks:selftest` incl. `test-rule-pipeline-order.ts`, `test-git-messages.ts`).
- [ ] Grep the repo for residual `cast-broadcast` / `broadcast-framework-update` references; confirm only intentional ones (if any) remain.

## Acceptance Criteria

- A self-contained `broadcast-issue` skill exists in `~/.claude/skills/` and `~/.codex/skills/`, runs a real Discord broadcast with no framework import, reading its secret from its own subfolder.
- The framework no longer contains `cast-broadcast-framework-update` or any reference that names it in deterministic code, settings, docs, or tests (per the chosen prefix fork).
- `bun run hooks:verify` and the broadcast-relevant `framework:verify` sub-targets pass.
- The global `merge-issue` resolves and invokes `broadcast-issue` automatically.
- No Discord secret is printed or committed.

## Done Means

Broadcasting is portable and framework-independent; the framework is clean and green; `merge-issue` uses the new global skill with zero framework coupling remaining.

## Grounding Anchors

- `.claude/skills/cast-broadcast-framework-update/SKILL.md`
- `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/hooks/validation/validate-broadcaster.ts`
- `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts`
- `.claude/hooks/infrastructure/enforcement/engine.ts`
- `.claude/hooks/infrastructure/validation-profile.ts`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/hooks/validation/skill-naming.ts`
- `.claude/hooks/validation/validate-spec-path.ts`
- `.claude/hooks/infrastructure/phase-actor.ts`
- `.claude/hooks/checksums.json`
- `.claude/hooks/tests/scan-context-loading.ts`
- `.claude/hooks/tests/context-loading-coverage.md`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `.claude/settings.json`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/naming-convention.md`
- `.claude/workflow/orchestrator/domain-routing.md`
- `.claude/skills/_principles/principles-cast.md`
- `.claude/skills/test-audit-deliverable/libraries/rules/broadcasting.md`
- `package.json`
- `issues/config.yaml`

## Doc/Code Tensions

- `check-merge-recipe-coverage.ts:27` (`happy:broadcast`) names `cast-broadcast-framework-update` in its regex but ORs with `\bbroadcast\b`; the doc/skill contract survives renaming because of the fallback — confirmed resilient, not a blocker. (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`)
- `checksums.json` lists hook-file checksums, but no `package.json` verify target consumes them (only `verify-astro-checksums.ts` exists, which is astro-scoped); the integrity gate for these hook entries appears unenforced — confirmed against the package.json script list. (`.claude/hooks/checksums.json`, `package.json`)
- The global `merge-issue` SKILL.md already resolves any `*broadcast*` skill with an exact-`broadcast-issue` preference, so no framework-side wiring is needed for discovery — confirmed against `~/.claude/skills/merge-issue/SKILL.md`. (`~/.claude/skills/merge-issue/SKILL.md`)

- The planning brief's primary fork says `cast-broadcast-framework-update` is the only `cast`-prefixed skill, but live code still contains `cast-pbn-status-report` plus package, blueprint, runbook, and satellite-network test references; resolved planning term: this issue removes only `cast-broadcast-framework-update`, not the `cast` prefix taxonomy. (`.claude/skills/cast-pbn-status-report/SKILL.md`, `package.json`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`)
- The planning brief describes `context-loading-coverage.md` as a hard gate row that must be hand-removed, but live `scan-context-loading.ts` regenerates the coverage file and exits on library-contract failures rather than stale coverage text; resolved planning term: delete the old skill folder as a unit, run `hooks:verify-libraries`, and commit the regenerated coverage artifact. (`.claude/hooks/tests/scan-context-loading.ts`, `package.json`)
- The planning brief implies `broadcaster-config.ts` and its `RULE_PRIORITIES` key are mechanically crash-coupled, but live `engine.ts` loads existing rule files filtered by allowed IDs; resolved planning term: remove the rule file, validator, priority key, and profile entries together for intent-complete cleanup, not because every half-removal necessarily crashes. (`.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts`, `.claude/hooks/validation/validate-broadcaster.ts`)
- The old broadcaster `SKILL.md` advertises optional payload input `webhook_url`, but the live sender reads webhooks from `.env`/process environment and never consumes `data.webhook_url` from the JSON payload; resolved planning term: do not preserve payload-level webhook injection in the default global skill contract unless the operator explicitly chooses that security tradeoff. (`.claude/skills/cast-broadcast-framework-update/SKILL.md`, `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)

## Addendum Log

- 2026-06-08: Issue created via consult-issue create flow; planning brief seeded and Claude independent planning position written. Codex independent position pending.
- 2026-06-08: Codex grounding pass recorded the live `cast-pbn-status-report` taxonomy tension and wrote Codex independent planning position.
- 2026-06-08: Codex rebuttal grounding pass recorded generator-owned coverage and enforcement drift-tolerance tensions.
- 2026-06-08: Codex rebuttal-of-rebuttal pass recorded the stale `webhook_url` input contract tension.
