# Planning Brief

## User Intent Snapshot

**Requested change:** Remove the `cast-broadcast-framework-update` skill from the Tamdoma framework entirely and stand up a self-contained, framework-independent global skill named `broadcast-issue` that performs the Discord broadcast with no dependency on framework deterministic code.

**Outcome sought:** One global broadcaster (`~/.claude/skills/broadcast-issue/` and the matching `~/.codex/` copy) that any repo can use, with per-project Discord routing selected by each repo's committed `issues/config.yaml` and the secret values living in a gitignored store keyed by unique env-var names, and a framework left clean — no orphaned validation rules, enforcement entries, checksums, registry mappings, docs rows, or test references pointing at the deleted skill. The already-edited global `merge-issue` (which now resolves any `*broadcast*` skill, preferring an exact `broadcast-issue`) must pick the new skill up automatically.

**Why this matters now:** The broadcaster's Discord-sending core is already nearly standalone (one framework import), but it is wrapped in ~8 framework deterministic subsystems plus docs and tests. As long as it lives in the framework, every broadcast is gated by framework-internal validation/enforcement and cannot run from another repo. Detangling makes broadcasting portable and removes dead coupling once the skill leaves.

**Constraints and exclusions:**
- Option B only: full removal from the framework AND deterministic-code cleanup. Not the additive-only Scope A.
- The framework must stay green: `bun run hooks:verify` and the broader `framework:verify` chain must pass after removal. No stale references that fail a verify gate may remain.
- Do not silently weaken or delete unrelated rules, profiles, or taxonomy beyond what removing this one skill requires.
- Discord webhook *values* live only in a gitignored secret store (the global skill subfolder `.env`, or process env / CI), never printed or committed. Per-project *routing* — which webhook(s) a repo broadcasts to — is selected by a non-secret `broadcast.discord.webhook_env` list (env-var names) in that repo's committed `issues/config.yaml`, so different projects target different Discord servers without hardcoding one location.
- The global skill is LLM-run (no `disable-model-invocation` handoff lane, no PreToolUse library injection, no enforcement rule) — it must be self-contained.

**Decision trigger:** Approve this synthesized planning direction (the two prior open questions — the `cast`-prefix taxonomy and the secret-resolution contract — are now settled below) so implementation planning can begin.

## Scope

In scope:
- Author a new global skill `broadcast-issue` under `~/.claude/skills/broadcast-issue/` (and mirror to `~/.codex/skills/broadcast-issue/`), self-contained: a `discord-send.js` with no framework import, a `SKILL.md` rewritten as a plain LLM-run skill, a setup guide, and its own gitignored `.env` secret store in the skill subfolder.
- Per-project Discord routing: the sender selects webhooks by reading a non-secret `broadcast.discord.webhook_env` list from the current repo's `issues/config.yaml`, so each project targets its own Discord server.
- Remove the framework skill folder `.claude/skills/cast-broadcast-framework-update/` and every deterministic-code, settings, docs, and test reference to it.
- Keep the framework's verify chain green after removal.

Out of scope:
- The broader `cast` prefix taxonomy is NOT touched: `cast-pbn-status-report` is a live second `cast` skill, so the taxonomy core stays and only the two doc examples that name the deleted skill are repointed.
- Reworking how `merge-issue` discovers the broadcaster — that lookup was already generalized in a prior change and only needs the new skill to exist.
- Any change to Discord message format/wording beyond what is needed to drop the framework handoff/log contract.

## Non-Goals

- Not building a generic notification framework or multi-service broadcaster.
- Not preserving the framework handoff-v1 / subroutine / workspace-log contract in the global skill.
- Not migrating historical broadcast logs under `.spec/broadcasting/`.

## Deliverables

