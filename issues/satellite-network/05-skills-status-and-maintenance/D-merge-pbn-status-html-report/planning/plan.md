# Planning — PBN Status HTML Report

## User Intent Snapshot

- **Requested change**: Stand up the per-network operator-facing status-report skill that reads the satellite-network ledger plus per-site phase artifacts (purchase_log, deploy_log, audit reports, drip suggestions, teardown state) and emits/refreshes a single self-contained HTML file at `seo/satellite-network/<network_id>/STATUS.html`. The file opens directly in any browser (no local server, no external CDN), styled by the operator-tooling design system bootstrapped by Leaf 14, and presents: network header, site table, per-site collapsible detail cards, maintenance-suggestions block, risk-register summary.
- **Outcome sought**: A deterministic per-network status-report pass that (a) reads the canonical ledger plus per-site artifacts (idempotent: same inputs → byte-identical output modulo `_generated_at` only when content actually changed), (b) bootstraps the operator-tooling DS via Leaf 14 if absent (single-call delegation), (c) renders one self-contained HTML file (inlined CSS, system fonts, inlined SVG icons; no external network requests on open), (d) covers the five required content blocks (network header / site table / per-site detail cards / maintenance suggestions / risk-register summary), (e) writes atomically (temp + rename) so concurrent regeneration does not expose partial files, (f) advances no ledger state (read-only consumer of the network state).
- **Why this matters now**: This is the operator's primary observability surface for the network. Every other leaf produces machine-readable artifacts (JSON ledger entries, JSON purchase/deploy logs, JSON drip suggestions); the operator never reads those directly. Without the status report, the network is invisible — the operator cannot see which sites are live, which halted, which need drip refresh, what the network's risk-register exposure is. Coordinated downstream of every other batch's output, this leaf is the operator's single-pane-of-glass — including during incidents when one site is malformed and the other 49 still need monitoring.
- **Constraints and exclusions**: The status-report skill does NOT modify ledger state (read-only). It does NOT trigger drip-content generation (Leaf 15) or audit re-runs (Leaf 9) — it surfaces their outputs. It does NOT serve the file via HTTP (file:// open only). It contains NO client-side JavaScript and emits NO `<script>` tags in v1. It does NOT bundle the operator-tooling DS — it READS it from `.claude/shared/design-systems/_operator/` and inlines what it needs. It does NOT depend on a build toolchain (no Astro/Vite/etc.); the renderer is direct string composition. It does NOT support multi-network status (one HTML per network_id; Leaf 17 orchestrator may aggregate). It does NOT add fields to network-config (read-only consumer; no schema additions).
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Bind the renderer's vocabulary to the foundation schemas (`pbn-network-config.schema.json`, `ledger.schema.json`) rather than inventing parallel state names.
- **Decision trigger**: Locked when invoking the skill on a 10-site fixture network produces `STATUS.html` that opens in Chrome / Firefox / Safari without console errors, displays all five required content blocks with stable section ids, reflects per-site state accurately (sites in `handed_off` show clickable live URL; `halted` show halt reason; `domain_ready` show next-recommended-action; per-site malformed-input cases render as ⚠ partial-render cards inside an alert-banner-equipped report), styled by the operator-tooling DS, and re-running on the same ledger state produces a byte-identical file (modulo `_generated_at` only when content actually changed).

## Scope

This issue produces a new sibling skill at `.claude/skills/cast-pbn-status-report/`, lightweight read-only render skill, `disable-model-invocation: true` per framework convention (skill-shape-contract.md line 51 — Direct Mode invocation via `/cast-pbn-status-report` slash command works regardless of this setting; auto-invocation by the model is disabled per leaf-executor convention), workspace value to be confirmed at coordination time (candidates: `seo` matching the project-domain pattern of `design-bootstrap-image-slots` / `design-pick-from-pool`, or a new functional bucket — NOT `development`, which is reserved for the `dev-*` family). Partitioned across `phases` (`per-network`, `dry-run`), `prep` (`gather-network-state`), `mapping` (`render-network-header`, `render-site-table`, `render-per-site-card`, `render-maintenance-block`, `render-risk-register`), `finalize` (`assemble-html`, `atomic-write`), `validation` (`preflight`, `post-render`). Twelve subroutines total. The DS-bootstrap delegation is NOT a subroutine on this skill — per skill-shape-contract.md line 46, subroutines may not spawn `Task`/`Agent` against another skill. Bootstrap sequencing is the orchestrator's responsibility (Leaf 17 invokes Leaf 14's bootstrap skill before invoking Leaf 13); Leaf 13's `validation/preflight/` only checks DS files exist and halts with `OPERATOR_DS_MISSING` if they do not.

In scope:

- New skill `.claude/skills/cast-pbn-status-report/` with two top-level entry modes:
  - `phases/per-network` (full pipeline: preflight (incl. DS presence check) → gather → render-blocks → assemble → content-hash compare → atomic-write-if-changed).
  - `phases/dry-run` (renders to stdout / returns string without writing the file; used by orchestrator for preview before commit, and by the acceptance harness).
