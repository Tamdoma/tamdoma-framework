# Implementation Brief

## Inherited Intent Snapshot

**Requested change:** Remove the framework-owned `cast-broadcast-framework-update` skill and stand up a self-contained global skill `broadcast-issue` (in `~/.claude/skills/` and a `~/.codex/` mirror) that broadcasts to Discord with no framework dependency, routed per-project by each repo's `issues/config.yaml`.

**Execution outcome sought:** A reshaped copy of the live `discord-send.js` running from each global skill with the lone framework import removed, webhook selection driven by a non-secret `broadcast.discord.webhook_env` name list, and secrets resolved from that runtime's own gitignored `.env` overlaid by process env — with no runtime knowing about the other runtime's skill home.

**Why this implementation matters now:** The sender is already nearly standalone (one framework import), but framework validation/enforcement gate every broadcast and block use from other repos. Detangling makes broadcasting portable and removes the dead coupling once the skill leaves.

**Constraints and exclusions:** Option B (full removal + deterministic-code cleanup), not additive-only. Framework stays green (`bun run hooks:verify`, `framework:verify`). Do not weaken unrelated rules/profiles/taxonomy. Discord webhook *values* live only in a gitignored store, never printed or committed; *routing* is the non-secret env-var-name list in committed config. No payload `webhook_url` input. The global skill is LLM-run (no handoff lane, no PreToolUse injection, no enforcement rule).

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger:** Implementation positions synthesized; awaiting approval to execute.

## Implementation Scope

In scope:
- Reshape a copy of `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js` into `~/.claude/skills/broadcast-issue/scripts/discord-send.js` with three functional edits (framework import, `loadEnv`, `collectWebhookUrls`) and updated operator-facing text.
- Author runtime-local `SKILL.md` and `setup-guide.md` prose; create separate gitignored `.env` stores for Claude and Codex (documented, no committed secret).
- Install the Codex copy under `~/.codex/skills/broadcast-issue/`; keep `scripts/discord-send.js` byte-identical, while prose names only the local runtime path and each runtime owns its own `.env`.
- Add the reference `broadcast.discord.webhook_env` block to this repo's `issues/config.yaml`.
- Live-verify the global skill (including the overlay-precedence test), then remove the framework skill and all deterministic-code/settings/docs/test references as one self-consistent change.

Out of scope:
- The `cast` prefix taxonomy core (`cast-pbn-status-report` keeps it live). Only the two doc *examples* that name the deleted skill are repointed.
- `merge-issue` discovery wiring (already generalized to resolve `*broadcast*`, preferring exact `broadcast-issue`).
- Any Discord message format/wording change beyond dropping the framework handoff/log contract.

## Non-Goals

- Not building a generic notification framework or multi-service broadcaster.
- Not preserving the handoff-v1 / subroutine / workspace-log contract in the global skill.
- Not migrating historical broadcast logs under `.spec/broadcasting/`.

## Deliverables

1. `~/.claude/skills/broadcast-issue/scripts/discord-send.js` — self-contained sender (no `hooks/infrastructure/paths` import).
2. `~/.claude/skills/broadcast-issue/SKILL.md` — plain LLM-run skill (inputs `summary` + `whats_new`; runs the script; optional local log).
3. `~/.claude/skills/broadcast-issue/setup-guide.md` and `~/.claude/skills/broadcast-issue/.env` — Claude-local setup and secret store (env-var names → URLs; process-env overlay).
4. `~/.codex/skills/broadcast-issue/` — Codex-local setup, byte-identical sender script, and separate `~/.codex/skills/broadcast-issue/.env`; prose names only the Codex runtime path.
5. The reference `broadcast.discord.webhook_env` block in this repo's `issues/config.yaml`.
6. Framework removal commit(s): skill folder deleted; all deterministic-code/settings/docs/test references removed; verify chain green.

## Complexity Posture

Reshape the existing sender; do not rewrite the Discord client. The framework-specific surface is concentrated in the `paths` import and the hardcoded webhook scan — everything else (input/URL validation, formatting, 2000-char guard, dry-run, retry/backoff, `Promise.allSettled` fan-out, exit-1-on-any-failure) is reused verbatim as send-path behavior.

## Risks

