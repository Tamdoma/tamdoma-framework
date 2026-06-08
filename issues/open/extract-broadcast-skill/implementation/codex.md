# Position

Codex recommends treating the implementation as a two-part migration with a hard ordering rule: first create and prove the global `broadcast-issue` skill, then remove the framework-owned broadcaster and its deterministic scaffolding in one self-consistent cleanup pass. The current implementation brief is still scaffold text, so this position derives the executable shape from the synthesized planning decision and the live code surfaces rather than from an already-authored execution plan. (`issues/open/extract-broadcast-skill/planning/plan.md`, `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)

The lowest-complexity path is to reshape the existing sender rather than rewrite the Discord client from scratch. The current script already validates input, formats the one-summary-plus-bullets message, guards the 2000-character Discord limit, supports `--dry-run`, validates Discord webhook URLs, retries transient delivery failures, and sends all configured webhooks in parallel with `Promise.allSettled`; the framework-specific part is concentrated in the `hooks/infrastructure/paths` import and the hardcoded webhook env scan. (`.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)

The global sender should stay dependency-light and self-contained. It should not import `issues/.scripts/lifecycle.ts`, `parseIssuesConfig`, `.claude/hooks/infrastructure/paths`, or framework validation helpers, because the planning decision is specifically to make the broadcaster portable and LLM-run rather than framework-deterministic. (`issues/.scripts/lifecycle.ts`, `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)

The implementation should use `issues/config.yaml` only as plain project data for `broadcast.discord.webhook_env`, with a narrow exact reader for that block rather than the framework lifecycle parser. The lifecycle parser reads only `issues_root`, `scripts_dir`, `worktree_root`, `branch_prefix`, and `grounding`, so adding a `broadcast:` key is inert to lifecycle state handling. (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`)

The secret contract should remain: payload contains `summary` and `whats_new` only; webhook values are resolved from a gitignored global skill `.env` store plus process env, selected by env-var names listed in repo config. The old `SKILL.md` advertised `webhook_url`, but the live sender does not consume a payload field by that name, so preserving it would add a secret-bearing input surface without matching current behavior. (`.claude/skills/cast-broadcast-framework-update/SKILL.md`, `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)

# Recommended Direction

Build the new global skill in `C:/Users/ijura/.claude/skills/broadcast-issue/` first, then mirror the same non-secret files into `C:/Users/ijura/.codex/skills/broadcast-issue/`. The current global scan shows only `C:/Users/ijura/.codex/skills/cast-broadcast-framework-update/`, so implementation must not assume a pre-existing Claude-side broadcast skill. (`C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`)

For the sender, copy the existing script structure and replace only the framework-coupled pieces:

- Replace `require('../../../hooks/infrastructure/paths')` with self-contained skill-home discovery.
- Load one canonical secret store in `~/.claude/skills/broadcast-issue/.env` first, then `~/.codex/skills/broadcast-issue/.env`, then overlay process env.
- Replace `collectWebhookUrls()` with config-selected env-var names from `issues/config.yaml` at `broadcast.discord.webhook_env`, defaulting to `DISCORD_WEBHOOK_URL` when the block is absent.
- Keep the existing URL validation, input validation, formatting, dry-run, retry, message-length, and parallel fan-out behavior.
- Error by env-var name when a configured webhook variable is missing; never print the webhook value.

The global `SKILL.md` should be plain LLM-run prose: accept only `summary` and `whats_new`, run `bun scripts/discord-send.js`, document dry-run/live modes, and avoid the old handoff-v1, subroutine, workspace, log-path, `_shared`, and framework Task-lane contracts. The old skill is a framework skill with handoff and subroutine contracts, which is exactly the shape this extraction is removing. (`.claude/skills/cast-broadcast-framework-update/SKILL.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`)

After the global skill sends successfully, remove the framework broadcaster as one cleanup unit. Delete `.claude/skills/cast-broadcast-framework-update/`, `validate-broadcaster.ts`, and `broadcaster-config.ts`; remove the `broadcaster-config` priority key and validation-profile `broadcaster` entries; remove settings permissions and pre-approval text; regenerate `context-loading-coverage.md`; update docs and index rows that name the deleted skill; and keep the `cast` taxonomy because `cast-pbn-status-report` remains live and has its own package script. (`.claude/hooks/validation/validate-broadcaster.ts`, `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts`, `.claude/hooks/infrastructure/enforcement/engine.ts`, `.claude/hooks/infrastructure/validation-profile.ts`, `.claude/settings.json`, `.claude/hooks/tests/scan-context-loading.ts`, `package.json`)

Do not remove or weaken the general `cast` prefix machinery. The framework overview and package scripts still identify `cast-pbn-status-report` as a live cast skill, so this issue removes only the broadcaster, not the category. (`.claude/docs/llm-context.md`, `.claude/docs/reference-index.md`, `package.json`)

# Risks

1. Secret-store drift is the main operational risk. Creating two `.env` files, one under each agent home, would make broadcasts depend on which agent resolved the skill; the sender should resolve one canonical order across both homes and process env should overlay it. (`C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`)

2. The config reader can accidentally become too broad. A full YAML parser dependency would make the global skill less portable, while importing the framework lifecycle parser would reintroduce the coupling this issue exists to remove; the safe middle is a narrow reader for the exact `broadcast.discord.webhook_env` list shape. (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`)

