# Framework Reference Index

This index helps merge-time documentation maintenance and explain-time lookup. Use it to narrow which framework files and docs to inspect before doing broader searches.

## Skills

Read this section when an issue names a skill, changes skill behavior, or asks how framework work is routed to an agent capability.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/skills/admin-activate-workspace/` | Activates or reuses workspace runtime state before blueprint execution. | `.claude/docs/commands.md`; `.claude/docs/getting-started.md`; `.claude/docs/framework-overview.md` |
| `.claude/skills/admin-apply-framework-update/` | Applies upstream framework updates to active project state and records update results. | `---` |
| `.claude/skills/admin-bootstrap-operator-ds/` | One-shot bootstrap that produces the framework-shared operator-tooling design system at `.claude/shared/design-systems/_operator/` by composing `design-create-design-system` with a fixed operator persona and the `system-fonts-operator-tooling` typography mode. Concurrency-locked, idempotent (default short-circuits when the validated deliverable already exists), and supports `--force` validate-archive-rollback with three branches (`*.archived.<iso>/`, `*.invalid-archived.<iso>/`, `*.failed.<iso>/`). Returns a structured `BootstrapResult` for downstream consumers; current-DS provenance lives in the sibling audit log `.claude/shared/design-systems/_operator-bootstrap-log.json`. | `.claude/skills/design-create-design-system/`; `.claude/shared/design-systems/` |
| `.claude/skills/admin-fetchmerge/` | Fetches and merges the latest framework updates. | `.claude/docs/commands.md` |
| `.claude/skills/admin-pbn-approve/` | Operator-invocable wrapper that approves a satellite network at the network-human-gate after `09-network/network-deploy-readiness.json` passes and the audit-evidence TTL is fresh; resolves the checkpoint gate. Aliases `pbn-approve`. | `.claude/skills/test-audit-pbn-network/`; `.claude/skills/cast-pbn-status-report/` |
| `.claude/skills/admin-pbn-drip/` | Operator-invocable wrapper that runs the PBN drip-cadence engine for live or handed-off satellite-network sites. Aliases `pbn-drip`. | `.claude/skills/write-pbn-drip-cadence/` |
| `.claude/skills/admin-pbn-help/` | Operator command reference for satellite-network workflows. Aliases `pbn-help`. | `---` |
| `.claude/skills/admin-pbn-mark-handoff/` | Operator-invocable wrapper that marks a live satellite-network site as handed off to the operator. Aliases `pbn-mark-handoff`. | `---` |
| `.claude/skills/admin-pbn-network-teardown/` | Two-stage operator-triggered tear-down for satellite networks with a cooldown window between stages. Stage 1 snapshots the deliverables tree to an immutable hashed archive and pushes a graceful-decay build that surgically removes the client link from every live or halted-with-prior-deploy site, then live-verifies link removal via `browser-core`. Stage 2 retires domains (default `let_expire`, never mutates auto-renew) and archives CF Pages projects after the cooldown elapses. Reversible via `/pbn-teardown-abort` with optional `--restore-link`. Mandatory `--confirm` per Leaf 17 checkpoint contract; Bash-shellout cross-skill invocation through peer skills' `scripts/run-*.ts` entrypoints with typed `TeardownHandoff` boundary parsing and stable halt codes (`MISSING_INPUT`, `INVALID_HANDOFF`, `MISSING_CONFIRM`, `MISSING_FIXTURE_ENV`). Snapshot manifest pinned to BSD/GNU `sha256sum` format, computed in TypeScript via `node:crypto` for cross-platform byte-identity. Tier 1 fixture smoke covers nine safety-gate cases; Tier 2 contract-shape smoke validates handoffs against peer JSON Schemas plus a `browser-core` invocation-shape lane. | `.claude/skills/dev-cf-pages-deploy/`; `.claude/skills/dev-cf-domain-purchase/`; `.claude/workflow/skill-shape-contract.md` |
| `.claude/skills/admin-pbn-reject/` | Operator-invocable wrapper that rejects selected satellite-network sites or stops the whole network at the human gate; writes per-site `halt_reason` and resolves the checkpoint gate per branch. Aliases `pbn-reject`. | `.claude/skills/admin-pbn-approve/` |
| `.claude/skills/admin-pbn-resume/` | Operator-invocable wrapper that resumes halted satellite-network work or force-resets a non-live site from a known phase, archiving prior deliverables to `08-audit.failed.event-<N>/`. Aliases `pbn-resume`. | `---` |
| `.claude/skills/admin-pbn-status/` | Operator-invocable wrapper that regenerates and reports the active satellite-network STATUS.html surface. Aliases `pbn-status`. | `.claude/skills/cast-pbn-status-report/` |
| `.claude/skills/admin-pbn-teardown/` | Operator-invocable wrapper that starts stage 1 graceful teardown for a live satellite network. Aliases `pbn-teardown`. | `.claude/skills/admin-pbn-network-teardown/` |
| `.claude/skills/admin-pbn-teardown-abort/` | Operator-invocable wrapper that aborts an in-progress satellite-network teardown before stage 2 starts. Aliases `pbn-teardown-abort`. | `.claude/skills/admin-pbn-network-teardown/` |
| `.claude/skills/admin-pbn-teardown-stage2/` | Operator-invocable wrapper that completes stage 2 teardown after the satellite-network cooldown has elapsed. Aliases `pbn-teardown-stage2`. | `.claude/skills/admin-pbn-network-teardown/` |
| `.claude/skills/admin-pre-update-check/` | Checks for local `.claude/` changes before framework updates. | `.claude/docs/commands.md`; `.claude/docs/getting-started.md` |
| `.claude/skills/admin-project-init/` | Creates root control-plane state for Direct mode projects. | `.claude/docs/commands.md`; `.claude/docs/getting-started.md`; `.claude/docs/framework-overview.md`; `.claude/docs/troubleshooting.md` |
| `.claude/skills/admin-project-status/` | Reports project mode, phase, actor, progress, blockers, and next action. | `.claude/docs/commands.md`; `.claude/docs/getting-started.md`; `.claude/docs/troubleshooting.md` |
| `.claude/skills/admin-review-handoff/` | Cross-checks deliverables before spawning the next Blueprint-mode agent. | `.claude/docs/commands.md`; `.claude/docs/troubleshooting.md` |
| `.claude/skills/admin-schema-sync/` | Applies schema updates with version-aware handling. | `.claude/docs/commands.md` |
| `.claude/skills/admin-select-blueprint/` | Selects a workspace blueprint to start a guided workflow. | `.claude/docs/commands.md`; `.claude/docs/getting-started.md`; `.claude/docs/framework-overview.md` |
| `.claude/skills/arch-create-analytics-config/` | Plans and creates website analytics configuration, GTM, GA4, dataLayer, consent, and tracking outputs. | `.claude/docs/analytics-tracking.md`; `.claude/docs/naming-convention.md` |
| `.claude/skills/arch-create-ia/` | Designs website information architecture and URL hierarchies. | `.claude/docs/framework-overview.md`; `.claude/docs/semantic-routing.md` |
| `.claude/skills/arch-create-wireframe/` | Creates simplified page wireframes as structural authority for content, design, and development. | `.claude/docs/creating-components.md`; `.claude/docs/naming-convention.md` |
| `.claude/skills/arch-define-entity/` | Generates deterministic satellite-network site personas and voice seeds without model calls. | `---` |
| `.claude/skills/arch-discover-page-schema/` | Produces deterministic page-kind-specific JSON-LD schema payload contracts for satellite-network pages. | `---` |
| `.claude/skills/arch-design-landing-wireframe/` | Creates conversion-focused advertising landing page wireframes. | `.claude/docs/naming-convention.md` |
| `.claude/skills/arch-randomize-pbn-anatomy/` | Generates deterministic satellite-network sitemaps with page-kind mixes, slug pools, and IA parent-child rules. | `---` |
| `.claude/skills/cast-broadcast-framework-update/` | Posts framework update summaries to Discord. | `.claude/docs/naming-convention.md` |
| `.claude/skills/cast-pbn-status-report/` | Read-only HTML status report renderer for satellite networks. Consumes ledger, per-site phase artifacts, and operator-tooling DS tokens; emits a self-contained no-JS HTML at `seo/satellite-network/<network_id>/STATUS.html`. 12 partitioned subroutines, fixture-driven acceptance harness with parse5-based post-render verification, content-hash-short-circuited atomic write with Windows EBUSY retry. Surfaced as the `test:cast-pbn-status-report` framework script. | `.claude/skills/test-audit-pbn-network/`; `.claude/workflow/skill-shape-contract.md` |
| `.claude/skills/design-create-components/` | Extracts reusable design component libraries from chosen mockups. | `.claude/skills/design-create-components/kit/fixtures/ecommerce-coverage/`; `.claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts` |
| `.claude/skills/design-create-compositions/` | Maps written content to design components for each page. | `---` |
| `.claude/skills/design-bootstrap-image-slots/` | Bootstraps deterministic SVG image slots, manifests, helper prompts, and per-page image folders for satellite-network sites. | `.claude/shared/logo-templates/`; `.claude/shared/background-patterns/` |
| `.claude/skills/design-create-design-system/` | Defines brand design tokens, color systems, and typography foundations. Carries a narrow operator-tooling exception: when `discovery_answers.typography_class == "system-fonts-operator-tooling"`, emits system-font typography and `google_fonts_url: null` while preserving Google Fonts enforcement for all other modes. | `.claude/docs/naming-convention.md`; `.claude/skills/admin-bootstrap-operator-ds/` |
| `.claude/skills/design-create-mockup/` | Creates responsive homepage mockup variants and interactive prototypes. | `.claude/docs/input-manifests.md`; `.claude/docs/naming-convention.md` |
| `.claude/skills/design-pick-from-pool/` | Picks deterministic design systems and page layout plans from curated satellite-network pools. | `.claude/shared/section-catalogs/` |
| `.claude/skills/dev-anonymize-dom/` | Per-site DOM anonymizer running after `dev-build-astro`. Five-pass deterministic pipeline (generator-strip → CSS class hash → asset directory rename → inner content-hash re-salt → optional DOM permutation) plus verifier; emits `anonymizer-summary.json`/`anonymizer-report.json` on success or `anonymizer-failure.json` plus `dist.failed.<ISO>/` quarantine on failure. Two-hash idempotency gate halts with `DIST_DRIFT_DETECTED` or `MANIFEST_CORRUPTED`; cross-site filename collisions halt via the atomic ledger primitive. Publishes the seven-field network-config coordination contract at `data/network-config-coordination.json` for Leaf 1 to consume. | `.claude/docs/naming-convention.md`; `.claude/workflow/skill-shape-contract.md` |
| `.claude/skills/dev-build-astro/` | Builds production Astro websites from mockups, content, and component plans. | `.claude/docs/naming-convention.md` |
| `.claude/skills/dev-cf-domain-purchase/` | Heavyweight Cloudflare domain purchaser for satellite-network sites. Generate-check-prefilter-approve-register-poll-resolve-verify pipeline across 14 partitioned subroutines (5 phases, 3 prep, 3 connectors, 3 validation). v1 path-1 topology registers each domain directly on its assigned hosting account from `infra.cf_hosting_pool[]` with no central purchasing account; cost is disclosed at kickoff and the hard Y/N billable boundary fires immediately before the live registration POST during the named operator-approved smoke-test gate. Read-only `phases/account-status-report` produces a per-account ledger/registrar/homepage label inference with a 24h cache. Persists empirical-verification decisions as a discriminated-union artifact at `data/empirical-verification-decisions.json`; uncertain endpoints route to operator confirmation. Operator-readiness and Browser Core dashboard automation plans add beginner-oriented setup oversight through the framework `connectors/browser-automation` path. Halts atomically through a centralized halt-with-rename + lockfile-release primitive that quarantines failed sites to `08-domain.failed.<ISO>/`. | `.claude/docs/naming-convention.md`; `.claude/workflow/skill-shape-contract.md` |
| `.claude/skills/dev-cf-pages-deploy/` | Deploys satellite-network `dist/` artifacts and pitch presentation artifacts to Cloudflare Pages through explicit `deploy_mode: satellite | pitch` handoffs. Satellite mode writes deploy evidence, verifies custom-domain liveness, and advances ledgers to `live`; pitch mode runs through `scripts/run-per-pitch.ts` and consumes pitch handoffs without satellite ledger transitions. | `.claude/workspaces/seo/satellite-network/schemas/`; `.claude/workflow/skill-shape-contract.md` |
| `.claude/skills/dev-create-pitch/` | Creates client pitch presentation artifacts: mode setup, source discovery, narration-cost gate, outline, Hyperframes clip composition/render, Astro assembly, atomic publish, and deploy handoff construction. | `.claude/docs/naming-convention.md`; `.claude/workflow/skill-shape-contract.md`; `.claude/docs/browser-default.md` |
| `.claude/skills/meta-create-blueprint/` | Generates multi-phase workflow blueprints and skill sufficiency analysis. | `.claude/docs/naming-convention.md` |
| `.claude/skills/meta-create-skill/` | Builds new skills with folder structure, process steps, contracts, and quality criteria. | `.claude/docs/creating-components.md`; `.claude/docs/naming-convention.md` |
| `.claude/skills/meta-update-skill-subroutines/` | Adds or updates partitioned skill subroutines and SKILL.md dispatch tables. | `---` |
| `.claude/skills/test-audit-backlink-portfolio/` | Backlink portfolio audit skill. Setup scope runs the preflight pipeline (input-source-select, target-resolution, ahrefs-credentials-doctor or csv-ingest-doctor, justification-gate) via the `phases/whole-skill-setup` orchestrator and the shared `libraries/url-normalisation.md` rules; the setup threshold formula is `target_pull_cost + (15 × 3 × per_endpoint_cost)` so API-mode quota covers the competitor pass. Pull scope runs the source-agnostic ingest pipeline via the `phases/whole-skill-pull` orchestrator: API mode dispatches target pulls (`data/ahrefs-anchors-pull`, `data/ahrefs-referring-domains-pull`, `data/ahrefs-backlinks-pull`) → `data/csv-normalise` → target classify/cluster ([06]) → `analysis/competitor-discovery` → `data/ahrefs-competitor-pull` → competitor `data/csv-normalise`; CSV mode dispatches `data/csv-normalise` only with optional `raw/competitors/<slug>/` folders. Both modes converge on the always-present in-memory envelope `BacklinkPullResult = {target: BacklinkPull, competitors: Record<string, BacklinkPull>}` with a canonical fixture set under `kit/fixtures/canonical-pull/` and a skill-local verifier at `scripts/verify-canonical-pull-fixture.py`. The three endpoint pulls accept an optional bundled `CompetitorInvocationContext` so target and competitor runs share one contract; competitor line items are recorded as `<endpoint_id>@competitor:<slug>` in `manifest.pulls[]`. Analysis scope registers the leaf contracts `analysis/anchor-classification` (five-bucket taxonomy with typed `other_spam_kind` discriminator), `analysis/anchor-cluster-keywords` (manifest-first cluster taxonomy with three-state precedence), `analysis/competitor-benchmark` (target vs competitor `BucketDistribution`, `ClusterCoverage`, deterministic `BenchmarkObservation[]` persisted to `analysis/competitor-benchmark.json`), the four patent-bound detector contracts `analysis/patent-branded-share`, `analysis/patent-context-fingerprint`, `analysis/patent-source-topicality`, and `analysis/patent-surge-detection` (each emits in-memory `PatentFinding[]` per the shared `libraries/patent-finding-contract.md` schema with deterministic `finding_id`, `evidence_fingerprint`, and emit-order rules; context-fingerprint locks the per-pull rare-token corpus cutoff `min(0.12, 30 / count(retained_rows))`; branded-share severity is fixed at `info`; surge-detection requires the temporal metrics object `{window_start, window_end, daily_counts, input_row_count, first_seen_row_count}` on every finding and emits a deterministic clean-baseline trace finding under the per-window `finding_id` exception `sha1("patent-surge-detection|trace|" + window_start + "|" + window_end)` when the surge emit condition is not met, so [10]'s diff sees a stable same-slot row), the coverage observer `analysis/service-page-coverage` (emits one `CoverageFinding` per exact-match cluster with `coverage_status` ∈ `zero | one | covered | unavailable`, sourced from the technical-seo-audit shared pack first then sitemap fallback, never crawls beyond `sitemap.xml` and `robots.txt`), and `analysis/diff-vs-prior-run` (produces a deterministic `RunDiff` per `libraries/run-diff-contract.md` against the prior canonical pack at `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`, emits a baseline sentinel on first run, reads `site_slug` verbatim from `prep/target-resolution`, hard-fails on incomplete prior packs and on `findings.json` schema-version mismatches, and ships canonical fixtures under `kit/fixtures/diff-vs-prior-run/` plus a skill-local verifier at `scripts/verify-diff-fixture.py`; resolution rule documented in `docs/diff-resolution.md`), `analysis/ahrefs-spam-signals` (grades target plus each competitor `BacklinkPull` against documented Ahrefs API fields `is_spam`, `domain_rating_source`, `url_rating_source`, `traffic`, `link_type`, `rel_attributes`, `is_redirect`; emits `LinkGradeFinding[]` and `LinkGradeSummary[]` resolved through `kit/ahrefs-signal-reference/INDEX.md` citation chains and persists them to `analysis/link-grades.json`; first-match-wins ordered rules with `ungraded` reserved for missing required Ahrefs fields; never reads `spam_score_raw` and never invents a 0-100 vendor metric, with the anti-folklore guard pinned in `kit/ahrefs-signal-reference/ahrefs-no-spam-score-note.md`), `analysis/toxicity-tiering` (target-only producer of `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, and `manifest.toxicity_summary`; classifies in-window backlinks first-match-wins through `kit/toxicity-rules/INDEX.md` resolver keys `toxicity-tier-{0,1,2,3}` with citations resolved against `kit/patent-reference/INDEX.md` `binds_to_subroutines` for `us-8577893`, `us-8407231`, `us-7603345`, `us-10235423`; consumes `kit/spam-signals/` for vendor tokens, telegram patterns, and generic anchors with conditional rule gating on `competitor_domain_tokens`, `body_scrape_sentinels`, and `cluster_taxonomy`; ships canonical fixtures under `kit/fixtures/canonical-pull/` plus a focused verifier at `scripts/verify-toxicity-and-spam-signals-kits.py`), and `analysis/disavow-tail-build` (consumes [16] toxic-links rows as PRIMARY plus [15] critical `LinkGradeFinding[]` and [08] `PatentFinding[]` source-topicality results as augmenters, sponsored/UGC findings dropped, topicality-corroborated only when paired with tier or SS evidence; reads `kit/disavow-rules/rules-adopted.{md,yaml}` for the five canonical rules; emits three GSC-compatible files under `seo/<site-slug>/backlink-pulls/<timestamp>/`: `disavow.txt` (per-domain), `disavow-tld-aggressive.txt` (TLD-collapsed when ≥5 toxic roots and ≥95% toxic share), `disavow-cumulative.txt` (lowercase-host-normalised dedupe of prior canonical disavow with this run); writes `manifest.disavow_summary` with per-source counts; surfaces a justification caveat banner on all three headers when `manifest.disavow_justification.status != "justified"`; ships fixtures under `kit/fixtures/disavow-tail-build/` plus a skill-local verifier at `scripts/verify-disavow-tail-build-fixtures.py`; [14] promotion explicitly excludes all three disavow files); the validation category registers `validation/temporal-distribution-sanity` as a postcondition validator that hard-fails the analysis phase with structured `HALT: SANITY_FAIL: temporal-distribution-sanity: <reason>` messages when the surge detector was skipped or miswired, plus the two report-gate validators `validation/source-citation-check` (binds `libraries/citation-resolver-contract.md` over the six kit namespaces in resolver order `patent-reference`, `data-studies`, `ahrefs-signal-reference`, `toxicity-rules`, `spam-signals`, `disavow-rules`; hard-rejects folklore percentages, unsupported target benchmarks, uncited closed-class claims, invented null-source vendor SS values, and renderer placeholder leakage) and `validation/anti-ai-smell` (pass-1 reads `kit/humanizer-contract/INDEX.md` rules where `binds_to_pass == 1` verbatim against calibrated density thresholds in `kit/humanizer-contract/rules/<rule>.md`; pass-2 self-prompt verdict blocks on tells with severity in `{medium, high}`, currently shipped in HALT mode `VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output` until tool-use schema enforcement is available); both validators run on `report-team.md` and `report-client.md` independently, are blocking by default with no opt-out flag, share the artifact-driven fixture corpus at `kit/fixtures/validation/` (14 source-citation cases, 13 anti-AI-smell cases, 13 cross-cutting cases, plus a `pass-2-stability.json` HALT-mode proof), and verify through the corpus-level `scripts/verify-validation-fixtures.py` that asserts per-fixture `INDEX.md`, root corpus `INDEX.md`, and per-fixture `expected.json` verdicts agree. Report scope registers `report/render-team-report` (analyst-voice markdown with full tables, [15] vendor-signals and [16] 4-tier toxicity sections kept separate, regex-grade detail) and `report/render-client-report` (canonical-section client report with qualitative findings only, deterministic five-findings selection rule, no percentage prescriptions); both consume [10]'s `RunDiff` for the Diff vs Prior Run section with an explicit baseline notice on first run, resolve inline citations at render time through `libraries/citation-resolver-contract.md` against five kits (patent-reference, data-studies, ahrefs-signal-reference, toxicity-rules, spam-signals) with kit-grouped Sources dedup, surface the `libraries/caveat-banner-contract.md` banner on both reports when `manifest.disavow_justification.status != "justified"`, and ship eight per-renderer fixtures plus the analyst-stance reference doc `kit/disavow-rules/disavow-justification-stance.md`. Plus the shared `libraries/free-text-stripping.md` rules and the `## Competitor Slug Derivation` section in `libraries/url-normalisation.md` (PSL-free two-segment registrable-domain heuristic with per-competitor override) and the new `kit/disavow-rules/` reference pack (`sources-considered.md`, `rules-adopted.md`, `rules-adopted.yaml`, `rules-rejected.md`, `disavow-justification-stance.md` registered through `kit/INDEX.md` as `disavow_rule`). Analysis scope now dispatches through `phases/whole-skill-analysis` (target-only vs target+competitors per leaf, classify/cluster reused from pull), and review scope dispatches through `phases/whole-skill-review` after the manual `backlink-review` checkpoint; the consolidator `analysis/findings-consolidate` writes `<run_root>/findings.json` with numeric `schema_version: 1` and `run_id` between `analysis/diff-vs-prior-run` and `analysis/disavow-tail-build`. The post-review `backlink-promote` phase invokes `finalize/promote-deliverable`, an eight-step transactional contract (slug provenance from manifest, source completeness, stage, stage verify, snapshot+per-artifact `fs.renameSync` flip, post-flip verify, exclusion grep, scoped unknown-top-level hard-fail) that promotes exactly nine artifacts (`report-team.md`, `report-client.md`, `findings.json`, `classification.csv`, `cluster.csv`, `competitor-benchmark.csv`, `diff.json`, `link-grades.json`, `toxic-links-summary.json`) to `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` and explicitly excludes the three disavow files, `raw/toxic-links.csv`, both pass-2 notes, `manifest.json`, and the entire `raw/**/*` tree; `scripts/smoke-promotion.ts` drives four passes (clean, poison, unjustified, cumulative) against `kit/fixtures/canonical-pull/` and asserts diff-readiness on the promoted pack. | `---` |
| `.claude/skills/test-audit-deliverable/` | Validates deliverables against specifications, rule packs, and quality criteria. | `.claude/docs/naming-convention.md` |
| `.claude/skills/test-audit-pbn-network/` | Byte-deterministic PBN network audit and deploy gate. Per-site mode runs 10 quality-gate checks (link payload, dilutor liveness, LLM-tic detection, semantic-similarity emit, DOM-uniqueness emit, generator-metadata, image-slots-and-EXIF, Lighthouse with page-kind-first sampling, schema validity, sitemap-and-robots) and emits `deploy-readiness.json` plus a per-site comparison payload. Network-comparison mode runs 4 cross-site checks (paragraph-embedding pairwise, DOM-structural pairwise, URL-slug Jaccard, design-system uniqueness) and emits `network-deploy-readiness.json`. Strict halt-on-failure with no operator bypass flags; per-provider embedding fixture bootstrap (`scripts/bootstrap-embedding-fixture.ts`); ledger encoding via `phase_log_item`; failed-output rename to `08-audit.failed.event-<N>/`. Acceptance harness at `test/run-fixtures.ts` covers every halt code; surfaced as the `test:audit-pbn-network` framework script. Owns 14 flat root-level threshold fields in `pbn-network-config.schema.json` (`_schema_version: 0.3.0`). | `.claude/docs/naming-convention.md`; `.claude/skills/arch-randomize-pbn-anatomy/` |
| `.claude/skills/test-audit-technical-seo/` | Plans and validates technical SEO outputs and crawl workflows. | `---` |
| `.claude/skills/test-review-code/` | Performs systematic code review and severity-classified findings. | `.claude/docs/creating-components.md`; `.claude/docs/naming-convention.md` |
| `.claude/skills/test-verify/` | Verifies phase outputs against upstream artifacts after transformations. | `.claude/docs/concepts.md`; `.claude/docs/phase-lifecycle.md`; `.claude/docs/system-diagrams.md`; `.claude/docs/validation.md` |
| `.claude/skills/write-content/` | Writes website copy for local, national, and ecommerce scopes. | `---` |
| `.claude/skills/write-draft-landing-copy/` | Writes conversion-focused landing page copy from VOC and copywriting methodology. | `.claude/docs/naming-convention.md` |
| `.claude/skills/write-draft-pitch-copy/` | Drafts client pitch presentation section copy and TTS-friendly narration scripts from approved pitch outline, source evidence, and the shared Copyhackers methodology library. | `.claude/docs/naming-convention.md`; `.claude/workflow/skill-shape-contract.md` |
| `.claude/skills/write-network-link-plan/` | Plans per-site satellite-network authority dilutors and client-link placement artifacts for Production or Direct Mode. | `.claude/workflow/protocols/editorial-justification.md` |
| `.claude/skills/write-pbn-content/` | Per-site PBN content weaver: deterministic, replay-testable pipeline that consumes persona, sitemap, link-plan, dilutors, and design-system layout to emit per-page Markdown, weave manifest, refusals, and refusals-explained artifacts. Honors `body_link_target_unsatisfied_policy` (sentinel-or-refuse), per-axis drift halts, and `dry-run-feasibility` mode for orchestrator preflight. | `.claude/workflow/protocols/editorial-justification.md`; `.claude/workflow/skill-shape-contract.md` |
| `.claude/skills/write-pbn-drip-cadence/` | Per-site quarterly drip-ideation engine for satellite networks. Reads network config, ledger, persona, page inventory, drip history, and approved authority/dilutor/banned pools; emits one `sites/<site_id>/09-maintenance/drip-suggestions.json` per eligible site plus one network `drip-cadence.log.jsonl` audit entry. Five suggestion classes (`new_articles`, `refresh_without_rewrite`, `internal_links`, `outbound_authority_links`, `dilutor_refreshes`) with hard per-quarter caps and Pattern C (fixture-replay default + opt-in live-LLM) test seam. Read-only against foundation state — only the operator wrapper at `scripts/run-drip-cadence.ts` mutates `drip_state` and `drip_last_run_ts` and only with `--apply`. Validation enforces no-satellite-sibling-targeting, no-self-target, no-self-replacement, banned-domain exclusion, persona provenance, cap conformance, and approved-pool evidence-field presence. Stale page inventory hard-fails preflight unless `--accept-stale-inventory` is passed. | `.claude/workspaces/seo/satellite-network/schemas/`; `.claude/skills/cast-pbn-status-report/` |
| `.claude/skills/_template/` | Template folder for new skill structure and subroutine examples. | `.claude/docs/creating-components.md` |