1. **Overlay inversion (highest-value, lowest-visibility).** The live `loadEnv` has two branches that disagree on overwrite semantics: the dotenv branch does not override existing env (`discord-send.js:65`, dotenv default), but the manual branch writes `process.env[key] = value` unconditionally (`discord-send.js:103`). Each runtime now loads only its own local `.env`; either branch still must preserve shell/CI secrets. **Mitigation:** the non-overwrite guard on the manual branch (`discord-send.js:103`) is the mandatory load-bearing fix (`{ override: false }` on the dotenv branch is the explicit-but-already-default companion), proven by the Stage-3 sentinel-overlay test.
2. **`config.yaml` discovery from a foreign cwd.** Upward-search from `process.cwd()` means an invocation outside any repo finds no config and falls back to `['DISCORD_WEBHOOK_URL']`. That silent default is correct only for the *absent block* case; a *present* block naming an unset variable must still hard-error. Keep the two cases distinct in code.
3. **Hand-rolled YAML fragility.** A minimal extractor for `broadcast.discord.webhook_env` can mis-parse unusual indentation or inline-list syntax. **Mitigation:** support exactly the block-list form written into this repo's `issues/config.yaml` as the reference example; hard-error (do not guess) on a malformed block so a routing typo never degrades to the wrong server.
4. **Partial-folder deletion is the one fail-closed path.** Removing `SKILL.md` while leaving a required `libraries/...` file trips `library-path-missing` in `scan-context-loading.ts`. **Mitigation:** delete `.claude/skills/cast-broadcast-framework-update/` as a whole directory in one step, never file-by-file.
5. **`engine.ts` / rule-file half-removal.** Confirmed inert by the planning grounding (`ALLOWED_RULE_IDS` allowlist tolerates drift), but a half-edit still violates the "no orphaned references" outcome. **Mitigation:** edit `engine.ts` and delete the rule file in the same commit; re-grep `broadcaster-config` after.
6. **No live secret available.** A live broadcast can be impossible when no real Discord secret exists in the runtime-local `.env` or process env. **Mitigation (adopted from Codex Risk 6):** `--dry-run` still proves formatting and configured variable-name selection; the live send becomes an explicit recorded blocker (`Status: Blocked` / `Blocked by: no Discord secret available for live verification` / `Unblocks when: a real webhook value is present in the local .env or process env`) and the framework removal does **not** proceed. Never a forced or assumed-good removal.
7. **dotenv presence asymmetry.** The standalone skill home likely has no `dotenv` installed, so the `require('dotenv')` branch throws and the manual parser runs in practice — which is exactly why the non-overwrite guard must live on the manual branch (`discord-send.js:103`). The `{ override: false }` companion still belongs on the dotenv branch so behavior does not diverge between a machine that has dotenv and one that does not.

## Ordered Execution Structure

### Stage 1 — Reshape the sender (`~/.claude/skills/broadcast-issue/scripts/discord-send.js`)

Copy the live `discord-send.js`. Make three functional edits; preserve all send-path behavior; update stale operator-facing text (see Stage 2 note on "preserve behavior, update contracts").

1. **Drop the framework import.** Remove `require('../../../hooks/infrastructure/paths')` (`discord-send.js:32`) and the two `ENV_PATH_*` constants built from it (`:35-36`). Add `const os = require('os');`.
2. **Rewrite `loadEnv()` (`discord-send.js:54-108`).** Resolve the `.env` path beside the running skill (`path.join(path.dirname(__dirname), '.env')`). Load only that file. Set a key only when it is **not already present** in `process.env` (non-overwrite). Pass `{ override: false }` on the dotenv branch as the explicit companion. Net precedence: **process env wins, then the local runtime `.env`**.
3. **Rewrite `collectWebhookUrls()` (`discord-send.js:136-161`).** Walk up from `process.cwd()` to find `issues/config.yaml`; read **only** the nested `broadcast.discord.webhook_env` list with a narrow reader (no general YAML parser, no `parseIssuesConfig` import); default to `['DISCORD_WEBHOOK_URL']` when the file or block is absent; resolve each name from `process.env` and push `{ name, url }`; **hard-error naming the variable** when a listed name is unset (no silent skip, no fallback to the old `_N` scan). Preserve the existing sort and `{ name, url }[]` shape.
4. **Leave untouched:** `validateWebhookUrl`, `validateInput`, `formatMessage`, `sendToDiscord`, `sendWithRetry`, the dry-run block, the `Promise.allSettled` fan-out, and exit-`1`-on-any-failure (`discord-send.js:113-467`). A one-element list is one server; a many-element list is simultaneous fan-out, with zero change to the send loop.

