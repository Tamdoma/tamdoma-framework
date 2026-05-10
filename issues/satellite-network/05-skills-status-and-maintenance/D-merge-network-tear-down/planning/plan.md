# Planning — Network Tear-Down

## User Intent Snapshot

- **Requested change**: Build a net-new skill that decommissions an entire satellite network in a controlled, recoverable, audit-trailed sequence: (1) snapshot the ledger and every per-site deliverable to a timestamped archive folder, (2) push a final "graceful decay" build that removes the client link from every site (so search engines see a natural fade rather than a sudden vanish), (3) after a configurable cooldown period (default 30 days), retire domains either by letting them expire on the purchasing CF account or by transferring them out, (4) archive the CF Pages projects, (5) emit a structured tear-down report capturing link-removal timestamps, expected ranking-impact window, and residual artifacts. Operator-triggered only — never auto-fired by any other skill.
- **Outcome sought**: Operator can decommission a network with one command and walk away. The network's link contribution to the client decays gracefully (no sudden vanish that signals manipulation). The complete state — ledger, deliverables, deploy logs, drip history, audit reports — is preserved in a timestamped, hash-pinned snapshot that can be inspected for years afterward (e.g., to debug a future client's ranking pattern). Domain spend is bounded: the cooldown gives the operator a reversal window before retirement is irreversible. CF Pages projects don't accumulate as dead weight on hosting accounts. The tear-down report tells the operator (and any future investigator) exactly what was retired, when, and what residual footprints remain.
- **Why this matters now**: This is the only path to bound the long-term cost of a network. Without it, every network the operator launches becomes a permanent recurring expense (domain renewals + CF account inventory + cognitive overhead). It is also the only path to *graceful decay* — the seed explicitly calls out that pulling the client link via a final build is what makes the decay look natural to search engines, vs the alternative of letting domains expire with the link still live (which produces sudden vanishing that algorithms flag). And it is the only path to a defensible audit trail: a network teardown that doesn't preserve the ledger and deliverables loses the operator's ability to review what was shipped if a future client investigation needs it.
- **Constraints and exclusions**:
  - Operator-triggered only via `/pbn-teardown`, `/pbn-teardown-stage2`, `/pbn-teardown-abort`. The three slash command files are owned by Leaf 17 (`pbn-network-orchestrator`) under `.claude/commands/pbn/teardown*.md`; this leaf owns the underlying skill those commands invoke. No scheduler execution path in v1. The skill may write a `stage_2_ready_at` marker into the report so a future scheduler integration can be designed against a known artifact, but execution remains operator-driven.
  - Stage-1 and stage-2 invocations require explicit `--confirm`, per the checkpoint contract defined in Leaf 17's orchestrator plan. (`--confirm` is a series-level convention originated by Leaf 17, not a pre-existing framework-wide flag.) Without `--confirm` the wrapper refuses to run and prints the planned action.
  - Two-stage execution: stage 1 (snapshot + link-removal final build + live-verify + ledger transition to cooldown) runs immediately; stage 2 (domain retirement + CF Pages archival + ledger transition to archived) runs only after the cooldown window elapses.
  - Cooldown is enforced at the skill level. The skill refuses to advance to stage 2 before `tear_down_initiated_at + cooldown_days` has passed.
  - Domain retirement defaults to "let expire" (operator does nothing on the CF Registrar account). Explicit "transfer out" emits operator instructions to the report but does not call any CF Registrar transfer API in v1. "Retain" decouples the domain from this network's archive without retiring it.
  - Deliverables are archived with full fidelity inside an immutable `snapshot/` subtree: every per-site folder (`01-persona/` through `09-maintenance/`), the network ledger, the network config, every deploy log, every audit report, the latest STATUS.html, the drip history, and a self-describing `README.md`.
  - The skill is read-only against the CF API for stage 1 (only the deployer touches the live build). Stage 2 calls the CF API only for archival/retirement actions, never for content changes.
  - The graceful-decay build is a *surgical edit* of the existing built site, not a full content regeneration. It removes only the link payload (footer link + body link injections per the link-plan) and re-builds. Persona, design system, IA, and content stay untouched.
  - Tear-down is reversible at any point before stage 2 fires (and partially reversible during stage 2 cooldown). Operator must be able to invoke `/pbn-teardown-abort <network_id>` to halt the cooldown clock and (optionally) restore the link payload via a re-deploy.
  - The skill must handle the network being in any of these states at trigger time: `live`, `halted`, `paused`, `archived` (already torn down — refuse), `pending` (never deployed — routes to `phases/cancel-pending`).
  - Tear-down is a Blueprint-mode skill running in the `seo` workspace. Per the framework's invoke-contract, the `seo` workspace must be active (`workspace: seo` sentinel in `/.spec/orchestrator/state.md`) before the orchestrator can spawn the tear-down skill; if it is not active, the orchestrator runs `admin-activate-workspace` first. This is the standard blueprint precondition, not a tear-down-specific gate.
  - Two distinct logs exist: (a) the framework skill log at `/.spec/workspaces/seo/logs/admin/admin-pbn-network-teardown/<YYYY-MM-DD>-<network_id>.md` written by the LLM running SKILL.md per the `skill-log-template.md` shape (YAML frontmatter with `skill`, `task`, `started`, `completed`, `status`, then `## Summary`, `## Deliverables`, `## Decisions`, `## Handoff`, `## Status`); and (b) the domain-specific operational log at `<archive>/tear-down.log.jsonl` written by `finalize/append-log` per stage transition for the operator's audit trail. The DONE return is exactly two lines: `DONE\nLog: <handoff.outputs.log_path>`.
  - "Halted but already-deployed" sites still receive the link-removal deploy because their last live build is still resolving on CF Pages. Only `pending` sites that have no `09-deploy/deploy_log.json` are routed to `phases/cancel-pending`.
- **Decision trigger**: Synthesis is complete; the eleven open forks from the prior `Decision Framing` section are all resolved in `## Decision` below. Issue root advances from `P-synth-...` to `I-draft-...` once this synthesized plan is approved by the operator.

## Scope

In scope:

- A new skill at `.claude/skills/admin-pbn-network-teardown/` that is operator-callable through a thin wrapper (`scripts/run-teardown.ts`) which enforces `--confirm` for stage-1 and stage-2 invocations.
- Per-network archive folder at `.spec/workspaces/seo/archives/satellite-network/<network_id>__<timestamp>/` with a fixed two-tier layout:
  - `snapshot/` (immutable, hashed via sorted SHA-256 manifest at stage-1, never written to after stage-1 completes): verbatim copy of the network's deliverables tree plus the network ledger, network config, drip history, the latest STATUS.html, and a self-describing `README.md`.
  - `tear-down-report.md`, `tear-down-report.json`, `tear-down.log.jsonl`, `manifest.snapshot.sha256` (mutable siblings of `snapshot/`, written across both stages, excluded from the snapshot manifest).
