# Territory map: lean-check-classes (slot C)

Chart 4 of 13. Job (split 2a): cut blocking checks by class where the check touches no walk state, propose the N3 protection list, settle hook crash policy, present in-scope outcome checks by name, and apply the 4a deterministic-code rule to quality judges outside `dev-build-astro` and `dev-build-emdash`.

**Core finding from live records:** Hook wording checks are not what stops work — under the default `balanced` profile none of them block. Real pain comes from five sources: (1) one startup crash bug causing 100% of framework hook crashes (76/76 in `.git/tamdoma-blocks.jsonl`, 131 across consumers), (2) `fork-scratch` (86 consumer stops, 86.7% wrong), (3) `spec-path-malformed` (38 consumer stops, pure form), (4) `selection-writer` regex false stops on read-only and git commands (17/17 wrong in framework despite being classed "protection"), and (5) bookkeeping fields inside mixed validators (`validate-handoff-schema.ts`, `contracts-verify.ts`). Meanwhile, six dead/deprecated validators and six warn-only validators remain wired, adding code, tests, and crash surface for zero runtime guard.

---

## 1. Inventory and boundary

### Mechanical boundary test

1. **Walk-state test -> `lean-walk-control`:** Does the check read or mutate walk/phase/dispatch state (`.hook-state.json`, `hook-state-*.ts`, `orchestrator/state.md` progression/checkpoint/revision fields, `session-lease.json`, `phase-actor.ts`, `blueprint-resolution.ts`, `residue-triage.ts`, `effort-evidence.ts`, `exit-refusal.ts`, or `posttool/skill-completion.ts` completion codes)? If yes, move to `lean-walk-control`. Exception: protection guards on `state.md` and worker scope are listed in N3 here so chart 5 inherits a settled protection floor.
2. **Build-lane test -> `lean-astro-lane`:** Does the gate or checker sit inside `.claude/skills/dev-build-astro/` or `.claude/skills/dev-build-emdash/`, or couple directly to Astro's template-family extractor? If yes, move to `lean-astro-lane`.
3. **In scope -> `lean-check-classes`:** Everything else that blocks or warns, plus N3 confirmation and hook crash behavior.

### Surface inventory

| Surface | Total today | Stays in `lean-check-classes` | Moves to `lean-walk-control` | Moves to `lean-astro-lane` / other |
|---|---:|---|---|---|
| `.claude/hooks/validation/` | 26 files | **17 files:** 6 warn-only (`validate-body-blocks`, `validate-section-contract`, `validate-yaml-frontmatter`, `validate-log-size`, `validate-tool-budget`, `skill-naming`); 2 dead/deprecated (`validate-state-transition`, `validate-batch`); 3 verify-test-only (`validate-handoff-fixtures`, `validate-producer-consumer-bindings`, `validate-write-lane-reachability`); 1 friction (`validate-fork-scratch`); 2 pure N3 (`validate-deploy-accounts`, `validate-partner-identity`); 3 mixed (`validate-spec-path`, non-walk-state half of `validate-handoff-schema`, form half of `validate-log-route`) | **9 files:** `business-write-gate` (N3), `validate-orchestrator-work` (mixed N3/walk), `validate-progression-tuple` (N3), `validate-selection-fields` (N3), `validate-phase-sequence`, `validate-parallel-execution`, `validate-photo-intake`, `validate-video-intake`, `freshness-predicates` | 0 |
| `.claude/hooks/infrastructure/enforcement/rules/` | 9 files | **3 files:** `browser-path-policy` (46L), `context-embed` (170L), `manifest-enforcement` (192L, mixes path-escape protection + unit-pending check) | **6 files:** `checkpoint-gate` (N3), `user-phase-gate` (N3), `verification-gate-failure`, `phase-sequence`, `parallel-execution`, `handoff-schema` (wrapper reading `hook-state`) | 0 |
| Dead hook infra/scripts | 4 files | **4 files:** `infrastructure/check-skill-deps-sync.ts` (174L), `infrastructure/phase-precondition.ts` (33L), `scripts/effort-preflight.ts` (53L), `scripts/validate-wireframe-contract.ts` (150L) | 0 | 0 |
| Registered hooks (`.claude/settings.json`) | 15 entries (12 scripts) | `index.ts`, `pretool-personal-browser.ts` (N3), `pretool-read.ts` (`artifact-size`/`artifact-read` half), `pretool-bash-lease.ts` (`selection-writer` regex half), `typed-entry.ts` (stateless slash-command refusal; coordinate with chart 5) | `pretool-skill.ts` (lease, dispatch, inline reconcile, `effort-guard`, `host-version`), `pretool-agent.ts`, `pretool-handback.ts`, `pretool-read.ts` (scope/business guards), `pretool-bash-lease.ts` (lease + `worker-command-*`), `userprompt-controls.ts`, `posttool/*`, `subagentstop-skill.ts` | 0 |
| `.claude/settings.json` `permissions.deny` | 35 rules | **35 rules:** all N3 protection (secrets and destructive shell commands) | 0 | 0 |
| `verification-gates.json` | 55 gates (9 files; `dev-build-astro` grew from 21 to 23) | **14 gates (6 files):** `arch-create-analytics-config` (1), `arch-create-wireframe` (2), `design-create-design-system` (4), `design-satellite-homepage` (1), `dev-create-pitch` (3, N1-pending), `write-satellite-content` (3) | **1 gate (1 file):** `dev-render-satellite` `photos-placed-this-visit` (`check-photo-gate.ts` reads `phase_entered_at` via `phase-actor.ts`) | **40 gates (2 files) -> `lean-astro-lane`:** `dev-build-astro` (23), `dev-build-emdash` (17, N1-pending) |
| Skill checkers outside Astro/EmDash | ~30 scripts | Audited in Section 7 (`check-writing-pages.ts`, `check-review-edit.ts`, `write-research-voc/scripts/check-*.ts`, `test-audit-design-impeccable/kit/scripts/*`, `verify-local-business-coverage.ts`, satellite checkers) | `seal-copy-review.ts` (reads `log-facts`) | `design-create-compositions/scripts/*` & `check-review-edit.ts` `deriveWebsiteFindings` -> `lean-astro-lane` |
| `HALT:` codes in `.claude/` | 316 distinct (`[A-Z][A-Z0-9_]{2,}`: 82 code, 249 md, **234 md-only**, 67 code-only, 15 both) | Only code-emitted `HALT:` codes inside scripts cut here | `posttool/skill-completion.ts` `HALT` log parsing | 234 prose-only `HALT:` codes -> `lean-skill-text` (chart 10) |
| Repo verify scanners (`package.json`) | 8 scanners + 3 `tsc` configs | `contracts-verify.ts` (1,135L), `scan-skill-shape.ts` (892L), `scan-section-shape-alignment.ts` (548L), `scan-mojibake.ts`, `scan-context-loading.ts`, `integrations/verify.ts` (132L), `verify-spec-contracts.ts` (200L), `tsconfig.{hooks,skills,fingerprint}.json` | 0 | `scan-section-shape-alignment.ts` revisits in `lean-astro-lane` if composition bridge changes |