### Stage 2 — Author the skill shell + mirror

- **`SKILL.md`** — plain LLM-run skill: inputs `summary` (<200 chars) + `whats_new` (≥3 items), matching the live `validateInput` contract (`discord-send.js:166-190`); run `bun scripts/discord-send.js`; document dry-run/live modes; optional local log. Drop handoff-v1 BLOCKING, subroutine/dispatch contracts, `_shared` refs, `workspace: broadcasting`, `.spec/...` output paths, `disable-model-invocation`.
- **`setup-guide.md`** — document the runtime-local gitignored `.env` (env-var name → URL), process-env overlay, and the per-project `broadcast.discord.webhook_env` routing block.
- **Create separate gitignored `.env` stores** for `~/.claude/skills/broadcast-issue/.env` and `~/.codex/skills/broadcast-issue/.env` (document the vars; do not commit a real secret).
- **Add the reference `broadcast.discord.webhook_env` block** to this repo's `issues/config.yaml`.
- **Install the Codex copy** under `~/.codex/skills/broadcast-issue/`; keep the sender script byte-identical, but keep runtime prose and `.env` local to that runtime.

**Preserve behavior, update contracts (not "byte-for-byte").** The send-path *logic* stays verbatim, but the copied file's header, environment comments, setup/help strings, and framework-update wording still name the old `.claude/.env`, project-root `.env`, the `DISCORD_WEBHOOK_URL_N` scan, and the framework sender identity. Update that stale operator-facing text and error/help wording to the new `broadcast-issue` contract so no framework prose is carried into the global skill. The "leave the rest byte-for-byte" framing applies to the *tested send path*, not to operator-facing prose.

### Stage 3 — Live verification gate (before any framework removal)

- `--dry-run` from this repo; confirm it reads the configured env-var names from `broadcast.discord.webhook_env`.
- **Overlay-precedence test (mandatory):** export a sentinel `DISCORD_WEBHOOK_URL`; confirm the `.env` value does **not** replace it. This is the only test that proves the non-overwrite guard; every dry-run and every machine without an exported secret behaves identically whether the guard is present or not.
- Run the `~/.codex` copy; confirm it resolves only the Codex-local `.env` and contains no Claude-home references.
- Confirm global `merge-issue` resolves and invokes exact `broadcast-issue` from a repo context.
- **Live broadcast** if a real webhook secret is available; **otherwise** record the explicit blocker (Risk 6) and do **not** proceed to removal.

### Stage 4 — Atomic framework removal (one self-consistent change)

- Delete `.claude/skills/cast-broadcast-framework-update/` as a whole directory.
- Delete `.claude/hooks/validation/validate-broadcaster.ts`.
- Delete `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts` **and** remove `'broadcaster-config': 31` from `engine.ts` `RULE_PRIORITIES`.
- Remove the three `broadcaster` phase-profile entries **and** the `'broadcaster':'quality'` category entry from `validation-profile.ts`.
- Run `bun run hooks:verify-libraries`; commit the regenerated `context-loading-coverage.md` (the row drops automatically on whole-folder deletion).
- Remove the `settings.json` permissions allow entry + autoMode pre-approval sentence; remove the two `checksums.json` entries (regenerate via `generate-checksums.ts` if canonical).
- Remove `reference-index.md:44`, `llm-context.md:82`, `domain-routing.md:60`.
- Repoint the two `cast` examples that name the deleted skill to `cast-pbn-status-report`: `naming-convention.md` and `orchestrator.md` (~line 48). Do **NOT** remove the `cast` row/category.
- Resolve `test-audit-deliverable/libraries/rules/broadcasting.md` (delete vs leave inert).
- Optional: drop the dead `cast-broadcast-framework-update` literal in `check-merge-recipe-coverage.ts:27`.
- **Preservation guard (Path A settled):** do **NOT** touch the `cast` taxonomy core — `skill-registry.ts`, `skill-naming.ts`, `validate-spec-path.ts`, `phase-actor.ts`, `principles-cast.md`, `test-git-messages.ts` — because the live `cast-pbn-status-report` depends on it.

### Stage 5 — Verify green