3. Removing the framework skill before proving the global one would create a temporary no-broadcast state for `merge-issue`. The merge skill resolves any `*broadcast*` directory and prefers exact `broadcast-issue`, so the exact-name global skill should exist and dry-run/live verification should happen before deleting the framework copy. (`C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`)

4. The context-loading artifact is generated, but partial deletion is still dangerous. Deleting the skill folder as a unit and then running `bun run hooks:verify-libraries` lets `scan-context-loading.ts` regenerate the coverage table from live skills; leaving a half-deleted skill can fail on missing library files. (`.claude/hooks/tests/scan-context-loading.ts`, `package.json`)

5. Enforcement cleanup is intent-critical even when not every half-removal crashes. `engine.ts` allows only IDs in `RULE_PRIORITIES`, while `loadRules()` ignores unallowlisted files; that means stale rule/priority residue can be inert, but keeping it would violate the user's no-orphaned-deterministic-code outcome. (`.claude/hooks/infrastructure/enforcement/engine.ts`)

6. A live broadcast may be impossible without a real Discord secret in the local secret store or process env. That should block live verification explicitly rather than causing a fake success; `--dry-run` can still verify formatting and configured variable-name selection. (`.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)

# Simpler Alternative

The only simpler safe alternative is a narrower first implementation commit: create and verify `broadcast-issue` globally, add the `broadcast.discord.webhook_env` example to this repo's `issues/config.yaml`, and stop before deleting the framework broadcaster. That would reduce rollout risk, but it would not satisfy the approved planning outcome because deterministic framework scaffolding and stale references would remain. (`issues/open/extract-broadcast-skill/planning/plan.md`)

Codex does not recommend an additive-only permanent outcome. It leaves the old framework validation, settings permissions, docs rows, and skill folder in place while adding a second broadcaster, which is exactly the parallel path the planning decision rejected. (`issues/open/extract-broadcast-skill/planning/plan.md`, `.claude/settings.json`, `.claude/hooks/validation/validate-broadcaster.ts`)

# Checklist

### Global skill build

- [ ] Create `C:/Users/ijura/.claude/skills/broadcast-issue/SKILL.md`, `scripts/discord-send.js`, and `setup-guide.md`.
- [ ] Mirror `SKILL.md`, `scripts/discord-send.js`, and `setup-guide.md` byte-identically into `C:/Users/ijura/.codex/skills/broadcast-issue/`.
- [ ] Do not mirror real secret values; the `.env` secret store stays gitignored and resolved in `~/.claude` before `~/.codex`, with process env overlaying file values.
- [ ] Keep payload input to `summary` and `whats_new`; do not include a secret-bearing `webhook_url` contract in the new skill prose.
- [ ] Preserve existing sender behavior for message validation, Discord URL validation, dry-run, retries, 2000-character limit, and parallel fan-out.
- [ ] Replace hardcoded `DISCORD_WEBHOOK_URL[_N]` discovery with config-selected env-var names from `broadcast.discord.webhook_env`, defaulting to `DISCORD_WEBHOOK_URL` only when the block is absent.
- [ ] Print env-var names and delivery status, not webhook values.

### Project routing

- [ ] Add the non-secret `broadcast.discord.webhook_env` list to this repo's `issues/config.yaml`.
- [ ] Confirm `issues/.scripts/lifecycle.ts --self-test` and normal state parsing still pass with the extra config key.
- [ ] Verify a repo with no `broadcast:` block still resolves the accepted default variable name.
- [ ] Verify a repo with multiple configured names preserves simultaneous fan-out.

### Global skill verification before framework removal

- [ ] Run the Claude-home sender with `--dry-run` from this repo and confirm it reads the configured env-var names.
- [ ] Run the Codex-home sender with `--dry-run` and confirm it resolves the same canonical secret store.
- [ ] Run one live broadcast if a real webhook secret is available; if no secret is available, record the missing env-var names as the live-verification blocker.
- [ ] Confirm global `merge-issue` would resolve exact `broadcast-issue` before any old `*broadcast*` match.

### Framework removal

- [ ] Delete `.claude/skills/cast-broadcast-framework-update/`.
- [ ] Delete `.claude/hooks/validation/validate-broadcaster.ts`.
- [ ] Delete `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts`.
- [ ] Remove `'broadcaster-config': 31` from `RULE_PRIORITIES`.
- [ ] Remove `broadcaster` validator/profile entries from `validation-profile.ts`.
- [ ] Remove the settings permission and autoMode text for the old sender.
- [ ] Run `bun run hooks:verify-libraries` and commit the regenerated `.claude/hooks/tests/context-loading-coverage.md`.
- [ ] Remove or update reference-index, llm-context, domain-routing, naming, and orchestrator references that name `cast-broadcast-framework-update`.
- [ ] Repoint examples to `cast-pbn-status-report` where the example needs a surviving `cast` skill.
- [ ] Resolve the audit-deliverable broadcasting rule file and the merge-recipe coverage literal so no stale skill-name reference remains unless explicitly intentional.

### Verification

- [ ] `bun run hooks:typecheck`.
- [ ] `bun run hooks:verify-libraries`.
- [ ] `bun run hooks:verify`.
- [ ] `bun run docs:check-merge-recipe-coverage`.
- [ ] `bun run test:cast-pbn-status-report`.
- [ ] `bun run framework:verify`, or record the first concrete blocker with file, command, and error.
- [ ] `rg -n "cast-broadcast-framework-update|broadcast-framework-update|validate-broadcaster|broadcaster-config" .claude issues package.json` and confirm no unintentional references remain.
- [ ] Confirm no Discord webhook value appears in git diff, command output, issue artifacts, or setup docs.

## Rebuttal Addendum

Claude's implementation position usefully sharpens the sender work. Codex accepts the concrete correction that the copied `loadEnv()` cannot preserve the current manual parser's unconditional assignment, because the planning decision says process env overlays the file-loaded store; the port therefore needs non-overwrite semantics in both the dotenv and manual branches. (`.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`, `issues/open/extract-broadcast-skill/planning/plan.md`)

Codex also accepts Claude's stronger framing of `collectWebhookUrls()` as the only place the routing mechanism should change. The live sender already returns a `{ name, url }[]` list and sends that list with the existing validation, dry-run display, retry, and `Promise.allSettled` fan-out path, so the implementation plan should make the config-selected env-var list feed that same downstream array instead of adding a parallel dispatch path. (`.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)