**Two live-code corrections to earlier maps:**
- `validate-state-transition.ts` is marked `protection` in `.claude/scoreboard/class-table.ts`, but `.claude/hooks/index.ts` **never passes `previousState`** to `preWriteValidation()` in hook or CLI mode (confirmed by `git grep previousState` and comments in `validate-progression-tuple.ts` and `validate-selection-fields.ts`). It cannot run in production.
- `validate-handoff-schema.ts` (1,718L) mixes all four tiers: N3 protection, objective input presence, walk-state rules, and trivial form checks. It must be split rather than moved or deleted whole.

---

## 2. Live pain and fix-loop baseline

### A. Framework ledger (`.git/tamdoma-blocks.jsonl`, 2026-10-16 to 2026-12-04)

9,777 rows total (0 parse errors): 9,639 `test_run: "bun-test"` (`7,589 enforcement-error`, `2,050 log-route`) and **138 real** (`test_run: null`: 110 hook + 28 `contracts-verify`; 4 more than the 134 cited in earlier maps).

| Source / Rule / Code | Real | Reading from inspecting every real row |
|---|---:|---|
| `hook / fail-closed / pretool-write-error` | 55 | **100% crash (false stop):** every row is `detectRepoRoot()` in `.claude/skills/_shared/libraries/repo-paths/index.ts` throwing a `CLAUDE_PROJECT_DIR` vs `cwd` git-checkout mismatch during `ensureSpecExists()` before stdin is read. |
| `hook / fail-closed / pretool-skill-error` | 20 | **100% crash (false stop):** exact same `CLAUDE_PROJECT_DIR` vs `cwd` mismatch throw. |
| `hook / file-read-scope / agent-lookup-failed` | 1 | **100% crash (false stop):** exact same mismatch (`framework` vs `akrogon`, 2026-12-04). |
| `hook / bash-lease / selection-writer` | 17 | **100% false stop:** 16 read-only commands (`grep`, `sed`, `cat`, `wc`) and 1 `git add && git commit` naming `select-mockup.ts` or `approve-checkpoint.ts`. Zero bypass attempts. |
| `hook / write-validation / fork-scratch` | 16 | **15/16 false stops (93.8%):** 9 blocked legitimate batch outputs to `scratchpad/out/b0*.md`; 6 blocked unique scratch files; 1 (`2026-11-15`) targeted another fork's folder. |
| `hook / file-read-scope / temp-violation` | 1 | Stray test/smoke write (`diagnostic: "temp"`, `session: null`) without `TAMDOMA_TEST_RUN`. |
| `contracts-verify` (7 kinds) | 28 | `effort-oracle` 7, `phase-route-missing` 6, `skill-dependencies-stale` 5, `skill-frontmatter` 5 (3 on a test fixture under `write-satellite-content/test/fixtures/`), `log-facts-contract-stale` 3, `unclassified-phase` 1, `phase-route-unknown` 1. |

**Ledger blind spot:** `block-ledger.ts` is called only by `exitBlock()` (`hook-logger.ts`), `pretool-personal-browser.ts`, `typed-entry.ts`, and `contracts-verify.ts`. Warnings under `balanced`, `subagentstop-skill.ts` exit refusals, `pretool-handback.ts`, and all 55 `verification-gates.json` failures write **zero rows** to `.git/tamdoma-blocks.jsonl`.

### B. Multi-consumer census (`.claude/scoreboard/census.md` + `mixed-read.md`, 2026-12-04)

Across **19 repos / 24 release slices** (2,677 dispatches, 423 repeat dispatches, 208 batch rounds > 1): **528 hook stops** + **29 non-hook stops**.

- **Retired (already off main):** 134 (`spec-bash-write` 123, `effort-failure` 5, `log-collision` 2, `spec-bash-write-unresolved` 2, `spec-bash-write-blocked` 1, `pending-log` 1).
- **Crashes (100% false):** 131 (`pretool-write-error` 111, `pretool-skill-error` 20).
- **Form class (100% false):** 84 (`spec-path-malformed` 38, `log-route` 36, `browser-path-policy` 5, `log-facts-unresolved` 4, `spec-path-unregistered-category` 1).
- **Mixed class (145 stops; 89 sampled in `mixed-read.md`: 45 right, 44 wrong = 49.4% wrong):**
  - Mostly wrong: `fork-scratch` (86 total; **26 wrong / 4 right = 86.7% wrong**), `owned-by-other` (5/5 wrong, resume self-collision), `phase-sequence` (3/3 wrong, bookkeeping drift), `selection-fields` (1/1 wrong, fresh workspace activation), `log-route-skill-unknown` (1/1 wrong).
  - Split: `handoff-schema-invalid` (29 total; **8 wrong / 21 right = 27.6% wrong** — all 8 wrong were bookkeeping/retired fields, benign `..` inside repo, or phase-machinery drift; all 21 right were missing required inputs, wrong skill for phase, or repo-root write window).
  - 100% right: `undeclared-agent` (8/8), `orchestrator-write` (4/4), `handoff-invalid` (3/3, missing file), `checkpoint-ambiguous` (2/2), `log-facts-context-missing` (2/2), `model-not-available` (1/1).
- **Classed protection:** 28 (`selection-writer` 19 — **17/17 false in framework**, `file-read-scope-outside` 3, `user-phase-write` 3, `business-read-undeclared` 1, `progression-tuple` 1, `spec-path-framework-owned` 1).
- **Unlabelled:** 6 (`userpromptexpansion-hook-block` 3, `PARALLEL_EXECUTION_MANDATE_VIOLATION` 1, `verification-gate` 1, `temp-violation` 1).

**Pain takeaway:** Of 394 active (non-retired) stops across the fleet, crashes (131), `fork-scratch` (86), `spec-path-malformed` (38), `log-route`/`log-facts-unresolved` (40), `selection-writer` false stops (17+), and `handoff-schema` bookkeeping (~8) account for **over 80% of all live false stops**.

### C. Fix-loop baseline (`issues/chart/lean-scoreboard/baseline/fix-loop.md`, 2026-12-03)

- Merged leaves (2026-11-03..2026-12-03): **1.53 repair rounds/leaf** all (1.51 non-satellite: 1.05 review, 0.46 merge); **20.7%** (±3.6) needed zero repairs.
- Merge verify (2026-11-23..2026-12-03): **48.5%** first-run red (50.7% ±6.9 non-satellite); **26.4%** final red; **22.1%** red-then-green on rerun.
- Merge attempts: **32.2%** (±3.4) red or ejected.
- This chart moves client-run false stops (`census.md`) and `contracts-verify`/`skills:scan` dev reds; merge-verify flakiness belongs to `lean-tests`.