- `bun run hooks:typecheck` → `bun run hooks:verify` → `bun run framework:verify` (or its broadcast-relevant sub-targets: `hooks:verify-libraries`, `docs:check-merge-recipe-coverage`, `hooks:selftest` incl. `test-rule-pipeline-order.ts`, `test-git-messages.ts`).
- Confirm the new `broadcast:` key leaves `parseIssuesConfig` unaffected (`lifecycle.ts:205-214` reads only its named fields).
- Grep for residual `cast-broadcast` / `broadcast-framework-update`; confirm only intentional matches remain.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-08
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: QA rechecked the C-fix repair pass and found no blocking findings. Both sender copies use the singular absent-config default, current plan text describes separate runtime-local `.env` stores, and the installed skills remain independent.

#### Fix Checklist
- [x] Restore the absent-config default to singular `DISCORD_WEBHOOK_URL` in both global sender copies.
  - [x] Update `DEFAULT_WEBHOOK_ENV_NAMES` in `C:/Users/ijura/.claude/skills/broadcast-issue/scripts/discord-send.js`.
  - [x] Update `DEFAULT_WEBHOOK_ENV_NAMES` in `C:/Users/ijura/.codex/skills/broadcast-issue/scripts/discord-send.js`.
  - [x] Update the malformed-block example text in both sender copies so it no longer teaches `DISCORD_WEBHOOK_URL_1`.
  - [x] Re-run a dry-run from a directory without `issues/config.yaml` and verify it selects exactly `DISCORD_WEBHOOK_URL`.
- [x] Clean up stale issue-plan text that still describes the superseded shared-secret design.
  - [x] Update active scope/deliverables/checklists/done-means text to describe separate runtime-local `.env` stores and runtime-local prose.
  - [x] Leave historical addendum-log entries intact, but make the current contract unambiguous.
- [x] Cross-runtime references are absent after the separation repair: the Codex skill has no `.claude`/`Claude` references, and the Claude skill has no `.codex`/`Codex` references.
- [x] Configured-route dry-run from this repo selects `TAMDOMA_FRAMEWORK_DISCORD_WEBHOOK_URL` without printing a secret.

QA pass completed on 2026-06-08.

Findings:
- Fixed: both global `setup-guide.md` copies contained the real Discord webhook URL value. QA replaced those URLs with `https://discord.com/api/webhooks/<id>/<token>` placeholders and verified the setup guides no longer match any URL value in the canonical `.env`.
- Fixed: the manual `.env` parser used an own-property check that lets Bun-inherited process env values be overwritten by file values. QA changed both global sender copies to preserve any non-`undefined` `process.env[key]` and verified the non-dry-run overlay sentinel fails before send.
- No repo-scoped residual references were found for `cast-broadcast-framework-update`, `broadcast-framework-update`, `validate-broadcaster`, or `broadcaster-config` outside this issue artifact.
- `framework:verify` remains blocked by the pre-existing `contracts:verify` image-coverage artifacts failure reported by the implementer; QA did not mark the umbrella check complete.

Verified checklist:
- [x] Global `scripts/discord-send.js` is byte-identical between `~/.claude/skills/broadcast-issue/` and `~/.codex/skills/broadcast-issue/`; `SKILL.md` and `setup-guide.md` are runtime-local, and separate `.env` files exist in both homes.
- [x] Dry-run from the issue worktree reads `broadcast.discord.webhook_env` and selects `TAMDOMA_FRAMEWORK_DISCORD_WEBHOOK_URL` without printing the webhook URL.
- [x] Two-name block-list dry-run selects both configured env names and reports `Webhooks: 2`.
- [x] Missing `issues/config.yaml` defaults to `DISCORD_WEBHOOK_URL`; a present block naming an unset variable hard-errors with the variable name.
- [x] Process env overlays the running skill's local `.env` store; invalid process-env sentinels fail validation before any send.
- [x] Live broadcast was reported successful with Discord status 204 by the implementer before QA; QA did not send another live broadcast.
- [x] Post-QA live broadcast succeeded with Discord status 204 after the setup-guide redaction and process-env loader fixes.
- [x] `bun issues/.scripts/lifecycle.ts --self-test` and `bun run hooks:verify-libraries` pass in the issue worktree.

### Review - Claude