The main correction to Claude's recommendation is the phrase "leave the rest byte-for-byte." That is safe as a behavioral constraint for the send path, but too literal for a global skill extraction. The copied file's header, environment comments, setup instructions, and old framework-update wording name the old `.claude/.env`, project-root `.env`, `DISCORD_WEBHOOK_URL_N` scan, and framework sender identity, so the implementation should preserve tested behavior while updating stale operator-facing text and error/help wording to the new `broadcast-issue` contract. (`.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`, `.claude/skills/cast-broadcast-framework-update/SKILL.md`)

Codex would also tighten Claude's config-reader direction into an execution-grade contract: support the block-list shape that this issue will add to `issues/config.yaml`, default to `DISCORD_WEBHOOK_URL` only when the file or block is absent, and hard-error when a present block is malformed or names an unset variable. That keeps the global skill self-contained without importing `parseIssuesConfig`, while respecting the lifecycle parser's current behavior of reading only its named lifecycle and grounding fields. (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`)

Finally, Codex rejects Claude's simpler alternative as a synthesis candidate. A process-env-only or single-home-only secret model may be smaller, but it reopens the already-settled dual-install drift concern; the execution plan should keep the canonical `~/.claude` then `~/.codex` lookup, with process env winning, because merge-issue uses the same home precedence when resolving the broadcast skill. (`C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`)

Net: Claude's low-level sender details should be merged into the final implementation plan, especially the non-overwriting env overlay test and the single-function routing rewrite. The final plan should phrase the port as "preserve behavior, update contracts" rather than "byte-for-byte except three edits," so implementers do not carry stale framework prose into the global skill.

## Addendum Log

- 2026-06-08: Placeholder file created during consult-issue create flow.
- 2026-06-08: Codex wrote the independent implementation position from the synthesized planning brief and live code surfaces, without reading the peer implementation position.
- 2026-06-08: Codex wrote the implementation rebuttal addendum against Claude's independent implementation position, accepting the sender-level env/config refinements while tightening stale-text and settled-secret-contract boundaries.