- DS presence check: `validation/preflight/` checks both `.claude/shared/design-systems/_operator/design-system.md` and `tokens.yaml` exist on disk; if either is absent, halts with structured `OPERATOR_DS_MISSING` error pointing the operator (or orchestrator) at Leaf 14's bootstrap skill. Leaf 13 does NOT spawn `Task` against Leaf 14 from inside its own subroutines (skill-shape-contract.md line 46 leaf-executor rule). Sequencing bootstrap → status-report is the orchestrator's responsibility (Leaf 17); for Direct Mode, the operator runs Leaf 14 once before running Leaf 13.
- Network-state gathering: `prep/gather-network-state/` reads `.spec/workspaces/seo/satellite-network/<network_id>/network-config.json`, `ledger.json`, per-site artifacts (persona JSON, purchase_log, deploy_log, audit-report, drip-suggestions), and network-level aggregates (purchase-index, deploy-index). Inputs are validated against the foundation schemas BEFORE being normalized into the in-memory state model. Per-site artifacts that are absent for a state-machine-valid reason (e.g., `domain_ready` site has no deploy_log) render as `not yet deployed`; per-site artifacts that are present but malformed render as ⚠ partial-render cards (per Workstream D below).
- Operator-tooling DS read: reads `tokens.yaml` (CSS variables: colors, spacing, typography), `design-system.md` (component patterns), inlines what it needs into the output HTML's `<style>` block. NO runtime DS dependency in the served HTML. The renderer asserts the DS token-set version matches a compatible range; on mismatch, halts with `OPERATOR_DS_TOKEN_VERSION_DRIFT` rather than rendering an unstyled or partially styled report.
- Five content blocks rendered:
  1. **Network header**: `network_id`, niche/industry, geography (city + region), package size/tier (per Leaf 1), current network state (drawn directly from ledger schema's network-level enum: `building` / `halted` / `tearing_down` / `cooldown` / `archived` / `aborted`), halt reason if any, partial-render count if any per-site cards failed to render, `_generated_at` timestamp.
  2. **Site table**: rows = sites; columns = site_id, type (per Leaf 3), persona business_name, domain, current state (drawn directly from ledger schema's per-site enum: `domain_ready` / `handed_off` / `halted` / `tearing_down` / `archived` / `aborted`), last phase completed, live URL (anchor when state is `handed_off`, plain text otherwise), deploy timestamp, halt reason short, audit-readiness summary, domain-purchase-readiness summary.
  3. **Per-site collapsible detail cards** (one per site, `<details>` element so it works without JS): full persona (business_name, tone, persona biography), link payload (anchor distribution, dilutors), design-system slug, deploy log summary (cf_account_label, deployment_id, live_url), drip history (last N drip events from the ledger's `drip_history`), indexing status from ledger's `indexing` field, next-recommended-action (computed from per-site state + halt reason + drip due date). Cards in an attention state (`halted`, `aborted`, drip overdue, audit failure surfaced, partial-render) render as `<details open>`; healthy cards render as `<details>` (closed). Each card carries a stable id `site-<site_id>-card`; nested blocks carry stable sub-anchors `site-<site_id>-card-{persona,domain,deploy,audit,drip,next}`.
  4. **Maintenance-suggestions block** (per site): drip-content cadence countdown ("next article in N days"), next-suggested-article topics (top 3 from drip-suggestions.json), suggested interlinking targets within the network ("link from site_a to site_b this month").
  5. **Risk-register summary**: which risk classes are currently mitigated, which are accepted residuals, which need operator attention. Each entry's `evidence` field is structured `{ summary: string, source_links: [{ label, anchor }] }`; the renderer emits each `source_link` as `<a href="#<anchor>">` pointing to the relevant per-site card sub-anchor — operator clicks → jumps to detail. Self-contained navigation; no external links. Sorted by severity (attention > accepted > mitigated), then by class name ascending.
- Self-contained HTML: single `.html` file. Inline `<style>` block (CSS from operator-tooling DS tokens + minimal layout CSS). Inline SVG icon dictionary emitted ONCE in `<defs>`; per-site usages reference via `<use href="#icon-<name>">` (sprite pattern). No `<link rel="stylesheet">`. No `<script>` tags whatsoever in v1. No fonts loaded over network (system fonts only: `system-ui, -apple-system, BlinkMacSystemFont, ...`). Two-color-scheme rendering via `prefers-color-scheme` is conditional on Leaf 14's published token contract — if `tokens.yaml` exposes both light and dark palettes, the renderer emits both as a `:root` block plus a `@media (prefers-color-scheme: dark) :root` block; if only one palette exists, the renderer emits only that block. Leaf 13 does NOT create a dual-palette compatibility layer beyond reading the published DS schema.
- Atomic write with content-hash short-circuit: `finalize/assemble-html/` computes `content_hash = sha256(rendered_html_with_timestamps_and_hash_field_zeroed)`; reads existing `STATUS.html` if present and computes the same hash on its body. On match: skips the write entirely; returns `{ written: false, reason: "no-op (content unchanged)", body_unchanged_since: <prev _generated_at>, refresh_attempted_at: <iso> }` to stdout / orchestrator log. On mismatch: writes to `STATUS.html.tmp.<random>` then renames to `STATUS.html` via Bun's `fs.renameSync`. The "when did the operator last attempt to refresh" telemetry is served by stdout / orchestrator log entries, NOT by a file artifact — `_generated_at` represents only when displayed network state actually changed.
- Idempotency: same inputs (ledger snapshot + per-site artifacts) → byte-identical output. `_generated_at` only updates when the content hash differs. Sort orders pinned: sites by site_id ascending; drip topics by `due_at` ascending then `suggested_topic_id`; maintenance suggestions by urgency descending (overdue > due-this-week > due-this-month > scheduled) then site_id ascending; risk entries by severity (attention > accepted > mitigated) then class name ascending; per-site card content sub-sorted by stable id where applicable.
- Frozen-time test API: `phases/per-network/` and `phases/dry-run/` accept an optional `frozen_time_iso` parameter. When provided, every "now" timestamp resolves to that value instead of `Date.now()`. Test-only; production invocations omit it. Acceptance harness uses it for byte-equality. The top-of-file comment records `_frozen_time: true` when in use, so an operator who sees a frozen-time report knows it is a test artifact.
- Per-site partial-render error boundary: `mapping/render-per-site-card/` invocations are wrapped in a per-site try-boundary. Per-site failure (malformed JSON, schema-validation failure, unexpected shape) renders a fallback card `<details open id="site-<id>-card"><summary>⚠ <site_id> — render error</summary><pre>render error: <message>; source: <artifact-path></pre></details>`. The renderer adds three banner mechanisms so the partial-render state is impossible to miss:
  - A top-of-document `<aside role="alert" id="partial-render-banner">⚠ N sites failed to render — see ⚠ cards below for details.</aside>` when any site fails.
  - A `partial_render` count rendered into the network-header block (visible to the operator, not just metadata).
  - A first-class risk-register entry `partial_render_active` with severity `attention` and source-links to the affected cards via the evidence-anchor mechanism.
  - Top-of-file comment `<!-- partial_render: ["site_a", "site_d"] -->` for downstream tooling.
  Halt only when every site fails to render OR a non-per-site renderer (header / table / maintenance / risk) fails.
- Preflight (`validation/preflight/`): network-config exists and validates against `pbn-network-config.schema.json`; ledger exists and validates against `ledger.schema.json`; output dir is writable; operator-tooling DS files (`design-system.md` AND `tokens.yaml`) both exist on disk. Network-level artifact failures are fatal with structured errors (`MISSING_INPUT: <list>`, `INVALID_NETWORK_CONFIG: <error>`, `INVALID_LEDGER: <error>`, `OUTPUT_DIR_NOT_WRITABLE: <path>`, `OPERATOR_DS_MISSING: <missing files>`). The DS-missing halt instructs the caller to run Leaf 14's bootstrap skill first; this skill does not bootstrap on its own. Per-site artifacts are NOT preflight concerns; their absence/malformity is handled in the gather + render stages.
- Post-render (`validation/post-render/`): output file exists, non-empty, ≤ 5 MB; parsed by `parse5` or `node-html-parser` (not regex) to assert well-formedness, presence of all five `id="section-..."` markers, and absence of forbidden surfaces:
  - No `<script>` tags (unconditional in v1; no `enable_filter_js` flag).
  - No inline event-handler attributes (`onclick`, `onload`, `onerror`, etc.).
  - No `javascript:` URLs in any `href`.
  - No `data:` URLs in `<img src>`.
  - No `<iframe>`, `<object>`, `<embed>`.
  - No external `http://` / `https://` references in `<link>`, `<script>`, `<img>`, inline style URLs.
  Halts with structured errors on violation: `STATUS_HTML_SIZE_EXCEEDED`, `STATUS_HTML_MISSING_SECTION`, `STATUS_HTML_FORBIDDEN_ELEMENT`, `STATUS_HTML_FORBIDDEN_ATTRIBUTE`, `STATUS_HTML_EXTERNAL_RESOURCE`.

Out of scope:

- HTTP serving of the file. Operator opens via file:// or via `/cast-pbn-status-report --open`.
- Multi-network aggregation. One HTML per network_id; orchestrator-level dashboard (if ever needed) is a separate downstream concern.
- Real-time updates. The HTML is a snapshot at write time; operator re-runs the skill (or orchestrator re-runs on ledger change) to refresh.
- Per-site PDF export. Out of scope.
- Email distribution. Out of scope.
- Authentication on the HTML file. Filesystem ACLs apply (operator's local user only); no in-file auth.
- Inline client-side filter / search / sort beyond browser-native Find. The brief's earlier "minimal client-side filter" decision is closed: NO inline JS in v1, no opt-in flag (the brief's "no additions to network config" constraint forbids the flag mechanism). If a future operator wants table filtering, that is a separate issue that updates the config schema and the security/acceptance matrix in one coordinated change.
- Persistent across-page-reload `<details>` expand-state. The browser does not preserve `<details>` state across reloads, and CSS `:target` cannot reliably force a closed `<details>` open across browsers (the `open` state is a content attribute, not a CSS state). Defer to a future JS-allowed iteration. v1 uses `<details open>`-on-attention-state plus stable per-card anchors for the most-common navigation case.
- Accessibility audit beyond basics (semantic HTML, alt text on icons, `role="alert"` on the partial-render banner, sufficient contrast from operator-tooling DS).
- Mobile-responsive layout beyond a basic flex/grid that does not break on narrow viewports. Operator-primary use is desktop browser.
- Translation / i18n. English only; the operator-tooling DS can be re-skinned later for other languages.
- Storage of historical snapshots. Each regen overwrites; operator wanting history uses Git on the deliverables folder OR Leaf 16 tear-down's archive function.

## Non-Goals

- Astro / Vite / any-framework-based renderer. Output is a single static HTML file; introducing a build toolchain to produce one HTML file is over-engineering. Direct string composition (template literals + helper functions) suffices.
- Per-site separate HTML pages (linked from a network index). Operator wants one file to open. Accordion/collapsible cards within one HTML solve the same UX without the multi-file complexity.
- Live-reload via WebSocket / SSE. Requires HTTP server; operator opens the file in browser, not via dev server.
- DS-template-based render (composing existing `cast-render-design-system` if such exists). Status report is a one-of-a-kind operator surface, not a DS-conformant deliverable; it READS the DS to inherit visual identity but composes its own structure. (Confirm at implementation time whether `cast-render-design-system` exists; if so, evaluate composition vs duplication.)
- Triggering automatic regen on ledger change. The orchestrator (Leaf 17) owns when to regen; this skill executes when invoked. Keeps the skill stateless (no file watcher, no daemon).
- Embedding the operator-tooling DS source files (e.g., copy/pasting `design-system.md` content). The renderer reads DS tokens (`tokens.yaml`) and applies them as inline CSS variables; it does NOT embed the DS authoring artifacts.
- Owning the risk-register schema upstream. The risk-register source for v1 is the local versioned rules contract `data/risk-register-defaults.json` (with `_rules_version`); it is the v1 canonical input contract, NOT a fallback. If a canonical upstream risk-register skill or artifact lands later, switching to it is a coordinated replacement of the input contract, not a silent runtime substitution. Each leaf that mitigates / accepts / surfaces a risk class registers its rule entry in the rules file at its own implementation phase.
- Inventing parallel state vocabulary. Site-level and network-level state names in the renderer match the foundation schemas exactly (`pbn-network-config.schema.json`, `ledger.schema.json`). The earlier brief's invented states (`deploying`, `live`, `pending`, `building` at site level; `handoff` instead of `handed_off`) are corrected to the foundation enums.

## Deliverables

1. New skill folder `.claude/skills/cast-pbn-status-report/` (generated by `meta-create-skill` — see Creation Path below).
2. Partitioned subroutines (12 entries):
   - `phases/per-network` — entry mode for full pipeline.
   - `phases/dry-run` — render-to-string mode for preview / acceptance.
   - `prep/gather-network-state` — read all required artifacts; validate against foundation schemas; build the in-memory state model.
   - `mapping/render-network-header` — produce HTML fragment for block 1.
   - `mapping/render-site-table` — produce HTML fragment for block 2.
   - `mapping/render-per-site-card` — per-site HTML fragment generator (called in a loop, per-site error-boundary-wrapped) for block 3.
   - `mapping/render-maintenance-block` — block 4.
   - `mapping/render-risk-register` — block 5.
   - `finalize/assemble-html` — concatenate fragments into full document; inject DS tokens as CSS variables in `<style>`; inject inline SVG icon `<defs>` sprite; compute content hash; render top-of-file comment.
   - `finalize/atomic-write` — content-hash compare → skip if unchanged → temp + rename if changed.
   - `validation/preflight` — preconditions + foundation-schema validation + DS presence check.
   - `validation/post-render` — output-file integrity check via parse5 / node-html-parser.
3. New schema file `data/network-state.schema.json` — JSON Schema, draft 2020-12, strict; defines the in-memory normalized render-view model produced by `prep/gather-network-state/` and consumed by every `mapping/*` subroutine. Required fields include `_state_model_version: "1.0.0"`. State-name vocabulary derives from `pbn-network-config.schema.json` and `ledger.schema.json` — NOT a parallel source of truth. The schema lists every upstream artifact mapped into it for traceability.
4. Reference asset `data/icons.json` — small inline SVG dictionary; keys: `check`, `warn`, `info`, `cross`, `expand-hint`. Each value is a string of SVG markup using `currentColor` for stroke/fill, designed for sprite use via `<use href="#icon-<name>">`.
5. Reference asset `data/risk-register-defaults.json` — versioned local risk-rules contract with `_rules_version: "1.0.0"`. Required structure: array of `{ class: string, severity: "mitigated" | "accepted" | "attention", label: string, evidence: { summary: string, source_links: [{ label, anchor }] } }`. Default entries:
   - `nameserver_pair_clustering` — derived from `infra.cf_hosting_pool.length`.
   - `whois_clustering` — accepted (single purchasing account by design).
   - `same_day_purchase_clustering` — derived from purchase-index timestamp spread.
   - `same_day_deploy_clustering` — derived from deploy-index timestamp spread.
   - `cross_link_overuse` — derived from network config `cross_link_mode` + per-site link_payload.
   - `llm_voice_clustering` — derived from drip-history voice-drift events.
   - `audit_failures_pending` — derived from per-site audit-report status counts.
   - `tear_down_cooldown_overdue` — derived from ledger `teardown` field per Leaf 16 coordination.
   - `partial_render_active` — derived at render time when any per-site card fails the error boundary.
6. Operator quickref at `kit/quickref.md` covering: per-network invocation; opening the HTML; refresh procedure; what each block means + how to interpret colors/icons; the dry-run mode; troubleshooting flowchart (DS missing → bootstrap fires; output dir not writable → halt; ledger malformed → halt with line/column; browser shows unstyled report → DS token version drift; partial-render banner present → which sites + how to investigate); expected wall-clock per network size; the test-only `frozen_time_iso` parameter; the visual smoke-test procedure for renderer changes; security posture (HTML escape on every operator-controlled input; no `<script>`; no inline event handlers; forbidden-surface enforcement in post-render).
7. NO additions to network config (status report is read-only consumer; no new config fields).

## Inputs Reviewed

- Seed `issues/P-draft-seo-satellite-network-blueprint.md` lines 339–351 (Status Report content + DS-bootstrap relationship), 548–557 (Leaf 13 spec).
- Sibling Leaf 14 spec (lines 559–568) — bootstrap skill exists as a separate concern (not bundled with Leaf 13). The bootstrap is idempotent (no-op on second invoke).
- Sibling Leaf 11 (deployer) brief — `09-deploy/deploy_log.json` field shape (cf_account_id, cf_pages_project_name, live_url, _deployed_dist_tree_hash); status-report consumes these.
- Sibling Leaf 12 (purchaser) brief — `08-domain/purchase_log.json` shape (domain, delegation, candidates_offered); status-report consumes.
- Sibling Leaf 11's `09-network/deploy-index.json` and Leaf 12's `09-network/purchase-index.json` patterns — status-report uses these network-level aggregates instead of looping per-site for the table view.
- Glob `.claude/skills/{cast-pbn-status*,cast-status-report*,cast-render-status*}/SKILL.md` — confirmed no existing status-report skill. Net-new.
- Glob `.claude/skills/cast-render-design-system/SKILL.md` — TBD; confirm at implementation time.
- Network config schema (`pbn-network-config.schema.json`) — `niche`/`industry`, `geography.{city, region}`, `package.size/tier`, `infrastructure.cf_hosting_pool[]`, `infrastructure.cf_purchasing_account_id`. Status-report binds to these field names.
- Ledger schema (`ledger.schema.json`) — network-level `current_state` enum: `building` / `halted` / `tearing_down` / `cooldown` / `archived` / `aborted`. Per-site `current_state` enum: `domain_ready` / `handed_off` / `halted` / `tearing_down` / `archived` / `aborted`. Status-report binds to these enums; the earlier `handoff` and `deploying` / `live` / `pending` invented names are dropped.
- Operator-tooling DS shape (Leaf 14 brief) — `design-system.md` + `tokens.yaml`; renderer reads tokens and inlines them as CSS variables.
- Drip-suggestions schema (Leaf 15 brief) — per-site `drip-suggestions.json` shape (next_article_due_at, suggested_topics, refresh_suggestions, interlinking_suggestions); status-report's maintenance block reads these.
- Orchestrator brief (`06-integration/.../planning/plan.md`) — per-state-transition trigger contract on Leaf 13 (line 31); 5-second debounce window for rapid-succession invocation (line 246); status-report MUST tolerate rapid-succession regen without producing noisy commits or competing for atomic-write file handles. This is the operational case that drove the content-hash short-circuit and the partial-render error boundary into v1.
- Addendum 2026-05-06 from Leaf 9 — render `overall_status`, failed-check summaries, `halt_code`, pairwise failure details from `08-audit/audit-report.md`, `08-audit/deploy-readiness.json`, `09-network/network-deploy-readiness.json`, `09-network/network-comparison.json`. Treat `INSUFFICIENT_SITES` as a skipped network-comparison state surfaced to the operator.
- Addendum 2026-05-09 from Leaf 12 — consume `09-network/purchase-index.json` plus each site's ledger `domain`, `08-domain/purchase_log.json.propagation_check`, and WHOIS/privacy status. Failed or deferred smoke-test sites render as domain-purchase not-ready rather than deployed or live.

## Creation Path

Per the Skill Creation Standard in `SERIES.md`, the implementation phase does NOT hand-author `cast-pbn-status-report/SKILL.md`, its kit, or its quickref. The skill is generated by `meta-create-skill` invoked via the framework's normal invoke path (handoff drafted with `bun .claude/hooks/infrastructure/handoff-resolver.ts draft`, then `Task`-spawned with the resolved handoff path). The 12 partitioned subroutines, the state-model schema, the icon + risk-register-rules JSONs, and the quickref body are post-generation enrichment edits. The Creation Path's `Task` invocation is performed by the implementing agent at the framework's normal call site — NOT from inside any of Leaf 13's own subroutines (which are leaf executors per skill-shape-contract.md line 46).

### `meta-create-skill` handoff fields

- **name**: `cast-pbn-status-report`
- **description** (40-80 words): "Renders one self-contained HTML status report per satellite-network at `STATUS.html` for direct browser open. Reads ledger plus per-site purchase/deploy/audit/drip artifacts and the operator-tooling design system, composes five content blocks (network header, site table, per-site collapsible detail cards, maintenance suggestions, risk-register summary). Inline CSS from DS tokens, inline SVG icon sprite, system fonts; no external network requests on open. Atomic temp-then-rename write with content-hash short-circuit. Idempotent: byte-identical output unless network state actually changed. Read-only consumer; advances no ledger state."
- **output-type**: `artifact`
- **process-steps** (distilled from Detailed Checklist):
  1. Mode dispatch (`per-network` or `dry-run`).
  2. Preflight: network-config exists and validates against `pbn-network-config.schema.json`; ledger exists and validates against `ledger.schema.json`; output-dir writable; operator-tooling DS files (`design-system.md` and `tokens.yaml`) both exist. Halt with `OPERATOR_DS_MISSING` if either is absent (caller runs Leaf 14 bootstrap separately).
  3. Gather network state: read network-config + ledger + per-site artifacts (persona, purchase_log, deploy_log, audit-report, drip-suggestions) + network-level aggregates (purchase-index, deploy-index) + risk-register state from local rules contract. Validate against foundation schemas. Build in-memory state model conforming to `data/network-state.schema.json` (with `_state_model_version`).
  4. Render five content blocks (network header, site table, per-site cards inside per-site error boundaries, maintenance block, risk-register summary).
  5. Assemble: concatenate fragments; inject DS tokens as CSS variables (one or two palettes per Leaf 14 token shape); inject inline SVG icon sprite in `<defs>`; render top-of-file comment with versions, hash, and (if applicable) frozen-time / partial-render markers.
  6. Compute content hash with timestamps zeroed; if existing `STATUS.html` matches hash → skip write, return `{ written: false, ... }`; if differs → atomic temp + rename.
  7. Validate output via parser: file exists, well-formed HTML, all five section ids present, no forbidden elements / attributes / external resources / inline event handlers / `javascript:` / `data:` URLs / `<script>` / `<iframe>` / `<object>` / `<embed>`.
  8. Return rendered file path or `{ written: false }` decision; advance no ledger state.
- **validation-checks**: see Acceptance Criteria.
- **subroutines** (ordered, 12 entries — count locked):
  1. `phases/per-network`
  2. `phases/dry-run`
  3. `prep/gather-network-state`
  4. `mapping/render-network-header`
  5. `mapping/render-site-table`
  6. `mapping/render-per-site-card`
  7. `mapping/render-maintenance-block`
  8. `mapping/render-risk-register`
  9. `finalize/assemble-html`
  10. `finalize/atomic-write`
  11. `validation/preflight`
  12. `validation/post-render`

The skill's frontmatter (`_schema_version: "3.0.0"`, `context: fork`, `disable-model-invocation: true`, `allowed-tools: [Read, Write, Glob, Grep, Bash]` — Task is omitted per skill-shape-contract.md line 51 leaf-executor rule, `workspace: <confirm at coordination>`, `model: sonnet`, partitioned-skill template, `argument-hint: "[handoff-json-path]"`) is generated by `meta-create-skill` from `kit/partitioned-skill-template.md`. Direct-Mode operator invocation via `/cast-pbn-status-report` slash command works regardless of `disable-model-invocation: true`; the setting only prevents auto-invocation by the Claude model and preloading into subagents per the framework convention.

### Direct-authored enrichment files (post-generation edits)

- 12 TypeScript module bodies under each subroutine folder.
- `data/network-state.schema.json` — bound to foundation contracts; `_state_model_version` required field; lists every upstream artifact mapped into the model.
- `data/icons.json` — sprite-friendly inline SVG dictionary.
- `data/risk-register-defaults.json` — versioned local rules contract; `_rules_version` required; default entries listed under Deliverables item 5.
- Acceptance harness under `test/`: 10-site fixture network with mixed states drawn from foundation schemas (3 `handed_off`, 2 `domain_ready`, 2 `halted`, 2 `tearing_down`, 1 `archived`); 50-site fixture for size cap; XSS-probe fixture for escape-coverage; concurrent-write fixture for Windows atomic-write test; missing-artifact fixture for valid-absence test; malformed-artifact fixture for partial-render test; idempotency byte-equality test using `frozen_time_iso`; content-hash no-op test (run twice, assert second invocation returns `{ written: false }`); forbidden-surface fixture variants for post-render checks.
- `kit/quickref.md` template-stub filled per Deliverables item 6.

### Cross-skill considerations

- **Leaf 14 (operator-tooling DS bootstrap)**: hard upstream dependency, but NOT a runtime dependency on Leaf 13's subroutines. Per skill-shape-contract.md line 46, Leaf 13 cannot spawn `Task` against Leaf 14 from within its own subroutines. Sequencing is the orchestrator's job: Leaf 17 invokes Leaf 14 bootstrap as a separate phase before invoking Leaf 13. In Direct Mode, the operator runs Leaf 14 once before invoking Leaf 13. Leaf 13's preflight only checks DS files exist; halts with `OPERATOR_DS_MISSING` and instructs the caller to run Leaf 14 first. Coordination asks: confirm bootstrap skill name; confirm whether `tokens.yaml` exposes both light and dark palettes (M2 conditional); confirm `tokens.yaml` carries a schema-version field for drift detection; confirm Leaf 17's blueprint sequences Leaf 14 → Leaf 13.
- **Leaf 15 (drip-content cadence)**: maintenance block consumes per-site `drip-suggestions.json`. Coordination: confirm output path + schema. If Leaf 15 not yet implemented at status-report's first run, render "drip suggestions pending" without halting.
- **Leaf 11 (deployer)**: site table + per-site cards consume `deploy_log.json` + `09-network/deploy-index.json`.
- **Leaf 12 (purchaser)**: site table + per-site cards consume `purchase_log.json` + `09-network/purchase-index.json` + WHOIS-privacy status.
- **Leaf 9 (audit)**: per-site cards surface latest audit-report `overall_status`, failed-check summaries, `halt_code`; network header surfaces `09-network/network-deploy-readiness.json` summary.
- **Leaf 1 (foundation)**: NO new network-config additions. Reads existing config fields only. Coordination: ledger schema and network-config schema enums are the source of truth for state vocabulary; any future enum changes require coordinated bumps to `data/network-state.schema.json._state_model_version`.
- **Leaf 16 (tear-down)**: per-site cards surface ledger `teardown` field; risk-register entry `tear_down_cooldown_overdue` derives from teardown stage timestamps; Leaf 16 archive flow must include the canonical output path `seo/satellite-network/<network_id>/STATUS.html`.
- **Leaf 17 (orchestrator)**: orchestrator invokes status-report after every ledger state change; the content-hash short-circuit makes this safe and cheap. Orchestrator may invoke `phases/dry-run` for preview before commit. The orchestrator brief's slash-command-reference-on-STATUS.html-header ask is filed as a coordination item to be resolved at synthesis of Leaf 17.
- **Risk-register cross-leaf registration**: every leaf that mitigates / accepts / surfaces a risk class registers its rule entry in `data/risk-register-defaults.json` at its own implementation phase. The status-report skill OWNS the file's schema; individual leaves OWN their rule entries.

### Implementation phase contract

Per the Skill Creation Standard, the implementation phase MUST in order:

1. Resolve workspace value (coordination ask: confirm `seo` vs new bucket; not `development`).
2. Use the framework's normal invoke pattern to spawn `meta-create-skill`: load its manifest (`bun .claude/hooks/infrastructure/skill-registry.ts manifest meta-create-skill`), draft the handoff (`bun .claude/hooks/infrastructure/handoff-resolver.ts draft meta-create-skill --mode direct ...`), invoke via `Task` with the resolved handoff path. The handoff body carries the Creation Path fields (name, description, output-type, process-steps, validation-checks, subroutines = the 12-entry ordered array) per `meta-create-skill/SKILL.md` inputs contract.
3. Read the meta-skill's execution log; verify `cast-pbn-status-report/SKILL.md` and the 12 subroutine folders + `scripts/.gitkeep` + `kit/quickref.md` template-stub were generated.
4. Run framework verification: `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.
5. Direct-author the JSON Schema + reference data FIRST: `data/network-state.schema.json` (binding to foundation schemas), `data/icons.json`, `data/risk-register-defaults.json` — schemas + reference data pin the contract before any code references them.
6. Direct-author the 12 per-subroutine TypeScript bodies — order: `validation/preflight` first (incl. DS presence check), then `prep/gather-network-state`, then the five `mapping/*` subroutines (per-site card with error boundary), then `finalize/assemble-html` (with content hash), `finalize/atomic-write` (with hash short-circuit), `validation/post-render` (parser-based), then the two `phases/*` orchestration entries.
7. Direct-author the acceptance harness under `test/` — fixture-driven; build the fixtures listed in the post-generation enrichment section. Add the test runner to `package.json` scripts following the existing `test:audit-pbn-network` pattern (e.g., `test:cast-pbn-status-report`).
8. Fill the `kit/quickref.md` stub.
9. Coordinate confirmation of Leaf 14's bootstrap-skill name + `tokens.yaml` palette / version shape; confirm Leaf 17 blueprint sequences Leaf 14 → Leaf 13.
10. Coordinate Leaf 15's drip-suggestions output path + schema.
11. Re-run framework verification after enrichment edits.
12. Each direct edit recorded in the implementation log with rationale "post-generation enrichment of template-scaffolded file."

## Findings

1. **Direct string composition is the right renderer.** Astro / Vite / templating engines add a build step + dependency surface for a single static HTML output. Template literals + per-block helper functions + a shared HTML-escape helper suffice. Operator-debuggable end-to-end with no DSL.

2. **Self-contained HTML is non-negotiable.** External CDN references introduce network requests on open (slow + privacy-sensitive — leaks file URL to CDN logs), failure modes when offline, and supply-chain vectors. Inline everything: CSS from DS tokens, SVG icons via sprite, system fonts.

3. **`<details>` elements with attention-state opening are the right collapsible pattern.** Cards in attention states (`halted`, `aborted`, drip overdue, audit failure surfaced, partial-render) render as `<details open>` so the operator opening the report sees problems already expanded; healthy cards stay collapsed. The earlier brief's `:target`-forces-`<details>`-open mechanism is dropped: the `open` state is a content attribute, not a CSS state, and CSS-only workarounds break across browsers or hide elements from screen readers. Persistent across-reload expand-state is deferred to a future JS-allowed iteration.

4. **Risk-register source is a versioned local rules contract for v1.** `data/risk-register-defaults.json` carries `_rules_version: "1.0.0"`; computes deterministic risk entries from the parsed network state. NOT a fallback — it is the v1 canonical input contract. If a canonical upstream risk-register skill or artifact ships later, switching to it is a coordinated replacement of the input contract, not a silent runtime substitution. Each leaf registers its rule entry at its own implementation phase.

5. **DS bootstrap is the orchestrator's responsibility, not Leaf 13's.** Per skill-shape-contract.md line 46, subroutines may not spawn `Task` against another skill. Leaf 13's `validation/preflight/` only checks both `design-system.md` and `tokens.yaml` exist on disk and halts with `OPERATOR_DS_MISSING` if not. The orchestrator (Leaf 17) sequences Leaf 14 bootstrap → Leaf 13 status-report; in Direct Mode, the operator runs Leaf 14 once before running Leaf 13. Leaf 14's bootstrap remains idempotent on its own terms.

6. **Operator may invoke directly via `/cast-pbn-status-report`.** Slash-command invocation is independent of `disable-model-invocation`; the framework convention `disable-model-invocation: true` (skill-shape-contract.md line 51) only prevents auto-invocation by the model and preloading into subagents. Status report has no side effects on network state, so direct slash-command invocation is safe and useful.

7. **`model: sonnet` for v1.** Renderer is template-driven; sonnet is sufficient. Downgrade to haiku later after profiling if cost matters.

8. **Idempotency requires both sort-order pinning AND content-hash short-circuit.** Sort-order pins make any single render deterministic; the content-hash short-circuit makes repeated invocations against unchanged state observably no-op (`{ written: false }`). The orchestrator brief's per-transition trigger contract (line 31) plus 5-second debounce window (line 246) makes the short-circuit operationally necessary — without it, a 50-site network in active build can fire 100+ no-op rewrites per session, drowning real changes in committed deliverable trees and competing with operator browser file handles on Windows. The "when did the operator last attempt to refresh" telemetry is served by the skill's stdout / orchestrator log, NOT by a file artifact: `_generated_at` represents only when displayed network state actually changed.

9. **Output file size cap (5 MB) defends against runaway template loops.** A 50-site network with full per-site cards reasonably produces ~500 KB to 1 MB. 5 MB catches accidental loops or unbounded data inclusion.

10. **Atomic write on Windows requires Bun's `fs.renameSync` with retry.** Operator's open browser handle on `STATUS.html` causes `EBUSY` on rename. Mirror Leaf 11's atomic-write pattern: catch the rename error, retry up to 3 times with 500ms backoff, then halt with `STATUS_HTML_LOCKED` instructing the operator to close the browser tab. Mac/Linux unaffected.

11. **Missing per-site artifacts are not failures; malformed per-site artifacts are partial renders.** A site in `domain_ready` has no `deploy_log` — the renderer detects absence (via state-machine validity) and renders "not yet deployed". A malformed `persona.json` is different: the upstream producer violated its contract. The renderer wraps `mapping/render-per-site-card/` in a per-site error boundary; on per-site failure it emits an explicit `<details open>` ⚠ card with the error message and source path, plus a top-of-document `<aside role="alert">` banner, plus a `partial_render` count in the network header, plus a first-class `partial_render_active` risk-register entry — making the partial-render state impossible to miss while preserving observability for the other 49 healthy sites. Halting the renderer on per-site malformity would lose the read surface at the exact moment the orchestrator brief commits to per-failure regen — i.e., when monitoring matters most.

12. **State vocabulary derives from foundation schemas, not invented names.** Network-level state names match `ledger.schema.json`'s network-level enum: `building` / `halted` / `tearing_down` / `cooldown` / `archived` / `aborted`. Per-site state names match the per-site enum: `domain_ready` / `handed_off` / `halted` / `tearing_down` / `archived` / `aborted`. The earlier brief's `handoff` (vs `handed_off`), `deploying`, `live`, `pending`, `building` (at site level) are corrected. The `data/network-state.schema.json` view-model is a normalized projection of the foundation schemas, with `_state_model_version` for coordinated bumps when the foundation enums evolve.

13. **HTML output is verified by parser, not regex.** `validation/post-render/` uses `parse5` or `node-html-parser` to assert well-formedness, presence of section ids, absence of forbidden elements / attributes / external resources. Regex checks for `</html>` are insufficient against the real failure modes the post-render check exists to catch.

## Decision

Adopt a sibling skill at `.claude/skills/cast-pbn-status-report/`, generated through `meta-create-skill` with the 12-entry subroutine list above. Direct-authored enrichment is limited to the per-subroutine TypeScript bodies, the schema + reference-data JSONs, the test harness, and the quickref body.

Renderer characteristics for v1:

- Direct string composition; no build toolchain.
- Self-contained HTML at `seo/satellite-network/<network_id>/STATUS.html` — locked to the project-root deliverable tree per the user-stated intent (User Intent line 5). Coordination ask filed against Leaf 16 archive flow and Leaf 17 orchestrator: invoke against this canonical path. The `.spec/workspaces/...` alternative is rejected for v1 because operators browse the deliverable tree, not framework state; Codex's path-lock concern is honored through coordination, not relocation.
- No `<script>` tags whatsoever; no inline event handlers; no external resources; no `<iframe>` / `<object>` / `<embed>`. Enforced by parser-based post-render check.
- `<details>` collapsibles with `<details open>` for attention states; healthy cards collapsed. Stable per-card and per-block anchors for navigation. No `:target`-forces-open mechanism.
- DS tokens inlined as CSS variables; two-color-scheme rendering conditional on Leaf 14's published `tokens.yaml` palette shape — no Leaf-13-side compatibility layer.
- Atomic temp + rename write with content-hash short-circuit. Returns `{ written: false }` when content unchanged; refresh-attempt telemetry served by stdout / orchestrator log, not by a file artifact.
- Per-site partial-render error boundary with `<aside role="alert">` banner, network-header `partial_render` count, `partial_render_active` risk-register entry, and explicit ⚠ cards — partial state is impossible to miss.
- State vocabulary derives from `pbn-network-config.schema.json` and `ledger.schema.json`. The `data/network-state.schema.json` view-model carries `_state_model_version`.
- Risk-register source is `data/risk-register-defaults.json` (versioned local rules contract with `_rules_version`); not a fallback. Cross-leaf registration coordination ask filed against every leaf that touches a risk class.
- Frozen-time test API (`frozen_time_iso` parameter) implemented from the start.
- HTML escape on every operator-controlled input; XSS-probe coverage test in the harness mechanically catches missed escapes.
- DS token-version drift halts rather than rendering an unstyled report.

Resolved forks (both rounds):

- **D1 risk-register source**: versioned local rules contract for v1 (Codex framing); cross-leaf rule registration as coordination asks (Claude Risk #6 retained).
- **D2 inline filter / `enable_filter_js` flag**: dropped entirely. No JS in v1. No config flag (the brief's "no additions to network config" constraint forbids the mechanism).
- **D3 model**: sonnet for v1.
- **D4 invocation posture**: `disable-model-invocation: true` per skill-shape-contract.md line 51 (framework leaf-executor convention; Direct-Mode slash-command operator invocation works regardless). The brief's earlier `false` framing is corrected for framework alignment.
- **D5 watch mode**: out of scope.
- **D6 filename**: `STATUS.html`.
- **D7 dark+light**: conditional on Leaf 14 token shape; no Leaf-13 compatibility layer.
- **D8 frozen-time**: required, in v1.
- **D9 DS read**: live read.
- **D10 per-site card render**: full content under `<details>` with attention-state `open`.
- **D11 doctype/lang/charset**: `<!DOCTYPE html><html lang="en"><meta charset="utf-8">`.
- **D12 last-refreshed display**: `<time datetime="..." title="...">N minutes ago</time>` for content-changed timestamps; refresh-attempt telemetry only in stdout / log.
- **D13 composition with `cast-render-design-system`**: confirm at implementation time.
- **Output path**: locked to `seo/satellite-network/<network_id>/STATUS.html` (project-root deliverable tree).
- **Partial-render**: in v1, with banner discipline (alert banner, header count, risk-register entry, ⚠ cards).
- **Content-hash short-circuit**: in v1; refresh-attempt telemetry via stdout/log.
- **State vocabulary**: derives from foundation schemas; invented names corrected.
- **Subroutine count**: 12 (revised down from 13 after dropping `prep/bootstrap-operator-ds/` per skill-shape-contract.md line 46; the earlier "12 entries" textual claim now matches the actual list).
- **Bootstrap delegation**: removed from Leaf 13 entirely; orchestrator (Leaf 17) sequences Leaf 14 → Leaf 13. Leaf 13 only halts with `OPERATOR_DS_MISSING` when DS files are absent.
- **Frontmatter alignment**: `disable-model-invocation: true`, `allowed-tools: [Read, Write, Glob, Grep, Bash]` (no `Task`), `context: fork`, `_schema_version: "3.0.0"` per framework convention.
- **URL-hash → `<details>` open mechanism**: dropped; replaced with `<details open>`-on-attention-state plus stable anchors.

## Detailed Checklist

### Workstream A — Skill scaffolding (via meta-create-skill)

- [ ] Resolve workspace value (coordination ask — NOT `development`; candidates `seo` or new functional bucket).
- [ ] Use the framework's normal invoke pattern: load meta-create-skill manifest via `bun .claude/hooks/infrastructure/skill-registry.ts manifest meta-create-skill`; draft the handoff via `bun .claude/hooks/infrastructure/handoff-resolver.ts draft meta-create-skill --mode direct ...`; invoke via `Task` with the resolved handoff path. Handoff carries the Creation Path fields including the 12-entry ordered `subroutines` array.
- [ ] Verify generated `cast-pbn-status-report/SKILL.md` declares `disable-model-invocation: true`, `context: fork`, `_schema_version: "3.0.0"`, `workspace: <resolved value>`, `model: sonnet`, `allowed-tools: [Read, Write, Glob, Grep, Bash]` (no `Task`), partitioned-skill template applied with 12 subroutines.
- [ ] Verify `scripts/.gitkeep`, `kit/quickref.md` template-stub, and 12 subroutine folders exist.
- [ ] Run `bun run skills:scan --json` → assert no errors against the new skill (line-budget, partition validity, plural-field visibility, leaf-executor checks).

### Workstream B — Schemas and reference data (direct-authored, FIRST)

- [ ] `data/network-state.schema.json` — JSON Schema, draft 2020-12, strict. Required field `_state_model_version: "1.0.0"`. State-name vocabulary derived from `pbn-network-config.schema.json` and `ledger.schema.json` (network-level: `building` / `halted` / `tearing_down` / `cooldown` / `archived` / `aborted`; per-site: `domain_ready` / `handed_off` / `halted` / `tearing_down` / `archived` / `aborted`). Lists every upstream artifact mapped into the model.
- [ ] `data/icons.json` — sprite-pattern dictionary; keys: `check`, `warn`, `info`, `cross`, `expand-hint`. SVG strings using `currentColor`.
- [ ] `data/risk-register-defaults.json` — versioned rules contract; `_rules_version: "1.0.0"`. Default entries listed under Deliverables item 5; each entry's `evidence` is structured `{ summary, source_links: [{ label, anchor }] }`.

### Workstream C — Network-state gathering

- [ ] `prep/gather-network-state/`: read network-config.json + ledger.json from `.spec/workspaces/seo/satellite-network/<network_id>/`. Validate both against the foundation schemas before normalizing.
- [ ] Loop sites in ledger; for each site_id, attempt to read `01-persona/persona.json`, `08-domain/purchase_log.json`, `09-deploy/deploy_log.json`, `08-audit/audit-report.json`, `drip-suggestions.json`. Distinguish absence (state-machine valid) from malformity (file present but parse / schema fails: surface at render time as a partial-render card).
- [ ] Read network-level: `09-network/deploy-index.json`, `09-network/purchase-index.json`, `09-network/network-deploy-readiness.json`, `09-network/network-comparison.json`.
- [ ] Compute risk-register entries from `data/risk-register-defaults.json` rules evaluated against parsed network state; produce structured-evidence entries.
- [ ] Compute per-site `next_recommended_action` from `(state, last_halt_reason, has_deploy_log, drip_due_within_days, audit_status)`.
- [ ] Build state model conforming to `data/network-state.schema.json`; validate before passing to `mapping/*`. On `_state_model_version` mismatch with renderer-built version: halt `NETWORK_STATE_MODEL_VERSION_DRIFT`.
- [ ] Halt with `OPERATOR_DS_TOKEN_VERSION_DRIFT` if `tokens.yaml` schema version is incompatible with the renderer.

### Workstream D — Block renderers

- [ ] Shared HTML-escape helper used by every renderer for every operator-controlled string interpolation.
- [ ] Shared DS-tokens-to-CSS-variables helper that consumes `tokens.yaml` and emits `:root { --ds-color-...; }` plus `@media (prefers-color-scheme: dark) :root { --ds-color-...; }` only when both palettes are published. Records `_color_scheme: ["light"]` or `["light", "dark"]` in the top-of-file comment.
- [ ] `mapping/render-network-header/`: returns HTML fragment with network state from ledger network-level enum, halt reason if any, partial-render count if any, `_generated_at`.
- [ ] `mapping/render-site-table/`: returns `<table>` HTML with rows including stable id `site-<site_id>-row` and an `<a href="#site-<site_id>-card">` jump link; live URL is anchor when state is `handed_off`, plain text otherwise; status icons via `<use href="#icon-...">` sprite references.
- [ ] `mapping/render-per-site-card/`: returns one `<details id="site-<site_id>-card">` per site (`<details open>` for attention states). Card body contains persona block, domain block, deploy block, audit block, drip block, next-action block, each with stable sub-anchor `site-<site_id>-card-<block>`. Wrapped in per-site try-boundary; on failure emit fallback card `<details open><summary>⚠ <site_id> — render error</summary><pre>render error: <message>; source: <artifact-path></pre></details>`.
- [ ] `mapping/render-maintenance-block/`: returns HTML fragment listing per-site maintenance suggestions; sorted by urgency descending then site_id ascending.
- [ ] `mapping/render-risk-register/`: returns HTML fragment listing risk entries grouped by severity (attention > accepted > mitigated); each entry shows `summary` plus `<a href="#<anchor>">label</a>` per `source_link`.

### Workstream E — Assembly, content-hash, and write

- [ ] `finalize/assemble-html/`: emits doctype + html-open + head (charset, lang, title, `<style>` block from DS tokens + minimal layout, inline SVG `<defs>` sprite from `data/icons.json`) + body-open + (if any partial-render) `<aside role="alert" id="partial-render-banner">` + 5 section fragments with stable ids (`#section-network-header`, `#section-site-table`, `#section-per-site-cards`, `#section-maintenance`, `#section-risk-register`) + body-close + html-close.
- [ ] Top-of-file comment: `<!-- _generated_at: <iso> | _renderer_skill_version: <ver> | _state_model_version: <ver> | _color_scheme: [...] | _content_hash: <sha256> [| _frozen_time: true] [| partial_render: [...] ] -->`.
- [ ] Compute `_content_hash` over the rendered output with all timestamp fields and the hash field itself zeroed.
- [ ] `finalize/atomic-write/`: if existing `STATUS.html` parses and its `_content_hash` equals the new hash, skip write entirely; return `{ written: false, reason: "no-op (content unchanged)", body_unchanged_since: <prev _generated_at>, refresh_attempted_at: <iso> }` to stdout. Otherwise write to `STATUS.html.tmp.<random>` then rename via Bun `fs.renameSync`. Catch `EBUSY` on Windows; retry 3× with 500ms backoff; halt `STATUS_HTML_LOCKED` after final retry.
- [ ] On `phases/dry-run/`: skip atomic-write; return rendered string. Content-hash short-circuit does not apply in dry-run.

### Workstream F — Validation

- [ ] `validation/preflight/`: assert network-config.json exists and validates against `pbn-network-config.schema.json`; ledger.json exists and validates against `ledger.schema.json`; output dir writable; operator-tooling DS files (both `design-system.md` and `tokens.yaml`) exist on disk. Halt with structured errors: `MISSING_INPUT: <list>`, `INVALID_NETWORK_CONFIG: <error>`, `INVALID_LEDGER: <error>`, `OUTPUT_DIR_NOT_WRITABLE: <path>`, `OPERATOR_DS_MISSING: <missing files>` (the DS-missing halt message instructs the caller to run Leaf 14 bootstrap first; this skill does not bootstrap).
- [ ] `validation/post-render/`: parse output via `parse5` or `node-html-parser` (NOT regex); assert size ≤ 5 MB, all five `id="section-..."` markers present, no `<script>`, no inline event-handler attributes, no `javascript:` URLs, no `data:` URLs in `<img src>`, no `<iframe>` / `<object>` / `<embed>`, no external `http://` / `https://` references in `<link>` / `<script>` / `<img>` / inline style URLs. Halt with structured errors: `STATUS_HTML_SIZE_EXCEEDED`, `STATUS_HTML_MISSING_SECTION`, `STATUS_HTML_FORBIDDEN_ELEMENT`, `STATUS_HTML_FORBIDDEN_ATTRIBUTE`, `STATUS_HTML_EXTERNAL_RESOURCE`.

### Workstream G — Acceptance harness

- [ ] Build 10-site fixture network: 3 `handed_off`, 2 `domain_ready`, 2 `halted`, 2 `tearing_down`, 1 `archived`. Mock `purchase_log`, `deploy_log`, `persona`, `drip-suggestions`, `audit-report` per state.
- [ ] Test: invoke skill with `frozen_time_iso`; assert all acceptance bullets.
- [ ] Test: byte-equality on two consecutive runs with same `frozen_time_iso`.
- [ ] Test: content-hash no-op — invoke twice; assert second invocation returns `{ written: false }` and does not touch the filesystem.
- [ ] Test: missing `deploy_log` for `domain_ready` site renders "not yet deployed" without halt.
- [ ] Test: malformed per-site `persona.json` renders as ⚠ partial-render card; banner present; header count present; `partial_render_active` risk entry present; other 9 sites render normally.
- [ ] Test: concurrent invocation (two simultaneous skill calls) produces single well-formed file.
- [ ] Test: dry-run mode returns string without writing.
- [ ] Test: malformed ledger halts preflight with `INVALID_LEDGER`.
- [ ] Test: 50-site fixture stays under 5 MB output.
- [ ] Test: XSS-probe fixture (every operator-input field contains `<script>alert(1)</script>`, `"><img src=x onerror=...>`, `javascript:...`); parse output; assert every probe appears as escaped text content.
- [ ] Test: post-render forbidden-surface coverage — synthetic injection of `<script>`, `<iframe>`, `onclick=...`, `javascript:...`, `http://...` reference, each in a separate fixture variant; assert respective halt code.
- [ ] Test: state-vocabulary fixture using every ledger network-level and per-site enum value; assert renderer does not coerce or invent state names.
- [ ] Manual visual smoke-test step in 3 browsers (Chrome, Firefox, Safari) before any renderer change is merged.

### Workstream H — Documentation

- [ ] `kit/quickref.md` covering: per-network invocation; opening the HTML (file://); refresh procedure; what each block means; the dry-run mode; troubleshooting flowchart; expected wall-clock per network size; the test-only `frozen_time_iso` parameter; the visual smoke-test procedure; the security posture; the partial-render banner interpretation guide.

## Acceptance Criteria

- A 10-site fixture network produces `STATUS.html` that opens in Chrome / Firefox / Safari without console errors.
- All five content blocks present with stable HTML ids `#section-network-header`, `#section-site-table`, `#section-per-site-cards`, `#section-maintenance`, `#section-risk-register`.
- Per-site cards collapsible without JS via `<details>`. Cards in attention states render `<details open>`; healthy cards render closed.
- Sites in `handed_off` show clickable live URL; `halted` show halt reason; `domain_ready` show next-recommended-action computed from state. State names match the foundation schemas exactly; no coerced or invented names.
- Re-running on identical inputs produces byte-identical file modulo only `_generated_at` when content actually changed; with same `frozen_time_iso`, the file is byte-identical full stop.
- Content-hash short-circuit: invoking twice in a row against unchanged state, the second invocation returns `{ written: false, reason: "no-op (content unchanged)" }` and does NOT touch the filesystem; mtime is preserved.
- Output file fully self-contained: parser-based post-render check verifies no external network references, no `<script>`, no inline event handlers, no `<iframe>` / `<object>` / `<embed>`, no `javascript:` or `data:` URLs.
- Operator-tooling DS preflight halts with `OPERATOR_DS_MISSING` when either `design-system.md` or `tokens.yaml` is absent; halt message instructs caller to run Leaf 14 bootstrap. Once both DS files exist, preflight passes silently. Leaf 13 itself does NOT spawn `Task` against Leaf 14.
- Concurrent regeneration produces single well-formed file; on Windows, `EBUSY` retries succeed within the 3× backoff window or halt cleanly with `STATUS_HTML_LOCKED`.
- Output file size ≤ 5 MB on a 50-site fixture; halt `STATUS_HTML_SIZE_EXCEEDED` if larger.
- Missing per-site artifacts (state-machine valid absence) gracefully render "not yet deployed" / "not yet purchased" / "audit pending" without halting.
- Malformed per-site artifacts render as ⚠ partial-render cards inside a top-of-document `<aside role="alert">` banner with a `partial_render` count in the network header and a `partial_render_active` risk-register entry. Other healthy sites render normally.
- Dry-run mode returns rendered string without touching the filesystem.
- Preflight halts with structured error if ledger or network-config missing/malformed or output dir not writable.
- Risk-register entries sorted by severity (attention > accepted > mitigated) then class name ascending; each entry's evidence renders as `<a href="#<anchor>">label</a>` jumping to the relevant per-site card sub-anchor.
- All operator-controlled inputs (domain, business_name, halt_reason) HTML-escaped; XSS-probe fixture test passes (every probe appears as escaped text content).
- DS tokens inlined as CSS variables in `<style>`; if Leaf 14's `tokens.yaml` exposes both palettes, both are emitted with a `prefers-color-scheme: dark` block; otherwise only one block.
- Two-color-scheme rendering does NOT add a Leaf-13-side compatibility layer beyond reading the published DS schema.
- DS token-version drift halts with `OPERATOR_DS_TOKEN_VERSION_DRIFT`.
- `data/network-state.schema.json._state_model_version` drift halts with `NETWORK_STATE_MODEL_VERSION_DRIFT`.

## Done Means

- New skill folder + `SKILL.md` (meta-skill-generated; `disable-model-invocation: true`, `context: fork`, `_schema_version: "3.0.0"`, `allowed-tools: [Read, Write, Glob, Grep, Bash]`, `model: sonnet`, workspace value resolved per coordination ask) + 12 subroutines (template-scaffolded, bodies enriched) + 3 schema/data files (network-state schema bound to foundation contracts; icons sprite; risk-rules versioned contract) + kit committed.
- NO additions to network config (read-only consumer).
- Operator quickref documents invocation + opening + refresh + block meanings + dry-run + troubleshooting + security posture + partial-render banner interpretation + visual smoke-test procedure.
- All acceptance bullets pass via fixture invocations in CI.
- Cross-leaf coordination asks filed:
  - Leaf 14: confirm bootstrap-skill name; confirm `tokens.yaml` palette shape + schema-version field. Leaf 13 does NOT spawn `Task` against Leaf 14 — it only halts on `OPERATOR_DS_MISSING`.
  - Leaf 15: confirm drip-suggestions output path + JSON schema.
  - Leaf 16: per-site cards consume ledger `teardown` field; risk-register entry `tear_down_cooldown_overdue` derives from teardown stage timestamps; archive flow includes the canonical output path `seo/satellite-network/<network_id>/STATUS.html`.
  - Leaf 17 (orchestrator): blueprint must sequence Leaf 14 bootstrap → Leaf 13 status-report at the appropriate phase (Leaf 13 cannot bootstrap on its own). Orchestrator invokes status-report after every ledger state change; content-hash short-circuit makes this safe and cheap; canonical output path is `seo/satellite-network/<network_id>/STATUS.html`; orchestrator's slash-command-reference-on-header ask deferred to Leaf 17 synthesis.
  - Workspace value: confirm at coordination time. Candidates: `seo` (project-domain match per `design-bootstrap-image-slots`), or a new functional bucket. NOT `development` (reserved for `dev-*` family).
  - All upstream leaves that mitigate / accept / surface a risk class: register the rule entry in `cast-pbn-status-report/data/risk-register-defaults.json` at that leaf's implementation phase.
- Implementation log records each direct edit with rationale "post-generation enrichment of template-scaffolded file."

## Addendum Log

- 2026-05-06: Coordination from Leaf 9 (`test-audit-pbn-network`). Status report should read per-site `08-audit/audit-report.md` excerpts, `08-audit/deploy-readiness.json`, and the network-level `09-network/network-deploy-readiness.json` / `09-network/network-comparison.json` artifacts. Render `overall_status`, failed check summaries, `halt_code`, and pairwise failure details. Treat `INSUFFICIENT_SITES` as a skipped network-comparison state surfaced to the operator.
- 2026-05-09: Coordination from Leaf 12 (`dev-cf-domain-purchase`). Status report consumes `09-network/purchase-index.json` plus each site's ledger `domain`, `08-domain/purchase_log.json.propagation_check`, and WHOIS/privacy status. Failed or deferred smoke-test sites render as domain-purchase not-ready rather than deployed or live.
- 2026-05-09: Framework-alignment correction pass. Verified the synthesized plan against `.claude/workflow/skill-shape-contract.md`, `.claude/workflow/orchestrator/invoke-contract.md`, `package.json` dependencies, and existing skill frontmatter conventions (`meta-create-skill`, `test-audit-pbn-network`, `cast-broadcast-framework-update`, `design-bootstrap-image-slots`, `dev-cf-pages-deploy`). Five corrections applied: (1) DROPPED `prep/bootstrap-operator-ds/` subroutine — skill-shape-contract.md line 46 forbids subroutines from spawning `Task`/`Agent` against another skill; bootstrap sequencing moves to the orchestrator (Leaf 17) with Leaf 13's preflight halting on `OPERATOR_DS_MISSING`. Subroutine count drops from 13 to 12. (2) `disable-model-invocation` corrected from `false` to `true` per skill-shape-contract.md line 51 (every existing framework skill uses `true`); Direct-Mode slash-command operator invocation works regardless of this setting. (3) `Task` removed from `allowed-tools`; final value `[Read, Write, Glob, Grep, Bash]` matches `meta-create-skill` and `test-audit-pbn-network`. (4) Hand-composed handoff path `.spec/orchestrator/handoffs/...` replaced with the framework's normal invoke pattern via `bun .claude/hooks/infrastructure/handoff-resolver.ts draft` per `invoke-contract.md`. (5) `workspace: development` removed (reserved for `dev-*` family) and flagged as a coordination ask with `seo` as the most likely candidate per the project-domain pattern. Confirmed `parse5` and `node-html-parser` are already in `package.json` dependencies (no new deps); confirmed `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` all exist; confirmed `_schema_version: "3.0.0"`, `context: fork`, `kit/quickref.md`, `scripts/.gitkeep` are framework conventions. The plan adds no new framework infrastructure — it composes existing tools, partitions, conventions, and dependencies.
- 2026-05-09: Planning synthesis. Folded both consultant positions plus two rounds of rebuttal addendums into one canonical brief. Adopted Codex's defect catches (output-path lock, count bug at the earlier line 80, state-name vocabulary drift, risk-register-as-versioned-contract framing, schema binding to foundation contracts). Adopted Claude's operational primitives (content-hash short-circuit with stdout-based refresh-attempt telemetry; per-site partial-render error boundary with banner discipline; XSS-probe escape-coverage test; `_state_model_version`; frozen-time API; risk-register evidence anchors; DS token-version halt). Dropped the `enable_filter_js` config flag (violated the "no additions to network config" constraint). Replaced the URL-hash-`<details>`-open mechanism with `<details open>`-on-attention-state plus stable anchors (the `:target` mechanism does not actually force `<details>` open across browsers). Locked the output path to `seo/satellite-network/<network_id>/STATUS.html` (project-root deliverable tree); Codex's `.spec/workspaces/...` alternative is rejected for v1, but the path-lock concern is honored as a coordination ask against Leaf 16 archive flow and Leaf 17 orchestrator. Conditional dark/light per Leaf 14's published `tokens.yaml` shape; no Leaf-13-side compatibility layer.