- Last review date: 2026-06-08
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8
- Addendum authored by: Claude
- Issue state: C-fix
- Merge readiness: ready for independent check
- Summary: Re-review of the post-approval "separate runtime env stores" reimplementation. The independence correction is implemented correctly — each installed sender derives its own local `.env` from `__dirname` and loads only that file, the two `discord-send.js` copies stay byte-identical, and `SKILL.md`/`setup-guide.md` differ only in the runtime path token. The later repair pass resolved the doc/code divergence on the absent-config default.

#### Fix Checklist
- [x] Resolve the `DEFAULT_WEBHOOK_ENV_NAMES` doc/code divergence in the shipped deliverable.
  - [x] Live code sets `DEFAULT_WEBHOOK_ENV_NAMES = ['DISCORD_WEBHOOK_URL']` in both home copies, and the malformed-block example now uses `DISCORD_WEBHOOK_URL`.
  - [x] Re-run a dry-run from a directory with no `issues/config.yaml` and confirm it selects exactly `DISCORD_WEBHOOK_URL`.
- [x] Concur with Codex's open item: the active plan text above now describes the separated runtime-local `.env` design.

#### Verified Independently (re-review of the env-store separation)
- [x] Independence correction implemented correctly: `ENV_PATH = path.join(path.dirname(__dirname), '.env')` resolves to the `.env` beside the running skill, and `loadEnv()` loads only that single file with the non-overwrite guard (`process.env[key] === undefined`) on the manual branch and `{ override: false }` on the dotenv branch — process env still wins and neither copy references the other runtime's path. `collectWebhookUrls()` reads `broadcast.discord.webhook_env` via the narrow block-list reader and hard-errors naming any unset listed variable.
- [x] The send path (`validateWebhookUrl`, `validateInput`, `formatMessage`, `sendToDiscord`, `sendWithRetry`, dry-run, `Promise.allSettled` fan-out, exit-1-on-any-failure) is preserved verbatim in logic; the load-bearing overlay guard is confirmed by code inspection at the manual branch.
- [x] `scripts/discord-send.js` is byte-identical between `~/.claude/skills/broadcast-issue/` and `~/.codex/skills/broadcast-issue/`; `SKILL.md` and `setup-guide.md` now differ only in the `~/.claude` vs `~/.codex` path token so each names only its own runtime, and a separate local secret file exists in each home.
- [x] Both `setup-guide.md` copies carry only `https://discord.com/api/webhooks/<id>/<token>` placeholders; a repo-wide scan for a real Discord webhook token returns no matches; `issues/config.yaml` adds only the env-var name `TAMDOMA_FRAMEWORK_DISCORD_WEBHOOK_URL`, never a value.
- [x] Stage-4 removal is complete and self-consistent: whole-folder deletion of `cast-broadcast-framework-update/`, `validate-broadcaster.ts`, `broadcaster-config.ts` plus its `engine.ts` priority key, the three `validation-profile.ts` profile entries plus the category-map entry, the `test-audit-deliverable` broadcasting rule plus its two bindings, the settings/checksums/index/llm-context/domain-routing references, and the dead `check-merge-recipe-coverage.ts` literal. The `cast` taxonomy core is untouched and the two doc examples are repointed to `cast-pbn-status-report`.
- [x] `bun run hooks:typecheck` and `bun run hooks:verify` pass in the worktree (32 enforcement tests, 64 skills classified, mojibake clean, libraries coverage regenerated).

#### Residual Risk (not a required fix for this issue)
- `framework:verify` exits non-zero only at `contracts:verify`, with 8 findings in landing-page/website blueprints (`image coverage report` / `approved_image_sources`). The identical failure reproduces on the clean main checkout (`402825d7`), so it is pre-existing and unrelated to this extraction; recommend tracking it as a separate issue rather than blocking this merge.
- `checksums.json` regeneration on a stale base re-hashed ~150 lines of files unrelated to broadcasting. This is the authorized `generate-checksums.ts` outcome and is required for an accurate manifest, but it enlarges the diff and is potential merge-conflict surface if main's checksum manifest shifts before merge.

## Implementation Blocker

Status: Resolved at Stage 3.

Resolved by: `TAMDOMA_FRAMEWORK_DISCORD_WEBHOOK_URL` is now present in each runtime-local global skill `.env` store and the implementer reported a live Discord broadcast success with status 204.

Remaining umbrella verification note: `framework:verify` is not marked complete because its `contracts:verify` failure reproduces in the clean control checkout and is treated as pre-existing.