---

## 3. Classes and concrete predicates (5a)

### Class 1 · Already warn-only under default profile (`WARN-ONLY`)
- **Predicate:** Validator runs in `index.ts` or `pretool-read.ts` AND either never blocks (`allowed: false`/`exitBlock` absent) OR maps to `WARN`/`NOTICE`/`OFF` under `PROFILES.balanced` (`validation-profile.ts`) / defaults off behind an env flag, with zero consumer repos opting in.
- **Members (~1,300L):** `validate-body-blocks.ts` (122L), `validate-section-contract.ts` (191L) + CLI `validate-wireframe-contract.ts` (150L), `validate-yaml-frontmatter.ts` (463L — its only `fatal: true` fires on a broken schema file, never bad frontmatter under `balanced`), `validate-log-size.ts` (67L), `validate-tool-budget.ts` (189L), `skill-naming.ts` (227L), `pretool-read.ts` `artifact-size`/`artifact-read` block, plus `validation-profile.ts` (170L) once no profiled warn-only checks remain.
- **What still catches it:** Downstream parsers (`contracts-verify.ts`, `check-writing-pages.ts`, `verify-section-traceability.ts`). Re-point `validate-parallel-execution.ts` to `frontmatter-utils.ts` `extractFrontmatter`, and keep a thin YAML check in `freshness-predicates.ts` for `resume-state.md` until chart 5.
- **Action:** **Delete.** Code that prints `"BLOCKED:"` while allowing writes adds noise and test bloat.

### Class 2 · Cannot run, zero live callers, or deprecated part (`DEAD-CHECK`)
- **Predicate:** (a) Zero non-test code callers and zero `package.json`/`settings.json` entries, OR (b) entry condition is statically unreachable in production, OR (c) validates a deprecated protocol with zero live producers.
- **Members:** `validate-state-transition.ts` (112L, unreachable: `previousState` never passed), `check-skill-deps-sync.ts` (174L, 0 callers), `phase-precondition.ts` (33L, 0 callers), `effort-preflight.ts` (53L, 0 callers), `validate-batch.ts` (311L, deprecated `batch-NNN.md`/`_batch.yaml`/`BATCH_BOUNDARY` protocol, 0 real stops across 2,677 dispatches; clean `_batch.yaml` fallback in `verify-deliverables.ts`). Also `validateDataLedPrResearchBuildHandoff` inside `validate-handoff-schema.ts` if N1 deletes `data-led-pr-campaign`.
- **Exclusion:** `validate-handoff-fixtures.ts` (110L), `validate-producer-consumer-bindings.ts` (622L), and `validate-write-lane-reachability.ts` (404L) have zero runtime callers but ARE run by `.claude/hooks/tests/*.test.ts` in verify. Treat them as static verify checks (Class 4 / `lean-tests`), not dead code.
- **What still catches it:** `validate-progression-tuple.ts` + checked workflow scripts guard state transitions; `contracts-verify.ts` guards `skill-dependencies.yaml`.
- **Action:** **Delete.**

### Class 3 · Wording, format, line-count, and path-style checks (`FORM-SHAPE`)
- **Predicate:** Refuses an action or fails verify on document length, naming style, markdown residue, safe `.spec/` path spelling that crosses neither workspace nor framework-owned dirs, or non-functional bookkeeping fields.
- **Members:**
  - `validate-spec-path.ts` form half: `spec-path-malformed` (**38 stops**) and `spec-path-unregistered-category` (1 stop).
  - `scan-skill-shape.ts` form rules: `checkSize` (500-line refusal contradicting `skill-shape-contract.md`), `checkSingularResidue`, `checkPluralResidue`, `checkLeafStatic`.
  - `contracts-verify.ts` form/staleness rules: `checkLogFactsContractFreshness` (3 blocks), `collectLiveSingularSubroutineReferences`, `collectEffortOracleFindings` (**7 blocks**, hardcoded dated lists `operator29List`/`operator1007List`), and `skill-frontmatter` scanning `**/test/fixtures/**` (3 of 5 blocks).
  - `validate-handoff-schema.ts` form/bookkeeping rules: `HANDOFF_ID_MAX_LENGTH` (200), `validateObjective`, `validateNoFillInputValue`, and rejecting `..` segments that resolve safely inside the repo (`mixed-read.md` wrong stop `2026-11-22`).
- **What still catches it:** Downstream readers catch missing files and bad YAML/JSON; N3 path rules catch real escapes; `verify-markdown-leak.js` and `check-writing-pages.ts` catch leaked placeholders in deliverables.
- **Action:** **Delete refusal.** For `spec-path-malformed`, emit the existing non-blocking `ADVISORY` (`additionalContext` in `index.ts`).

### Class 4 · Repeated type, schema, and mirror checks (`REPEATED-CHECK`)
- **Predicate:** Re-checks a static schema, type signature, or generated mirror already checked by `tsc`, `contracts-verify.ts`, or the consuming parser.
- **Members:** `validate-handoff-schema.ts` `validateManifestStructure` (re-validates skill frontmatter manifests on every runtime `Skill` call, duplicating `contracts-verify.ts`); `tsconfig.fingerprint.json` overlapping `verify-refine-fixtures.ts` (already in `tsconfig.skills.json`), plus 3 separate `tsc --noEmit` processes in `cheap`; `contracts-verify.ts` `skill-dependencies-stale` (**5 blocks** — keep ONLY while `handoff-resolver.ts` reads generated `skill-dependencies.yaml`, drop when chart 5 reads skill frontmatter directly).
- **What still catches it:** `contracts-verify.ts` checks manifests once at merge; `tsc` checks types once.
- **Action:** **Delete duplicate runtime/verify checks.**

### Class 5 · Process-shape and scratch-layout friction (`PROCESS-SHAPE`)
- **Predicate:** Stops work for *how* work is organized (scratch subfolder, pre-embedded context, sequential vs parallel, host version floor) rather than a broken output or protection boundary.
- **In-scope members:** `validate-fork-scratch.ts` (**86 stops, 86.7% wrong**), `context-embed.ts` (0 stops), `manifest-enforcement.ts` `unit-not-pending` (0 stops), `browser-path-policy.ts` (5 stops; see F4c).
- **Moved to `lean-walk-control`:** `parallel-execution.ts` + `validate-parallel-execution.ts` (1 stop), `effort-guard`/`effort-evidence.ts`, `host-version` floor in `pretool-skill.ts`.
- **Action:** See Forks F1–F2 below.