## Principles

Read this section when an issue changes category-level standards, quality gates, or the rules skills should follow.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/skills/_principles/principles-arch.md` | Architecture standards for structure and planning skills. | `---` |
| `.claude/skills/_principles/principles-cast.md` | Broadcast and external communication standards. | `---` |
| `.claude/skills/_principles/principles-design.md` | Design quality standards for visual and component work. | `---` |
| `.claude/skills/_principles/principles-dev.md` | Development standards for build and implementation work. | `---` |
| `.claude/skills/_principles/principles-improve.md` | Improvement and refinement standards. | `---` |
| `.claude/skills/_principles/principles-meta.md` | Meta-skill creation and maintenance standards. | `---` |
| `.claude/skills/_principles/principles-test.md` | Testing, audit, and verification standards. | `---` |
| `.claude/skills/_principles/principles-write.md` | Writing and content quality standards. | `---` |

## Shared

Read this section when an issue changes reused contracts, shared helper patterns, common subroutines, or cross-skill libraries.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/skills/_shared/business-data-discovery.md` | Shared guidance for discovering business data needed by multiple skills. | `---` |
| `.claude/skills/_shared/common-boilerplate.md` | Common reusable boilerplate for skill outputs. | `---` |
| `.claude/skills/_shared/craftsmanship.md` | Shared workmanship and quality guidance. | `---` |
| `.claude/skills/_shared/constants/` | Shared JSON constants such as section markers and metadata boundaries. | `---` |
| `.claude/skills/_shared/libraries/` | Shared reference libraries used by multiple skills. | `.claude/docs/creating-components.md`; `.claude/docs/troubleshooting.md` |
| `.claude/skills/_shared/libraries/copywriting/joanna-wiebe-methodology.md` | Shared Copyhackers conversion copywriting methodology consumed by landing-page copy and pitch-copy skills. | `.claude/docs/creating-components.md`; `.claude/docs/naming-convention.md` |
| `.claude/skills/_shared/libraries/humanizer-contract/` | Shared anti-AI-smell humanizer contract promoted for reuse by audit and copy workflows. | `.claude/docs/creating-components.md`; `.claude/skills/_principles/principles-write.md` |
| `.claude/skills/_shared/patterns/` | Shared TypeScript and markdown implementation patterns. | `---` |
| `.claude/skills/_shared/schemas/` | Shared markdown schemas for skill inputs and manifests. | `.claude/docs/creating-components.md` |
| `.claude/skills/_shared/subroutines/` | Reusable subroutines for validation, prep, connectors, loading, mapping, logging, and invoke (pack dispatch). | `.claude/docs/creating-components.md`; `.claude/docs/framework-overview.md`; `.claude/docs/troubleshooting.md` |
| `.claude/skills/_shared/constants/plugin-class-catalogue.json` | Plugin-class catalogue. Cross-skill contract consumed by `dev-build-astro` (install + registration; Check 15 hardening) and `test-verify` (CSS output coverage). | `.claude/skills/dev-build-astro/`; `.claude/skills/test-verify/` |
| `.claude/skills/test-audit-pbn-network/data/jaccard-threshold.json` | URL-slug Jaccard compatibility mirror; runtime threshold source is `pbn-network-config.json`. | `.claude/skills/arch-randomize-pbn-anatomy/` |
| `.claude/shared/background-patterns/` | Shared deterministic SVG background-pattern generators for image-slot bootstrapping. | `.claude/skills/design-bootstrap-image-slots/` |
| `.claude/shared/logo-templates/` | Shared deterministic SVG logo templates and composition primitives for image-slot bootstrapping. | `.claude/skills/design-bootstrap-image-slots/` |
| `.claude/shared/section-catalogs/` | Shared industry section catalogs used by design-pool selection and layout planning. | `.claude/skills/design-pick-from-pool/` |
| `.claude/workspaces/seo/satellite-network/lib/origin.ts` | Neutral shared origin-normalization helper (`scheme + host + port` extraction from `client.primary_site`) consumed by Leaf 3 templates, content-weaver `injectClientLink`, and audit `CLIENT_ORIGIN_VIOLATION` checks. | `.claude/skills/test-audit-pbn-network/`; `.claude/skills/write-pbn-content/` |
| `.claude/browser-core/` | Dev home for the shared `browser-core` global skill: CDP-first browser control, internal managed-CDP render path, one unified adapter shared by Claude Code and Codex. | `.claude/docs/architecture.md`; `.claude/docs/getting-started.md` |
| `.claude/browser-packs/` | Authored browser packs invokable by id on top of `browser-core`. Each pack ships a `pack.yaml` manifest plus a `pack.md` doc with purpose, inputs, outputs, non-goals, and the append-only `## Signoffs` section. | `.claude/docs/browser-packs.md`; `.claude/docs/browser-pack-authoring.md`; `.claude/docs/browser-pack-review.md` |