## Regression Checklist

- [x] `validateWebhookUrl`, `validateInput`, `formatMessage`, `sendToDiscord`, `sendWithRetry`, dry-run, `Promise.allSettled` fan-out, and exit-1-on-any-failure behave identically to the framework sender (`discord-send.js:113-467`).
- [x] Single-name list → one server; multi-name list → simultaneous fan-out, unchanged send loop.
- [x] Absent `broadcast:` block → silent default `['DISCORD_WEBHOOK_URL']`; present block naming an unset var → hard error that names the variable.
- [x] Overlay precedence: process env > the running skill's local `.env` (sentinel test passes).
- [x] `~/.codex` copy resolves only its local `.env`; `~/.claude` copy resolves only its local `.env`.
- [x] No Discord webhook value appears in git diff, command output, issue artifacts, or setup docs.
- [ ] `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` pass after removal. (`framework:verify` remains blocked by the pre-existing `contracts:verify` image-coverage artifacts failure; the implementer reported the other listed checks pass.)
- [x] `parseIssuesConfig` and the lifecycle config round-trip selftest unaffected by the `broadcast:` key.
- [x] No unintentional residual `cast-broadcast-framework-update` / `validate-broadcaster` / `broadcaster-config` references.

## Rollout Notes

Build-then-atomic-removal. The global skill must exist and pass the Stage-3 verification gate (including the overlay test and either a live broadcast or an explicit blocker) before any framework deletion. The one hard fail-closed path is a partial folder deletion — delete the skill folder as a unit. If no live secret is available, stop at Stage 3 with the recorded blocker; do not proceed to Stage 4.

## Done Means

Broadcasting is portable and framework-independent: the reshaped sender runs from `~/.claude` and `~/.codex` with no framework import, selects webhooks from `issues/config.yaml`, resolves secrets from the running runtime's local `.env` overlaid by process env, and neither installed skill knows about the other runtime; the framework is clean and green; `merge-issue` uses the new global skill with zero framework coupling remaining.

## Grounding Anchors

- `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`
- `.claude/skills/cast-broadcast-framework-update/SKILL.md`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/hooks/validation/validate-broadcaster.ts`
- `.claude/hooks/infrastructure/enforcement/rules/broadcaster-config.ts`
- `.claude/hooks/infrastructure/enforcement/engine.ts`
- `.claude/hooks/infrastructure/validation-profile.ts`
- `.claude/hooks/tests/scan-context-loading.ts`
- `.claude/hooks/tests/context-loading-coverage.md`
- `.claude/workflow/scripts/check-merge-recipe-coverage.ts`
- `issues/.scripts/lifecycle.ts`
- `issues/config.yaml`
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`
- `.claude/settings.json`
- `.claude/docs/reference-index.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/naming-convention.md`
- `.claude/workflow/orchestrator/domain-routing.md`
- `.claude/skills/test-audit-deliverable/libraries/rules/broadcasting.md`
- `package.json`

## Doc/Code Tensions