1. `~/.claude/skills/broadcast-issue/SKILL.md` — plain LLM-run skill (inputs `summary` + `whats_new`; runs the script; optional local log).
2. `~/.claude/skills/broadcast-issue/scripts/discord-send.js` — self-contained sender (no `hooks/infrastructure/paths` import).
3. `~/.claude/skills/broadcast-issue/setup-guide.md` and the single canonical gitignored secret store `.env` (keyed by unique env-var names; sender resolves the config-listed names from the canonical `.env` — `~/.claude` then `~/.codex` — overlaid by process env; no per-call `webhook_url` payload input).
4. `~/.codex/skills/broadcast-issue/` — byte-identical mirror of SKILL.md, scripts, and setup-guide; the secret `.env` is the single shared store and is intentionally NOT mirrored (one file, no two-home drift).
5. Per-project routing convention: an optional `broadcast.discord.webhook_env` block in each repo's `issues/config.yaml` (read by the skill as plain data; the framework `parseIssuesConfig` ignores the key, so no framework-code coupling is added).
6. Framework removal commit(s): skill folder deleted; all deterministic-code/settings/docs/test references removed; verify chain green.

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

## Judge Synthesis

Both consultants landed on the same destination; synthesis is convergence, not a contest. Codex independently reached the same Path-A scope correction the brief's own `## Doc/Code Tensions` flagged and hardened it with an extra grounding surface (the satellite-network blueprint/test references for `cast-pbn-status-report`). Claude's live-code pass demoted two of the brief's "breakage" claims to "cleanliness." A user-requested deeper round then closed the last open contract. Three settled findings drive the decision:

- **The `cast`-prefix "fork" is foreclosed by live code, not a judgment call.** `cast-pbn-status-report` is a live second `cast` skill on three independent surfaces (`reference-index.md:45`, `package.json:32` `test:cast-pbn-status-report`, `context-loading-coverage.md:37`) and is wired into satellite-network blueprint tests. Path B would orphan it (fail `SKILL_NAME_PATTERN`, lose its category/workspace/principles), so Path B is out of scope. Path A is the only valid path.
- **Two "hard gate" claims are cleanliness, not breakage — confirmed against live code this turn.** The enforcement engine tolerates either-direction drift: `ALLOWED_RULE_IDS = new Set(Object.keys(RULE_PRIORITIES))` and `loadRules()` admits only allowlisted IDs (`engine.ts:50,75`), so an orphan priority key or orphan rule file is silently inert — neither crashes, and `test-rule-pipeline-order.ts` asserts only the 22/23/24 subset, never `broadcaster-config`. And `context-loading-coverage.md` is generator-owned: `scan-context-loading.ts` rewrites it every run (`:261`) and there is no `git diff --exit-code` wrapper in the verify chain, so a clean whole-folder deletion drops the row automatically and PASSES. The one real fail-closed path is a *partial* folder deletion that leaves `SKILL.md` while removing its required `libraries/setup-guide.md` (`library-path-missing`).
- **The secret contract excludes the payload `webhook_url` input — the one resolved disagreement.** The old `SKILL.md` advertised an optional `webhook_url` input, but the live sender reads **zero** `webhook_url` tokens from its payload (confirmed this turn), so carrying it forward would promote a stale, never-honored contract and add a per-call secret leak surface (tool/handoff argument, command history, transcript). The intended caller — the already-generalized global `merge-issue` — passes only `summary` and `whats_new` and relies on the resolved skill's own environment; any one-off use is covered by the process env var. Claude conceded this to Codex on evidence.

## Decision

**Decision 1 — Path A is settled.** Keep the `cast` taxonomy core untouched (`skill-registry.ts`, `skill-naming.ts`, `validate-spec-path.ts`, `phase-actor.ts`, `principles-cast.md`, `test-git-messages.ts`). The only prefix-related edits are repointing the two doc *examples* that name the deleted skill (`naming-convention.md`, `orchestrator.md` ~line 48) to the surviving live exemplar `cast-pbn-status-report`.