## Documentation

Read this section when an issue changes framework concepts, operator guidance, or docs that should stay aligned with file behavior.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/README.md` | Documentation index for the framework docs set. | `---` |
| `.claude/docs/2026-04-opus-47-hardening-audit.md` | Stage 1 pre-flight audit from the Opus 4.7 contract-alignment hardening pass: hook rule order, Subroutine Execution Contract target set, subroutine resolver behavior, `_shared/common-boilerplate.md` inclusion, and related findings. | `.claude/docs/validation.md` |
| `.claude/docs/analytics-tracking.md` | Analytics, GTM, GA4, and tracking automation guidance. | `---` |
| `.claude/docs/architecture.md` | Folder structure, ownership boundaries, and system layout. | `---` |
| `.claude/docs/batched-delivery.md` | Fallback pattern for oversized single deliverables. | `---` |
| `.claude/docs/browser-default.md` | Default framework browser policy: connector-first routing, carve-outs, documented exceptions, and verifier scope. | `.claude/docs/architecture.md`; `.claude/docs/browser-packs.md`; `.claude/docs/framework-overview.md` |
| `.claude/docs/browser-packs.md` | Browser pack layer — how blueprints invoke reusable browser workflows by id on top of the `browser-core` global skill. Includes the four-stage promotion ladder and `status:` lifecycle. | `.claude/docs/architecture.md`; `.claude/docs/browser-pack-authoring.md`; `.claude/docs/browser-pack-review.md` |
| `.claude/docs/browser-pack-authoring.md` | Author-facing guide for writing a pack manifest, including the `{ input: "<name>" }` binding form, the reserved `{ secret_env }` credential binding, the `## Approval Boundary` convention, and the reserved request-interception contract surface. | `.claude/docs/browser-packs.md`; `.claude/docs/browser-pack-review.md`; `.claude/docs/browser-pack-interception.md` |
| `.claude/docs/browser-pack-candidates.md` | Forward-planning inventory split into proving workflows and internal subroutine promotions, each with its own verification bar. | `.claude/docs/browser-packs.md` |
| `.claude/docs/browser-pack-interception.md` | Approved request-interception trust surface: manifest `network_mutation` opt-in, bounded scope grammar, reserved canonical-op names (`block_request`, `intercept_request`), empty interception-op allowlist, intercepted-request redaction helper, candidate-only promotion guard, and the `eval` residual gap. | `.claude/docs/browser-pack-authoring.md`; `.claude/docs/browser-pack-review.md` |
| `.claude/docs/browser-pack-review.md` | Reviewer guide for promoting a candidate pack to `verified` and for deprecation, including evidence categories, signoff convention, reviewer checklist lenses, and the non-autonomous-promotion rule for interception-capable packs. | `.claude/docs/browser-packs.md`; `.claude/docs/browser-pack-authoring.md`; `.claude/docs/browser-pack-interception.md` |
| `.claude/docs/browser-project-overlays.md` | Workspace-local browser automation overlays — project recipes, overrides, and dry-run residency under `.spec/workspaces/<ws>/browser-automation/`. | `.claude/docs/browser-packs.md`; `.claude/browser-packs/README.md` |
| `.claude/docs/secret-env-operator-setup.md` | Operator-facing guide for getting `{ secret_env }` values into the process environment across local, CI, and hosted environments without a framework-owned secret store. Pairs env-transport patterns with log-hygiene expectations and the canonical-op follow-on handoff. | `.claude/docs/browser-pack-authoring.md`; `.claude/skills/_shared/subroutines/invoke/browser-pack.md` |
| `.claude/docs/commands.md` | Operator command reference for admin workflows. | `.claude/docs/getting-started.md`; `.claude/docs/troubleshooting.md` |
| `.claude/docs/concepts.md` | Core framework terms and mental models. | `---` |
| `.claude/docs/creating-components.md` | Guidance for adding or extending framework components. | `---` |
| `.claude/docs/framework-overview.md` | End-to-end overview of how the framework works. | `---` |
| `.claude/docs/getting-started.md` | Setup and first-run guide for framework users. | `.claude/docs/commands.md`; `.claude/docs/troubleshooting.md` |
| `.claude/docs/input-manifests.md` | Declarative input contracts for skills. | `---` |
| `.claude/docs/naming-convention.md` | Naming rules for skills and related framework surfaces. | `---` |
| `.claude/docs/phase-lifecycle.md` | Runtime phase shapes and phase transitions. | `---` |
| `.claude/docs/reference-index.md` | Lookup map from framework files to purposes and related docs. | `---` |
| `.claude/docs/semantic-routing.md` | How skills are discovered, selected, and routed. | `.claude/docs/troubleshooting.md` |
| `.claude/docs/system-diagrams.md` | Visual map of major framework flows and components. | `---` |
| `.claude/docs/troubleshooting.md` | Common issues, checks, and recovery guidance. | `---` |
| `.claude/docs/validation.md` | Hook and enforcement layers that guard quality. | `.claude/docs/architecture.md` |