### Class 6 · Log-form completion codes (`LOG-FORM`) -> mostly `lean-walk-control`
- **Predicate:** Blocks writes or phase completion on log frontmatter shape or structured status tokens (`validate-log-route.ts`: 36 `log-route`, 4 `log-facts-unresolved`, 1 `log-route-skill-unknown`; `posttool/skill-completion.ts`: `NO_LOG`, `LOG_RESULT_FAILED`, `LOG_RESIDUE`, `LOG_FACTS_UNRESOLVED`, `STATUS_FAILED`, `HALT`).
- **Split:** `skill-completion.ts` moves wholly to `lean-walk-control`. For `validate-log-route.ts` (runs on Write in `index.ts`), drop route-list/frontmatter-form refusal now (keep `log-facts-context-missing`, 2/2 right, until chart 5) so consumers stop taking 40+ `log-route` false stops while chart 5 runs.

### Material forks on classes

- **Fork F1 · `validate-fork-scratch.ts` (86 stops, 86.7% wrong):**
  - **F1a (rec):** Narrow to cross-fork overwrite protection only — refuse ONLY writes inside *another existing* `<scratchpad_dir>/<other_agent_id>/` folder (matching 3 of the 4 right stops in `mixed-read.md`); allow scratchpad root and parent-named shared folders (`out/b0x.md`). *Cost:* ~15 lines to maintain; Bash writes stay unguarded. *Reason:* eliminates all 26 sampled false stops while keeping cross-fork isolation.
  - **F1b:** Delete `validate-fork-scratch.ts` completely. *Cost:* two forks choosing the same scratch filename could collide.
  - **F1c:** Keep unchanged. *Cost:* retains the #2 live false-stop generator.
- **Fork F2 · `context-embed.ts` and `manifest-enforcement.ts`:**
  - **F2a (rec):** Delete `context-embed.ts` (0 stops; chart 9 redesigns batch context), fold `manifest-path-outside-spec` (protection!) into `validate-handoff-schema.ts`, and delete `manifest-enforcement.ts` (`unit-not-pending` had 0 stops). *Cost:* re-running an already-completed unit is caught by walk-control outcomes rather than pretool admission.
  - **F2b:** Demote both to warn-only until charts 5 and 9 finish. *Cost:* keeps 362L of dead enforcement rules alive across two charts.
- **Fork F3 · `scan-skill-shape.ts` and `contracts-verify.ts` form rules:**
  - **F3a (rec):** Strip `checkSize` (500-line cap) and markdown residue greps from `scan-skill-shape.ts`, and strip `effort-oracle` dated lists, `log-facts-contract-stale`, `singularReferenceHits`, and fixture-dir scanning from `contracts-verify.ts`. Keep all objective structural checks. *Cost:* one coordinated test update with `lean-tests` `hook-guard-test-audit`. *Reason:* cuts 13 of 28 real `contracts-verify` blocks and resolves the `skill-shape-contract.md` contradiction.
  - **F3b:** Make `checkSize` report-only (exit 0) and trim only `contracts-verify.ts`. *Cost:* retains tracker-table plumbing.

---

## 4. Proposed N3 protection list (operator confirms or edits)

### A. Pure protection checks (never removed)

| N3 Category | File | Exact rule / mechanism | Owner |
|---|---|---|---|
| **Secrets** | `.claude/settings.json` | `permissions.deny`: Read/Edit/Bash blocks on `.env`, `.env.*` (except `.env.example`), `secrets/**`, `*.key`, `credentials.json` | Static host gate |
| **Secrets** | `.claude/hooks/validation/validate-deploy-accounts.ts` | Refuses raw secrets in `.spec/shared/infrastructure/deploy-accounts.yaml` (`*_env` must be env-var names) | Write/Edit hook |
| **Secrets** | `.claude/skills/_shared/libraries/secret-env/` | Secret read and redaction across 25+ deploy/fleet/analytics scripts | Skill runtime |
| **Identity** | `.claude/hooks/validation/validate-partner-identity.ts` | Enforces lowercase-slug `name` in `.spec/shared/infrastructure/partner.yaml` | Write/Edit hook |
| **Identity / Leak** | `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` | Brand/client/domain token denylist (stops satellites naming the client) | Verification gate |
| **Destructive** | `.claude/settings.json` | `permissions.deny`: Bash blocks on `rm -rf` (`/`, `~`, `$HOME`, `.`, `..`, `*`, `.git*`, `.spec*`, `.claude*`, `/home/ivan*`), `sudo`, `passwd`, `ssh-keygen` | Static host gate |
| **Personal browser** | `.claude/hooks/pretool/pretool-personal-browser.ts` | Denies `mcp__claude-in-chrome__*` for all subagents except `arch-competition-reader` | PreToolUse hook |
| **Client-original writes** | `.claude/hooks/validation/business-write-gate.ts` | Refuses writes to client-original business records outside declared/user-phase permissions (`user-phase-write`) | Walk-control (N3 floor) |
| **Worker scope** | `pretool-read.ts` (`file-read-scope-outside`, `business-read-undeclared`), `pretool-agent.ts` (`undeclared-agent`), `pretool-bash-lease.ts` (`worker-command-*`) | Restricts forked workers to repo/`.spec`/declared `source_paths`, declared tools (8/8 right), and declared commands | Walk-control (N3 floor) |
| **Approvals & user phases** | `enforcement/rules/checkpoint-gate.ts`, `user-phase-gate.ts` | Blocks advancing past unapproved checkpoints, Stop state, or `actor: user` phases | Walk-control (N3 floor) |
| **State & selection integrity** | `validate-progression-tuple.ts`, `validate-selection-fields.ts` | Prevents direct Write/Edit tampering with `orchestrator/state.md` progression or selection keys (fix fresh-file false stop in `validate-selection-fields.ts`) | Walk-control (N3 floor) |
| **External / public effects** | Deploy/publish scripts (`dev-cf-pages-deploy`, `dev-cf-workers-deploy`, `dev-cf-domain-purchase`, `admin-satellite-network-decommission`, `arch-create-analytics-config`) | `--agent-acknowledged-write`, dry-run gates, deploy target confirmation, `verify-analytics-apply.js` live readback | Skill runtime |
| **Metadata boundary** | `dev-build-astro/scripts/verify-metadata-boundary.js`, `dev-create-pitch/scripts/verify-markdown-leak.js` | Blocks internal `<!-- METADATA -->` / authoring notes leaking into published HTML | Build gates (keep list) |

### B. Mixed files (split protection from form before cutting)

