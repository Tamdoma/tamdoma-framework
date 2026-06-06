# Implementation Brief — crawl-extraction-coverage

Seed: `issues/open/crawl-extraction-coverage.md`
Planning brief: `issues/open/crawl-extraction-coverage/planning/plan.md`

> Synthesized at `I-synth` from both implementation consultant positions and their rebuttal round. Awaiting approval to execute (`I-synth → I-ready`). Both consultants converged with no operator-level fork; the two micro-forks below are resolved in `## Execution Decisions`.

## Inherited Intent Snapshot

**Requested change.** Stop the technical-SEO audit from reporting a confident "zero structured data" finding for pages that serve valid JSON-LD, by faithfully capturing structured-data extraction wherever the `Structured Data:All` tab is requested and by representing an un-captured extraction as a `data_not_available` gap rather than a confirmed zero.

**Execution outcome sought.** Two guarantees, both primary: (1) faithful capture — a crawl that requests the structured-data tab actually extracts structured data, so a page carrying valid JSON-LD is reported as having structured data and a verification re-crawl clears the finding; (2) honest gap — when extraction is not captured for any reason, the audit reports a `data_not_available` structured-data gap, never a confident zero. Honesty-only is a bounded fallback, used solely if the Screaming Frog extraction mechanism cannot be verified in-pass.

**Why this implementation matters now.** The defect is a non-clearable false negative that blocks audit sign-off and violates the framework's evidence-based-audit intent. The fix is wholly framework-owned.

**Constraints and exclusions.** Framework-owned only; no consumer-app remediation, no specific site, no consumer file paths. Do not weaken existing structured-data severity/fixability rules. Limit scope to the `seo-spider` crawl configuration and the `test-audit-technical-seo` ingest/triage contract.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Approval of this synthesized brief (`I-synth → I-ready`).

## Implementation Scope

Three host-native surfaces, plus their existing test files:

- **`integrations/seo-spider/shared.ts`** — add the `CrawlManifest` extraction-state field (Fork A), derive its value in `executeCrawlAndFetch`, thread it through `writeManifest` as an explicit option, and land the Fork B extraction-enablement mechanism in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface.
- **`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md`** — gate the `structured-data` handler on the manifest field before the summary handler runs, and add `structured-data` to the absent-export `data_not_available` list.
- **`integrations/tests/`** — `seo-spider-shared.test.ts`, `seo-spider.test.ts`, `seo-spider-subroutines.test.ts` for command construction, pull/resolve manifest propagation, and the documented conditional-gap contract.

`spider-findings-triage.md` is explicitly **not** in scope to edit (preservation surface only).

## Non-Goals

- Weakening, removing, or suppressing existing `structured-data-summary` / `structured-data-detail` severity and fixability rules.
- Any triage rule change — `data_not_available` already triages to `info` / `external` and lands in `Data Gaps`.
- A general profile-trust validator or an "every export tab declares its extraction dependency" registry (Fork C — deferred).
- Broad redesign of the handler registry or the crawl export tiers.
- Any consumer-app behavior, schema work, or site-specific remediation.
- A separate follow-up issue for the capture half: capture stays in this issue; any deferral is gate-driven and staged in place, not spun out.

## Deliverables

1. A non-null `structured_data_extraction: StructuredDataExtractionState` field on `CrawlManifest`, derived in `executeCrawlAndFetch` and written by `writeManifest`, recording whether a verified extraction contract was exercised for this crawl (Fork A).
2. The Fork B extraction-enablement mechanism in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface, so `pull` and the `resolve` re-crawl both inherit it — including auto-injection of the framework-owned profile for full-tier crawls when the operator passes no explicit `--config`, if the mechanism is profile-based.
3. The `spider-findings-ingest.md` change: a present-but-unextracted structured-data export emits `data_not_available` (keyed off the manifest field, before the summary handler), plus `structured-data` added to the absent-export conditional list.
4. Verification across the three existing `integrations/tests/` files plus an extraction-capture acceptance check (real or fixture-equivalent) that JSON-LD appears in `structured_data_all.csv` and clears the finding.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The change is additive to `CrawlManifest`; no existing field or downstream reader is altered beyond the new field.

## Execution Decisions

Both consultants converged on every structural call (manifest as the cross-layer carrier, not an all-empty-CSV heuristic and not tier intent; the change landing in the shared `executeCrawlAndFetch` path; ingest keying off the field before the summary handler plus the absent-list addition; no triage change; Fork B discovery blocking with the named-profile outcome realistic; the same three test files; a two-value non-null union rejecting a third `unknown` state). Three points were resolved during the rebuttal round:

- **Union value tokens → `'enabled' | 'not_captured'`.** Field name is snake_case `structured_data_extraction`, matching `config_profile` / `export_tier` (`integrations/seo-spider/shared.ts:25-39`). The value tokens take Codex's `'enabled' | 'not_captured'` over Claude's `'captured' | 'not-captured'`: it mirrors the planning decision's own vocabulary and stays snake-consistent with the field name. Claude conceded this in rebuttal. There is no host precedent for multi-word value tokens; existing literal unions are single-word (`'core' | 'extended' | 'full'`, `integrations/seo-spider/shared.ts:16`), so a snake-cased two-word value is a deliberate, documented choice.
- **Derivation location → `executeCrawlAndFetch`, `writeManifest` stays a pure writer.** Derive the value in `executeCrawlAndFetch` — the only site that knows tier *and* resolved config *and* the Fork B mechanism — and pass it into `writeManifest` as an explicit required option. Codex's rebuttal explicitly agreed with this placement over its own checklist's "populate in `writeManifest`."
- **Honesty-only is a bounded, gate-driven fallback — never a default, never a separate issue.** This re-closes the exact framing fork the planning phase already settled. Capture stays in the main workstream. Honesty-only ships *only if* the Fork B discovery/provisioning gate cannot be verified in-pass, and is staged in place, not as a follow-up issue. The operational fact that this checkout cannot reach the SF CLI or the VPS makes honesty-only the *probable* in-pass landing — probable because the verification gate fails, not because of a chosen deferral.