## Workflow

Read this section when an issue changes orchestration, lifecycle state, routing, templates, or workflow support scripts.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/workflow/orchestrator.md` | Main orchestrator contract and execution model. | `.claude/docs/architecture.md`; `.claude/docs/framework-overview.md`; `.claude/docs/semantic-routing.md` |
| `.claude/workflow/patterns.md` | Shared workflow patterns. | `---` |
| `.claude/workflow/phase-decomposition-rules.md` | Rules for decomposing work into phases. | `---` |
| `.claude/workflow/protocols/editorial-justification.md` | Coordinates body-position link refusal, re-invocation, exhaustion, and audit policy handoff across satellite-network skills. | `.claude/skills/write-network-link-plan/` |
| `.claude/workflow/skill-shape-contract.md` | Durable contract for `SKILL.md`, subroutines, blueprint `subroutines:`, and `handoff.subroutines` semantics. | `.claude/workflow/orchestrator.md`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/workflow/orchestrator/invoke-contract.md` |
| `.claude/workflow/skill-dependencies.yaml` | Skill dependency graph for routing and ordering. | `---` |
| `.claude/workflow/spec.md` | Workflow specification contract. | `---` |
| `.claude/workflow/state-machine.json` | Lifecycle state machine definitions. | `.claude/docs/troubleshooting.md` |
| `.claude/workflow/orchestrator/` | Detailed orchestrator modules for startup, routing, delegation, handoff, batching, and verification. | `.claude/docs/architecture.md`; `.claude/docs/batched-delivery.md`; `.claude/docs/troubleshooting.md` |
| `.claude/workflow/templates/` | Runtime templates for handoff, state, logs, and batch manifests. | `.claude/docs/creating-components.md` |
| `.claude/workflow/templates/workspace-state-template.md` | Workspace runtime state seed template copied by `ensure-spec-exists.ts` when an active workspace lacks `orchestrator/state.md`; kept outside `.spec-template/` so root `.spec/` bootstraps do not leak workspace runtime files. | `.claude/docs/architecture.md`; `.claude/workflow/orchestrator/state-and-modes.md` |
| `.claude/workflow/scripts/` | Workflow verification and generation scripts. | `---` |
| `.claude/workflow/guides/` | Migration and workflow maintenance guides. | `---` |
| `.claude/workspaces/pitch/` | Pitch workspace package with the `client-pitch-presentation` blueprint, default config, and pitch schemas. | `.claude/docs/framework-overview.md`; `.claude/workflow/skill-shape-contract.md` |

