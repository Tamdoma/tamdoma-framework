# Planning — Network Tear-Down

## User Intent Snapshot

- **Requested change**: Build a net-new skill that decommissions an entire satellite network in a controlled, recoverable, audit-trailed sequence: (1) snapshot the ledger and every per-site deliverable to a timestamped archive folder, (2) push a final "graceful decay" build that removes the client link from every site (so search engines see a natural fade rather than a sudden vanish), (3) after a configurable cooldown period (default 30 days), retire domains either by letting them expire on the purchasing CF account or by transferring them out, (4) archive the CF Pages projects, (5) emit a structured tear-down report capturing link-removal timestamps, expected ranking-impact window, and residual artifacts. Operator-triggered only — never auto-fired by any other skill.
- **Outcome sought**: Operator can decommission a network with one command and walk away. The network's link contribution to the client decays gracefully (no sudden vanish that signals manipulation). The complete state — ledger, deliverables, deploy logs, drip history, audit reports — is preserved in a timestamped archive that can be inspected for years afterward (e.g., to debug a future client's ranking pattern). Domain spend is bounded: the cooldown gives the operator a reversal window before retirement is irreversible. CF Pages projects don't accumulate as dead weight on hosting accounts. The tear-down report tells the operator (and any future investigator) exactly what was retired, when, and what residual footprints remain.
- **Why this matters now**: This is the only path to bound the long-term cost of a network. Without it, every network the operator launches becomes a permanent recurring expense (domain renewals + CF account inventory + cognitive overhead). It is also the only path to *graceful decay* — the seed explicitly calls out that pulling the client link via a final build is what makes the decay look natural to search engines, vs the alternative of letting domains expire with the link still live (which produces sudden vanishing that algorithms flag). And it is the only path to a defensible audit trail: a network teardown that doesn't preserve the ledger and deliverables loses the operator's ability to review what was shipped if a future client investigation needs it.
- **Constraints and exclusions**:
  - Operator-triggered only. Never invoked by any auto-cadence path or by drip-content (Leaf 15).
  - Two-stage execution: stage 1 (snapshot + link-removal final build + archive) runs immediately; stage 2 (domain retirement + CF Pages archival) runs only after the cooldown window elapses.
  - Cooldown is enforced at the skill level. The skill refuses to advance to stage 2 before `tear_down_initiated_at + cooldown_days` has passed.
  - Domain retirement defaults to "let expire" (operator does nothing on the CF Registrar account). Explicit "transfer out" is a per-domain operator decision, not auto-applied.
  - Deliverables are archived with full fidelity: every per-site folder (`01-persona/` through `09-maintenance/`), the network ledger, the network config, every deploy log, every audit report, and the latest STATUS.html.
  - The skill is read-only against the CF API for stage 1 (only the deployer touches the live build). Stage 2 calls the CF API only for archival/retirement actions, never for content changes.
  - The graceful-decay build is a *surgical edit* of the existing built site, not a full content regeneration. It removes only the link payload (footer link + body link injections per the link-plan) and re-builds. Persona, design system, IA, and content stay untouched.
  - Tear-down is reversible at any point before stage 2 fires (and partially reversible during stage 2 cooldown). Operator must be able to invoke `--abort <network_id>` to halt the cooldown clock and (optionally) restore the link payload via a re-deploy.
  - The skill must handle the network being in any of these states at trigger time: `live`, `halted`, `paused`, `archived` (already torn down — refuse), `pending` (never deployed — different code path that skips stages 1.b and 2.a).
- **Decision trigger**: Synthesize `planning/plan.md` once both consultant files contain substantive independent positions plus rebuttal addendums. Move issue root from `P-draft` to `P-synth` when the gate is satisfied.

## Scope

In scope:

- A new skill at `.claude/skills/admin-pbn-network-teardown/` (working name; final name confirmed under Creation Path) that is operator-callable through a thin wrapper.
- Per-network archive folder at `.spec/workspaces/seo/archives/satellite-network/<network_id>__<timestamp>/` containing a verbatim copy of the network's deliverables tree plus the network ledger, network config, drip history, and a copy of the latest STATUS.html at tear-down time.
- Per-network `tear-down-report.md` and `tear-down-report.json` (paired human + machine formats) written to the archive root with timestamps, retirement decisions per domain, residual artifact list (e.g., domains retained, CF Pages projects archived).
- Per-network `tear-down.log.jsonl` audit log appended to on every stage transition.
- Six-stage execution flow: (1.a) preflight + ledger state check, (1.b) snapshot deliverables to archive, (1.c) build + deploy graceful-decay version of every live site, (1.d) update ledger to `tearing_down`, (2.a) cooldown wait, (2.b) domain retirement + CF Pages archive + ledger to `archived`.
- Stage-2-resume mode that picks up after the cooldown window when the operator re-invokes the skill (or when invoked by an external scheduler).
- Abort mode (`--abort <network_id>`) that halts the cooldown clock and optionally re-deploys the original (link-included) build via the deployer.
- New ledger fields per network: `tear_down_state` enum (`none | stage_1_running | cooldown | stage_2_running | archived | aborted`), `tear_down_initiated_at` (ISO timestamp), `tear_down_cooldown_days` (snapshot of operator-passed config at initiation), `tear_down_archive_path` (absolute path to the archive folder), and per-site `link_removed_at` (ISO timestamp from the deploy log).
- Validation gates: preflight (network state allows tear-down, archive root is writable, deployer is reachable), post-snapshot (archive folder size sanity, all expected per-site folders present), post-deploy (every live site's deploy log shows `link_removed: true`), post-stage-2 (every domain has a recorded retirement decision, every CF Pages project has an archive timestamp).
- Coordination asks against Leaves 1 (ledger schema additions, `archives/` workspace folder), 11 (cf-pages-deployer support for `--mode=link-removal-only` flag and `--archive-project` flag), 12 (cf-domain-purchaser exposes a domain-retirement subroutine for stage 2), 13 (status report renders the `tear_down_state` and the archive path), and 15 (drip-cadence engine refuses to operate on networks in any non-`none` tear-down state).

Out of scope (explicit non-goals):

- No transfer-out automation. The "transfer out" path emits operator instructions to the report but does not call the CF Registrar transfer API. v1 retirement is "let expire" only; transfer-out is an operator-driven follow-up.
- No external scheduler. The cooldown wait is operator-driven (operator re-invokes after the cooldown). A built-in `setTimeout`-style wait is explicitly rejected because it doesn't survive process restarts.
- No automated re-launch of a torn-down network. If the operator wants to re-launch, that's a fresh network through the orchestrator (Leaf 17).
- No partial tear-down. The skill operates at network granularity. Per-site removal is a different operation (handled by halting the site through the orchestrator, not through tear-down).
- No CMS / git / external-system mirror of the archive. The archive lives on the operator's local filesystem only. (Optional future: rclone-style mirror to operator-controlled cold storage.)
- No content-quality or audit re-run during tear-down. The graceful-decay build does not re-trigger `pbn-quality-audit` (Leaf 9). Audits run once at original ship time and are archived as-is.
- No notification surface (Slack, email, GitHub). The seed is explicit: status surface is the live HTML file plus the ledger. Tear-down respects that.

## Non-Goals

- This skill is not a content sanitizer. It does not scrub historical content for any reason — the archive is verbatim.
- This skill is not a billing/cost optimizer. It does not query CF for usage costs or recommend retirement based on cost.
- This skill is not a search-engine notifier. It does not submit URL-removal requests to Google Search Console or Bing Webmaster.
- This skill is not a reputation manager. It does not check for backlinks pointing into the network or notify originating sites.
- This skill does not delete the archive folder, ever. Archives accumulate on the operator's local filesystem and are the operator's responsibility to prune.

## Deliverables

1. A new framework skill, working name `admin-pbn-network-teardown`, generated through `meta-create-skill` (see Creation Path). Final skill name pinned at synthesis.
2. The skill's `_schema_version: "3.0.0"` SKILL.md emitted by `meta-create-skill` from the handoff bundle below.
3. Subroutine tree partitioned exclusively across recognized partitions: `phases/`, `prep/`, `connectors/`, `validation/`, `finalize/`, `analytics/`. (See handoff for the exact `<partition>/<name>` list.)
4. Required scaffolding: `scripts/.gitkeep`, `kit/quickref.md`, plus `data/teardown-defaults.json` for tunable defaults (cooldown days, archive folder layout version, retirement-mode enum, etc.).
5. JSON Schema for `tear-down-report.json` published under `kit/tear-down-report.schema.json`.
6. JSON Schema for `tear-down.log.jsonl` entries published under `kit/tear-down-log.schema.json`.
7. Operator-callable wrapper at `.claude/skills/admin-pbn-network-teardown/scripts/run-teardown.ts` that handles env loading and network resolution.
8. Coordination asks filed against Leaves 1, 11, 12, 13, 15 per the list above.

## Inputs Reviewed

- `issues/P-draft-seo-satellite-network-blueprint.md`, lines 365-374 (Tear-Down Flow section), lines 581-590 (this leaf's seed), lines 309-339 (network config and ledger contract).
- `issues/satellite-network/SERIES.md` (Skill Creation Standard section, channel-selection table, recognized partitions list, implementation-phase 7-step contract).
- `issues/satellite-network/04-skills-deploy/P-draft-cf-pages-deployer/planning/plan.md` (deployer's invocation surface, build-then-deploy contract — the graceful-decay build piggybacks on this).
- `issues/satellite-network/04-skills-deploy/P-draft-cf-domain-purchaser/planning/plan.md` (CF Registrar API surface; domain retirement options).
- `issues/satellite-network/05-skills-status-and-maintenance/P-draft-pbn-status-html-report/planning/plan.md` (status report consumes `tear_down_state` for rendering — coordination ask).
- `issues/satellite-network/05-skills-status-and-maintenance/P-draft-drip-content-cadence/planning/plan.md` (drip engine must refuse to operate on tearing-down networks — coordination ask).
- `issues/satellite-network/01-foundation/P-draft-foundation-workspace-and-config/planning/plan.md` (network config schema, ledger schema, per-site folder conventions).

## Creation Path

This leaf creates one new framework skill. Per the Skill Creation Standard, that skill MUST be generated through `meta-create-skill`.

### Channel Selection

| Artifact | Channel | Rationale |
|---|---|---|
| `admin-pbn-network-teardown/SKILL.md` and full skill scaffolding | `meta-create-skill` (Task subagent + handoff JSON) | Net-new skill; Standard requires meta-skill. |
| Subroutine bodies (post-creation refinement) | `meta-update-skill-subroutines` if any subroutine needs structural revision | Standard requires the subroutine meta-skill for structural edits. |
| `data/teardown-defaults.json` and `kit/*.schema.json` files | Direct-author after `meta-create-skill` finishes | Skill-internal data and contract files. Direct authoring permitted. |
| Cross-leaf changes to Leaves 1, 11, 12, 13, 15 | Coordination asks filed under each peer's Review Addendum | Standard prohibits silent cross-leaf edits. |

### Handoff Bundle for `meta-create-skill`

- **name**: `admin-pbn-network-teardown` (provisional; consultant input requested on `admin-` vs `dev-` prefix at synthesis).
- **description** (40-80 words target):
  > Decommissions a satellite network in two operator-triggered stages with a cooldown window in between. Stage 1 snapshots ledger and deliverables to a timestamped archive, then deploys a graceful-decay build that removes the client link from every site. Stage 2 retires domains and archives CF Pages projects after the cooldown elapses. Emits a paired human and machine tear-down report. Reversible via `--abort` before stage 2 fires. Operator-triggered only.
- **output-type**: `artifact` (writes archive folder, report, ledger updates).
- **process-steps** (5-10 bullets):
  1. Resolve target network from operator argument; load network config and ledger; route on `tear_down_state` (refuse if `archived` or `stage_*_running`; resume from cooldown if `cooldown` and elapsed; full fresh start if `none`).
  2. Run preflight: archive root writable, deployer reachable, CF API token present, network state compatible.
  3. Snapshot the entire `<network_id>/` deliverables tree, the network ledger, the network config, the latest STATUS.html, and the drip history into the timestamped archive folder.
  4. For every site in `live` or `halted` state: invoke deployer in `--mode=link-removal-only` to push the graceful-decay build; record `link_removed_at` per site.
  5. Update ledger: `tear_down_state = cooldown`, `tear_down_initiated_at = now()`, `tear_down_archive_path = <path>`.
  6. Emit stage-1 tear-down report (`.md` and `.json`) to the archive root and append the stage-1 entry to `tear-down.log.jsonl`.
  7. On stage-2 entry (operator re-invokes after cooldown): verify cooldown elapsed; for each domain emit retirement decision per `data/teardown-defaults.json` (default: `let_expire`); for each CF Pages project call `--archive-project`; update ledger `tear_down_state = archived`.
  8. Append stage-2 entry to `tear-down.log.jsonl`; finalize report; emit summary line.
- **validation-checks** (3+):
  1. **Network-state precondition**: skill refuses to start fresh when `tear_down_state` is `archived` or `stage_*_running`. Hard fail with a precise reason.
  2. **Cooldown enforcement**: skill refuses to advance to stage 2 before `tear_down_initiated_at + tear_down_cooldown_days` elapses. Hard fail with the remaining time.
  3. **Snapshot completeness**: post-snapshot, the archive contains every per-site folder declared in the network config plus the ledger plus the network config plus the drip history plus the latest STATUS.html. Hard fail on any missing artifact.
  4. **Link-removal verification**: post-stage-1, every site that was in `live` or `halted` state has a deploy log entry with `link_removed: true` and a recorded `link_removed_at` ISO timestamp. Hard fail on any missing.
  5. **Domain-retirement decision recording**: post-stage-2, every domain in the network ledger has a `retirement_mode` value in the report (`let_expire | transfer_out_pending | retain`). No domain may have an unrecorded retirement decision. Hard fail on omission.
  6. **Archive immutability self-check**: post-stage-1, the archive folder's content hash is recorded in the report; post-stage-2, the archive folder is re-hashed and compared. Hard fail on drift (catches accidental writes to the archive after snapshot).
- **subroutines** (ordered `<partition>/<name>` array, all from recognized partitions):
  1. `phases/full-teardown` — top-level orchestration; routes between stage-1 and stage-2 based on ledger state.
  2. `phases/stage-1` — snapshot + graceful-decay deploy.
  3. `phases/stage-2` — domain retirement + CF Pages archive.
  4. `phases/abort` — halts the cooldown clock; optionally re-invokes deployer with original link payload.
  5. `prep/resolve-network` — load network config + ledger; classify current `tear_down_state`; determine which stage to run.
  6. `prep/load-defaults` — merge `data/teardown-defaults.json` with operator-passed overrides.
  7. `prep/enumerate-deliverables` — list every per-site folder + every shared artifact that must be in the snapshot.
  8. `prep/check-cooldown` — for stage-2 entry only; verify the cooldown window has elapsed.
  9. `connectors/snapshot-to-archive` — copy deliverables tree to the timestamped archive folder using cross-platform atomic-copy semantics.
  10. `connectors/deploy-link-removed` — invoke `cf-pages-deployer` per site with `--mode=link-removal-only`; collect deploy logs.
  11. `connectors/retire-domain` — invoke `cf-domain-purchaser`'s domain-retirement subroutine per domain; record retirement_mode.
  12. `connectors/archive-cf-pages-project` — invoke `cf-pages-deployer` per site with `--archive-project`; record archive timestamp.
  13. `validation/preflight` — archive root writable, deployer reachable, CF API token present, network-state compatibility.
  14. `validation/post-snapshot` — archive completeness check, content-hash record.
  15. `validation/post-deploy` — link-removal verification per site.
  16. `validation/post-stage-2` — every domain has retirement decision; every CF Pages project has archive timestamp; archive-immutability hash compare.
  17. `finalize/write-report` — emit paired `.md` and `.json` tear-down reports to the archive root.
  18. `finalize/append-log` — append structured stage entry to `tear-down.log.jsonl`.
  19. `finalize/update-ledger` — update `tear_down_state`, `tear_down_initiated_at`, `tear_down_archive_path`, per-site `link_removed_at`.
  20. `analytics/summarize-stage` — emit one stdout line per stage transition (sites processed, domains retired, runtime).

All entries above use only recognized partitions: `phases`, `prep`, `connectors`, `validation`, `finalize`, `analytics`.

### Direct-Authored Companions (post `meta-create-skill`)

- `data/teardown-defaults.json` — `tear_down_cooldown_days = 30` (per seed), `retirement_mode_default = let_expire`, `archive_layout_version = 1`, `link_removal_build_mode = surgical_edit`, `abort_window_days = 30` (matches cooldown — abort allowed any time during cooldown, refused after stage-2 starts).
- `kit/tear-down-report.schema.json` — JSON Schema for the structured report (top-level: `network_id`, `archive_path`, `tear_down_initiated_at`, `tear_down_cooldown_days`, `stage_1_completed_at`, `stage_2_completed_at`, `sites: [{site_id, link_removed_at, deploy_log_excerpt, cf_pages_archived_at}]`, `domains: [{domain, retirement_mode, retirement_recorded_at, expires_at}]`, `residual_artifacts: [{kind, description, follow_up_required}]`, `expected_ranking_impact_window_days`, `archive_content_hash_pre_stage_2`, `archive_content_hash_post_stage_2`).
- `kit/tear-down-log.schema.json` — JSON Schema for log entries.
- `kit/quickref.md` — operator quickref: invocation patterns, two-stage flow explanation, abort path, retirement-mode options.

### Implementation Phase 7-Step Contract (Standard)

1. Resolve final skill name and final handoff JSON; lock both.
2. Spawn `meta-create-skill` via Task subagent with the handoff JSON; capture the run log.
3. Verify SKILL.md emitted with `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Bash, Task` (Task needed for invoking sibling deploy/domain skills).
4. Verify scaffolding: `scripts/.gitkeep`, `kit/quickref.md`, every subroutine present at the declared path.
5. Direct-author the companions listed above.
6. File the five coordination asks (Leaves 1, 11, 12, 13, 15) under each peer's Review Addendum.
7. Run end-to-end smoke: invoke against a fixture 3-site network — full stage 1, time-skip the cooldown via fixture-injected clock, full stage 2, verify archive immutability, verify report completeness, verify ledger transitions, verify abort path with a separate fixture.

## Findings

1. **The two-stage cooldown design is the dominant constraint, and operator-driven cooldown advancement is correct.** The seed says "after a configurable cooldown (default 30 days)". The plan's choice to make stage-2 entry operator-triggered (not auto-fired by a sleeping process) is the right call: a `setTimeout`-style wait in a long-running process is fragile across machine reboots, and a cron job introduces an external dependency the framework doesn't currently have. Operator re-invokes after the cooldown, the skill checks the timestamp and either proceeds or refuses with the remaining wait. This is also the pattern that makes `--abort` natural.
2. **Graceful-decay vs sudden vanish is the seed's primary distinguishing concern.** The seed is explicit: "pull the client link from each site (deploy a final build with the link removed) so the network gracefully decays rather than vanishing." This is what makes tear-down hard — it's not just deletion, it's a controlled fade. The graceful-decay deploy must remove only the link payload (footer + body injections per the link-plan recorded at original ship time), not the entire site. Persona, design, IA, and content all stay live with the link removed. This means the skill needs to read the original `link-plan.json` from each site to know what to remove.
3. **Surgical-edit vs full-content-pass for link removal is a real fork.** Surgical edit (find-and-replace the known link insertion sites in the built HTML, then re-deploy the modified `dist/`) is faster, deterministic, and avoids risking content drift. Full content pass (re-run `content-weaver` with `link_payload = null`) is more thorough but reintroduces all the LLM nondeterminism the original ship carefully froze. Default: surgical edit. The deployer needs to support `--mode=link-removal-only` which takes the original `dist/` as input and applies the link-removal patch.
4. **Archive completeness is the audit-trail core.** The archive must be a complete reconstruction of the network at tear-down time. If a future investigation needs to know exactly what content was live, what design system was used, what dilutors were in place, what the audit found — every per-site folder, every shared artifact, the network config, the ledger snapshot, and the latest STATUS.html must all be present. The `prep/enumerate-deliverables` subroutine is responsible for this enumeration; if the foundation (Leaf 1) ever adds a new per-site folder or shared artifact, this subroutine must pick it up automatically (driven by the network config schema, not hard-coded).
5. **Domain retirement defaults to "let expire", not to "delete now".** Cloudflare Registrar does not support immediate cancellation with refund; domains run to their paid-through date regardless. The retirement mode `let_expire` is the natural default — the operator does nothing on the CF account, and the domains expire on their renewal date. The `transfer_out_pending` mode emits operator instructions to the report (transfer-out requires manual operator action through the CF dashboard or a separate transfer API call out of v1 scope). The `retain` mode (operator wants to keep a domain post-tear-down for some reason — e.g., re-purpose it for a future client) marks the domain as decoupled from this network's archive.
6. **CF Pages project archival is a real concept.** CF Pages doesn't have a native "archive" state, but the framework treats "archive" as: rename the project (prefix with `_archived_`), suspend deploys (CF token permission revocation per project if the API supports it; otherwise document as a manual step in the report), unbind the custom domain. This is a coordination ask against Leaf 11 (cf-pages-deployer must support `--archive-project`).
7. **Abort semantics during cooldown are non-trivial.** The operator may invoke `--abort <network_id>` during the cooldown window. The contract: the cooldown clock halts immediately (`tear_down_state` transitions from `cooldown` to `aborted`); the operator may optionally pass `--restore-link` which re-invokes the deployer with the original link-included build (which requires the original `dist/` — the snapshot in the archive contains it, so restoration is possible). After abort, the network is back in operational state, but the abort itself is recorded in the log and the report (the archive remains; abort is non-destructive to the archive).
8. **The `link_removed_at` per-site timestamp is critical for the ranking-impact window calculation.** The report's `expected_ranking_impact_window_days` field is a derived field from "when did the search engines last crawl each site" plus "average crawl frequency" plus "typical algorithmic decay window for partnership-link removal". v1 does not query Search Console for crawl data; it estimates the window as `[14, 60]` days from `link_removed_at` based on published research on link-removal recovery curves, and records the `link_removed_at` per site so a future v2 can compute it more precisely against actual crawl data.
9. **The fixture clock must be injectable for the cooldown smoke test.** The smoke suite cannot wait 30 days. The skill must accept a `--now <ISO8601>` operator argument (similar to drip-cadence's `--at`) that overrides the system clock for the cooldown check. In production, this is unused; in fixtures, it lets the test simulate the cooldown elapsing.
10. **`tear_down_state = aborted` is an absorbing state for that tear-down attempt.** Once aborted, a subsequent fresh tear-down for the same network starts from `tear_down_state = none` (the abort transition resets the state). The aborted attempt's archive is preserved. The log records both the original initiation and the abort.
11. **Cross-leaf coordination footprint is the largest in the series.** Five leaves to coordinate with: Leaf 1 (schema additions for ledger fields and `archives/` workspace folder), Leaf 11 (deployer's `--mode=link-removal-only` and `--archive-project` flags), Leaf 12 (domain-purchaser exposes a retire subroutine), Leaf 13 (status report consumes `tear_down_state`), Leaf 15 (drip-cadence refuses on tearing-down networks). All five must be filed during planning synthesis (per Leaf 15's lesson about ask drift).
12. **The seed's "expected ranking-impact window" output field is operator-decision-relevant, not just descriptive.** Operators may use this field to time client communication ("the network's contribution to your rankings will fully decay between weeks 2-9"). Getting this field wrong has reputation cost. The default `[14, 60]` day window must be cited (3 published case studies on link-removal recovery curves, recorded in the implementation log, similar to drip-cadence's calibration discipline).

## Decision Framing (Open Forks for Synthesis)

1. **Skill prefix**: `admin-` vs `dev-`. `admin-` for operator-controlled lifecycle operations (matches `admin-bootstrap-operator-ds`); `dev-` for active development/build skills. Default: `admin-`.
2. **Cooldown advancement model**: operator re-invokes (current default) vs background scheduler vs hybrid (skill writes a "ready at <timestamp>" marker that an external runner can pick up). Default: operator re-invokes; document the marker file as a v2 hook for future scheduler integration.
3. **Link-removal build mode**: surgical edit (current default) vs full content pass vs operator choice per network. Default: surgical edit.
4. **Archive root location**: `.spec/workspaces/seo/archives/satellite-network/` (current default) vs `seo/satellite-network/<network_id>/_archive/<timestamp>/` (under the network folder for locality) vs operator-configurable. Default: top-level `archives/` for clean separation; the artifact folder gets a `<network_id>/.archived` marker file post-stage-2 so the status report can detect it.
5. **Archive content-hash algorithm**: SHA-256 of a sorted file-list-with-hashes manifest vs SHA-256 of a tar of the archive. Default: sorted manifest (faster, cross-platform, deterministic).
6. **Retirement-mode default**: `let_expire` (current default) vs `transfer_out_pending` (forces operator to make an explicit decision per domain) vs `retain`. Default: `let_expire`.
7. **Stage-2 partial-failure handling**: continue past per-domain failures and record them in the report (current default) vs halt on first failure and mark the network `stage_2_running`. Default: continue with recording; failed domains get `retirement_mode: failed_to_record` and a `last_error` field.
8. **`--abort` after stage-2 starts**: refuse (current default — once stage 2 starts, retirement actions begin and abort becomes meaningless) vs allow with a "best-effort restore" semantic. Default: refuse with clear message.
9. **`--restore-link` after `--abort`**: requires explicit operator opt-in (current default) vs implicit (always re-deploys link on abort) vs never (abort halts the cooldown but never re-deploys; operator must run a separate re-deploy command). Default: explicit opt-in via flag.
10. **Where the link-removal patch implementation lives**: inside this skill's `connectors/deploy-link-removed` (skill-owned) vs inside the deployer's `--mode=link-removal-only` (deployer-owned) vs split (the patch logic lives in the deployer; this skill just invokes). Default: split — patch logic in deployer (per coordination ask against Leaf 11), invocation in this skill.
11. **Network state checks at tear-down trigger time**: refuse on `pending` (no sites deployed = nothing to tear down) vs allow with stage-1.b skip vs route to a `phases/cancel-pending` path. Default: route to a `phases/cancel-pending` path that just snapshots config + (empty) ledger and updates state to `archived` without invoking deployer.

## Detailed Checklist

### Workstream A — Skill creation through `meta-create-skill`

- [ ] Lock the final skill name (default: `admin-pbn-network-teardown`).
- [ ] Lock the final handoff JSON with all 20 subroutines, all 6 validation checks, the 8-step process, and the description (40-80 words verified).
- [ ] Verify every subroutine path uses a recognized partition (`phases`, `prep`, `connectors`, `validation`, `finalize`, `analytics`).
- [ ] Spawn `meta-create-skill` via Task subagent, passing the handoff bundle.
- [ ] Capture the meta-skill's full run log to the implementation plan's Review Addendum.
- [ ] Verify SKILL.md emits with `_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Bash, Task`.
- [ ] Verify `scripts/.gitkeep` exists.
- [ ] Verify `kit/quickref.md` exists with operator-facing two-stage flow docs.

### Workstream B — Direct-authored companions

- [ ] Author `data/teardown-defaults.json` with `tear_down_cooldown_days = 30`, `retirement_mode_default = let_expire`, `archive_layout_version = 1`, `link_removal_build_mode = surgical_edit`.
- [ ] Cite at least 3 published case studies on link-removal recovery windows in inline comments next to the `expected_ranking_impact_window_days` default; record sources in the implementation log.
- [ ] Author `kit/tear-down-report.schema.json` covering both stage-1 and stage-2 fields.
- [ ] Author `kit/tear-down-log.schema.json` covering stage transitions.
- [ ] Author `kit/quickref.md` with: invocation patterns, two-stage flow diagram, cooldown semantics, abort path, retirement-mode options, link-restoration path, fixture clock injection.
- [ ] Author the operator wrapper at `scripts/run-teardown.ts`.

### Workstream C — Cross-leaf coordination asks

- [ ] File coordination ask against Leaf 1: add `tear_down_state` enum + `tear_down_initiated_at` + `tear_down_cooldown_days` + `tear_down_archive_path` to network ledger; add `link_removed_at` per-site field; add `archives/` workspace folder convention to `pbn-network-config.schema.json`.
- [ ] File coordination ask against Leaf 11 (`cf-pages-deployer`): add `--mode=link-removal-only` flag (takes original `dist/` and applies surgical link-removal patch from `link-plan.json`) and `--archive-project` flag (renames the CF Pages project with `_archived_` prefix, unbinds custom domain).
- [ ] File coordination ask against Leaf 12 (`cf-domain-purchaser`): expose a `connectors/retire-domain` subroutine callable from this skill; supported modes `let_expire | transfer_out_pending | retain`; records `retirement_mode` + `retirement_recorded_at` to per-site ledger; refuses to invoke CF API for `let_expire` (no-op).
- [ ] File coordination ask against Leaf 13 (`pbn-status-html-report`): render `tear_down_state` and `tear_down_archive_path` in the network header block; add risk-register rules `tear_down_cooldown_overdue` (cooldown elapsed but stage-2 not run) and `tear_down_aborted_with_link_not_restored`.
- [ ] File coordination ask against Leaf 15 (`drip-content-cadence`): refuse to operate on networks where `tear_down_state != none`; emit explicit empty plan with `reason: tear_down_in_progress`.

### Workstream D — Subroutine bodies

- [ ] Verify `phases/full-teardown` correctly routes between stage-1, stage-2, abort, and cancel-pending based on ledger state.
- [ ] Verify `phases/stage-1` is atomic: snapshot completes before any deploy invocation; if any deploy fails mid-flight, partial deploys are recorded and the network state is `stage_1_running` (not advanced to `cooldown`).
- [ ] Verify `phases/stage-2` continues past per-domain failures and records them.
- [ ] Verify `phases/abort` halts the cooldown clock and only re-deploys when `--restore-link` is passed.
- [ ] Verify `phases/cancel-pending` does not invoke the deployer.
- [ ] Verify `prep/resolve-network` rejects networks in `archived` state with a precise reason.
- [ ] Verify `prep/enumerate-deliverables` is driven by the network config schema (not hard-coded folder list).
- [ ] Verify `prep/check-cooldown` accepts the `--now <ISO8601>` fixture clock override.
- [ ] Verify `connectors/snapshot-to-archive` uses cross-platform atomic-copy (Windows + POSIX).
- [ ] Verify `connectors/deploy-link-removed` invokes the deployer per site and collects deploy logs without mutating original site folders.
- [ ] Verify `connectors/retire-domain` correctly routes between modes.
- [ ] Verify `connectors/archive-cf-pages-project` records the archive timestamp even when the underlying CF API call fails (records `archive_failed: true`).
- [ ] Verify all four `validation/*` subroutines hard-fail on violation.
- [ ] Verify `finalize/write-report` emits both `.md` and `.json` to the archive root.
- [ ] Verify `finalize/append-log` uses structured fields, never string-interpolated.
- [ ] Verify `finalize/update-ledger` updates only the documented fields.
- [ ] Verify `analytics/summarize-stage` prints exactly one stdout line per stage transition.

### Workstream E — End-to-end smoke

- [ ] Build a fixture 3-site network at `.spec/workspaces/seo/fixtures/satellite-network/teardown-fixture/` with frozen ledger, frozen deliverables, fake CF Pages projects.
- [ ] Run stage-1; assert archive contains every per-site folder + ledger + config + STATUS.html; assert all 3 sites have `link_removed: true` in deploy log; assert ledger transitions to `cooldown`.
- [ ] Run stage-2 entry without elapsed cooldown; assert hard-fail with remaining time message.
- [ ] Inject fixture clock advance to elapsed cooldown; run stage-2; assert all 3 domains have `retirement_mode: let_expire` recorded; assert all 3 CF Pages projects archived; assert ledger transitions to `archived`.
- [ ] Verify archive immutability: hash before stage-2 and hash after stage-2 are identical.
- [ ] Verify report completeness: both `.md` and `.json` exist; JSON validates against schema.
- [ ] Run abort fixture: invoke stage-1, then `--abort` mid-cooldown; assert ledger transitions to `aborted`; assert no link re-deploy.
- [ ] Run abort + `--restore-link` fixture: assert link re-deployed via deployer with original payload.
- [ ] Run cancel-pending fixture (network never deployed): assert no deployer invocation; assert state transitions directly to `archived`; assert archive contains config + (empty) ledger + no per-site folders.
- [ ] Run partial-failure stage-2 fixture: 1 of 3 domains' retirement call fails; assert other 2 succeed; assert failed domain has `retirement_mode: failed_to_record` and `last_error` fields; assert ledger advances to `archived` regardless.
- [ ] Run double-tear-down fixture: invoke fresh tear-down on a network already in `archived` state; assert hard-fail with precise reason.

### Workstream F — Documentation

- [ ] Write `kit/quickref.md` with the two-stage flow diagram, retirement mode table, abort path, and fixture clock notes.
- [ ] Document the `expected_ranking_impact_window_days` default citations.
- [ ] Document the cross-leaf coordination asks pickup list.

## Acceptance Criteria

1. The skill is generated through `meta-create-skill` (not hand-authored). The handoff bundle and run log are recorded in the implementation plan's Review Addendum.
2. The SKILL.md frontmatter passes the standard skill-shape lints (`_schema_version: "3.0.0"`, `disable-model-invocation: true`, `context: fork`, `workspace: development`, `model: sonnet`, declared `allowed-tools` including `Task`).
3. Every subroutine declared in the handoff exists at the declared path under a recognized partition.
4. Stage-1 produces a complete archive: every per-site folder declared in the network config, network ledger, network config, latest STATUS.html, drip history. Validation hard-fails on any missing artifact.
5. Stage-1 produces deploy logs with `link_removed: true` for every site that was in `live` or `halted` state. Validation hard-fails on any missing.
6. Stage-2 cannot start before `tear_down_initiated_at + tear_down_cooldown_days` elapses. Hard fail with remaining-time message.
7. Stage-2 records a `retirement_mode` for every domain in the network ledger. No domain may have an unrecorded decision.
8. Archive content hash is recorded post-stage-1 and re-checked post-stage-2; drift is a hard fail.
9. `--abort` during cooldown transitions ledger to `aborted` and halts the cooldown clock; `--restore-link` (when passed) re-invokes the deployer with the original link payload.
10. Fresh tear-down on a network in `archived` state hard-fails with a precise reason.
11. Tear-down on a `pending` network (never deployed) routes to `phases/cancel-pending` and does not invoke the deployer.
12. Partial stage-2 failure (some domains succeed, some fail) results in `tear_down_state = archived` with failed domains recorded as `retirement_mode: failed_to_record` plus `last_error`.
13. The five cross-leaf coordination asks (Leaves 1, 11, 12, 13, 15) are filed during planning synthesis (not deferred to implementation).
14. The fixture-based smoke suite in Workstream E passes end-to-end on Windows and POSIX.
15. The `expected_ranking_impact_window_days` default is cited from at least 3 published case studies on link-removal recovery curves; sources recorded in the implementation log.

## Done Means

This planning phase is done when:

- Both consultant files contain substantive independent positions plus substantive `## Rebuttal Addendum` sections.
- The 11 Decision Framing forks are explicitly resolved or marked deferred-to-implementation with reason.
- The cross-leaf coordination asks list (Leaves 1, 11, 12, 13, 15) is locked into the synthesized plan.
- The handoff bundle for `meta-create-skill` is locked: name, description, output-type, process-steps, validation-checks, ordered subroutine list.
- Issue root advances from `P-draft-...` to `P-synth-...` once the substantive-consultant rule is satisfied.

The leaf is implementation-done when all 15 acceptance criteria pass and the smoke suite in Workstream E passes end-to-end.

## Addendum Log

- Leaf 16/17 planning brief authored from the satellite-network seed (lines 365-374 + 581-590) with framework Skill Creation Standard built in from the start: `meta-create-skill` route, Creation Path section, recognized-partition subroutine tree, implementation-phase 7-step contract.
- Cross-leaf coordination asks identified up-front: Leaves 1 (ledger schema + workspace folder), 11 (deployer flags), 12 (domain retire subroutine), 13 (status rendering + risk register), 15 (drip refusal on tearing-down).
- Two-stage cooldown design locked: operator-driven advancement, explicit `--abort` path, explicit `--restore-link` opt-in, fixture clock injectable for tests.
- Graceful-decay link removal locked as surgical edit (deployer-owned patch logic via `--mode=link-removal-only`), not a full content pass.
- Domain retirement default locked as `let_expire`; `transfer_out_pending` emits operator instructions but does not call CF transfer API (out of v1 scope).
- Archive immutability enforced by content-hash record before/after stage-2.
- 2026-05-09: Coordination from Leaf 12 (`dev-cf-domain-purchase`). Tear-down should read `08-domain/purchase_log.json` to derive the Cloudflare Registrar workflow/domain record, the assigned hosting account, and zone ids. Default retirement remains `let_expire`; no refund or immediate cancellation promise should be inferred from purchase rollback messaging.
- 2026-05-09: Coordination from Leaf 13 (`cast-pbn-status-report`). Confirm the ledger `teardown` field shape consumed by per-site status cards. Ensure archive flow preserves the canonical `seo/satellite-network/<network_id>/STATUS.html` output. Register the `tear_down_cooldown_overdue` risk rule in Leaf 13's `data/risk-register-defaults.json` at Leaf 16 implementation time; filed, awaiting acknowledgment at leaf implementation time.
- 2026-05-10: Coordination from Leaf 15 (`write-pbn-drip-cadence`). Leaf 15 now skips site rows with `current_state = tearing_down`, `archived`, or `aborted` and does not write drip artifacts for them. If Leaf 16 adds a network-level `tear_down_state`, Leaf 15 needs that state available in the network ledger/config contract so the runner can refuse when `tear_down_state != none` before per-site processing.