**Value-add carried in (both consultants agree): the inert-profile gap.** The default audit path passes no `--config` (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:65`; `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:38`), and `pull.ts` forwards `config` only when present (`integrations/seo-spider/commands/pull.ts:15`). So a provisioned, verified profile is **inert** unless full-tier crawls auto-inject it inside `buildScreamingFrogCommand` when the operator supplies none. Without that auto-injection, every default audit still records `not_captured` even after Fork B "lands." This is an explicit Unit 4 acceptance, kept inside the shared command builder rather than the blueprint.

## Risks

Severity-ordered.

1. **Capture verification is environment-gated; honesty-only is the probable in-pass result (high).** Unit 4's discovery and profile provisioning both require the SF CLI and the VPS, which this checkout cannot reach. Mitigation: order the work so honesty ships as a complete unit first; treat Unit 4 strictly as gated; never present honesty-only as the issue's success end-state, because the user asked for valid JSON-LD to clear on a verification re-crawl (acceptance 1, 4).
2. **Even with a provisioned profile, default audits won't capture unless the full-tier path uses it (high).** The blueprint passes no `--config`. Mitigation: auto-inject the framework profile for full tier when no explicit `--config` is given, inside the shared command builder. Accept that an explicit user `--config recommended` (no extraction) correctly yields `not_captured` — SF takes a single config file, so a user crawl-behavior profile cannot be merged with a framework extraction profile, and the honest gap is the right outcome there.
3. **Old manifests lack the field (medium).** `loadLatestManifest` casts stored JSON straight to `CrawlManifest` (`integrations/seo-spider/shared.ts:726-749`), so a pre-change manifest has the field absent at runtime despite the non-null type. Only the markdown ingest contract consumes the field, and its rule treats absent/unknown as `not_captured`, so this is safe — but the ingest wording must state the absent-equals-`not_captured` rule explicitly so re-ingesting an old crawl never produces a confident zero. The TypeScript model stays non-null for newly written manifests (illegal state unrepresentable for new outputs); legacy absence is handled at the external-data boundary in the ingest contract.
4. **End-to-end capture cannot be unit-tested here (medium).** Proving JSON-LD actually appears in `structured_data_all.csv` needs a live crawl. Mitigation: Unit 3 proves the *ingest* contract deterministically with fixtures (enabled+rows → summary; not_captured+present → gap; absent → gap; enabled+empty → confirmed zero); true end-to-end capture stays VPS-gated and is called out as such, not silently claimed by a green unit suite.
5. **Triage drift temptation (low).** No triage edit is needed — `data_not_available` already maps to `info` / `external` and lands in `Data Gaps` (`spider-findings-triage.md:67,137,191`). Risk is an implementer "tidying" structured-data severity rows. Mitigation: regression assertion that those rows are untouched.

## Ordered Execution Structure

Four ordered units. Units 1–3 are fully in-repo and verifiable from this checkout. Unit 4 is the verification-gated capture half.

### Unit 1 — Manifest signal (Fork A), the keystone — `integrations/seo-spider/shared.ts`

- [ ] Add `export type StructuredDataExtractionState = 'enabled' | 'not_captured'`.
- [ ] Add `structured_data_extraction: StructuredDataExtractionState` to the `CrawlManifest` interface (`:25-39`), alongside `config_profile` / `export_tier`.
- [ ] Add a required `structuredDataExtraction: StructuredDataExtractionState` param to the `writeManifest` options and write it into the manifest object (`:586-617`); keep `writeManifest` a pure writer with no derivation logic.
- [ ] Derive the value in `executeCrawlAndFetch` (`:632-724`) from `exportTier` + the resolved config + (later) the Unit 4 mechanism. Until Unit 4 lands a verified mechanism, the derived value is unconditionally `'not_captured'` — correct and fail-safe.
- [ ] Verify no other `writeManifest` caller exists that the new required param would break (grep the integration).

### Unit 2 — Ingest gap representation (Workstream C) — `spider-findings-ingest.md`

- [ ] Add a Process rule: when the `Structured Data:All` export is present **and** `manifest.structured_data_extraction` is `'not_captured'` (treating absent/unknown as `'not_captured'`), emit one `data_not_available` finding (handler `structured-data`, reason "structured-data extraction not captured") and skip the summary handler for that file (`:78-85,107`).
- [ ] Add `structured-data` to the conditional absent-export `data_not_available` list (`:140`).
- [ ] Document that ingest reads `manifest.structured_data_extraction` next to `manifest.status`, with absent/unknown treated as `'not_captured'` at the external-data boundary (`:74`).
- [ ] Preserve the genuine-data path: `'enabled'` + present rows → `structured-data-summary` exactly as today; `'enabled'` + truly-empty CSV → the legitimate confirmed-zero coverage note stays. The manifest field is the *only* new discriminator.
- [ ] Confirm no allow-list edit is needed — `data_not_available` is already in the allowed category set (`:153`).

### Unit 3 — In-repo verification of Units 1–2

- [ ] `integrations/tests/seo-spider-shared.test.ts`: extend the `writeManifest` test to assert `structured_data_extraction` is present and defaults to `'not_captured'` on the current call shape (`:109-146`).
- [ ] `integrations/tests/seo-spider.test.ts`: assert both `pull` and `resolve` produce a manifest carrying `structured_data_extraction` with the fail-safe default on the ambient-config path.
- [ ] `integrations/tests/seo-spider-subroutines.test.ts`: extend the documented conditional-gap contract for structured data — `enabled`+rows → summary; `not_captured`+present → gap; absent → gap; `enabled`+empty → confirmed zero — using fixture CSVs plus a manifest with each field value.
- [ ] Add/extend fixtures under `integrations/tests/fixtures/seo-spider/` for a populated and an empty `structured_data_all.csv` if not already present.
- [ ] `bun run hooks:typecheck` passes for the `shared.ts` type change.

### Unit 4 — Faithful capture (Fork B), verification-gated — `integrations/seo-spider/shared.ts`

- [ ] Run one explicit discovery step against the installed SF CLI to confirm whether a direct structured-data extraction switch exists. Do not assume one.
- [ ] **Direct-switch path** (if it exists): emit the flag from `buildScreamingFrogCommand` for tiers that request the `Structured Data:All` tab, test the emitted command string, and set the Unit 1 predicate to `'enabled'` when that flag is emitted.
- [ ] **Profile path** (expected): add a typed framework structured-data profile-name config field, inject it via `--config` for full tier when no explicit `--config` is given, and set the Unit 1 predicate to `'enabled'` only when that exact framework profile is the active config. A bare/unknown `--config` name, ambient config, or any unverified profile stays `'not_captured'`.
- [ ] Land whichever mechanism wins in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface (`:109-151,484-518`) so `pull` and `resolve` both inherit it; no wrapper duplication.
- [ ] **Inert-profile acceptance:** confirm that a full-tier default audit (no operator `--config`) actually exercises the framework profile and records `'enabled'` — i.e. the auto-injection works, not just the provisioning.
- [ ] Add a command-construction test for whichever mechanism wins; assert other tiers are unchanged.
- [ ] Faithful-capture acceptance: a crawl of a site genuinely serving JSON-LD shows rows in `structured_data_all.csv` and clears the finding (real or fixture-equivalent).
- [ ] **Gate:** if the discovery step cannot be run from this environment, or the remote profile cannot be provisioned/verified in-pass, stop Unit 4, leave the Unit 1 predicate at unconditional `'not_captured'`, ship Units 1–3 as the honesty deliverable, and record the capture half as explicitly staged in this issue (not a separate follow-up).

## Review Addendum

(empty until review)

## Regression Checklist

- [ ] `core` and `extended` tier command construction unchanged (`integrations/tests/seo-spider-shared.test.ts:186-215`).
- [ ] `structured-data-summary` / `structured-data-detail` severity and fixability rows untouched (`spider-findings-triage.md:67,137,191`).
- [ ] No existing `CrawlManifest` field or downstream reader altered beyond the additive field.
- [ ] `pull` and `resolve` both inherit the crawl-layer change through `executeCrawlAndFetch`.
- [ ] Genuine-extraction `structured-data-summary` path preserved for sites that truly have structured data.
- [ ] No real structured-data finding suppressed.

## Rollout Notes

The capture half (Unit 4) carries the only rollout risk: it depends on the installed Screaming Frog CLI and the remote VPS `.seospiderconfig` state, neither reachable from this checkout. The honesty half (Units 1–3) ships independently and immediately removes the false negative. If the Unit 4 gate fails in-pass, the brief lands honesty-only with capture staged in place; this is the planning-sanctioned bounded fallback and must not be presented as the issue's successful end state.

## Done Means

The `seo-spider` crawl faithfully extracts structured data wherever the `Structured Data:All` tab is requested (or, if the SF mechanism cannot be verified in-pass, the capture half is explicitly staged in-issue while honesty lands); the crawl→analysis handoff carries an honest `structured_data_extraction` manifest signal; the ingest subroutine represents an un-captured structured-data export as a `data_not_available` gap rather than a confirmed zero, before the summary handler runs; both the genuine-present and un-captured cases are verified deterministically; and no existing structured-data finding behavior is weakened.

## Framework Anchors

### Skills

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — the `structured-data` handler (`:107`), the present-but-empty Process path (`:78-85`), the manifest read (`:74`), the absent-export `data_not_available` list (`:140`), and the allowed-category set (`:153`).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `structured-data-summary` and `data_not_available` severity/fixability rows and the `Data Gaps` build step (`:67,137,191`); preservation surface, not edited.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — the default crawl invocation passing no `--config` (`:38`).

### Documentation

- `integrations/seo-spider/docs/spider-config.md` — remote `.seospiderconfig` profile model; `--config` forwards a profile name only; the documented `recommended` profile omits structured-data extraction (`:39-46`).

### Workflow

- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — the blueprint's `seo-spider:pull --url <target>` call with no profile (`:65`).

### Principles

- None re-read this turn. `.claude/skills/_principles/principles-test.md` is the relevant evidence-based-audit standard named by the seed but was not re-read.

### Root Artifacts

- `integrations/seo-spider/shared.ts` — `ExportTier` (`:16`), `CrawlManifest` (`:25-39`), `EXPORT_TIER_FLAGS` (`:109-151`, `Structured Data:All` at `:142`), `buildScreamingFrogCommand` (`:484-518`), `writeManifest` (`:586-617`), `executeCrawlAndFetch` (`:632-724`), `loadLatestManifest` (`:726-749`).
- `integrations/seo-spider/commands/pull.ts` (`:15`), `integrations/seo-spider/commands/resolve.ts` — fresh crawl and verification re-crawl, both inheriting the shared crawl path via `executeCrawlAndFetch`.
- `integrations/tests/seo-spider-shared.test.ts`, `integrations/tests/seo-spider.test.ts`, `integrations/tests/seo-spider-subroutines.test.ts` — host-native verification surfaces.

## Doc/Code Tensions

- **Inert profile vs documented `--config` mechanism (carried into execution).** `spider-config.md` describes `--config` as the profile mechanism, but the default audit path passes no `--config` (`technical-seo-audit.md:65`; `whole-skill-crawl.md:38`; `pull.ts:15`), so a provisioned profile is inert for default crawls unless full-tier auto-injection is added inside `buildScreamingFrogCommand`. Resolved as the Unit 4 inert-profile acceptance.
- **Non-null type vs legacy manifests (resolved at the boundary).** `CrawlManifest`'s new field is non-null for newly written manifests, but `loadLatestManifest` casts stored JSON straight to the type (`shared.ts:726-749`), so a pre-change manifest is absent at runtime. The ingest contract treats absent/unknown as `'not_captured'` at the external-data boundary, keeping the illegal state unrepresentable for new outputs without re-introducing a confident zero on old evidence.
- No doc-vs-code contradiction was found that blocks execution; both tensions are design constraints the brief already accommodates.

## Addendum Log

- Scaffold seeded during the planning-phase seed import. Awaiting planning synthesis and approval before authoring the execution plan.
- Implementation synthesis written from both consultant positions and their rebuttal round. Recorded the four-unit ordered execution (honesty Units 1–3 in-repo and verifiable here; Unit 4 capture verification-gated), resolved the two micro-forks (`structured_data_extraction: 'enabled' | 'not_captured'`; derive in `executeCrawlAndFetch`, `writeManifest` stays a pure writer), carried in the inert-profile / auto-injection acceptance, and held capture in the main workstream with honesty-only as a gate-driven bounded fallback staged in place. No operator-level fork remained. State advanced `I-draft → I-synth`, awaiting approval to execute.