## Guides

Read this section when an issue concerns creating or extending framework components for humans or agents.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/guides/creating-agents.md` | Guide for creating framework agents. | `---` |
| `.claude/guides/creating-skills.md` | Guide for creating framework skills. | `---` |

## Schemas

Read this section when an issue changes YAML/JSON contracts, validation expectations, or frontmatter shape.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/schemas/agent.schema.yaml` | Agent definition schema. | `---` |
| `.claude/schemas/batch.schema.yaml` | Batch manifest schema. | `---` |
| `.claude/schemas/blueprint.schema.yaml` | Blueprint definition schema. Phase item field `browser_packs:` is additive. | `.claude/docs/browser-packs.md` |
| `.claude/schemas/browser-pack.schema.yaml` | Browser pack manifest schema. Optional `status:` lifecycle field. Flat ops over the current canonical set (25 ops) of `browser-core` operations (includes `set_geolocation` plus the keyboard / scroll / select / wait / upload / back / reload tranche, and the override tranche `set_viewport` / `set_user_agent` / `emulate_device` backed by a surface-keyed cleanup registry). Documents the `{ input: "<name>" }` binding form for `with:` values. Additive request-interception fields `network_mutation`, `mutation_modes`, bounded `scope`, and reserved canonical-op names `block_request` / `intercept_request` gated by an empty allowlist. | `.claude/docs/browser-pack-authoring.md`; `.claude/docs/browser-pack-interception.md` |
| `.claude/schemas/browser-recipe.schema.yaml` | Workspace project recipe manifest schema — pack-schema subset with optional `forked_from`, forbids `id`/`version`. | `.claude/docs/browser-project-overlays.md` |
| `.claude/schemas/browser-override.schema.yaml` | Workspace pack override manifest schema — `pack_id` + optional `inputs` only; forbids ops and DSL keys. | `.claude/docs/browser-project-overlays.md` |
| `.claude/schemas/browser-run-manifest.schema.yaml` | Dry-run browser manifest schema — captures workspace, phase, ops, and timestamps for runs. | `.claude/docs/browser-project-overlays.md` |
| `.claude/schemas/config.schema.yaml` | Framework configuration schema. | `---` |
| `.claude/schemas/skill.schema.yaml` | Skill definition schema. | `---` |
| `.claude/schemas/state-root.schema.yaml` | Root activation sentinel schema for `/.spec/orchestrator/state.md`; does not define `mode:`. | `.claude/workflow/orchestrator/state-and-modes.md` |
| `.claude/schemas/state-workspace.schema.yaml` | Workspace runtime state schema for `/.spec/workspaces/<name>/orchestrator/state.md`; keeps derived workspace `mode:` for hook runtime checks. | `.claude/workflow/orchestrator/state-and-modes.md` |