- The old broadcaster `SKILL.md` advertises a payload `webhook_url`, but the live sender reads zero `webhook_url` tokens from its payload; resolved: the global skill excludes the payload `webhook_url` input entirely (runtime-local `.env` → process env only). (`.claude/skills/cast-broadcast-framework-update/SKILL.md`, `.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)
- The live `loadEnv` branches disagree on overwrite semantics — dotenv non-overwriting (`discord-send.js:65`), manual unconditional (`discord-send.js:103`) — masked today by single-file load with early return (`:56-57,66`). Resolved: the port must make the manual branch non-overwriting so each runtime-local load yields process env > local `.env`; the `{ override: false }` dotenv companion is explicit but already the default. (`.claude/skills/cast-broadcast-framework-update/scripts/discord-send.js`)
- Post-approval operator correction superseded the dual-home secret-store design: Claude and Codex global skill homes must be independent and must not know about each other's `.env` paths. Resolved: each installed sender now derives `ENV_PATH` from its own running skill directory and loads only that single local `.env`; runtime-specific prose names only the same runtime's skill path. (`C:/Users/ijura/.claude/skills/broadcast-issue/`, `C:/Users/ijura/.codex/skills/broadcast-issue/`)
- The separated global senders now default to singular `DISCORD_WEBHOOK_URL` when no `issues/config.yaml` is present, matching the plan and skill/setup prose. This resolved the post-approval behavior divergence found in review. (`C:/Users/ijura/.claude/skills/broadcast-issue/scripts/discord-send.js`, `C:/Users/ijura/.codex/skills/broadcast-issue/scripts/discord-send.js`)
- `parseIssuesConfig` reads only `issues_root`/`scripts_dir`/`worktree_root`/`branch_prefix`/`grounding` (`lifecycle.ts:205-214`) and does not reject extra keys, so a `broadcast.discord.webhook_env` block is inert to framework code; the global skill reads it as plain data. (`issues/.scripts/lifecycle.ts`)
- `engine.ts` builds `ALLOWED_RULE_IDS` from `RULE_PRIORITIES` and `loadRules()` admits only allowlisted IDs (`engine.ts:50,75`), so an orphan priority key or rule file is silently inert — the Tier-2 removals are completeness/hygiene, not a gate-forced crash. (`.claude/hooks/infrastructure/enforcement/engine.ts`)
- `scan-context-loading.ts` regenerates `context-loading-coverage.md` every run with no `git diff --exit-code` wrapper in the verify chain, so a clean whole-folder deletion drops the row and passes; the one fail-closed path is a *partial* deletion that leaves `SKILL.md` without a required library file. (`.claude/hooks/tests/scan-context-loading.ts`)
- `check-merge-recipe-coverage.ts:27` names `cast-broadcast-framework-update` in its regex but ORs with `\bbroadcast\b`, so coverage survives the rename — optional cleanup, not a blocker. (`.claude/workflow/scripts/check-merge-recipe-coverage.ts`)

## Addendum Log

- 2026-06-08: Implementation scaffold created during consult-issue create flow. Pending planning approval before authoring.
- 2026-06-08: Implementation synthesis. Both consultant independent positions plus both rebuttal addendums merged into one execution brief. Full convergence on the build-then-atomic-removal sequence, the three-edit sender reshape (drop framework import, non-overwriting dual-home `loadEnv`, config-driven `collectWebhookUrls`), the narrow config reader with no payload `webhook_url`, and the byte-identical `~/.codex` mirror minus `.env`. Two refinements folded in: (1) the load-bearing fix is the non-overwrite guard on the manual branch (`discord-send.js:103`), proven by a mandatory sentinel-overlay test (Claude's sharpening, accepted by Codex); (2) "preserve behavior, update contracts" replaces "byte-for-byte" so stale operator-facing prose/comments/help/error text is updated to the `broadcast-issue` identity (Codex's correction). One concession carried: no live secret degrades live verification to an explicit `Status: Blocked`, not a forced removal (Codex Risk 6). No residual fork; phase advances to `I-synth` pending approval to execute.
- 2026-06-08: Implementation pass built the global `broadcast-issue` skill in both `~/.claude` and `~/.codex`, added this repo's non-secret `broadcast.discord.webhook_env` routing block, passed dry-run/config-selection checks, passed the process-env-over-file overlay sentinel check, and stopped before framework removal because no real value is configured for `TAMDOMA_FRAMEWORK_DISCORD_WEBHOOK_URL`.
- 2026-06-08: QA reviewer pass fixed two global-skill defects discovered during review: setup guides had real webhook URL values instead of placeholders, and the manual `.env` loader's own-property guard let Bun-inherited process env values be overwritten. QA reverified setup-guide redaction, mirror parity, config selection, single/multi env-name dry-runs, absent/default and present/unset config behavior, overlay precedence, lifecycle self-test, and context-loading coverage regeneration. Codex then reran the live sender after those QA fixes and received Discord status 204, and reran the invalid process-env sentinel to confirm it fails validation before send.
- 2026-06-08: Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex. Contract review found no blocking findings, confirmed merge readiness at `C-ready`, and left state unchanged awaiting explicit operator approval for the merge phase. `framework:verify` still fails only at the pre-existing `contracts:verify` image-coverage artifact findings reproduced in the clean control checkout.
- 2026-06-08: Review - Claude. Checked by agent: Claude. Checker LLM: claude-opus-4-8. Addendum authored by: Claude. Independent contract review of the Codex implementation. Verified the three Stage-1 sender edits, send-path preservation, the byte-identical `~/.claude`/`~/.codex` mirror with `.env` only under `~/.claude`, setup-guide secret redaction (repo-wide scan finds no real webhook token), and the complete self-consistent Stage-4 framework removal with the `cast` taxonomy core preserved. `hooks:typecheck` and `hooks:verify` pass in the worktree. No required fixes. Composed target is merge-ready; held at `C-ready` awaiting explicit operator approval. Residual risk recorded: `framework:verify`'s lone `contracts:verify` red is pre-existing (reproduced on the clean main checkout) and unrelated to this issue, and the `checksums.json` regeneration bundled unrelated drift correction.
- 2026-06-08: Post-approval correction - Codex. Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex. Operator corrected the secret-store requirement: Claude and Codex installed skills must be separate and must not know each other's `.env` paths. Codex changed both global sender copies to load only the `.env` beside the running skill, updated runtime-local prose in both `SKILL.md` and `setup-guide.md`, created the separate Codex `.env`, added this repo's routed `TAMDOMA_FRAMEWORK_DISCORD_WEBHOOK_URL` name to both local env files without printing secret values, and verified clean cross-runtime scans plus dry-run success for both runtime copies. The prior `D-merge` approval is superseded for review purposes; re-check before running merge.
- 2026-06-08: Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex. Re-check after rewinding the control state to `C-ready` found two required fixes: both separated sender copies default to `DISCORD_WEBHOOK_URL_1`/`DISCORD_WEBHOOK_URL_2` when no `issues/config.yaml` is present instead of the specified singular `DISCORD_WEBHOOK_URL`, and active plan text still contains the superseded one-canonical-`.env`/no-Codex-`.env` contract. Configured-route dry-run and cross-runtime-reference scans passed. Issue routed to `C-fix`.
- 2026-06-08: Review - Claude. Checked by agent: Claude. Checker LLM: claude-opus-4-8. Addendum authored by: Claude. Re-review of the post-approval "separate runtime env stores" reimplementation. Confirmed the independence correction is implemented correctly: each sender derives `ENV_PATH` from its own `__dirname` and loads only its local `.env`; the two `discord-send.js` copies are byte-identical; `SKILL.md`/`setup-guide.md` differ only in the runtime path token; a separate local secret file exists in each home; secret hygiene holds (no real webhook token in the repo or the Claude-home guide); single canonical issue root, no prefix drift. Independently corroborated Codex's `DEFAULT_WEBHOOK_ENV_NAMES` finding (`scripts/discord-send.js:35` defaults to `DISCORD_WEBHOOK_URL_1`/`_2` while JSDoc `:22` and `setup-guide.md:56` say `DISCORD_WEBHOOK_URL`) and concur with Codex's stale-plan-text item, which also covered my own prior subsection's now-superseded dual-home claims (corrected in place). Composed target is `C-fix`, which already matched the live control-root state (Codex's prior re-check had moved it from `C-ready`); held without re-transitioning per the no-self-loop rule. Residual risk unchanged: pre-existing `contracts:verify` red and `checksums.json` drift.
- 2026-06-08: C-fix repair pass. Codex restored both installed sender copies to the singular absent-config default `DISCORD_WEBHOOK_URL`, updated the malformed-block example text, added `DISCORD_WEBHOOK_URL` to both runtime-local `.env` stores without printing secret values, and refreshed current plan sections/checklists/done-means to describe the separated runtime-local `.env` design. Verified no-config dry-runs for both copies select exactly `DISCORD_WEBHOOK_URL`, configured-route dry-runs select `TAMDOMA_FRAMEWORK_DISCORD_WEBHOOK_URL`, process-env sentinels override local `.env` values and fail before send, cross-runtime reference scans are clean, sender scripts remain byte-identical, and no real webhook URL appears outside excluded `.env` files.
- 2026-06-08: Review - Codex. Checked by agent: Codex. Checker LLM: GPT-5 Codex. Addendum authored by: Codex. QA rechecked the C-fix repair pass against the active contract and found no blocking findings. Verified both installed sender copies select singular `DISCORD_WEBHOOK_URL` with no `issues/config.yaml`, select `TAMDOMA_FRAMEWORK_DISCORD_WEBHOOK_URL` from the issue worktree route, remain byte-identical, load separate runtime-local `.env` stores, have clean cross-runtime reference scans, and have no real Discord webhook URL outside excluded `.env` files. Control-root state advanced from `C-fix` to `C-ready`; merge remains awaiting explicit operator approval.