**Decision 2 — per-project routing via `issues/config.yaml`; secret values in a gitignored store keyed by unique env-var names; one-or-many simultaneous fan-out preserved; no payload `webhook_url`.** Webhook *selection* is project-scoped: each repo's committed `issues/config.yaml` carries a non-secret `broadcast.discord.webhook_env` *list* of env-var *names* (one name = one Discord server). The self-contained sender (single byte-identical code path shared by both the `~/.claude` and `~/.codex` copies) resolves **one** canonical secret store rather than a per-home `.env`: it loads `.env` from `~/.claude/skills/broadcast-issue/.env` first, then `~/.codex/skills/broadcast-issue/.env` (the same `~/.claude`-before-`~/.codex` order merge-issue uses to resolve the skill — `merge-issue/SKILL.md:135`), with the process environment overlaying on top. The operator maintains exactly one `.env` (or exports the vars once); whichever copy runs — Claude's or Codex's, since merge-issue invokes only the first-matched copy — finds the same secrets, so there is no two-file drift. It then reads the current repo's `issues/config.yaml` as plain data for that name list (defaulting to `[DISCORD_WEBHOOK_URL]` when no block is present), resolves each named variable from the loaded environment to a URL, and broadcasts to all of them **at once** — preserving the current parallel fan-out (`collectWebhookUrls` builds the array, `Promise.allSettled` sends in parallel, exit 1 if any single delivery fails — `discord-send.js:136-161,444,467`). A single-element list targets one server; a multi-element list targets several simultaneously. The only change from today is the *source* of the name set: a config list instead of the hardcoded `DISCORD_WEBHOOK_URL[_N]` scan. Because the names are unique per project, the one gitignored store (the canonical skill-home `.env` resolved above, or env/CI) safely holds every project's webhooks with no collision. A named variable that is unset is an explicit error that names the variable — no silent default, no wrong-secret fallback. The old `repoRoot()` root-`.env` path and the never-honored payload `webhook_url` input are both dropped. This is what removes the "secret hardcoded once" problem: routing is committed-but-secret-free and per-project; the secret value is gitignored and centrally reusable.

**Decision 3 — sequence is build-then-atomic-removal.** Stand up and live-verify the global skill FIRST, then remove from the framework as one self-consistent change. Exactly one item is hard-gated (delete the skill folder as a unit, then regenerate-and-commit `context-loading-coverage.md` via `hooks:verify-libraries`); the Tier-2 enforcement removals and all Tier-4 reference cleanups are completeness/hygiene done in the same change to satisfy the user's "no orphaned references" outcome.

## Detailed Checklist