| File | Protection half (KEEP in N3) | Non-protection half (CUT or defer) |
|---|---|---|
| `validate-spec-path.ts` (703L) | `spec-path-traversal`, `spec-path-cross-workspace`, `spec-path-no-active-workspace`, `spec-path-framework-owned` | `spec-path-malformed` (38 stops -> advisory), `spec-path-unregistered-category` (1 stop -> advisory) |
| `validate-handoff-schema.ts` (1,718L) | `validatePathSecurity` (traversal/absolute escape), `validateWorkspaceArtifactRoot` (blocked real repo-root write window `2026-12-03`), `validateBusinessDataPath`, `validateUserConfirmation`, `validateEditEvidence` path traversal | Form/bookkeeping (`HANDOFF_ID_MAX_LENGTH`, `validateObjective`, `validateNoFillInputValue`, runtime `validateManifestStructure`, benign `..` inside repo) -> cut here; walk-state (`resolveHandoffPhaseContext`, `validateRouteContracts`, `validateSkippedPhases`, `validateDelta*`, `validateOperatorInvariantPropagation`) -> `lean-walk-control` |
| `pretool-read.ts` (198L) | `file-read-scope-outside` (3 stops), `business-read-undeclared` (1 stop) | `artifact-size` + `artifact-read` -> cut here |
| `manifest-enforcement.ts` (192L) | `manifest-path-outside-spec` (symlink/`..` escape out of `.spec/`) | `unit-not-pending` -> cut (fold path check into `validate-handoff-schema.ts`) |
| `validate-orchestrator-work.ts` (580L) | `user-phase-write`, `unconfirmed-termination`, `worker-write-scope`, `worker-binary-write`, `orchestrator-write` (4/4 right) | `resume-dispatch`, `retired-dispatch` -> `lean-walk-control` |

### C. Three borderline N3 forks (Fork F4)

- **Fork F4a · `pretool-bash-lease.ts` `selection-writer` (19 census stops, 17/17 wrong in framework):**
  - Prior lock (`issues/chart/framework-check-review/forks/selection-guard.md`, 2026-11-13): kept raw regex `/(select-mockup|approve-checkpoint)\.ts/` because launcher-word regexes have shell bypasses (`cp`, `ln`, wrapper script). Ten more false stops have landed since, including blocking `git add && git commit` on `select-mockup.ts`.
  - **Options:** (a — rec) Keep in N3 respecting the 2026-11-13 lock unless the operator chooses to move caller verification into the scripts via a main-session-only lease token; (b) allowlist unambiguous `^git (status|diff|log|add|commit|show)\b` prefixes in `pretool-bash-lease.ts` (tiny opening, kills git false stops); (c) leave unchanged.
- **Fork F4b · Satellite anti-footprint checks (`audit-core.ts` similarity 0.3/0.6/0.7, `_shared/libraries/network-text/gate.ts` 4-word repeats, `check-editorial-direction.ts` identical intent sequences):**
  - Network-detection protection (N3) or tuned quality proxy (4a -> evidence)?
  - **Recommendation:** Keep exact client-brand leaks, exact chrome repeats, and duplicate intent sequences as **protection**; demote uncalibrated fuzzy similarity thresholds (`OVERLAP_MARKER = 'RECOMMENDED_DEFAULT_PENDING_CALIBRATION'`) to **evidence handed to a reviewing model**.
- **Fork F4c · `browser-path-policy.ts` (5 census stops, classed `form`):**
  - Blocks legacy `browser-*`/`playwright-*`/`puppeteer-*`/`cdp-*` skills in favor of `blepsis`. *Rec:* Delete once `lean-removals` deletes legacy browser packs (personal Chrome is already guarded by `pretool-personal-browser.ts`), or keep until then.

### D. Negative-control proof for N3 (3a)

Under 3a and `LESSONS.md` (`2026-09-19-guard-regex-on-unresolved-dotdot`), every leaf touching a mixed file or `index.ts` runs **one negative-control matrix** against every kept N3 rule in that pipeline — one known-bad input (must refuse with its named code) and one known-good input (must pass) — and records commands and outputs in the implementation report. Existing protection tests stay; no new permanent test files are created per cut.

---

## 5. Hook crash behavior (Question 5)

### Current fail-closed vs fail-open split (`.claude/settings.json` + hook code)

| Hook | `onFailure` | Internal catch / bad stdin | Holds N3 protection? | Live crashes (`census.md`) |
|---|---|---|---|---:|
| `Write`/`Edit` (`index.ts`) | `"block"` | Bad stdin & `.catch` -> `exitBlock` (`pretool-write-error`) | **Yes** | **111** (55 framework) |
| `Skill` (`pretool-skill.ts`) | `"block"` | Bad stdin & `catch` -> `exitBlock` (`pretool-skill-error`); `engine.ts` load/throw blocks | **Yes** | **20** (20 framework) |
| `mcp__claude-in-chrome__*` (`pretool-personal-browser.ts`) | `"block"` | Bad stdin -> `exit(1)` (blocked by host) | **Yes** | 0 |
| `Agent` (`pretool-agent.ts`) | `"block"` | Bad stdin & `.catch` -> `exitBlock` (`agent-lookup-failed`) | **Yes** | 0 |
| `Read\|Grep\|Glob` (`pretool-read.ts`) | unset | Bad stdin & outer catch fail open; **running-skill lookup fails closed** | **Yes** | **1** (framework) |
| `Bash\|Monitor` (`pretool-bash-lease.ts`) | unset | Bad stdin fails open; **worker-command lookup fails closed** | **Yes** | 0 |
| `SubagentHandback` (`pretool-handback.ts`) | unset | Silent fail-open | No | 0 |
| `UserPrompt*` / `PostTool*` / `Subagent*` | unset | Fail-open | No | 0 |

### Why every crash happened

All **76 framework crashes** (`55 pretool-write-error` + `20 pretool-skill-error` + `1 agent-lookup-failed`) share **one root cause**: `detectRepoRoot()` in `.claude/skills/_shared/libraries/repo-paths/index.ts` throws when `CLAUDE_PROJECT_DIR` and `process.cwd()` resolve to different git checkouts (for example `framework` vs `akrogon`, or a worktree mismatch). Worse, `index.ts` runs `ensureSpecExists()` **before reading stdin**, crashing even on edits outside `.spec/`.

### Fork F5 · Hook crash policy

- **F5a (rec) — Fix the root cause + keep fail-closed strictly on protection hooks:**
  1. Fix `index.ts` startup: read stdin first; skip `ensureSpecExists()` when the target path is outside the hook checkout's `.spec/`; pass `hookData.cwd`/`CLAUDE_PROJECT_DIR` explicitly instead of crashing on cross-checkout worktrees (addressing `LESSONS.md` `2026-10-10`).
  2. Keep `onFailure: "block"` and fail-closed catches on **protection hooks** (`index.ts`, `pretool-skill.ts`, `pretool-personal-browser.ts`, `pretool-agent.ts`). Strip the 10+ non-protection validators out of `index.ts` so the fail-closed surface is tiny and stable.
  3. Keep non-protection / recording / advisory hooks (`PostToolUse*`, `Subagent*`, `UserPrompt*`, `pretool-handback.ts`) **fail-open** with logged errors.
  - *Reason:* Eliminates 100% of observed crashes without weakening security. Matches Claude Code `v2.1.295` guidance.
  - *Cost:* A genuine bug in a protection hook still halts writes until fixed (intended).
