# Planning — PBN Status HTML Report

## User Intent Snapshot

- **Requested change**: Stand up the per-network operator-facing status-report skill that reads the satellite-network ledger + per-site phase artifacts (purchase_log, deploy_log, audit reports, drip suggestions, risk-register state) and emits/refreshes a single self-contained HTML file at `seo/satellite-network/<network_id>/STATUS.html`. The file opens directly in any browser (no local server, no external CDN), styled by the operator-tooling design system bootstrapped by Leaf 14, and presents: network header, site table, per-site collapsible detail cards, maintenance-suggestions block, risk-register summary.
- **Outcome sought**: A deterministic per-network status-report pass that (a) reads the canonical ledger + per-site artifacts (idempotent: same inputs → byte-identical output modulo timestamps), (b) bootstraps the operator-tooling DS via Leaf 14 if absent (single-call delegation), (c) renders one self-contained HTML file (inlined CSS, inlined fonts, inlined SVG icons; no external network requests on open), (d) covers the five required content blocks (network header / site table / per-site detail cards / maintenance suggestions / risk-register summary), (e) writes atomically (temp + rename) so concurrent regeneration doesn't expose partial files, (f) advances no ledger state (read-only consumer of the network state).
- **Why this matters now**: This is the operator's primary observability surface for the network. Every other leaf produces machine-readable artifacts (JSON ledger entries, JSON purchase/deploy logs, JSON drip suggestions); the operator never reads those directly. Without the status report, the network is invisible — the operator can't see which sites are live, which halted, which need drip refresh, what the network's risk-register exposure is. Coordinated downstream of every other batch's output, this leaf is the operator's single-pane-of-glass.
- **Constraints and exclusions**: The status-report skill does NOT modify ledger state (read-only). It does NOT trigger drip-content generation (Leaf 15) or audit re-runs (Leaf 9) — it surfaces their outputs. It does NOT serve the file via HTTP (file:// open only). It does NOT include client-side JavaScript for any data fetching (the HTML is fully self-contained at write time). It does NOT bundle the operator-tooling DS — it READS it from `.claude/shared/design-systems/_operator/` and inlines what it needs. It does NOT depend on a build toolchain (no Astro/Vite/etc.); the renderer is direct string composition. It does NOT support multi-network status (one HTML per network_id; Leaf 17 orchestrator may aggregate).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Decision trigger**: Locked when invoking the skill on a 10-site network produces `STATUS.html` that opens in Chrome / Firefox / Safari without console errors, displays all five required content blocks, reflects per-site state accurately (deployed sites show live URL, halted sites show halt reason, pending sites show next-recommended-action), styled by the operator-tooling DS, and re-running on the same ledger state produces a byte-identical file (modulo `_generated_at` timestamp).

## Scope

This issue produces a new sibling skill at `.claude/skills/cast-pbn-status-report/`, lightweight read-only render skill, `disable-model-invocation: false` (operator may invoke directly via `/cast-pbn-status-report`), `workspace: development`, partitioned across `phases` (`per-network`, `dry-run`), `prep` (`bootstrap-operator-ds`, `gather-network-state`), `mapping` (`render-network-header`, `render-site-table`, `render-per-site-card`, `render-maintenance-block`, `render-risk-register`), `finalize` (`assemble-html`, `atomic-write`), `validation` (`preflight`, `post-render`).

In scope:

- New skill `.claude/skills/cast-pbn-status-report/` with two top-level entry modes:
  - `phases/per-network` (full pipeline: bootstrap-DS-if-needed → gather → render-blocks → assemble → atomic-write).
  - `phases/dry-run` (renders to stdout / returns string without writing the file; used by orchestrator for preview before commit, and by acceptance harness).
- DS bootstrap delegation: `prep/bootstrap-operator-ds/` checks `.claude/shared/design-systems/_operator/` existence; if absent, spawns Task subagent invoking Leaf 14's bootstrap skill (`admin-bootstrap-operator-ds` per Leaf 14 working name); if present, no-op. Single short-circuit on resume.
- Network-state gathering: `prep/gather-network-state/` reads:
  - Network config: `.spec/workspaces/seo/satellite-network/<network_id>/network-config.json`.
  - Ledger: `.spec/workspaces/seo/satellite-network/<network_id>/ledger.json`.
  - Per-site artifacts (loop): persona JSON (Leaf 2 output at `.../sites/<site_id>/01-persona/persona.json`), purchase_log (Leaf 12 output at `.../sites/<site_id>/08-domain/purchase_log.json`), deploy_log (Leaf 11 output at `.../sites/<site_id>/09-deploy/deploy_log.json`), audit-report (Leaf 9 output at `.../sites/<site_id>/08-audit/audit-report.json`), drip-suggestions (Leaf 15 output at `.../sites/<site_id>/drip-suggestions.json`).
  - Network-level aggregates: purchase-index (Leaf 12), deploy-index (Leaf 11).
  - Risk-register state: derived from `infra` config + per-site mitigation flags + framework-level risk-register snapshot (TBD source — may be a static framework asset OR a generated artifact from another batch).
- Operator-tooling DS read: reads `tokens.yaml` (CSS variables: colors, spacing, typography), `design-system.md` (component patterns), inlines what it needs into the output HTML's `<style>` block. NO runtime DS dependency in the served HTML.
- Five content blocks rendered:
  1. **Network header**: `network_id`, niche, geography (city + region), package (`single` / `double` / `triple` / `quad` per Leaf 1), current network state (e.g., `building`, `deploying`, `live`, `halted`), halt reason (if any), `_generated_at` timestamp.
  2. **Site table**: rows = sites; columns = site_id, type (per Leaf 3), persona business_name, domain, current state, last phase completed, live URL (link if state=`handoff`/live), deploy timestamp, halt reason short.
  3. **Per-site collapsible detail cards** (one per site, `<details>` element so it works without JS): full persona (business_name, tone, persona biography), link payload (anchor distribution, dilutors), design-system slug, deploy log summary (cf_account_label, deployment_id, live_url), drip history (last N drip events), indexing status (currently always "manual / out-of-scope v1"), next-recommended-action (computed: e.g., "deploy pending operator approval", "drip article due in N days", "halted: re-run audit").
  4. **Maintenance-suggestions block** (per site): drip-content cadence countdown ("next article in N days"), next-suggested-article topics (top 3 from drip-suggestions.json), suggested interlinking targets within the network ("link from site_a to site_b this month").
  5. **Risk-register summary**: which risk classes are currently mitigated (e.g., "✓ nameserver-pair clustering — N hosting accounts in pool"), which are accepted residuals (e.g., "ℹ WHOIS clustering — single purchasing account by design"), which need operator attention (e.g., "⚠ M sites still halted with build errors").
- Self-contained HTML: single `.html` file. Inline `<style>` block (CSS from operator-tooling DS tokens + minimal layout CSS). Inline SVG icons (small set: ✓, ⚠, ℹ, ✗, expand/collapse hint). No `<link rel="stylesheet">`. No `<script>` tags except optional minimal progressive-enhancement (search/filter on site table — see Decision Framing). No fonts loaded over network (use system fonts: `system-ui, -apple-system, BlinkMacSystemFont, ...`).
- Atomic write: `finalize/atomic-write/` writes to `STATUS.html.tmp.<random>` then renames to `STATUS.html`. Bun's `fs.renameSync` handles cross-platform atomic rename. Concurrent regeneration is rare but possible (operator triggers manual regen while orchestrator triggers automatic regen on ledger change); atomic write prevents the operator from seeing a half-written file.
- Idempotency: same inputs (ledger snapshot + per-site artifacts) → byte-identical output modulo:
  - `_generated_at` timestamp (top-of-file comment + visible header).
  - `_renderer_skill_version` (top-of-file comment).
  - Risk-register "last refresh" timestamps where the underlying signals changed.
  - All other content is deterministic given inputs (sort orders pinned: sites sorted by site_id ascending; drip topics sorted by suggested-date ascending; maintenance suggestions sorted by urgency descending then by site_id ascending).
- Preflight: `validation/preflight/` checks:
  - Network ID is a valid network (network-config.json exists).
  - Ledger.json exists and is well-formed.
  - Operator-tooling DS exists OR Leaf 14 bootstrap skill is invocable.
  - Output directory is writable.
  - Per-site artifacts: missing artifacts are NOT halt conditions (e.g., a site that hasn't deployed yet has no deploy_log; the renderer renders "not yet deployed"); only network-level artifacts (network-config, ledger) are required.
- Post-render: `validation/post-render/` checks:
  - Output file exists, non-empty, well-formed HTML (parseable by a standard parser).
  - Output file size is reasonable (≤ 5 MB; halt with `STATUS_HTML_SIZE_EXCEEDED` if larger — defends against runaway template loops).
  - Output file contains the five required content blocks (each tagged with a stable HTML id: `#section-network-header`, `#section-site-table`, `#section-per-site-cards`, `#section-maintenance`, `#section-risk-register`).

Out of scope:

- HTTP serving of the file. Operator opens via file:// or via `/cast-pbn-status-report --open`.
- Multi-network aggregation. One HTML per network_id; orchestrator-level dashboard (if ever needed) is a separate downstream concern.
- Real-time updates. The HTML is a snapshot at write time; operator re-runs the skill (or orchestrator re-runs on ledger change) to refresh.
- Per-site PDF export. Out of scope.
- Email distribution. Out of scope.
- Authentication on the HTML file. Filesystem ACLs apply (operator's local user only); no in-file auth.
- Complex client-side interactivity (search, filter, sort beyond the static `<details>` collapse). Out of scope; the page is a static report.
- Accessibility audit beyond basics (semantic HTML, alt text on icons, sufficient contrast from operator-tooling DS).
- Mobile-responsive layout beyond a basic flex/grid that doesn't break on narrow viewports. Operator-primary use is desktop browser.
- Translation / i18n. English only; the operator-tooling DS can be re-skinned later for other languages.
- Storage of historical snapshots. Each regen overwrites; operator wanting history uses Git on the deliverables folder OR Leaf 16 tear-down's archive function.

## Non-Goals

- Astro / Vite / any-framework-based renderer. Rejected: the output is a single static HTML file; introducing a build toolchain to produce one HTML file is over-engineering. Direct string composition (template literals + helper functions) suffices.
- Per-site separate HTML pages (linked from a network index). Rejected: operator wants one file to open. Accordion/collapsible cards within one HTML solve the same UX without the multi-file complexity.
- Live-reload via WebSocket / SSE. Rejected: requires HTTP server; operator opens the file in browser, not via dev server.
- DS-template-based render (composing existing `cast-render-design-system` if such exists). Rejected: status report is a one-of-a-kind operator surface, not a DS-conformant deliverable; it READS the DS to inherit visual identity but composes its own structure. (Note: confirm at implementation time whether `cast-render-design-system` exists; if so, evaluate composition vs duplication.)
- Triggering automatic regen on ledger change. The orchestrator (Leaf 17) owns when to regen; this skill executes when invoked. This keeps the skill stateless (no file watcher, no daemon).
- Embedding the operator-tooling DS source files (e.g., copy/pasting `design-system.md` content). Rejected: the renderer reads DS tokens (`tokens.yaml`) and applies them as inline CSS variables; it does NOT embed the DS authoring artifacts.
- Owning the risk-register schema. The risk-register source is upstream (TBD owner — see Findings); this skill consumes it. If the schema doesn't exist at implementation time, the skill ships with a hardcoded minimal risk-register derived from network config + ledger state, with a TODO to switch to the canonical source when it lands.

## Deliverables

1. New skill folder `.claude/skills/cast-pbn-status-report/` (generated by `meta-create-skill` — see Creation Path below).
2. Partitioned subroutines (12 entries):
   - `phases/per-network` — entry mode for full pipeline.
   - `phases/dry-run` — render-to-string mode for preview / acceptance.
   - `prep/bootstrap-operator-ds` — invoke Leaf 14 bootstrap if DS absent.
   - `prep/gather-network-state` — read all required artifacts; build the in-memory state model.
   - `mapping/render-network-header` — produce HTML fragment for block 1.
   - `mapping/render-site-table` — produce HTML fragment for block 2.
   - `mapping/render-per-site-card` — per-site HTML fragment generator (called in a loop) for block 3.
   - `mapping/render-maintenance-block` — block 4.
   - `mapping/render-risk-register` — block 5.
   - `finalize/assemble-html` — concatenate fragments into full document with inline `<style>` + DS-derived CSS variables.
   - `finalize/atomic-write` — temp + rename.
   - `validation/preflight` — preconditions check.
   - `validation/post-render` — output-file integrity check.
3. New schema file `data/network-state.schema.json` defining the in-memory state model produced by `prep/gather-network-state/` and consumed by every `mapping/*` subroutine. Pins the contract between gathering and rendering.
4. Reference asset `data/icons.json` — small inline SVG dictionary (✓, ⚠, ℹ, ✗, expand-hint). Strings of SVG markup, not files.
5. Reference asset `data/risk-register-defaults.json` — hardcoded minimal risk-register fallback (if upstream canonical source is unavailable). Required structure: array of `{ class: string, severity: 'mitigated'|'accepted'|'attention', label: string, evidence: string }`.
6. Operator quickref at `kit/quickref.md` covering: per-network invocation; opening the HTML; how to refresh after a ledger change; what each block means; the dry-run mode; troubleshooting (DS missing, output dir not writable, ledger malformed).
7. NO additions to network config (status report is read-only consumer; no new config fields needed).

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 339–351 (Status Report content + DS-bootstrap relationship), 548–557 (Leaf 13 spec).
- Sibling Leaf 14 spec (lines 559–568) — confirmed bootstrap skill exists as a separate concern (not bundled with Leaf 13). The bootstrap is idempotent (no-op on second invoke).
- Sibling Leaf 11 (deployer) brief — confirmed `09-deploy/deploy_log.json` field shape (cf_account_id, cf_pages_project_name, live_url, _deployed_dist_tree_hash); status-report consumes these.
- Sibling Leaf 12 (purchaser) brief — confirmed `08-domain/purchase_log.json` shape (domain, delegation, candidates_offered); status-report consumes.
- Sibling Leaf 11's `09-network/deploy-index.json` and Leaf 12's `09-network/purchase-index.json` patterns — status-report can use these network-level aggregates instead of looping per-site for the table view (faster + atomic-snapshot of network state).
- Glob `.claude/skills/{cast-pbn-status*,cast-status-report*,cast-render-status*}/SKILL.md` — confirmed no existing status-report skill. Net-new.
- Glob `.claude/skills/cast-render-design-system/SKILL.md` — TBD whether this exists; confirm at implementation time. If exists, evaluate composition; if not, direct string-composition is the path.
- Network config schema (Leaf 1 brief) — confirmed `niche`, `geography.{city, region}`, `package`, `infra.cf_hosting_pool[]`, `infra.cf_purchasing_account_id` fields exist; status-report header reads these.
- Ledger schema (Leaf 1 brief) — confirmed per-site state enum, `phase_log[]`, halt-reason field; status-report's table + cards consume these.
- Operator-tooling DS shape (Leaf 14 brief) — confirmed `design-system.md` + `tokens.yaml` structure; status-report reads tokens and inlines them as CSS variables.
- Drip-suggestions schema (Leaf 15 brief) — confirmed `drip-suggestions.json` per-site shape (next_article_due_at, suggested_topics, refresh_suggestions, interlinking_suggestions); status-report's maintenance block reads these.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `cast-pbn-status-report/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked through a Task subagent. The 13 partitioned subroutines, the state-model schema, the icon + risk-register default JSONs, and the quickref body are post-generation enrichment edits.

### `meta-create-skill` handoff fields

- **name**: `cast-pbn-status-report`
- **description** (40-80 words): "Renders one self-contained HTML status report per satellite-network at `STATUS.html` for direct browser open. Reads ledger plus per-site purchase/deploy/audit/drip artifacts, bootstraps the operator-tooling design system if absent, composes five content blocks (network header, site table, per-site collapsible detail cards, maintenance suggestions, risk-register summary). Inline CSS from DS tokens, inline SVG icons, system fonts; no external network requests on open. Atomic temp-then-rename write. Idempotent: byte-identical output modulo timestamps. Read-only consumer; advances no ledger state."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist):
  1. Mode dispatch (`per-network` or `dry-run`).
  2. Preflight: network-config exists, ledger exists + well-formed, output-dir writable, operator-tooling DS exists OR Leaf 14 bootstrap invocable.
  3. Bootstrap operator-tooling DS if absent (single Task spawn delegating to Leaf 14 bootstrap skill).
  4. Gather network state: read network-config + ledger + per-site artifacts (persona, purchase_log, deploy_log, audit-report, drip-suggestions) + network-level aggregates (purchase-index, deploy-index) + risk-register state. Build in-memory state model conforming to `data/network-state.schema.json`.
  5. Render five content blocks (network header, site table, per-site cards, maintenance block, risk-register summary) by calling `mapping/*` subroutines on slices of the state model.
  6. Assemble: concatenate fragments into full HTML document; inject DS tokens as CSS variables in the `<style>` block; inject inline SVG icon dictionary; render top-of-file `_generated_at` timestamp + `_renderer_skill_version` comment.
  7. Validate output size (≤ 5 MB) + presence of all five required section ids.
  8. Atomic write: temp file + rename.
  9. Post-render verification: file exists, well-formed HTML, parseable by standard parser, all five sections present.
  10. Return rendered file path; advance no ledger state.
- **validation-checks** (distilled from Acceptance Criteria):
  1. A 10-site network produces `STATUS.html` that opens in Chrome / Firefox / Safari without console errors.
  2. All five content blocks present with stable HTML ids; per-site cards collapsible without JS via `<details>`.
  3. Deployed sites show clickable live URL; halted sites show halt reason; pending sites show next-recommended-action.
  4. Re-running on identical inputs produces byte-identical file modulo `_generated_at` + `_renderer_skill_version`.
  5. Output file fully self-contained (no external network requests on open verified via browser dev-tools network tab).
  6. Operator-tooling DS bootstrap fires on first invoke when DS absent; no-op on second invoke.
  7. Concurrent regeneration (two simultaneous invocations) does not produce a half-written file (atomic write verified).
  8. Output file size ≤ 5 MB on a 50-site network.
  9. Missing per-site artifacts (e.g., undeployed site has no deploy_log) gracefully render "not yet deployed" without halting.
  10. Dry-run mode returns rendered string without touching the filesystem.
  11. Preflight halts with structured error if ledger missing/malformed or output dir not writable.
- **subroutines** (ordered, partitioned per `.claude/workflow/skill-shape-contract.md` recognized partitions):
  1. `phases/per-network`
  2. `phases/dry-run`
  3. `prep/bootstrap-operator-ds`
  4. `prep/gather-network-state`
  5. `mapping/render-network-header`
  6. `mapping/render-site-table`
  7. `mapping/render-per-site-card`
  8. `mapping/render-maintenance-block`
  9. `mapping/render-risk-register`
  10. `finalize/assemble-html`
  11. `finalize/atomic-write`
  12. `validation/preflight`
  13. `validation/post-render`

The skill's frontmatter (`_schema_version: "3.0.0"`, `disable-model-invocation: false` (operator-callable), `context: fork`, `allowed-tools: Read, Write, Glob, Grep, Bash, Task`, `workspace: development`, `model: sonnet` (lightweight render task — opus not needed), partitioned-skill template applies) is generated by `meta-create-skill` from `kit/partitioned-skill-template.md`. The brief specifies values where they deviate from template default (notably `disable-model-invocation: false` and `model: sonnet`); everything else is template-driven.

### Direct-authored enrichment files (post-generation edits)

- 13 TypeScript module bodies under each subroutine folder (one script per subroutine).
- `data/network-state.schema.json` — JSON Schema, draft 2020-12, strict; defines the in-memory state model passed from `prep/gather-network-state/` to `mapping/*`. Required fields: `network_id`, `niche`, `geography`, `package`, `network_state`, `halt_reason: string | null`, `_generated_at`, `sites: [{ site_id, type, persona: {...}, domain: string | null, state, last_phase_completed, live_url: string | null, deploy_timestamp: string | null, halt_reason_short: string | null, persona_full: {...}, link_payload: {...}, design_system_slug: string | null, deploy_log_summary: {...}, drip_history: [...], indexing_status, next_recommended_action: string, drip_suggestions: {...} }]`, `risk_register: [{ class, severity, label, evidence }]`.
- `data/icons.json` — small inline SVG dictionary; keys: `check`, `warn`, `info`, `cross`, `expand-hint`. Each value is a string of SVG markup using `currentColor` for stroke/fill.
- `data/risk-register-defaults.json` — fallback risk-register array if upstream canonical source unavailable. Default entries:
  - `nameserver_pair_clustering` — derived from `infra.cf_hosting_pool.length`: mitigated if ≥ 2, attention if 1.
  - `whois_clustering` — accepted (single purchasing account by design).
  - `same_day_purchase_clustering` — derived from purchase-index timestamp spread.
  - `same_day_deploy_clustering` — derived from deploy-index timestamp spread.
  - `cross_link_overuse` — derived from network config `cross_link_mode` + per-site link_payload.
  - `llm_voice_clustering` — derived from drip-history voice-drift events.
  - `audit_failures_pending` — derived from per-site audit-report status counts.
- Acceptance harness under `test/`: 10-site fixture network with mixed states (3 deployed, 2 building, 2 halted, 3 pending), assert all 11 acceptance bullets; concurrent-write regression test on Windows; missing-artifact graceful-render fixture; idempotency byte-equality test.
- `kit/quickref.md` template-stub filled with: per-network invocation walkthrough, opening the HTML (file:// path), refresh procedure (re-run skill), what each of the five blocks means, the dry-run mode, troubleshooting (DS missing → bootstrap fires; output dir not writable → halt; ledger malformed → halt with line/column), expected wall-clock per network size.

### Cross-skill considerations

- **Leaf 14 (operator-tooling DS bootstrap)**: hard upstream dependency. `prep/bootstrap-operator-ds/` invokes Leaf 14's skill via Task subagent on first use. Coordination: confirm Leaf 14's skill name + invocation contract at synthesis time; the brief currently uses placeholder name `admin-bootstrap-operator-ds`.
- **Leaf 15 (drip-content cadence)**: maintenance block consumes `drip-suggestions.json` per site. Coordination: confirm Leaf 15's per-site output path + JSON schema. If Leaf 15 not yet implemented at status-report's first run, render "drip suggestions pending" in the maintenance block without halting.
- **Leaf 11 (deployer)**: site table + per-site cards consume `deploy_log.json` + `09-network/deploy-index.json`. Already fixed shape per Leaf 11 brief.
- **Leaf 12 (purchaser)**: site table + per-site cards consume `purchase_log.json` + `09-network/purchase-index.json` + WHOIS-privacy status (per Leaf 12 M1). Already fixed shape per Leaf 12 brief.
- **Leaf 9 (audit)**: per-site cards may surface latest audit-report summary (overall_status, top failures). Confirm Leaf 9 audit-report shape.
- **Leaf 1 (foundation)**: NO new network-config additions. Reads existing config fields only.
- **Leaf 17 (orchestrator)**: orchestrator may invoke status-report after every ledger state change for an always-fresh report; status-report's atomic write makes this safe. Orchestrator may also invoke `phases/dry-run` for preview before commit. No coordination changes; orchestrator-side invocation pattern documented in Leaf 17.
- **Risk-register source**: TBD. If a canonical risk-register skill / artifact lands later, the renderer switches from `data/risk-register-defaults.json` fallback to the canonical source. Coordination flag filed for whoever owns the risk register.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order:

1. Compose the meta-create-skill handoff JSON from the Creation Path section above.
2. Write the handoff to `.spec/orchestrator/handoffs/cast-pbn-status-report.json`.
3. Spawn a Task subagent invoking `meta-create-skill` with that handoff path as `$ARGUMENTS`. Partitioned-skill template applies given the 13-entry `subroutines` array.
4. Read the meta-skill's execution log; verify `cast-pbn-status-report/SKILL.md` and the 13 subroutine folders + `scripts/.gitkeep` + `kit/quickref.md` template-stub were generated.
5. Run framework verification: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
6. Direct-author the JSON Schema + reference data FIRST: `data/network-state.schema.json`, `data/icons.json`, `data/risk-register-defaults.json` — schemas + reference data pin the contract before any code references them.
7. Direct-author the 13 per-subroutine TypeScript bodies — order: `validation/preflight` first, then `prep/gather-network-state`, then the five `mapping/*` subroutines, then `finalize/assemble-html`, `finalize/atomic-write`, `validation/post-render`, `prep/bootstrap-operator-ds`, then the two `phases/*` orchestration entries.
8. Direct-author the acceptance harness under `test/` — fixture-driven; build a 10-site fixture network in `test/fixtures/`.
9. Fill the `kit/quickref.md` stub.
10. Coordinate confirmation of Leaf 14's bootstrap-skill name + invocation contract.
11. Coordinate Leaf 15's drip-suggestions output path + schema.
12. Re-run framework verification after enrichment edits.
13. Each direct edit recorded in the implementation log with rationale "post-generation enrichment of template-scaffolded file."

## Findings

1. **Direct string composition is the right renderer.** Astro / Vite / templating engines add a build step + dependency surface for a single static HTML output. Template literals + helper functions (per-block renderers + escape utility) suffice. The renderer is one-shot, no incremental builds, no hot-reload. Keeping it dependency-free also means the skill remains operator-debuggable: the operator can read the renderer source and understand what's happening end-to-end without learning a templating DSL.

2. **Self-contained HTML is non-negotiable.** External CDN references (Tailwind from CDN, Google Fonts) introduce: (a) network requests on open (slow + privacy-sensitive — the operator's browser leaks the file URL to CDN logs), (b) failure modes when offline, (c) potential supply-chain vectors. Inline everything. CSS from DS tokens, SVG icons, system fonts.

3. **`<details>` elements are the right collapsible pattern.** Native HTML `<details>` + `<summary>` provide collapsible sections with no JavaScript. Cross-browser (all modern browsers since 2020). Accessible by default (keyboard navigation, ARIA states). Per-site cards as `<details>` works perfectly.

4. **Risk-register source is the open question.** The seed mentions risk-register summary but doesn't specify its source. Three options:
   - Hardcoded in this skill (`data/risk-register-defaults.json`) — fast to ship, brittle when risk-register evolves.
   - Computed at render time from network state — derived signals like "X sites halted with build errors" are easy; framework-level risks like "WHOIS clustering" require infra config inspection.
   - Sourced from a separate skill / artifact (e.g., `cast-pbn-risk-register` or a generated risk-register.json from another batch).
   - Recommend (b) hybrid: this skill computes derived signals at render time using `data/risk-register-defaults.json` as the rules source; if a canonical risk-register artifact exists in the future, switch to consuming it. This keeps Leaf 13 shippable today.

5. **DS bootstrap is idempotent and short-circuited.** Leaf 14's bootstrap skill is no-op on second invoke (the DS deliverable already exists). The status report's `prep/bootstrap-operator-ds/` is a thin wrapper: file-existence check → if absent, spawn Task to Leaf 14 → if present, skip. Single Task subagent spawn worst case; zero on resume. Cheap.

6. **Operator may invoke directly via `/cast-pbn-status-report`.** Setting `disable-model-invocation: false` allows this. Other satellite-network skills (`dev-cf-pages-deploy`, `dev-cf-domain-purchase`) are operator-invokable only via orchestrator (model-invocation disabled) because their side effects need orchestration. Status report has no side effects on network state, so direct invocation is safe + useful.

7. **`model: sonnet` not `opus`.** This skill is a template renderer, not a complex reasoning task. Sonnet is sufficient and cheaper. Opus reserved for skills that need real reasoning (audit, content weaving, slug generation).

8. **Idempotency requires sort-order pinning.** Two render passes over the same network state should produce byte-identical HTML modulo timestamps. To achieve this:
   - Sites: sorted by `site_id` ascending.
   - Drip suggestions: sorted by `due_at` ascending then by `suggested_topic_id`.
   - Maintenance suggestions: sorted by urgency descending (urgency band: overdue > due-this-week > due-this-month > scheduled), then by site_id ascending.
   - Risk-register entries: sorted by severity (attention > accepted > mitigated), then by class name ascending.
   - Per-site card content: sorted within each subsection by stable id where applicable.

9. **Output file size cap (5 MB) defends against runaway template loops.** A 50-site network with full per-site cards reasonably produces ~500 KB – 1 MB. 5 MB is a generous cap that catches accidental loops or unbounded data inclusion. Halt with structured error.

10. **Atomic write on Windows requires Bun's `fs.renameSync` (not Node's because of historical Windows quirks).** Bun's implementation handles cross-platform atomic rename correctly. Mirror Leaf 11's atomic-write pattern.

11. **Missing per-site artifacts are a feature, not a failure.** A site that hasn't deployed has no `deploy_log.json`. The renderer detects absence and renders "not yet deployed" / "not yet purchased" gracefully. Halting on missing artifacts would make the status report unusable mid-network-build (when most sites are partially complete).

12. **Operator-triggered regen is the primary invocation pattern.** Orchestrator-triggered regen on every ledger change is a nice-to-have but not v1. The operator runs `/cast-pbn-status-report --network <id>` as needed; orchestrator integration is documented in Leaf 17.

## Decision Framing

Sibling skill at `.claude/skills/cast-pbn-status-report/` is the chosen direction. Direct string-composition renderer; self-contained HTML; `<details>` for collapsibles; system fonts; inline SVG icons; DS tokens inlined as CSS variables. Atomic write. Idempotent given inputs (modulo timestamps). DS bootstrap delegated to Leaf 14 via Task spawn. Risk-register hybrid (derived from network state using `data/risk-register-defaults.json` rules; switch to canonical source when one lands).

Open forks for synthesis:

1. **Risk-register source: hardcoded fallback vs derived-at-render vs upstream canonical.** Recommend hybrid (derived at render using rules file as fallback). Real fork if a canonical source ships before this leaf.
2. **Whether to include a minimal client-side filter / search on the site table.** Adds ~2–5 KB of inline JS for table filtering (no external libs). Useful for 50+ site networks where the table is long. Real fork; recommend including a minimal vanilla-JS filter for v1; alternative is "no JS" purist position.
3. **`model: sonnet` vs `opus` vs `haiku`.** Renderer is straightforward; haiku may suffice. Recommend sonnet as the safe middle ground for now; downgrade to haiku after profiling if cost matters.
4. **`disable-model-invocation: false` (operator-callable) vs `true` (orchestrator-only).** Recommend false — operator should be able to refresh status anytime.
5. **Whether to support a `--watch` mode that re-renders on ledger change.** Out of scope per non-goals (no daemon). Real fork if operator strongly wants this; recommend deferring.
6. **Output filename: `STATUS.html` (current) vs `status.html` vs `index.html`.** `STATUS.html` per seed line 341. Lock that.
7. **Dark mode / light mode.** DS tokens may include both palettes; renderer can emit a `prefers-color-scheme` media query and use both palettes. Real fork; recommend including both if DS tokens support it (zero added complexity).
8. **Fixed `_generated_at` for testing.** Acceptance harness needs the `_generated_at` timestamp pinned to a known value for byte-equality tests. Recommend a `--frozen-time <iso8601>` flag for testing only.
9. **Whether to inline the operator-tooling DS source (i.e., copy a frozen subset) vs read from the live DS folder.** Live read is correct for normal operation; if operator hand-edits `_operator/` after the framework upgrades, they want their edits reflected. No frozen subset.
10. **Per-site card render: full persona always vs lazy-summary with "expand for full".** Recommend full-on-expand (the `<details>` already provides lazy display); the HTML always contains the full content, but it's hidden until expanded. No actual lazy load.
11. **HTML doctype, lang, charset.** `<!DOCTYPE html><html lang="en"><meta charset="utf-8">`. No fork; standard.
12. **Whether to surface a "last-refreshed" relative timestamp ("3 minutes ago") computed at render time vs absolute ISO timestamp.** Both: render `<time datetime="..." title="...">3 minutes ago</time>` so hover shows absolute, body text shows relative. Real fork; recommend the dual rendering.
13. **Composition with hypothetical `cast-render-design-system` skill.** If exists at implementation time, evaluate; if not, direct composition. No early decision.

## Detailed Checklist

### Workstream A — Skill scaffolding (via meta-create-skill)

- [ ] Compose meta-create-skill handoff JSON per Creation Path; write to `.spec/orchestrator/handoffs/cast-pbn-status-report.json`.
- [ ] Spawn Task subagent invoking `meta-create-skill` with the handoff path.
- [ ] Verify generated `cast-pbn-status-report/SKILL.md` declares `disable-model-invocation: false`, `workspace: development`, `model: sonnet`, `allowed-tools: Read, Write, Glob, Grep, Bash, Task`, partitioned-skill template applied with 13 subroutines.
- [ ] Verify `scripts/.gitkeep`, `kit/quickref.md` template-stub, and 13 subroutine folders exist.
- [ ] Run `bun run skills:scan --json` → assert no errors against the new skill.

### Workstream B — Network-state gathering

- [ ] `prep/gather-network-state/`: read network-config.json + ledger.json from `.spec/workspaces/seo/satellite-network/<network_id>/`.
- [ ] Loop sites in ledger; for each site_id, read (with graceful absence): `01-persona/persona.json`, `08-domain/purchase_log.json`, `09-deploy/deploy_log.json`, `08-audit/audit-report.json`, `drip-suggestions.json` (path TBD per Leaf 15).
- [ ] Read network-level: `09-network/deploy-index.json`, `09-network/purchase-index.json`.
- [ ] Compute risk-register entries: load `data/risk-register-defaults.json` rules; evaluate each rule against network state; produce array of `{ class, severity, label, evidence }`.
- [ ] Compute per-site `next_recommended_action`: small switch over `(state, last_halt_reason, has_deploy_log, drip_due_within_days)` → human string.
- [ ] Build state model conforming to `data/network-state.schema.json`; validate before passing to `mapping/*`.

### Workstream C — Block renderers

- [ ] `mapping/render-network-header/`: returns HTML fragment for network header. Uses DS tokens for typography + colors.
- [ ] `mapping/render-site-table/`: returns `<table>` HTML; sortable columns; rows include status icons (✓, ⚠, ✗ from `data/icons.json`); live URL is anchor when present, plain text otherwise.
- [ ] `mapping/render-per-site-card/`: returns one `<details><summary>...</summary>...</details>` per site. Card body contains: persona block, domain block, deploy block, audit block, drip block, next-action block.
- [ ] `mapping/render-maintenance-block/`: returns HTML fragment listing per-site maintenance suggestions; sorted by urgency descending then site_id ascending.
- [ ] `mapping/render-risk-register/`: returns HTML fragment listing risk entries; grouped by severity (attention first, then accepted, then mitigated); each entry shows label + evidence.
- [ ] All renderers use a shared HTML-escape helper to prevent XSS (operator-controlled inputs include domain names, persona business_names, halt-reason messages).
- [ ] All renderers consume DS tokens via shared helper that emits `var(--ds-color-primary)` etc.

### Workstream D — Assembly + write

- [ ] `finalize/assemble-html/`: reads DS `tokens.yaml`; emits `<style>:root { --ds-color-primary: ...; ... }</style>` block from tokens; concatenates: doctype + html-open + head + body-open + 5 section fragments (each with stable id) + body-close + html-close.
- [ ] Inject top-of-file comment: `<!-- _generated_at: <iso> | _renderer_skill_version: <ver> -->`.
- [ ] `finalize/atomic-write/`: write to `STATUS.html.tmp.<random>` in same directory as final; rename to `STATUS.html` via Bun `fs.renameSync`.
- [ ] On `phases/dry-run/`: skip atomic-write; return rendered string.

### Workstream E — Verification

- [ ] `validation/preflight/`: assert network-config.json exists; ledger.json exists + parseable; output dir writable (test write to a temp file); operator-tooling DS exists OR `prep/bootstrap-operator-ds/` is invocable.
- [ ] `validation/post-render/`: assert output file exists, size > 0 + ≤ 5 MB, parseable by Bun-native HTML parser (or simple regex check for `</html>`); presence of all five `id="section-..."` markers; no external `http://` or `https://` references in `<link>` / `<script>` / `<img>` / `<style>` (forbid CDN references); no `<script>` tags except an explicit allow-list.
- [ ] Halt with `STATUS_HTML_SIZE_EXCEEDED`, `STATUS_HTML_MISSING_SECTION`, `STATUS_HTML_EXTERNAL_RESOURCE`, etc., on respective failures.

### Workstream F — DS bootstrap delegation

- [ ] `prep/bootstrap-operator-ds/`: check `.claude/shared/design-systems/_operator/design-system.md` + `tokens.yaml` exist; if both, no-op; if either missing, spawn Task subagent invoking Leaf 14's bootstrap skill.
- [ ] Confirm Leaf 14's skill name + invocation contract at coordination phase; current placeholder: `admin-bootstrap-operator-ds`.
- [ ] Halt with `OPERATOR_DS_BOOTSTRAP_FAILED` if Task spawn returns failure.

### Workstream G — Acceptance harness

- [ ] Build 10-site fixture network in `test/fixtures/satellite-network/<fixture-network-id>/`: 3 sites in `handoff` state, 2 in `building`, 2 in `halted`, 3 in `pending`. Includes mock `purchase_log`, `deploy_log`, `persona`, `drip-suggestions`, `audit-report` for the appropriate sites.
- [ ] Test: invoke skill on fixture; assert all 11 acceptance bullets.
- [ ] Test: byte-equality on two consecutive runs (modulo `_generated_at`).
- [ ] Test: missing `deploy_log` for `building` site renders "not yet deployed" without halt.
- [ ] Test: concurrent invocation (two simultaneous skill calls) produces single well-formed file.
- [ ] Test: dry-run mode returns string without writing.
- [ ] Test: malformed ledger halts with structured error.
- [ ] Test: 50-site fixture stays under 5 MB output.

### Workstream H — Documentation

- [ ] `kit/quickref.md` covering: per-network invocation (`/cast-pbn-status-report --network <id>`); opening the HTML (file://); refresh procedure; what each block means + how to interpret colors/icons; the dry-run mode; troubleshooting (DS missing, output dir not writable, ledger malformed); expected wall-clock per network size; the `--frozen-time` test-only flag.
- [ ] Document the no-JS / minimal-JS posture and the rationale.
- [ ] Document the security posture: HTML-escape on every operator-controlled input, no inline JS event handlers, no `eval`-able content.

## Acceptance Criteria

- A 10-site fixture network produces `STATUS.html` that opens in Chrome / Firefox / Safari without console errors.
- All five content blocks present with stable HTML ids `#section-network-header`, `#section-site-table`, `#section-per-site-cards`, `#section-maintenance`, `#section-risk-register`.
- Per-site cards collapsible without JS via `<details>`.
- Deployed sites show clickable live URL; halted sites show halt reason; pending sites show next-recommended-action computed from state.
- Re-running on identical inputs produces byte-identical file modulo `_generated_at` + `_renderer_skill_version`.
- Output file fully self-contained: no external network requests on open (verified via browser dev-tools network tab — only the file:// load).
- Operator-tooling DS bootstrap fires on first invoke when DS absent (Task spawn to Leaf 14); no-op on second invoke.
- Concurrent regeneration (two simultaneous invocations against the same network) produces single well-formed file (atomic write verified).
- Output file size ≤ 5 MB on a 50-site fixture network; halt `STATUS_HTML_SIZE_EXCEEDED` if larger.
- Missing per-site artifacts gracefully render "not yet deployed" / "not yet purchased" / "audit pending" without halting.
- Dry-run mode returns rendered string without touching the filesystem.
- Preflight halts with `MISSING_INPUT: <list>` if ledger missing/malformed or output dir not writable.
- Risk-register entries are sorted by severity (attention > accepted > mitigated) then by class name ascending.
- All operator-controlled inputs (domain, business_name, halt_reason) are HTML-escaped; no XSS vector via crafted persona names.
- DS tokens are inlined as CSS variables in the `<style>` block; changing DS tokens between runs reflects in the next render without skill code change.

## Done Means

- New skill folder + `SKILL.md` (meta-skill-generated) + 13 subroutines (template-scaffolded, bodies enriched) + 3 schema/data files + kit committed.
- NO additions to network config (read-only consumer).
- Operator quickref documents invocation + opening + refresh + block meanings + dry-run + troubleshooting + security posture.
- All 15 acceptance bullets pass via fixture invocations in CI.
- Cross-leaf flags filed: Leaf 14 (confirm bootstrap-skill name + invocation contract); Leaf 15 (confirm drip-suggestions output path + JSON schema); Leaf 17 (orchestrator may invoke status-report after ledger state changes; document in Leaf 17's brief).
- Implementation log records each direct edit with rationale "post-generation enrichment of template-scaffolded file."

## Review Addendum

### Coordination ask from admin-pbn-network-teardown on 2026-05-09

Tear-down needs the status report to render network retirement state and residual-risk signals once Leaf 16 writes them to the ledger and tear-down report.

```diff
+ Read network-level ledger.tear_down_state:
+   none | stage_1_running | cooldown | stage_2_running | stage_2_failed | archived | aborted
+ Read ledger.tear_down_archive_path and stage_2_ready_at when present.
+ Render a tear-down status band in STATUS.html:
+   cooldown: link removed, cooldown active, show stage_2_ready_at
+   stage_2_failed: show retry-required risk and archive/report path
+   archived: show archive path and terminal retirement status
+   aborted: show abort status and whether links were restored when evidence exists
+ Register risk rules:
+   tear_down_stage_2_failed
+   tear_down_cooldown_elapsed_not_archived
+   tear_down_archive_missing
+   tear_down_snapshot_hash_mismatch
```

Verification check: a fixture ledger in each tear-down state renders the correct status band and risk-register row, and `archived` status links to the local archive/report path without mutating ledger state.

Requester commitment: `admin-pbn-network-teardown` Tier 2 smoke will assert the status-report contract shape is present before D-merge, or record an operator-accepted fixture substitution rationale.

## Addendum Log

- 2026-05-06: Coordination from Leaf 9 (`test-audit-pbn-network`). The status report should read per-site `08-audit/audit-report.md` excerpts, `08-audit/deploy-readiness.json`, and the network-level `09-network/network-deploy-readiness.json` / `09-network/network-comparison.json` artifacts. Render `overall_status`, failed check summaries, `halt_code`, and pairwise failure details where present. Treat `INSUFFICIENT_SITES` as a skipped network-comparison state surfaced to the operator, not as a missing audit artifact.
- 2026-05-09: Coordination from Leaf 12 (`dev-cf-domain-purchase`). Status report consumes `09-network/purchase-index.json` plus each site's ledger `domain`, `08-domain/purchase_log.json.propagation_check`, and WHOIS/privacy status where available. Failed or deferred smoke-test sites should render as domain-purchase not-ready rather than deployed or live.