- Six-stage execution flow: (1.a) preflight + ledger state check + purchase-log load, (1.b) snapshot deliverables to `snapshot/`, (1.c) build + deploy graceful-decay version of every live or halted-with-prior-deploy site, (1.d) live-verify the link is gone via `browser-core` against each link-bearing URL, (1.e) update ledger to `cooldown`, (2.a) cooldown wait, (2.b) domain retirement + CF Pages archive + ledger to `archived` (only if every required action reached a terminal recorded outcome with operator acceptance for `not_supported_by_api` cases).
- Stage-2-resume mode that picks up after the cooldown window when the operator re-invokes `/pbn-teardown-stage2 --confirm`. No external scheduler invocation path.
- Abort mode (`/pbn-teardown-abort <network_id>`) that halts the cooldown clock and optionally re-deploys the original (link-included) build via the deployer when `--restore-link` is explicitly passed.
- New ledger fields per network: `tear_down_state` enum (`none | stage_1_running | cooldown | stage_2_running | stage_2_failed | archived | aborted`), `tear_down_initiated_at` (ISO timestamp), `tear_down_cooldown_days` (snapshot of operator-passed config at initiation), `tear_down_archive_path` (absolute path to the archive folder), `stage_2_ready_at` (ISO timestamp written at stage-1 completion = `tear_down_initiated_at + cooldown_days`), and per-site `link_removed_at` (ISO timestamp from the deploy log).
- Validation gates: preflight (network state allows tear-down, archive root is writable, deployer reachable, CF API token present, `--confirm` present), post-snapshot (archive folder size sanity, all expected per-site folders present, snapshot hash recorded), post-deploy (every live or halted-with-prior-deploy site's deploy log shows `link_removed: true` and a recorded deployed-tree hash), post-deploy-live-verify (`browser-core` fetches each link-bearing URL recorded in `link-plan.json` and asserts the link payload signature is absent), post-stage-2 (every domain in scope has a recorded retirement decision *and* every CF op has reached a terminal status with operator-acceptance-recorded for any `not_supported_by_api` cases; archive snapshot hash unchanged from stage-1).
- Coordination asks against Leaves 1, 5, 8, 10, 11, 12, 13, 15 per the list under `## Cross-Leaf Coordination Asks` below.
- Pinned input artifact paths the archive enumerator must include at minimum (config-schema-driven enumeration is still authoritative; this list names today's known surface — folders that may not exist for every network are marked optional):
  - per-site `01-persona/` (Leaf 2 ownership per the foundation README)
  - per-site `04-content/link-plan.json` (Leaf 5 ownership; required by surgical-edit and live-verify)
  - per-site `08-domain/purchase_log.json` (Leaf 12 ownership; required for stage-2 retirement evidence)
  - per-site `08-audit/` outputs (Leaf 9 ownership; optional — present only when audit ran)
  - per-site `09-deploy/deploy_log.json` (Leaf 11 ownership; required for `pending` vs `deployed` classification and for cooldown-window calculation)
  - per-site `09-maintenance/` outputs (Leaf 15 ownership; optional — folder is introduced by the Leaf 15 coordination ask against Leaf 1 and may not exist when drip-cadence has not run; archive enumerator includes it when present, no-op when absent)
  - network `ledger.json`, `network-config.json`
  - latest `STATUS.html` (Leaf 13 ownership; optional — present only when the status report has run at least once)
  - any network-level purchase/deploy indexes when present.

Out of scope (explicit non-goals):

- No transfer-out automation. The "transfer out" path emits operator instructions to the report but does not call the CF Registrar transfer API. v1 retirement is "let expire" only; transfer-out is an operator-driven follow-up.
- No external scheduler. The cooldown wait is operator-driven (operator re-invokes after the cooldown). A built-in `setTimeout`-style wait, a cron job, or any background process is explicitly rejected because none of those survive the framework's process model.
- No automated re-launch of a torn-down network. If the operator wants to re-launch, that's a fresh network through the orchestrator (Leaf 17).
- No partial tear-down. The skill operates at network granularity. Per-site removal is a different operation (handled by halting the site through the orchestrator, not through tear-down).
- No CMS / git / external-system mirror of the archive. The archive lives on the operator's local filesystem only. (Optional future: rclone-style mirror to operator-controlled cold storage.)
- No content-quality or audit re-run during tear-down. The graceful-decay build does not re-trigger `pbn-quality-audit` (Leaf 9). Audits run once at original ship time and are archived as-is. The post-deploy live-verify check is scoped strictly to the link-bearing URLs recorded in `link-plan.json`; it never broadens into a crawl or quality audit.
- No notification surface (Slack, email, GitHub). The seed is explicit: status surface is the live HTML file plus the ledger. Tear-down respects that.
- No CF mutation against domain auto-renew settings. The skill reads auto-renew status and warns when it is on, but never disables it. Disabling auto-renew is an operator action on the CF dashboard, not a side effect of tear-down.

## Non-Goals

- This skill is not a content sanitizer. It does not scrub historical content for any reason — the snapshot is verbatim.
- This skill is not a billing/cost optimizer. It does not query CF for usage costs or recommend retirement based on cost.
- This skill is not a search-engine notifier. It does not submit URL-removal requests to Google Search Console or Bing Webmaster.
- This skill is not a reputation manager. It does not check for backlinks pointing into the network or notify originating sites.
- This skill does not delete the archive folder, ever. Archives accumulate on the operator's local filesystem and are the operator's responsibility to prune.
- This skill never automatically falls back from surgical-edit to full-content-pass when `link-plan.json` schema is unrecognized. v1 refuses; a `--allow-full-content-pass` opt-in is a separately-designed v2 surface.

## Deliverables

1. A new framework skill named `admin-pbn-network-teardown`, generated through `meta-create-skill` (see Creation Path).
2. The skill's `_schema_version: "3.0.0"` SKILL.md emitted by `meta-create-skill` from the handoff bundle below.
3. Subroutine tree partitioned exclusively across recognized partitions: `phases/`, `prep/`, `connectors/`, `validation/`, `finalize/`, `analytics/`. Twenty-three subroutines total (see handoff).
4. Required scaffolding: `scripts/.gitkeep`, `kit/quickref.md`, plus `data/teardown-defaults.json` for tunable defaults (cooldown days, archive folder layout version, retirement-mode enum, etc.) and `data/cf-pages-archive-contract.json` for the three-operation CF Pages archive sequence.
5. JSON Schema for `tear-down-report.json` published under `kit/tear-down-report.schema.json` (covers stage-1 and stage-2 fields including the per-CF-op status block and the `expected_ranking_impact_window_days` `value` + `source` shape).
6. JSON Schema for `tear-down.log.jsonl` entries published under `kit/tear-down-log.schema.json`.
7. Archive `README.md` template at `kit/archive-readme.template.md`, used by `connectors/snapshot-to-archive` to emit a self-describing README into every `snapshot/` (stage-1-only artifact, never mutated at stage-2).
8. Operator-callable entrypoint at `.claude/skills/admin-pbn-network-teardown/scripts/run-teardown.ts`, structured as a thin two-line wrapper calling an exported `runTeardown(handoffPath: string)` function from `scripts/teardown-core.ts` (matches `dev-cf-pages-deploy/scripts/run-per-site.ts` + `deploy-core.ts` pattern). The wrapper takes `process.argv[2]` as the handoff path; no CLI flag parsing, no `commander`/`yargs` dependency. All gating (`confirm`, `now`, `fixture_mode`) is read from `handoff.inputs.*` in the handoff JSON, which the orchestrator writes. The `TAMDOMA_TEARDOWN_FIXTURE_MODE=1` env var is read by `teardown-core.ts` and required to be present when `handoff.inputs.now` is set; otherwise the script halts with a typed error.
9. Coordination asks filed against Leaves 1, 5, 8, 10, 11, 12, 13, 15 per the list below.

## Inputs Reviewed

- `issues/P-draft-seo-satellite-network-blueprint.md`, lines 365-374 (Tear-Down Flow section), lines 581-590 (this leaf's seed), lines 309-339 (network config and ledger contract).
- `issues/satellite-network/SERIES.md` (Skill Creation Standard section, channel-selection table, recognized partitions list, implementation-phase 7-step contract).
- `issues/satellite-network/04-skills-deploy/P-draft-cf-pages-deployer/planning/plan.md` (deployer's invocation surface, build-then-deploy contract — the graceful-decay build piggybacks on this).
- `issues/satellite-network/04-skills-deploy/P-draft-cf-domain-purchaser/planning/plan.md` (CF Registrar API surface; domain retirement options).
- `issues/satellite-network/05-skills-status-and-maintenance/P-draft-pbn-status-html-report/planning/plan.md` (status report consumes `tear_down_state` for rendering — coordination ask).
- `issues/satellite-network/05-skills-status-and-maintenance/P-draft-drip-content-cadence/planning/plan.md` (drip engine must refuse to operate on tearing-down networks — coordination ask).
- `issues/satellite-network/01-foundation/P-draft-foundation-workspace-and-config/planning/plan.md` (network config schema, ledger schema, per-site folder conventions).
- This phase's consultant files plus the rebuttal round (`planning/claude.md`, `planning/codex.md`, both rebuttal addendums, plus the user-requested counter-rebuttal in `planning/claude.md`).

## Creation Path

This leaf creates one new framework skill. Per the Skill Creation Standard, that skill MUST be generated through `meta-create-skill`.

### Channel Selection

| Artifact | Channel | Rationale |
|---|---|---|
| `admin-pbn-network-teardown/SKILL.md` and full skill scaffolding | `meta-create-skill` (Task subagent + handoff JSON) | Net-new skill; Standard requires meta-skill. |
| Subroutine bodies (post-creation refinement) | `meta-update-skill-subroutines` if any subroutine needs structural revision | Standard requires the subroutine meta-skill for structural edits. |
| `data/teardown-defaults.json`, `data/cf-pages-archive-contract.json`, `kit/*.schema.json`, `kit/archive-readme.template.md` | Direct-author after `meta-create-skill` finishes | Skill-internal data, contract, and template files. Direct authoring permitted. |
| Cross-leaf changes to Leaves 1, 5, 8, 10, 11, 12, 13, 15 | Coordination asks filed under each peer's Review Addendum | Standard prohibits silent cross-leaf edits. |

### Handoff Bundle for `meta-create-skill`

- **name**: `admin-pbn-network-teardown`. The `admin-` prefix is correct because this is an operator lifecycle action with irreversible external side effects, not a development/build primitive.
- **description** (40-80 words):
  > Decommissions a satellite network in two operator-triggered stages with a cooldown window in between. Stage 1 snapshots ledger and deliverables to a timestamped immutable archive, deploys a surgical-edit graceful-decay build that removes the client link from every site, and live-verifies the link is gone. Stage 2 retires domains and archives CF Pages projects after the cooldown elapses. Reversible via `/pbn-teardown-abort` before stage 2 starts. Operator-triggered only with mandatory `--confirm`.
- **output-type**: `artifact` (writes archive folder, report, ledger updates).
- **process-steps** (8 bullets):
  1. Resolve target network from operator argument; load network config, ledger, and `08-domain/purchase_log.json` per site; route on `tear_down_state` (refuse if `archived` or `stage_*_running`; resume from `cooldown` if elapsed; `stage_2_failed` is retryable; full fresh start if `none`; pending sites with no `deploy_log.json` route to `phases/cancel-pending`).
  2. Run preflight: archive root writable, deployer reachable, CF API token present, network state compatible, `--confirm` present, `--now` rejected unless `TAMDOMA_TEARDOWN_FIXTURE_MODE=1`.
  3. Snapshot the entire `<network_id>/` deliverables tree plus the network ledger, network config, drip history, latest STATUS.html, and a generated `README.md` into `<archive>/snapshot/`. Compute and record the sorted SHA-256 manifest in `<archive>/manifest.snapshot.sha256`.
  4. For every site in `live` or in `halted` *with* a recorded prior deploy: invoke deployer in `--mode=link-removal-only` to push the graceful-decay build; record `link_removed_at`, deployed-tree hash, and live URL per site.
  5. Run live-verify via `browser-core` against the URLs recorded in each site's `link-plan.json`; assert the link payload signature is absent. Hard-fail on any site where the link is still detectable.
  6. Update ledger: `tear_down_state = cooldown`, `tear_down_initiated_at = now()`, `tear_down_archive_path = <path>`, `stage_2_ready_at = now() + cooldown_days`. Emit stage-1 entry to `tear-down.log.jsonl` and write stage-1 sections of `tear-down-report.{md,json}` outside `snapshot/`.
  7. On stage-2 entry (operator re-invokes `/pbn-teardown-stage2 --confirm` after cooldown): verify cooldown elapsed; for each domain in scope read the matching `purchase_log.json` entry, then emit retirement decision per `data/teardown-defaults.json` (default `let_expire`, with auto-renew warning when on); for each CF Pages project execute the three-operation archive contract from `data/cf-pages-archive-contract.json` (unbind → suspend → rename), recording per-op status independently.
  8. Promote ledger to `tear_down_state = archived` only when every required action reached a terminal recorded outcome (succeeded, retried-to-success, or `not_supported_by_api` with `operator_acceptance.accepted = true`). Otherwise transition to `stage_2_failed` for retry. Append stage-2 entry to `tear-down.log.jsonl`; finalize report; recompute snapshot hash and assert no drift; emit summary line.
- **validation-checks** (13):
  1. **Network-state precondition**: skill refuses to start fresh when `tear_down_state` is `archived` or `stage_*_running`. Hard fail with a precise reason.
  2. **`--confirm` mandatory**: stage-1 and stage-2 invocations refuse to run without `--confirm`. The wrapper prints the planned action and exits non-zero.
  3. **Cooldown enforcement**: skill refuses to advance to stage 2 before `tear_down_initiated_at + tear_down_cooldown_days` elapses. Hard fail with the remaining time.
  4. **Fixture-clock env gate**: the `--now <ISO8601>` flag is honored only when `TAMDOMA_TEARDOWN_FIXTURE_MODE=1` is present. Otherwise the flag is rejected at parse time.
  5. **Snapshot completeness**: post-snapshot, `<archive>/snapshot/` contains every per-site folder declared in the network config plus the ledger plus the network config plus the drip history plus the latest STATUS.html plus the generated `README.md`. Hard fail on any missing artifact.
  6. **Schema-version refusal**: `connectors/deploy-link-removed` refuses to operate when `link-plan.json`'s `link_plan_schema_version` is unrecognized. Hard fail with the found version and the highest recognized version. No automatic fallback to full content pass.
  7. **Link-removal deploy-log verification**: post-stage-1 deploy, every site that received link-removal has a deploy log entry with `link_removed: true`, a recorded deployed-tree hash, and a `link_removed_at` ISO timestamp. Hard fail on any missing.
  8. **Live-verify**: post-stage-1 deploy, `validation/post-deploy-live-verify` fetches each link-bearing URL listed in `link-plan.json` via `browser-core` and asserts the recorded link payload signature is absent in the live response. Hard fail on detection.
  9. **Purchase-log evidence required**: stage-2 retirement records cite the source `08-domain/purchase_log.json` entry by stable id (e.g., `purchase_id`) for every domain in scope. Hard fail when the purchase log cannot be located for a deployed/purchased site.
  10. **Domain-retirement decision recording**: post-stage-2, every domain in the network ledger has a `retirement_mode` value (`let_expire | transfer_out_pending | retain | failed_to_record`) and an `auto_renew_status` snapshot at retirement time when applicable.
  11. **CF Pages three-op archive contract**: post-stage-2, every CF Pages project records `unbind_custom_domain`, `suspend_deploy_hooks`, and `rename_project` per-op statuses (`succeeded | failed | not_supported_by_api`), plus a `manual_followup` block and `operator_acceptance` block. Promotion to `archived` requires every op to be `succeeded` or `not_supported_by_api with operator_acceptance.accepted = true` or retried-to-success.
  12. **Stage-2 archived gate**: ledger advances to `archived` only when every required action reached a terminal recorded outcome per the gate above. Otherwise `stage_2_failed` and the operator must retry.
  13. **Snapshot immutability self-check**: post-stage-1, the snapshot hash is recorded in the manifest; post-stage-2, the snapshot is re-hashed and compared. Hard fail on drift (catches accidental writes to `snapshot/` after stage-1).
- **subroutines** (ordered `<partition>/<name>` array, 23 entries, all from recognized partitions per `skill-shape-contract.md`'s recognized list — `phases`, `prep`, `connectors`, `validation`, `finalize`, `analytics`). Every subroutine file is pure procedure (no `Task(` or `Agent(` strings — the `scan-skill-shape.ts` `leaf_static` check enforces this). Three `connectors/*` subroutines (deploy-link-removed, retire-domain, archive-cf-pages-project) describe the *procedure* of building a per-site handoff JSON for a sibling skill, invoking that skill's TypeScript entrypoint via `Bash` (e.g., `bun .claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts <handoff-path>`), and parsing the resulting log. The Bash invocation lives in those subroutine bodies as a documented shell command, not as a Task call. This matches the existing framework pattern: skills shell out to TypeScript entrypoints through Bash, never via `Task` from inside subroutines.
  1. `phases/full-teardown` — top-level orchestration; routes between stage-1, stage-2, abort, cancel-pending, and stage-2-retry based on ledger state.
  2. `phases/stage-1` — snapshot + graceful-decay deploy + live-verify.
  3. `phases/stage-2` — domain retirement + CF Pages archive (with retryable failure path).
  4. `phases/abort` — halts the cooldown clock; optionally re-invokes deployer with original link payload when `--restore-link`.
  5. `phases/cancel-pending` — for networks that never deployed; snapshots config and (empty/pending) ledger and transitions ledger directly to `archived` without deployer or domain retirement work.
  6. `prep/resolve-network` — load network config + ledger; classify current `tear_down_state`; determine which phase to run.
  7. `prep/load-defaults` — merge `data/teardown-defaults.json` with operator-passed overrides.
  8. `prep/enumerate-deliverables` — list every per-site folder + every shared artifact that must be in the snapshot, driven by the network config schema (not hard-coded).
  9. `prep/load-purchase-records` — read each per-site `08-domain/purchase_log.json`; index by stable purchase id; expose CF account, Registrar workflow record, and zone ids to stage-2.
  10. `prep/check-cooldown` — for stage-2 entry only; verify the cooldown window has elapsed (with `--now` honored only under the fixture env gate).
  11. `connectors/snapshot-to-archive` — copy deliverables tree to `<archive>/snapshot/` using cross-platform per-file rename-after-write semantics; emit `<archive>/snapshot/README.md` from the kit template; record the sorted SHA-256 manifest.
  12. `connectors/deploy-link-removed` — refuse on unrecognized `link_plan_schema_version`; otherwise (per site) write a handoff JSON for `dev-cf-pages-deploy` requesting `mode: link-removal-only`, shell out via `Bash` to `bun .claude/skills/dev-cf-pages-deploy/scripts/run-per-site.ts <handoff>`, parse the resulting log to record `link_removed`, deployed-tree hash, live URL, and `link_removed_at`. Subroutine body contains the shell-command pattern, not a `Task` call.
  13. `connectors/retire-domain` — (per domain) write a handoff JSON for `dev-cf-domain-purchase` requesting the retirement subroutine with `mode: let_expire | transfer_out_pending | retain` and the `purchase_id` reference, shell out via `Bash` to that skill's `run-*.ts` entrypoint, parse the log to record `retirement_mode`, `retirement_recorded_at`, `auto_renew_status` (warning when on, never mutates), and `purchase_id` reference.
  14. `connectors/archive-cf-pages-project` — (per site) write a handoff JSON for `dev-cf-pages-deploy` requesting `mode: archive-project`, shell out via `Bash` to that skill's entrypoint, parse the log to record per-op status (`unbind_custom_domain`, `suspend_deploy_hooks`, `rename_project`), manual_followup block, and operator_acceptance block.
  15. `validation/preflight` — archive root writable, deployer reachable, CF API token present, network-state compatibility, `--confirm` present, fixture env gate consistency.
  16. `validation/post-snapshot` — snapshot completeness check, content-hash record, `README.md` presence.
  17. `validation/post-deploy` — link-removal deploy-log verification per site (link_removed flag, deployed-tree hash, link_removed_at).
  18. `validation/post-deploy-live-verify` — invokes the `browser-core` operations (`navigate`, `eval`) through the shared subroutine `_shared/subroutines/connectors/browser-automation.md` to fetch each link-bearing URL recorded in `link-plan.json`; asserts the link payload signature is absent. Same access shape Leaf 5 uses for dilutor verification — not a Task spawn against `browser-core` as a peer skill. Scope strictly limited to recorded URLs; never broadens into a crawl.
  19. `validation/post-stage-2` — every domain has retirement decision; every CF Pages project has reached a terminal per-op status with operator-acceptance recorded for any `not_supported_by_api` cases; snapshot-immutability hash compare against the manifest.
  20. `finalize/write-report` — emit paired `.md` and `.json` tear-down reports as siblings of `<archive>/snapshot/` (never inside the snapshot).
  21. `finalize/append-log` — append structured stage entry to `<archive>/tear-down.log.jsonl` (sibling of snapshot; structured fields, never string-interpolated).
  22. `finalize/update-ledger` — update `tear_down_state`, `tear_down_initiated_at`, `tear_down_cooldown_days`, `tear_down_archive_path`, `stage_2_ready_at`, per-site `link_removed_at`.
  23. `analytics/summarize-stage` — emit one stdout line per stage transition (sites processed, domains retired, runtime).

All entries above use only recognized partitions: `phases`, `prep`, `connectors`, `validation`, `finalize`, `analytics`.

### Direct-Authored Companions (post `meta-create-skill`)

- `data/teardown-defaults.json` — `tear_down_cooldown_days = 30` (per seed), `retirement_mode_default = let_expire`, `archive_layout_version = 1`, `link_removal_build_mode = surgical_edit`, `abort_window_days = 30` (matches cooldown — abort allowed any time during cooldown, refused after stage-2 starts).
- `data/cf-pages-archive-contract.json` — fixed three-operation sequence (`unbind_custom_domain`, `suspend_deploy_hooks`, `rename_project`); per-op status enum (`succeeded | failed | not_supported_by_api`); rename pattern `_archived_<timestamp>__<original_name>` (timestamped suffix to prevent collisions across multi-network tear-downs).
- `kit/tear-down-report.schema.json` — JSON Schema for the structured report. Top-level fields: `network_id`, `archive_path`, `tear_down_initiated_at`, `tear_down_cooldown_days`, `stage_2_ready_at`, `stage_1_completed_at`, `stage_2_completed_at`, `sites: [{site_id, link_removed_at, deployed_tree_hash, live_url, deploy_log_excerpt, live_verify_result, cf_pages_archive: {unbind_custom_domain: {status, error?, manual_followup?, operator_acceptance?}, suspend_deploy_hooks: {...}, rename_project: {...}}}]`, `domains: [{domain, purchase_id, retirement_mode, retirement_recorded_at, auto_renew_status, expires_at}]`, `residual_artifacts: [{kind, description, follow_up_required}]`, `expected_ranking_impact_window_days: {value: [number, number], source: "research_default" | "computed_from_search_console" | "operator_override", source_notes?: string}`, `archive_content_hash_pre_stage_2`, `archive_content_hash_post_stage_2`.
- `kit/tear-down-log.schema.json` — JSON Schema for log entries.
- `kit/archive-readme.template.md` — template for `<archive>/snapshot/README.md`. Stage-1-final content only: archive layout version, framework commit hash that produced the archive, artifact map (what each subfolder contains), per-site link-removal timestamps, plus a forward pointer documenting that retirement decisions live in the mutable `tear-down-report.{md,json}` siblings of `snapshot/`. Never includes stage-2 retirement decisions because `snapshot/` is hashed at stage-1 and immutable thereafter.
- `kit/quickref.md` — operator quickref: invocation patterns (the three slash commands), `--confirm` semantics, two-stage flow explanation, abort path, retirement-mode options, link-restoration path, fixture clock injection (env-gated), live-verify dependency on `browser-core`, auto-renew warning behavior.

### Implementation Phase 7-Step Contract (Standard)

1. Resolve final skill name and final handoff JSON; lock both.
2. Spawn `meta-create-skill` via Task subagent with the handoff JSON; capture the run log.
3. Verify SKILL.md emitted with `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: admin`, `model: sonnet`, `allowed-tools: [Read, Write, Glob, Grep, Bash]`. `Task` is intentionally NOT in `allowed-tools` — no existing framework skill carries it, and the `scan-skill-shape.ts` `leaf_static` check (lines 487-499) hard-fails any subroutine file containing the string `Task(` or `Agent(`. Cross-skill invocation of `dev-cf-pages-deploy` and `dev-cf-domain-purchase` happens via `Bash` shelling out to those skills' `scripts/run-*.ts` entrypoints with a freshly-written handoff JSON — the same pattern `dev-cf-pages-deploy` already uses for `wrangler` invocation, the same pattern `dev-anonymize-dom` uses for shelling. `browser-core` is reached through the shared subroutine `_shared/subroutines/connectors/browser-automation.md` (the path Leaf 5 already uses for dilutor verification), invoked via `Bash` calling the `browser-core.mjs` entrypoint. No `Task` or `Agent` calls in any subroutine file.
4. Verify scaffolding: `scripts/.gitkeep`, `kit/quickref.md`, every subroutine present at the declared path.
5. Direct-author the companions listed above.
6. File the eight coordination asks (Leaves 1, 5, 8, 10, 11, 12, 13, 15) under each peer's Review Addendum.
7. Run end-to-end smoke per Workstream E.

## Cross-Leaf Coordination Asks

Eight peer leaves require a coordinated change. All asks are filed during synthesis, not deferred to implementation.

Leaf 17 (`pbn-network-orchestrator`) is a *dependency*, not a coordination ask: Leaf 17 owns `.claude/commands/pbn/teardown*.md`, the `--confirm` checkpoint contract, the `.spec/workspaces/seo/archives/satellite-network/` archive root convention, and the slash-command shape (`/pbn-teardown <network_id> --confirm`, `/pbn-teardown-stage2 <network_id> --confirm`, `/pbn-teardown-abort <network_id>`). This leaf must conform to that pre-existing contract — no ask is filed against Leaf 17.

- **Leaf 1 (`foundation-workspace-and-config`)**: add new fields to `pbn-network-config.schema.json` (current `_schema_version: "0.3.0"`, `additionalProperties: false`, `snake_case` throughout, no existing lifecycle fields). New top-level fields: `tear_down_state` (enum: `none | stage_1_running | cooldown | stage_2_running | stage_2_failed | archived | aborted`, default `none`), `tear_down_initiated_at` (`format: date-time`, ISO 8601), `tear_down_cooldown_days` (integer, default 30), `tear_down_archive_path` (string, absolute path), `stage_2_ready_at` (`format: date-time`). New per-site field: `link_removed_at` (`format: date-time`). All fields explicitly declared in `properties` (the schema's `additionalProperties: false` rejects undeclared keys). Also: add `archives/` workspace folder convention pointing at `.spec/workspaces/seo/archives/satellite-network/` with the two-tier `snapshot/` + sibling-mutable-files layout.
- **Leaf 5 (`write-network-link-plan`)**: the existing `04-content/link-plan.json` schema (currently `schema_version: const "0.1.0"` per `.claude/skills/write-network-link-plan/link-plan.schema.json`) needs three additions: (a) widen `schema_version` from a `const` to a versionable enum/`minVersion` so the surgical-edit refusal gate has something to compare against, (b) record the exact post-build HTML location of each link insertion (CSS selector + nth-child) so surgical-edit can target it deterministically, (c) record a payload signature suitable for live-verify absence checks. Surgical-edit link removal and post-deploy live-verify both depend on these fields.
- **Leaf 8 (`dom-anonymizer`)**: post-DOM-anonymizer the recorded HTML locations may differ from pre-anonymizer locations; the link-plan recording must happen *after* anonymization so the locations match the deployed HTML.
- **Leaf 10 (`content-weaver`)**: same `link_plan_schema_version` contract; any new link-injection type added in a content-weaver release must increment the schema version so older tear-down skills can refuse instead of silently miss types.
- **Leaf 11 (`cf-pages-deployer`)**: add `--mode=link-removal-only` flag (takes original `dist/` and applies surgical link-removal patch from `link-plan.json`; refuses on unrecognized `link_plan_schema_version`; emits deployed-tree hash and live URL into the deploy log); add `--archive-project` flag executing the three-operation archive contract with the rename pattern `_archived_<timestamp>__<original_name>` and per-op status output.
- **Leaf 12 (`cf-domain-purchaser`)**: expose a `connectors/retire-domain` subroutine callable from this skill; supported modes `let_expire | transfer_out_pending | retain | failed_to_record`; reads CF auto-renew status and emits a hard warning when on (never mutates auto-renew); records `retirement_mode`, `retirement_recorded_at`, `auto_renew_status`, `purchase_id` reference; refuses to invoke any CF Registrar mutation API for `let_expire` (no-op).
- **Leaf 13 (`pbn-status-html-report`)**: render `tear_down_state` (including the new `stage_2_failed` state), `tear_down_archive_path`, and `stage_2_ready_at` in the network header block; add risk-register rules `tear_down_cooldown_overdue` (cooldown elapsed but stage-2 not run), `tear_down_stage_2_failed` (retry needed), `tear_down_aborted_with_link_not_restored`.
- **Leaf 15 (`drip-content-cadence`)**: refuse to operate on networks where `tear_down_state != none`; emit explicit empty plan with `reason: tear_down_in_progress`.

## Decision

The eleven decision-framing forks from the pre-synthesis brief are now resolved. The merged answer for each:

1. **Skill prefix**: `admin-` (operator lifecycle action with irreversible external side effects).
2. **Cooldown advancement**: explicit operator/orchestrator re-invocation only via the three slash commands. The skill writes `stage_2_ready_at` for visibility, but no scheduler executes anything in v1.
3. **Link-removal build mode**: surgical edit owned by the deployer via `--mode=link-removal-only`. v1 has no automatic full-content-pass fallback; refuses on unrecognized `link_plan_schema_version`.
4. **Archive root layout**: `.spec/workspaces/seo/archives/satellite-network/<network_id>__<timestamp>/` with an immutable `snapshot/` subtree (hashed) and mutable `tear-down-report.{md,json}` + `tear-down.log.jsonl` + `manifest.snapshot.sha256` siblings (excluded from the snapshot manifest). The artifact folder gets a `<network_id>/.archived` marker file post-stage-2 so the status report can detect it.
5. **Archive content-hash algorithm**: sorted file-list-with-hashes manifest (per-file SHA-256 entries) over the immutable `snapshot/` subtree only.
6. **Retirement-mode default**: `let_expire`, with `transfer_out_pending` and `retain` as explicit operator-recorded decisions and `failed_to_record` as a non-terminal retry state.
7. **Stage-2 partial-failure handling**: attempt every independent action; record every error with structured context; promote to `archived` only when every required action reached a terminal recorded outcome (`succeeded`, retried-to-success, or `not_supported_by_api with operator_acceptance.accepted = true`). Otherwise transition to `stage_2_failed` for retry. Replaces the prior "continue past failures + still mark archived" default, which was success-shaped.
8. **`--abort` after stage-2 starts**: refuse with a precise message that includes per-domain progress so the operator knows exactly what was already retired.
9. **`--restore-link` after `--abort`**: explicit operator opt-in via flag. Default abort halts the cooldown but never re-deploys.
10. **Where the link-removal patch implementation lives**: split — patch logic in the deployer (per Leaf 11 ask), invocation in this skill. Preserves DRY ownership.
11. **Network state checks at trigger time**: `pending` networks (no deploy log present per site) route to `phases/cancel-pending` which snapshots config + ledger and transitions directly to `archived` without invoking the deployer. `halted` networks *with* a recorded prior deploy still receive the link-removal deploy because their last live build is still resolving on CF Pages. `archived` networks hard-refuse. `stage_*_running` networks route to retry semantics (resume stage-1 from snapshot, or retry stage-2 from `stage_2_failed`).

## Detailed Checklist

### Workstream A — Skill creation through `meta-create-skill`

- [ ] Lock the final skill name as `admin-pbn-network-teardown`.
- [ ] Lock the final handoff JSON with all 23 subroutines, all 13 validation checks, the 8-step process, and the description (40-80 words verified).
- [ ] Verify every subroutine path uses a recognized partition (`phases`, `prep`, `connectors`, `validation`, `finalize`, `analytics`).
- [ ] Spawn `meta-create-skill` via Task subagent, passing the handoff bundle.
- [ ] Capture the meta-skill's full run log to the implementation plan's Review Addendum.
- [ ] Verify SKILL.md emits with `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: admin`, `model: sonnet`, `allowed-tools: Read, Write, Bash, Task`.
- [ ] Verify `scripts/.gitkeep` exists.
- [ ] Verify `kit/quickref.md` exists with operator-facing two-stage flow docs and `--confirm` semantics.

### Workstream B — Direct-authored companions

- [ ] Author `data/teardown-defaults.json` with `tear_down_cooldown_days = 30`, `retirement_mode_default = let_expire`, `archive_layout_version = 1`, `link_removal_build_mode = surgical_edit`.
- [ ] Author `data/cf-pages-archive-contract.json` with the three-operation sequence and rename pattern `_archived_<timestamp>__<original_name>`.
- [ ] Author `kit/tear-down-report.schema.json` covering both stage-1 and stage-2 fields, including the per-CF-op status block (with `manual_followup` and `operator_acceptance` sub-blocks) and the `expected_ranking_impact_window_days` `value` + `source` shape.
- [ ] Author `kit/tear-down-log.schema.json` covering stage transitions including `stage_2_failed` retry entries.
- [ ] Author `kit/archive-readme.template.md` with stage-1-final content only and the forward-pointer to mutable companions.
- [ ] Cite at least 3 published case studies on link-removal recovery windows in inline notes next to the `expected_ranking_impact_window_days` `research_default`; record sources in the implementation log.
- [ ] Author `kit/quickref.md` with: invocation patterns (three slash commands), `--confirm` semantics, two-stage flow diagram, cooldown semantics, abort path, retirement-mode options, link-restoration path, env-gated fixture clock injection, live-verify dependency on `browser-core`, auto-renew warning behavior, schema-version refusal behavior.
- [ ] Author the operator wrapper at `scripts/run-teardown.ts` with `--confirm` enforcement and `TAMDOMA_TEARDOWN_FIXTURE_MODE` gating.

### Workstream C — Cross-leaf coordination asks

- [ ] File ask against Leaf 1 per `## Cross-Leaf Coordination Asks` above (ledger fields + workspace-folder convention).
- [ ] File ask against Leaf 5 (link-plan schema version + exact-location recording + payload signature).
- [ ] File ask against Leaf 8 (post-anonymizer link-plan recording).
- [ ] File ask against Leaf 10 (link-plan schema version coupling).
- [ ] File ask against Leaf 11 (deployer flags + rename pattern + per-op status output).
- [ ] File ask against Leaf 12 (retire-domain subroutine + auto-renew read-only warning + purchase-log indexing).
- [ ] File ask against Leaf 13 (status rendering + new risk-register rules).
- [ ] File ask against Leaf 15 (drip refusal on tearing-down).

### Workstream D — Subroutine bodies

- [ ] Verify `phases/full-teardown` correctly routes between stage-1, stage-2, abort, cancel-pending, and stage-2-retry based on ledger state.
- [ ] Verify `phases/stage-1` is atomic: snapshot completes before any deploy invocation; if any deploy fails mid-flight, partial deploys are recorded and the network state is `stage_1_running` (not advanced to `cooldown`).
- [ ] Verify `phases/stage-2` continues past per-domain failures, records every error with structured context, and refuses to promote to `archived` unless the gate is satisfied.
- [ ] Verify `phases/abort` halts the cooldown clock and only re-deploys when `--restore-link` is passed.
- [ ] Verify `phases/cancel-pending` (a) confirms every site has no `09-deploy/deploy_log.json` (not just the ledger state), (b) does not invoke the deployer, (c) snapshots config + ledger anyway.
- [ ] Verify `prep/resolve-network` rejects networks in `archived` state with a precise reason.
- [ ] Verify `prep/enumerate-deliverables` is driven by the network config schema (not hard-coded folder list) and includes the pinned artifact paths from `## Scope`.
- [ ] Verify `prep/load-purchase-records` indexes per-site purchase logs by stable id and exposes CF account, Registrar workflow record, and zone ids.
- [ ] Verify `prep/check-cooldown` accepts the `--now <ISO8601>` fixture clock override only when `TAMDOMA_TEARDOWN_FIXTURE_MODE=1` is set.
- [ ] Verify `connectors/snapshot-to-archive` uses cross-platform per-file rename-after-write (Windows + POSIX) and emits `<archive>/snapshot/README.md` from the kit template.
- [ ] Verify `connectors/deploy-link-removed` refuses on unrecognized `link_plan_schema_version`, invokes the deployer per site, collects deploy logs including deployed-tree hash and live URL, and never mutates the original site folders.
- [ ] Verify `connectors/retire-domain` reads the matching `purchase_log.json` entry for each domain, routes between modes, reads CF auto-renew status, emits a hard warning when on, and never mutates auto-renew.
- [ ] Verify `connectors/archive-cf-pages-project` records per-op status for the three operations and emits `manual_followup` plus `operator_acceptance` sub-blocks per op as needed.
- [ ] Verify `validation/post-deploy-live-verify` invokes `browser-core` via the shared `_shared/subroutines/connectors/browser-automation.md` subroutine (matching Leaf 5's access pattern), fetches each link-bearing URL recorded in `link-plan.json`, and asserts the link payload signature is absent. Scope strictly limited; never broadens into a crawl.
- [ ] Verify all five `validation/*` subroutines hard-fail on violation.
- [ ] Verify `finalize/write-report` emits both `.md` and `.json` as siblings of `<archive>/snapshot/`, never inside it.
- [ ] Verify `finalize/append-log` uses structured fields, never string-interpolated.
- [ ] Verify `finalize/update-ledger` updates only the documented fields.
- [ ] Verify `analytics/summarize-stage` prints exactly one stdout line per stage transition.

### Workstream E — End-to-end smoke

- [ ] Build a fixture 3-site network at `.spec/workspaces/seo/fixtures/satellite-network/teardown-fixture/` with frozen ledger, frozen deliverables, fake CF Pages projects, fake purchase logs, fake link-plans (with recognized schema version).
- [ ] Run stage-1 with `--confirm`; assert `<archive>/snapshot/` contains every per-site folder + ledger + config + STATUS.html + README; assert `manifest.snapshot.sha256` exists and matches a recompute; assert all 3 sites have `link_removed: true` + deployed-tree hash in deploy log; assert post-deploy-live-verify passes; assert ledger transitions to `cooldown` and `stage_2_ready_at` is set.
- [ ] Run stage-2 entry without elapsed cooldown; assert hard-fail with remaining time message.
- [ ] Inject fixture clock advance to elapsed cooldown via `TAMDOMA_TEARDOWN_FIXTURE_MODE=1` + `--now`; run stage-2 with `--confirm`; assert all 3 domains have `retirement_mode: let_expire` recorded with `purchase_id` reference; assert all 3 CF Pages projects have all three ops `succeeded`; assert ledger transitions to `archived`.
- [ ] Verify snapshot immutability: hash before stage-2 and hash after stage-2 are identical against `manifest.snapshot.sha256`.
- [ ] Verify report completeness: both `.md` and `.json` exist as siblings of `snapshot/`; JSON validates against schema; `expected_ranking_impact_window_days.source = research_default`.
- [ ] Smoke test for live-verify failure: simulate a deployer regression where the link is not actually removed at the live URL; assert `validation/post-deploy-live-verify` hard-fails post-deploy; ledger does not advance to `cooldown`.
- [ ] Smoke test for CF archive partial failure: rename succeeds, unbind fails, suspend not_supported_by_api; assert all three statuses recorded; assert ledger goes to `stage_2_failed`; record operator_acceptance for the not_supported case; re-run stage-2; assert promotion to `archived`.
- [ ] Smoke test for `link-plan.json` schema version skew: surgical-edit refuses to operate; ledger does not advance.
- [ ] Smoke test for `let_expire` with auto-renew on: hard warning emitted; report records `auto_renew_status = on`; retirement still recorded; no CF mutation called.
- [ ] Smoke test for production-mode `--now` rejection: invoke `--now <future_date>` without the fixture env var; assert hard rejection at parse time.
- [ ] Smoke test for missing `--confirm`: invoke stage-1 and stage-2 without `--confirm`; assert refusal in both cases.
- [ ] Smoke test for archive `README.md` presence and contents: every archive `snapshot/` folder contains a self-describing README with the layout version, framework commit hash, artifact map, link-removal timestamps, and the forward pointer.
- [ ] Run abort fixture: invoke stage-1, then `/pbn-teardown-abort` mid-cooldown; assert ledger transitions to `aborted`; assert no link re-deploy.
- [ ] Run abort + `--restore-link` fixture: assert link re-deployed via deployer with original payload from snapshot.
- [ ] Run cancel-pending fixture (network never deployed; no `deploy_log.json` per site): assert no deployer invocation; assert state transitions directly to `archived`; assert snapshot contains config + (empty) ledger + no per-site deploy folders.
- [ ] Run halted-with-prior-deploy fixture: site is `halted` but has a `deploy_log.json` from earlier; assert link-removal deploy *is* invoked; assert live-verify passes.
- [ ] Run double-tear-down fixture: invoke fresh tear-down on a network already in `archived` state; assert hard-fail with precise reason.
- [ ] Run abort-after-stage-2-starts fixture: assert refusal with a message containing per-domain progress.

### Workstream F — Documentation

- [ ] `kit/quickref.md` covers the three slash commands, `--confirm` semantics, the two-stage flow diagram, cooldown semantics, abort path, retirement-mode options, link-restoration path, env-gated fixture clock injection, live-verify dependency on `browser-core`, auto-renew warning behavior, and schema-version refusal behavior.
- [ ] Document the `expected_ranking_impact_window_days` `research_default` citations and the `source` field semantics.
- [ ] Document the cross-leaf coordination asks pickup list (eight peers).

## Acceptance Criteria

1. The skill is generated through `meta-create-skill` (not hand-authored). The handoff bundle and run log are recorded in the implementation plan's Review Addendum.
2. The SKILL.md frontmatter passes the standard skill-shape lints (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: admin`, `model: sonnet`, declared `allowed-tools: [Read, Write, Glob, Grep, Bash]`). `bun run skills:scan` exits clean: every subroutine markdown file is pure procedure with no `Task(` or `Agent(` strings (the `leaf_static` check at `scan-skill-shape.ts` lines 487-499); the `## Subroutines` catalog has all 23 entries in the standard six-column format (`id | purpose | use when | multi-fit | key inputs | key outputs`); the SKILL.md body contains the literal string `handoff.subroutines` (the `plural_field` check); no markdown file contains the singular `handoff.subroutine` or a `subroutine:` YAML/JSON key (the `singular_residue` check). `bun run framework:verify` exits clean.
3. Every subroutine declared in the handoff exists at the declared path under a recognized partition (23 total).
4. Stage-1 and stage-2 invocations refuse to run without `--confirm`.
5. The `--now` flag is honored only when `TAMDOMA_TEARDOWN_FIXTURE_MODE=1`. In every other context it is rejected at parse time.
6. Stage-1 produces a complete `<archive>/snapshot/`: every per-site folder declared in the network config, network ledger, network config, latest STATUS.html, drip history, plus a generated `README.md` with the stage-1-final contract. Validation hard-fails on any missing artifact.
7. Stage-1 produces deploy logs with `link_removed: true`, deployed-tree hash, and `link_removed_at` for every site that received link removal.
8. Stage-1 live-verify via `browser-core` confirms the link payload signature is absent at every link-bearing URL recorded in `link-plan.json`. Hard-fail on detection.
9. `connectors/deploy-link-removed` refuses on unrecognized `link_plan_schema_version` with a precise message naming the found and highest-recognized versions. No automatic fallback.
10. Stage-2 cannot start before `tear_down_initiated_at + tear_down_cooldown_days` elapses. Hard fail with remaining-time message.
11. Stage-2 records a `retirement_mode` for every domain in the network ledger, citing the source `purchase_log.json` entry by stable id.
12. For every `let_expire` retirement, the report records `auto_renew_status` at retirement time and emits a hard warning when on. The skill never calls a CF mutation endpoint to alter auto-renew.
13. Stage-2 records per-op status for every CF Pages archive operation (unbind / suspend / rename) with the `manual_followup` and `operator_acceptance` sub-blocks where applicable.
14. Ledger advances to `archived` only when every required action reached a terminal recorded outcome. Otherwise transitions to `stage_2_failed` for retry.
15. Snapshot content hash recorded post-stage-1 in `manifest.snapshot.sha256` and re-checked post-stage-2; drift is a hard fail.
16. `/pbn-teardown-abort` during cooldown transitions ledger to `aborted` and halts the cooldown clock; `--restore-link` (when passed) re-invokes the deployer with the original link payload from `<archive>/snapshot/`.
17. `/pbn-teardown-abort` after stage-2 starts is refused with a message containing per-domain progress.
18. Fresh tear-down on a network in `archived` state hard-fails with a precise reason.
19. Tear-down on a `pending` network (every site has no `09-deploy/deploy_log.json`) routes to `phases/cancel-pending` and does not invoke the deployer.
20. `halted` networks with a recorded prior deploy still receive the link-removal deploy.
21. The eight cross-leaf coordination asks (Leaves 1, 5, 8, 10, 11, 12, 13, 15) are filed during planning synthesis (not deferred to implementation).
22. The fixture-based smoke suite in Workstream E passes end-to-end on Windows and POSIX.
23. The `expected_ranking_impact_window_days.value` `research_default` is cited from at least 3 published case studies on link-removal recovery curves; sources recorded in the implementation log; the `source` field is correctly set to `research_default` in v1.

## Done Means

This planning phase is done when:

- Both consultant files contain substantive independent positions and substantive `## Rebuttal Addendum` sections (already satisfied), plus the user-requested counter-rebuttal in `planning/claude.md` (already satisfied).
- This synthesized `plan.md` integrates both positions without remaining decision forks (already satisfied — eleven forks all resolved in `## Decision`).
- The eight cross-leaf coordination asks list is locked into the synthesized plan.
- The handoff bundle for `meta-create-skill` is locked: name, description, output-type, process-steps, validation-checks (13), ordered subroutine list (23).
- Issue root advances from `P-synth-...` to `I-draft-...` upon operator approval of this synthesis.

The leaf is implementation-done when all 23 acceptance criteria pass and the smoke suite in Workstream E passes end-to-end.

## Addendum Log

- Leaf 16/17 planning brief authored from the satellite-network seed (lines 365-374 + 581-590) with framework Skill Creation Standard built in from the start: `meta-create-skill` route, Creation Path section, recognized-partition subroutine tree, implementation-phase 7-step contract.
- Cross-leaf coordination asks identified up-front: Leaves 1, 11, 12, 13, 15 (later expanded during synthesis to also include 5, 8, 10).
- Two-stage cooldown design locked: operator-driven advancement, explicit `/pbn-teardown-abort` path, explicit `--restore-link` opt-in, fixture clock injectable for tests.
- Graceful-decay link removal locked as surgical edit (deployer-owned patch logic via `--mode=link-removal-only`), not a full content pass.
- Domain retirement default locked as `let_expire`; `transfer_out_pending` emits operator instructions but does not call CF transfer API (out of v1 scope).
- 2026-05-09: Coordination from Leaf 12 (`dev-cf-domain-purchase`). Tear-down should read `08-domain/purchase_log.json` to derive the Cloudflare Registrar workflow/domain record, the assigned hosting account, and zone ids. Default retirement remains `let_expire`; no refund or immediate cancellation promise should be inferred from purchase rollback messaging.
- 2026-05-09: Planning consultant round complete. Claude wrote independent position with six binding additions (live-verify via `browser-core`, CF Pages three-op contract with per-op status, archive `README.md` for long-term operator inspection, `link-plan.json` schema versioning gate, `expected_ranking_impact_window_days` `value`+`source` shape, `TAMDOMA_TEARDOWN_FIXTURE_MODE` env gate). Codex wrote independent position with five binding corrections (trigger-model scrub of scheduler language, stage-2 retryable failure semantics, `snapshot/` hash boundary, `08-domain/purchase_log.json` first-class stage-2 input, pinned artifact paths) plus the mandatory `--confirm` flag and the halted-with-prior-deploy clarification.
- 2026-05-09: Rebuttal round complete. Each side accepted the peer's binding corrections in full. Codex's rebuttal added five refinements to Claude's additions: live-verify scoped to link-bearing URLs only (never broadens), `not_supported_by_api` is terminal only with operator-acceptance gate, archive `README.md` is stage-1-final-only with a forward pointer to mutable siblings, schema-version refusal has no automatic full-content-pass fallback in v1, and auto-renew read-only restated as agreement. Claude's user-requested counter-rebuttal accepted four refinements as strict improvements and the fifth as restatement.
- 2026-05-09: Synthesis complete. Eleven Decision Framing forks all resolved into `## Decision`. Twelve binding corrections plus five refinements integrated into the brief. Cross-leaf coordination asks list expanded from five peers to eight (Leaves 1, 5, 8, 10, 11, 12, 13, 15). Subroutine count rises from 20 to 23 (new: `phases/cancel-pending`, `prep/load-purchase-records`, `validation/post-deploy-live-verify`). Validation-check count rises from 6 to 13. Ledger state enum gains `stage_2_failed` for the retryable stage-2 failure path. Archive layout pinned as `snapshot/` immutable subtree + sibling mutable `tear-down-report.{md,json}` + `tear-down.log.jsonl` + `manifest.snapshot.sha256`.
- 2026-05-09: First infrastructure-sync audit applied. Six drift points corrected against the actual framework: (a) Leaf 5 skill name corrected to `write-network-link-plan` and the existing `04-content/link-plan.json` schema (currently `schema_version: const "0.1.0"`) named as the upgrade target for the versioning gate; (b) Leaf 17 (`pbn-network-orchestrator`) named as the owner of the slash-command files, the `--confirm` checkpoint contract, and the archive-root convention — no coordination ask filed against Leaf 17 because the contract flows downstream from Leaf 17 to this leaf; (c) `browser-core` access shape clarified — invoked through `_shared/subroutines/connectors/browser-automation.md` (the same shared subroutine Leaf 5 uses); (d) pinned input artifact paths annotated with required-vs-optional presence and per-leaf ownership; (e) `09-maintenance/` marked optional pending the Leaf 15 coordination ask landing in Leaf 1; (f) `--confirm` reframed as a Leaf 17 series-originated convention rather than a pre-existing framework-wide flag.
- 2026-05-09: Second infrastructure-sync audit applied (deeper scan against `meta-create-skill` SKILL.md, real `admin-*` and `dev-*` skills on disk, `scan-skill-shape.ts`, `handoff-schema.md`, the `skill-log-template.md`, the `pbn-network-config.schema.json`, and the `_shared/subroutines/connectors/browser-automation.md` operation surface). Five additional drifts corrected: (a) `workspace: development` → `workspace: admin` to match every implemented `admin-*` skill on disk (the `cast-pbn-status-report` plan precedent for `workspace: development` is itself an unimplemented plan and represents drift); (b) `allowed-tools: [..., Task]` → `allowed-tools: [Read, Write, Glob, Grep, Bash]` because no implemented framework skill carries `Task` in its tool list and the `scan-skill-shape.ts` `leaf_static` check (lines 487-499) hard-fails any subroutine markdown containing `Task(` or `Agent(`; cross-skill invocation happens via `Bash` shelling out to peer skills' `scripts/run-*.ts` entrypoints, the established framework pattern; (c) the three cross-skill `connectors/*` subroutines reframed from "Task-spawning deviations requiring scanner exemption" to "pure-procedure subroutines that build a handoff JSON and shell out via Bash" — no exemption needed, no `leaf_static` violation; (d) `scripts/run-teardown.ts` reshaped into a thin two-line wrapper calling `teardown-core.ts` (matching `dev-cf-pages-deploy/scripts/run-per-site.ts` + `deploy-core.ts` pattern), with all gating moved to `handoff.inputs.*` rather than CLI flags; the `--confirm` and `--now` flags become handoff JSON fields; the `TAMDOMA_TEARDOWN_FIXTURE_MODE` env gate is read by `teardown-core.ts` and required when `handoff.inputs.now` is set; (e) Leaf 1 coordination ask now specifies snake_case field names, ISO 8601 `format: date-time` timestamps, and explicit `properties`-array declaration (the schema's `additionalProperties: false` rejects undeclared keys); (f) two-log distinction added to Scope (framework skill log at `/.spec/workspaces/seo/logs/admin/admin-pbn-network-teardown/<date>-<network_id>.md` per `skill-log-template.md` vs. domain-specific `<archive>/tear-down.log.jsonl`); (g) workspace activation precondition added to Scope (the `seo` workspace must be active before tear-down can spawn; orchestrator runs `admin-activate-workspace` if not).