## Agents

Read this section when an issue changes agent definitions, agent templates, or human guidance for agent creation.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/agents/README.md` | Agent directory guidance. | `---` |
| `.claude/agents/_template/agent.md` | Template for new agent definitions. | `---` |

## Hooks

Read this section when an issue changes pre-tool or post-tool enforcement, validation rules, hook infrastructure, or the enforcement engine.

| Path | Purpose | Related Docs |
|---|---|---|
| `.claude/hooks/index.ts` | Hook entrypoint that wires the hook runtime. | `---` |
| `.claude/hooks/infrastructure/` | Shared hook infrastructure, enforcement engine, state, logging, paths, and Git helpers. | `.claude/docs/validation.md` |
| `.claude/hooks/pretool/` | Pre-tool hook rules that inspect requests before tool execution. | `.claude/docs/validation.md` |
| `.claude/hooks/posttool/` | Post-tool hook rules that inspect results after tool execution. | `.claude/docs/validation.md` |
| `.claude/hooks/userprompt/` | User-prompt hook controls and prompt-time handling. | `---` |
| `.claude/hooks/validation/` | Validation rules for state transitions, specs, skill invocation, handoffs, and quality contracts. | `.claude/docs/validation.md` |
| `.claude/hooks/validation/validate-mode-source.ts` | Validates the `mode` source-of-truth contract: config is authoritative, root sentinel must not carry `mode:`, workspace runtime `mode:` must mirror config. | `.claude/docs/validation.md`; `.claude/workflow/orchestrator/state-and-modes.md` |
| `.claude/hooks/scripts/` | Hook maintenance scripts for checksums, wireframe validation, and skill-shape scanning (`scan-skill-shape.ts` gates `framework:verify`). | `.claude/workflow/skill-shape-contract.md` |
| `.claude/hooks/tests/test-normalize-agent-canonicalization.ts` | Regression test that keeps external `Agent` delegations canonicalized onto the framework `Task` enforcement lane. | `.claude/docs/validation.md`; `.claude/workflow/skill-shape-contract.md`; `.claude/workflow/orchestrator/invoke-contract.md` |
| `.claude/hooks/types/` | Shared TypeScript contracts for hook code. | `---` |

## Root Artifacts

Read this section when an issue changes repository-level contracts, package scripts, compiler targets, or top-level operator instructions.

| Path | Purpose | Related Docs |
|---|---|---|
| `README.md` | Repository-level project overview. | `---` |
| `CLAUDE.md` | Claude Code instructions for the framework repo. | `.claude/docs/batched-delivery.md` |
| `package.json` | Project scripts and package metadata. | `---` |
| `integrations/_internal/http-runner/` | HTTP-runner-specific integration helpers for profile resolution and session exchange. | `integrations/docs/http-runner.md` |
| `tsconfig.hooks.json` | TypeScript configuration for hook code. | `---` |
| `tsconfig.skills.json` | TypeScript configuration for skill code and scripts. | `---` |
| `tsconfig.tests.json` | TypeScript configuration for test code. | `---` |

## Integration Docs

Read this section when an issue changes framework-owned integration contracts with external or app-side systems.

| Path | Purpose | Related Docs |
|---|---|---|
| `integrations/docs/README.md` | Overview of framework-owned app integration docs. | `---` |
| `integrations/docs/add-integration.md` | Process for adding a new integration. | `---` |
| `integrations/docs/app-api-contract.md` | App-side API contract for integrations. | `---` |
| `integrations/docs/http-runner.md` | Contract for `kind: http-runner` integrations with agent API modules and runner commands. | `.claude/docs/architecture.md` |
| `integrations/docs/cli-shellout.md` | Contract for `kind: cli-shellout` integrations with pinned local CLI invocation and no runner module. | `.claude/docs/architecture.md` |
| `integrations/hyperframes/` | Hyperframes CLI-shellout integration used by pitch rendering. | `integrations/docs/cli-shellout.md`; `.claude/docs/browser-default.md` |
| `integrations/lens/README.md` | Lens review widget integration guide including CSP requirements. | `---` |
| `integrations/lens/CSP-REMEDIATION.md` | Phased CSP remediation handoff for the external Lens team. | `---` |