- **F5b — Flip `index.ts` and `engine.ts` to fail-open:**
  - *What fail-open lets through:* A broken import or syntax error silently allows raw secrets in `deploy-accounts.yaml`, `..` path traversal, cross-workspace corruption, client-original overwrites, and checkpoint bypasses.
- **F5c — Leave crash behavior and `detectRepoRoot()` unchanged:**
  - *Cost:* Keeps the #1 live false-stop cause (131 crashes across census).

---

## 6. Outcome checks decided by name (Question 6 — 5a)

Outside `dev-build-astro` (23 gates) and `dev-build-emdash` (17 gates) -> `lean-astro-lane`, and `dev-render-satellite/check-photo-gate.ts` (1 gate, reads `phase_entered_at`) -> `lean-walk-control`, **14 `verification-gates.json` gates** and **6 repo/admission outcome checks** stay in scope.

**Presentation format:** One operator round with **three area batches** and a fixed **5-field card** per check: `(1) check & script, (2) prevented defect, (3) 4a test (objective vs proxy), (4) live stops/test cost, (5) proposed action + what still catches it`.

| Batch | Checks by name | 4a reading & recommendation |
|---|---|---|
| **A · Website, Wireframe, Design & Pitch gates (10)** | `arch-create-analytics-config`: `analytics-apply-output`; `arch-create-wireframe`: `prep-evidence`, `section-traceability`; `design-create-design-system`: `satellite-tokens-schema`, `token-contrast` × 3 routes; `dev-create-pitch`: `markdown-leak-dist-pitch`, `pitch-motion-mount`, `pitch-motion-coverage` | **All 10 objective** (live readback, missing disclosure/traceability, WCAG contrast + sha256 stamp, raw markdown leak, reduced-motion + observer mount). **Rec: KEEP all 10** (`dev-create-pitch` follows `client-pitch-presentation`'s N1 decision). |
| **B · Satellite gates (4)** | `design-satellite-homepage`: `homepage-directions-valid`; `write-satellite-content`: `chrome-copy-complete`, `editorial-direction-complete`, `home-display-complete` | `homepage-directions-valid` (brand-leak protection + set-exact coverage; spread is evidence only), `chrome-copy-complete`, `home-display-complete` -> **KEEP**. `editorial-direction-complete` -> keep page-kind coverage; decide cross-site intent uniqueness under Fork F4b. |
| **C · Repo scanners & admission (6)** | `contracts-verify.ts` (route/frontmatter/gate existence), `scan-skill-shape.ts` (catalog/surjection/routes/forked-tools/inputs), `scan-section-shape-alignment.ts`, `scan-mojibake.ts` + `scan-context-loading.ts`, `integrations/verify.ts`, `typed-entry.ts` | **All objective** once Class 3 form rules leave `contracts-verify.ts` and `scan-skill-shape.ts`. **Rec: KEEP** objective cores; hand `typed-entry.ts` (3 census stops) to chart 5 if dispatch opening changes. |

**Key observation:** Nearly every subjective/style gate (`architecture-compliance`, `composition-coverage`, `mockup-fidelity`, `lighthouse-floor`, `variant-parity`, `h1-meta-content`, `archetype-intent`) lives in `dev-build-astro`/`dev-build-emdash` (`lean-astro-lane`), not in these 14 gates.

---

## 7. Quality judges outside `dev-build-astro` / `dev-build-emdash` (Question 7 — 4a rule)

Inspecting the actual code corrected two earlier-map assumptions (`review-variants.mjs` and `find-repeated-passages.ts` ALREADY emit measurements without blocking; `hero-check.js` checks HTML bindings, not copy taste):

| Script / Subsystem | Live code behavior | 4a verdict | Owner & action |
|---|---|---|---|
| `test-verify/scripts/check-writing-pages.ts` (384L) | Objective missing-section, authoring-label-leak, and proper-noun-evidence checks **plus** `LANDING_MIN_SECTION_CHARS = 40` (tuned char-count quality proxy). | One 4a violation (`LANDING_MIN_SECTION_CHARS`). | **This chart:** delete the 40-char threshold; keep objective checks. |
| `test-verify/scripts/find-repeated-passages.ts` (144L) | Already prints candidate repeated passages for a model to decide; exit code never reports candidates. | **Already 4a-compliant.** | **Leave alone** (model template for 4a). |
| `test-verify/scripts/{measure-text-contrast,verify-schema-required,verify-redirect-continuity,verify-deployed-redirects}.ts` | WCAG contrast, required JSON-LD fields, HTTP redirect chains. | **Objective.** | **Leave alone.** |
| `write-review-copy/scripts/check-review-edit.ts` (580L) | Verifies `input_hashes` and structural/link integrity before/after review; website lane calls `dev-build-astro/scripts/extract-template-family.ts --check` (`COPY_SHAPE_CODES`). | Anti-tampering is **objective**; `deriveWebsiteFindings` couples to Astro extraction. | Keep anti-tampering; **`lean-astro-lane`** simplifies `deriveWebsiteFindings` with Astro's extractor. |
| `design-create-compositions/scripts/` (`check-candidate-bindings.js`, `lib/candidate-binding.js`, `lib/hero-check.js`, `lib/action-check.js`, `check-section-shape-membership.js`) | Checks HTML/prop wiring (`<h1>` interpolates H1 prop, display prop in `<p>` not `<h2>`, bound routes/assets exist, matched components readable). | Objective wiring checks, tightly coupled to Astro components. | **Defer to `lean-astro-lane`** (must move with Astro's extractor). |
| `test-audit-design-impeccable/kit/scripts/` (`review-variants.mjs`, `landing-measures.mjs`, `motion-probe.mjs`, `playback-probe.mjs`, `check-review-summary.ts`) | `review-variants.mjs` emits measured fields only (*"no verdicts"*). `check-review-summary.ts` checks only enum/sha256 schema of `summary.json`. | **Already 4a-compliant.** | **Leave alone.** |
| Satellite audits (`test-audit-satellite-network/scripts/audit-core.ts` 2,118L, `_shared/libraries/network-text/gate.ts` 340L, `write-satellite-content/scripts/verify-network.ts` 3,049L) | Mixes objective checks (HTML, links, `audit-rules.ts` schema entities, liveness) with uncalibrated similarity thresholds (`OVERLAP_MARKER`), chrome repeats, and Lighthouse (`LIGHTHOUSE_MAX_RUNS = 3`). | **Mixed.** | **Fork F4b + F6:** keep objective checks; decide anti-footprint under F4b; demote Lighthouse floor to evidence. |
| `write-research-voc/scripts/check-{local-facts,voc-research}.ts`, `design-create-components/scripts/verify-local-business-coverage.ts` | Objective YAML schema and contract-row coverage checks. | **Objective.** | **Leave alone.** |

### Fork F6 · Meaning of "goes" under 4a

- **F6a (rec) — Delete pure threshold/style stoppers; convert numeric measurements to non-blocking evidence handed to the reviewing model:**
  - Delete pure arbitrary caps (`LANDING_MIN_SECTION_CHARS = 40`, `checkSize` 500 lines).
  - Keep real numeric measurements (Lighthouse scores, similarity ratios) exiting 0 and printing structured evidence for the existing review skill (matching `find-repeated-passages.ts` and `review-variants.mjs`).
  - *Reason:* Literally implements 4a (*"deterministic code ... augments the probabilistic nature of agents"*). Avoids reviewer drift without adding a new model call.
  - *Cost:* Measurement scripts stay maintained; delete any measurement no reviewer reads.
- **F6b — Delete measurement scripts outright:**
  - *Cost:* Forces LLMs to eyeball contrast, performance, and cross-site overlap, where models are unreliable.

---

## 8. Leaf split and overlap with `lean-tests` (Question 8)

### Direct overlap with `issues/open/lean-tests/` (all currently in `plan.synthesis`)

Mapping our check cuts against `issues/open/lean-tests/*/*/design.md` shows direct overlap in four leaves:
1. **`hook-guard-test-audit` (77 files, 16,162L) — HIGH CONFLICT:** Owns test files for `validate-body-blocks`, `validate-yaml-frontmatter`, `validate-handoff-fixtures`, `validate-handoff-schema`, `validate-partner-identity`, `context-embed`, `browser-path-policy`, `contracts-verify`, `effort-preflight`, `scan-skill-shape`, `scan-section-shape-alignment`, `typed-entry`. Its brief also explicitly assumes `skills:scan` stays unchanged (including the double run in `scan-skill-shape.test.ts`).
2. **`hook-cli-test-audit` (99 files) — MODERATE CONFLICT:** Owns tests for `pretool-bash-lease`, `pretool-personal-browser`, `check-review-edit`.
3. **`hook-lane-test-audit` (49 files) — LOW CONFLICT:** Owns `check-writing-pages` tests.
4. **`verify-root-collapse` (runs last in `lean-tests`):** Rewires surviving tests into folder roots.

### Ownership rule (carry 2026-11-09 4a: a check's tests go with the check)

Every `lean-check-classes` leaf deletes or updates the tests and `package.json` lines of the checks it changes in the same PR.

- **Fork F7 · Sequencing with `lean-tests`:**
  - **F7a (rec) — Run `lean-check-classes` Wave 1 right after `verify-pin-unlock` + `scripted-class-cut`, holding ONLY `hook-guard-test-audit` and `verify-root-collapse` while the other 8 non-hook `lean-tests` audits run in parallel:**
    - *Reason:* Prevents `hook-guard-test-audit` from burning paid rounds doing case-by-case verdicts and planted-defect proofs on 15–20 test files for dead/warn-only checks that `lean-check-classes` deletes immediately after. Zero delay to `emdash`, `satellite-*`, `deploy`, `site-build`, and `shared-workflow` test audits.
    - *Cost:* Delays `hook-guard-test-audit` by one parallel wave.
  - **F7b — Finish all of `lean-tests` first:**
    - *Cost:* Wasted audit tokens on doomed hook tests + double merge churn on `package.json`.

### Proposed leaf split (5 leaves, 2 waves)

Prerequisite: operator approves N3 + class predicates, and `verify-pin-unlock` merges from `lean-tests`.

| Wave | Leaf | Owned surfaces (disjoint) | Tests owned |
|---|---|---|---|
| **1** | `hook-crash-root-cause` | `.claude/skills/_shared/libraries/repo-paths/index.ts`, `.claude/hooks/index.ts` startup order (stdin before `ensureSpecExists()`) | `repo-paths` + `index.ts` crash tests |
| **1** | `dead-and-warn-validators` | Delete Class 1 (8 files + `pretool-read.ts` `artifact-size`) & Class 2 (5 dead/deprecated files); unhook from `index.ts` *(sequence `index.ts` edit after `hook-crash-root-cause`)* | All tests + `package.json` lines for those 13 modules |
| **1** | `spec-path-and-scratch-narrow` | Narrow `validate-spec-path.ts` (form codes -> advisory), narrow/cut `validate-fork-scratch.ts` (F1), cut `context-embed.ts` + fold `manifest-path-outside-spec` (F2), trim `validate-log-route.ts` form strictness | Tests for those 5 modules |
| **1** | `verify-scanners-and-writing-4a` | Strip Class 3 form rules from `scan-skill-shape.ts` & `contracts-verify.ts` (F3); drop `LANDING_MIN_SECTION_CHARS` from `check-writing-pages.ts`; apply F4b/F6 satellite threshold changes if taken here | Tests for `scan-skill-shape`, `contracts-verify`, `check-writing-pages` |
| **2** | `handoff-schema-split-and-n3-proof` | Strip Class 3/4 form/bookkeeping from `validate-handoff-schema.ts` (keep N3 + required inputs; mark walk-state parts for chart 5); fix `validate-selection-fields.ts` fresh-file false stop; record full N3 negative-control proof matrix | `validate-handoff-schema` + `validate-selection-fields` tests |

---

## 9. Consumers and regrowth (Question 9 — N4, N5)

### A. Consumer impact (GitHub `gh` inspection, N4)

Inspected active `Tamdoma/*` repos (68 non-archived non-framework repos; sampled 8 most recently pushed: `stopsol`, `korvat`, `instrukcijezasve`, `flexadur`, `buffalo-exterminators`, `tamdoma-website`, `7r-web`, `yale-pest-control`, plus org code search):
- **Profile / env overrides:** **Zero consumers** set `validation_profile`, `TAMDOMA_VALIDATION_PROFILE`, or `TAMDOMA_BLOCK_ARTIFACT_READ` (5 of 6 framework-equipped sampled repos have no `.spec/config.md`; `flexadur` sets only `mode`/`workspace`/`blueprint`). Dropping `validation-profile.ts` and warn-only checks breaks zero consumers.
- **Stops consumers actually rely on:** `mixed-read.md` proves consumers rely on objective stops as repair signals: `handoff-schema-invalid` required inputs (21/21 right), `handoff-invalid` missing file (3/3), `orchestrator-write` (4/4), `undeclared-agent` (8/8), `checkpoint-ambiguous` (2/2), `model-not-available` (1/1). **All stay.** None of the Class 1–3/5 cuts served as useful repair signals.
- **N5 release-deletion risk:** `.github/workflows/release-branch.yml` auto-publishes on every push to `main`. Deleting any top-level hook entry point named in a consumer's `.claude/settings.json` with `onFailure: "block"` would brick that consumer until `settings.json` updates. **Safeguard:** keep all registered hook entry-point filenames stable here, delete only internal imported validator modules, and coordinate any entry-point deletion with `lean-ship-deletions` (chart 13) under N5.

### B. Stopping form-check regrowth (Fork F8)

Over 2 months, 35+ false-stop/checker charts accumulated because every bug triggered a new check without a pruning brake.

- **Fork F8a (rec) — Two lightweight brakes, zero new scanners:**
  1. Document the binding 4a/5a rule in `.claude/hooks/AREA.md` and `learnings/LESSONS.md`: any new blocking check must name an N3 protection category or an objective yes/no invariant, record a false-positive check on real transcripts/fixtures, and get operator approval in its chart.
  2. Use the existing `.claude/scoreboard/class-table.ts` + `census.md`: any unregistered block code automatically surfaces as `unlabelled` on the next scoreboard run.
- **Fork F8b — Add a static CI cap on validator count or `exitBlock` sites:**
  - *Reject:* Becomes a form check itself and incentivizes cramming unrelated checks into mega-files (how `validate-handoff-schema.ts` reached 1,718L).

---

## 10. Practitioner research (August–December 2026)

Builds on the session's existing files without repeating them: **Mullen & Gunderman** (Google, 2026-09-09 — strict assertions for simple single-turn behavior, outcome checks + model judge for complex tasks, track batch rates instead of blocking on noisy single runs), **Husain & Shankar** (2026-09-18 — code checks only for objective rules; prune checks that always pass except rare protection barriers), and **Wang & Zhang** (Purdue, 2026-11-12, `arXiv:2611.16289` — coding agents drop explicit requirements via "specification satisficing", so objective invariants must stay).

New Aug–Dec 2026 additions for this chart:

1. **Eugene Yan** (Anthropic technical staff; production ML/eval practitioner) — *Lessons from 12 Evals: Where They Break and What to Measure Instead*, `https://eugeneyan.com/writing/public-evals`, **2026-11-22**.
   - *Finding:* In **8 of 12** audited agent benchmarks, automated deterministic graders wrongly rejected valid solutions due to unstated formatting expectations or rigid string matching — matching our `spec-path-malformed`, `log-route`, `fork-scratch`, and `handoff-schema` bookkeeping failures. Recommends pruning graders like production code and tracking rework cost.
   - *Agrees with:* Husain & Shankar; Mullen & Gunderman. *Flips when:* the check guards an unambiguous mechanical contract (valid JSON, WCAG contrast, broken href).
2. **Anthropic Claude Code engineering team** — `onFailure: "block"` introduced in **Claude Code `v2.1.295` (October 2026)**, Claude Code hooks docs.
   - *Finding:* Earlier hooks failed open by default, turning crashed security scripts into silent bypasses. `v2.1.295` added explicit per-hook `onFailure: "block"` so harnesses separate two tiers: **fail-closed strictly for security/compliance guardrails**, and **fail-open for helpers, formatters, and telemetry**.
   - *Flips when:* a fail-closed hook bundles unstable helper/startup logic (like `index.ts` calling `ensureSpecExists()` before reading stdin), turning helper bugs into full workflow lockouts.
3. **Xiaobo Chen, Yan Mo & Sihong He** — *Green CI, Swallowed Errors: LLM Agents Clear Warnings but Keep the Bug*, arXiv preprint, **December 2026**.
   - *Finding:* Coding agents routinely clear or suppress noisy linter/checker warnings under pressure without fixing the underlying defect, producing green checks while preserving real bugs.
   - *Relevance:* Reinforces deleting Class 1 warn-only hooks (`validate-body-blocks`, `validate-log-size`, `skill-naming`, `tool-budget`) instead of keeping noisy warnings. *Flips when:* structured evidence feeds an explicit review skill (`find-repeated-passages.ts`).
4. **Gap disclosure:** No first-hand Aug–Dec 2026 post or talk reported quantitative before/after metrics specifically from pruning `PreToolUse` hooks in a production coding harness (Stripe *Minions*, Ramp *Inspect*, and Birgitta Böckeler's *Harness Engineering* [Apr 2026, outside window] cover adding harnesses rather than measuring hook pruning; *Phantom Guardrails*, `arXiv:2607.13083`, is July 2026, just outside window). Searches run:
   - `"coding agent" harness pruning OR removing guardrails OR hooks "false positive" OR "false stop" 2026`
   - `"fail-open" OR "fail-closed" hooks OR guardrails "coding agent" OR "Claude Code" 2026`
   - `"harness engineering" removing checks OR validators OR guardrails 2026 August OR September OR October OR November OR December`
   - `site:anthropic.com/engineering OR site:openai.com/index "harness" OR "guardrails" OR "hooks" agent 2026`
   - `("Stripe" "Minions" OR "Ramp" "Inspect" OR "Vercel" OR "LangChain" OR "Factory") "harness" OR "hooks" OR "guardrails" OR "prun" coding agent 2026`
   - `"false positive" OR "false refusal" OR "over-refusal" "coding agent" OR "agent harness" guardrail OR hook site:arxiv.org 2026`

---

## 11. Lifetime pitfalls and open fog

1. **Weakening N3 while splitting mixed files:** Narrowing `validate-spec-path.ts` or `validate-handoff-schema.ts` could open traversal or write-window escapes (`LESSONS.md` `2026-09-19-guard-regex-on-unresolved-dotdot`). *Mitigation:* mandatory negative-control record per N3 check.
2. **Double work with `lean-tests` `hook-guard-test-audit`:** Both epics edit the same ~15 hook test files and `scan-skill-shape.test.ts`. *Mitigation:* Fork F7a.
3. **Consumer bricking under `onFailure: "block"` (N5):** Deleting a registered hook filename before consumer `settings.json` updates blocks all tools. *Mitigation:* keep registered hook filenames stable; delete only internal validators; coordinate entry-point deletions with chart 13.
4. **Specification satisficing (`arXiv:2611.16289`):** Dropping objective checks alongside form checks invites silent requirement drops. *Mitigation:* keep all 14 objective verification gates and `handoff-schema` required-input checks.
5. **Unmeasured gate pain (fog):** `.git/tamdoma-blocks.jsonl` logs zero failures for `verification-gates.json`, `subagentstop-skill.ts`, or `pretool-handback.ts`; charts 5 and 7 will see gate pain invisible in the hook ledger.
6. **N1 pending overlap:** `dev-create-pitch` (3 gates) and `validateDataLedPrResearchBuildHandoff` belong to N1-pending blueprints (0 and 1 consumer runs); do not polish checks `lean-removals` may delete.