### Workstream 1 — Author the global `broadcast-issue` skill
- [ ] Copy `discord-send.js` into `~/.claude/skills/broadcast-issue/scripts/`; replace the `require(paths)` import with self-contained canonical-`.env` discovery that loads one shared store across both skill homes in `~/.claude`-then-`~/.codex` order (matching merge-issue's resolution order), overlaid by process env; no per-call `webhook_url` payload input (the live sender never read one).
- [ ] Replace the hardcoded `DISCORD_WEBHOOK_URL[_N]` scan in `collectWebhookUrls` with config-driven selection: read the current repo's `issues/config.yaml` as plain data (own minimal YAML read, no `parseIssuesConfig` import) for the `broadcast.discord.webhook_env` list of env-var names; default the list to `[DISCORD_WEBHOOK_URL]` when the block is absent; error explicitly when a listed variable is unset. The list may hold one name (single server) or many (simultaneous fan-out) — feed the resolved URLs into the existing array unchanged.
- [ ] Preserve the resilient behavior already in the sender verbatim: parallel multi-webhook fan-out (`Promise.allSettled`, exit 1 on any single failure), URL validation, retry/backoff, 2000-char guard, `--dry-run`, exit 0/1.
- [ ] Rewrite `SKILL.md` as a plain LLM-run skill: inputs `summary` (<200 chars) + `whats_new` (≥3); run the script; optional local log. Drop handoff-v1 BLOCKING, subroutine/dispatch contracts, `_shared` refs, `workspace: broadcasting`, `.spec/...` output paths, `disable-model-invocation`.
- [ ] Add `setup-guide.md` documenting the single canonical gitignored secret store (env-var names → URLs, resolved `~/.claude` then `~/.codex`, process-env overlay) and the per-project `broadcast.discord.webhook_env` routing block; create the one `.env` store (document the vars; do not commit a real secret).
- [ ] Add a `broadcast.discord.webhook_env` block to this repo's `issues/config.yaml` as the reference example; confirm the framework parser and verify chain are unaffected by the extra key.
- [ ] Mirror SKILL.md, scripts, and setup-guide byte-identical to `~/.codex/skills/broadcast-issue/`; do NOT mirror or duplicate the secret `.env` (single shared store, no two-home drift).

### Workstream 2 — Live verification of the global skill (gate before removal)
- [ ] Run a real `--dry-run` then a live broadcast through the global skill, reading the secret from the single canonical `.env`, confirming delivery.
- [ ] Verify the secret resolves identically whether the `~/.claude` or `~/.codex` copy runs (one maintained `.env`; the other copy finds it via the cross-home resolution order), confirming no two-file drift.
- [ ] Confirm the already-generalized global `merge-issue` resolves `broadcast-issue` (exact-name tie-break, `~/.claude` before `~/.codex`) from a non-framework repo context.

### Workstream 3 — Remove from the framework (single self-consistent change)
- [ ] Delete `.claude/skills/cast-broadcast-framework-update/`.
- [ ] Delete `.claude/hooks/validation/validate-broadcaster.ts`.
- [ ] Delete `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts` AND remove `'broadcaster-config': 31` from `engine.ts` `RULE_PRIORITIES`.
- [ ] Remove `broadcaster` entries from `validation-profile.ts` (3 phase profiles + category map).
- [ ] Remove the row from `context-loading-coverage.md` (Tier-3 hard gate — same change).
- [ ] Remove `settings.json` permissions allow entry + autoMode pre-approval sentence.
- [ ] Remove the two `checksums.json` entries (regenerate via `generate-checksums.ts` if that is the canonical path).
- [ ] Remove `reference-index.md:44`, `llm-context.md:82`, `domain-routing.md:60`.
- [ ] Repoint the two `cast` examples that name the deleted skill to `cast-pbn-status-report`: `naming-convention.md` and `orchestrator.md` (~line 48). Do NOT remove the `cast` row/category.
- [ ] Resolve `test-audit-deliverable/.../broadcasting.md` (delete vs leave inert).
- [ ] Optional: drop the dead `cast-broadcast-framework-update` literal in `check-merge-recipe-coverage.ts:27`.
- [ ] Preservation guard (Path A settled): do NOT touch the `cast` taxonomy core — `skill-registry.ts`, `skill-naming.ts`, `validate-spec-path.ts`, `phase-actor.ts`, `principles-cast.md`, `test-git-messages.ts` — because the live `cast-pbn-status-report` depends on it.

### Workstream 4 — Verify framework green
- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, then `bun run framework:verify` (or its broadcast-relevant sub-targets: `hooks:verify-libraries`, `docs:check-merge-recipe-coverage`, `hooks:selftest` incl. `test-rule-pipeline-order.ts`, `test-git-messages.ts`).
- [ ] Confirm the new `broadcast:` key in `issues/config.yaml` does not break `parseIssuesConfig` (it reads only named fields) or the lifecycle config round-trip selftest.
- [ ] Grep the repo for residual `cast-broadcast` / `broadcast-framework-update` references; confirm only intentional ones (if any) remain.

## Acceptance Criteria

- A self-contained `broadcast-issue` skill exists in `~/.claude/skills/` and `~/.codex/skills/`, runs a real Discord broadcast with no framework import, selecting its webhook(s) from the current repo's `issues/config.yaml` `broadcast.discord.webhook_env` list and reading the secret value from a gitignored store.
- The same skill, run from a second project with a different `broadcast.discord.webhook_env`, broadcasts to that project's Discord server with no code change — proving per-project routing.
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
- `issues/.scripts/lifecycle.ts`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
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
- The old broadcaster `SKILL.md` advertises optional payload input `webhook_url`, but the live sender reads webhooks from `.env`/process environment and never consumes `data.webhook_url` from the JSON payload — re-confirmed during synthesis: the sender source contains zero `webhook_url` tokens; resolved planning term: the global skill contract excludes the payload `webhook_url` input entirely (own-dir `.env` → process env var only), because carrying it forward would promote a never-honored contract and add a per-call secret leak surface. (`.claude/skills/cast-broadcast-framework-update/SKILL.md`, `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)
- Synthesis re-confirmed the enforcement engine's drift-tolerance directly: `ALLOWED_RULE_IDS = new Set(Object.keys(RULE_PRIORITIES))` and `loadRules()` admits only allowlisted IDs (`engine.ts:50,75`), so an orphan priority key or orphan rule file is silently inert — the Tier-2 removals are completeness/hygiene, not a gate-forced crash. (`.claude/hooks/infrastructure/enforcement/engine.ts`)
- Per-project routing addendum: `parseIssuesConfig` reads only the named fields `issues_root`/`scripts_dir`/`worktree_root`/`branch_prefix`/`grounding` (`lifecycle.ts:205-214`) and does not reject extra keys, so an added `broadcast.discord.webhook_env` block is inert to framework code; the global skill reads it as plain data, preserving framework-code independence while gaining per-project webhook routing. The existing sender already keys webhooks by env-var name (`collectWebhookUrls`, `discord-send.js:136-161`), so config-driven selection reshapes that scan rather than adding a parallel mechanism. (`issues/.scripts/lifecycle.ts`, `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)
- Dual-home addendum: the skill is installed in both `~/.claude/skills/broadcast-issue/` and `~/.codex/skills/broadcast-issue/`, and merge-issue resolves exactly one copy in `<repo>/.claude` → `~/.claude` → `~/.codex` order, invoking only the first match (`merge-issue/SKILL.md:135`); the caller passes only `summary`/`whats_new`, never a secret (`merge-issue/SKILL.md:87`). To avoid a two-`.env` drift trap, the byte-identical sender resolves one canonical secret store across both homes in the same `~/.claude`-before-`~/.codex` order with a process-env overlay, and the secret `.env` is not mirrored. Confirmed against the merge-issue resolution contract. (`C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`)

## Addendum Log

- 2026-06-08: Issue created via consult-issue create flow; planning brief seeded and Claude independent planning position written. Codex independent position pending.
- 2026-06-08: Codex grounding pass recorded the live `cast-pbn-status-report` taxonomy tension and wrote Codex independent planning position.
- 2026-06-08: Codex rebuttal grounding pass recorded generator-owned coverage and enforcement drift-tolerance tensions.
- 2026-06-08: Codex rebuttal-of-rebuttal pass recorded the stale `webhook_url` input contract tension.
- 2026-06-08: Planning synthesis. Both consultant positions plus both rebuttal addendums merged into one decision brief. Settled: Path A (keep `cast` taxonomy, repoint two examples to `cast-pbn-status-report`); secret resolution own-dir `.env` → process env var with no payload `webhook_url`; build-then-atomic-removal sequence with one folder-integrity hard gate and the Tier-2/Tier-4 cleanups demoted from breakage to hygiene. Re-confirmed two pivotal contracts against live code (sender reads zero `webhook_url` payload tokens; `engine.ts:50,75` allowlist tolerates rule/key drift). No residual fork; phase stays `P-synth` pending approval to begin implementation planning.
- 2026-06-08: User-directed dual-home refinement — the skill lives in both `~/.claude` and `~/.codex`, so "secret in the skill subfolder" would mean two `.env` files and drift. Resolved: routing stays repo-shared via `issues/config.yaml` (identical for both agents); the byte-identical sender resolves ONE canonical secret `.env` across both homes in `~/.claude`-before-`~/.codex` order (matching merge-issue's resolution, `SKILL.md:135`) with a process-env overlay, and the `.env` is not mirrored. Multi-URL simultaneous fan-out preserved (`Promise.allSettled`, `discord-send.js:444`). Phase stays `P-synth`.
- 2026-06-08: User-directed Decision 2 revision — replace the single-location secret home with per-project routing. `issues/config.yaml` carries a non-secret `broadcast.discord.webhook_env` list of env-var names; secret values stay in a gitignored store (skill subfolder `.env` or env/CI) keyed by those unique names, so different projects target different Discord servers with nothing hardcoded or committed. Grounded against `lifecycle.ts:205-214` (parser ignores extra keys → no framework-code coupling) and `discord-send.js:136-161` (sender already keys webhooks by env-var name → config-driven selection reshapes the existing scan). Single sender code path, default list `[DISCORD_WEBHOOK_URL]`, explicit error on an unset named variable. Phase stays `P-synth`.
