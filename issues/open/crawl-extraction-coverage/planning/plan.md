# Planning Brief — crawl-extraction-coverage

Seed: `issues/open/crawl-extraction-coverage.md`

## User Intent Snapshot

**Requested change.** Stop the technical-SEO audit from emitting a confident "zero structured data" finding for pages that actually serve valid JSON-LD. The crawl phase requests the `Structured Data:All` export tab without enabling Screaming Frog's structured-data extraction, so the export is uniformly empty, and the analysis phase ingests that empty export as a factual confirmed-absent finding.

**Outcome sought.** Two guarantees. (1) Faithful capture: a crawl that requests the structured-data tab actually extracts structured data, so a page carrying valid JSON-LD is reported as having structured data and a verification re-crawl clears the finding. (2) Honest gap: when structured-data extraction is not captured for any reason, the audit reports a `data_not_available` data gap for structured data instead of a confident "zero structured data" finding. An un-captured signal must never masquerade as a confirmed-absent signal.

**Why this matters now.** The defect produces a confident false negative that no verification re-crawl can ever clear regardless of the site's true state — the audit deliverable reports a problem that does not exist and cannot be signed off. It also violates two stated framework intents the `test-audit-technical-seo` skill advertises: that structured data is a covered validation dimension, and that absent evidence is reported as a `data_not_available` gap rather than invented as a confirmed negative. The defect is wholly framework-owned; the consumer site only surfaced it.

**Constraints and exclusions.** Framework-owned only — exclude consumer-app remediation, the specific site, and consumer file paths. Do not weaken or remove existing structured-data severity/fixability rules; the goal is faithful capture plus a representable gap state, not suppression of real findings. Limit scope to the `seo-spider` integration crawl configuration and the `test-audit-technical-seo` ingest/triage contract; do not redesign unrelated audit dimensions.

**Decision trigger.** Planning is approved when the phase resolves: (A) what reliable signal lets ingest tell "extraction not captured" from "genuinely zero structured data," (B) how structured-data extraction is actually enabled at the crawl layer given that extraction config is not represented in `shared.ts` today, and (C) whether the fix is structured-data-specific or generalized to every opt-in-extraction export tab. **All three are open below; the phase is at `P-draft`.**

## Scope

In scope (framework only):

- **Crawl layer — faithful capture.** Make the `seo-spider` crawl that requests `Structured Data:All` actually enable Screaming Frog structured-data extraction (JSON-LD / Microdata / RDFa), so the export reflects the crawled HTML. Surface in `integrations/seo-spider/shared.ts`. *(Primary; mechanism is Fork B.)*
- **Crawl→analysis honesty signal.** Give the ingest subroutine a reliable way to know structured-data extraction was not enabled, so a present-but-empty extraction-dependent export is representable as a gap rather than a confirmed zero. *(Primary; mechanism is Fork A.)*
- **Ingest layer — gap representation.** In `validation/spider-findings-ingest`, classify a present-but-unextracted structured-data export as `data_not_available` (extraction not enabled / not captured) rather than a confirmed `structured-data-summary` zero, mirroring the existing conditional-handler discipline. *(Primary.)*
- **Two-layer honesty.** The analysis phase must never assert a confirmed-absent finding for a signal the crawl phase did not actually capture.

Out of scope: consumer-app schema implementation, the specific site, any non-`seo-spider` audit path, and redesign of unrelated audit dimensions.

## Non-Goals

- Weakening, removing, or suppressing existing `structured-data-summary` / `structured-data-detail` severity and fixability rules.
- Inventing field-level structured-data fixes without a detail export (the ingest contract already forbids this).
- Broad redesign of the handler registry or the crawl export tiers beyond what the structured-data gap requires.
- Any consumer-app behavior, schema work, or site-specific remediation.

## Deliverables

1. Crawl-layer change in `integrations/seo-spider/shared.ts` so a crawl that requests the `Structured Data:All` tab enables structured-data extraction (exact mechanism resolved at Fork B), inherited unchanged by the `resolve` verification re-crawl command.
2. A reliable crawl→analysis signal (resolved at Fork A) that records whether structured-data extraction was enabled for the requested tab.
3. Ingest change in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` so a present-but-unextracted structured-data export emits `data_not_available` instead of a confirmed `structured-data-summary` zero.
4. Verification: a crawl of a site that genuinely has structured data clears the structured-data finding; a crawl without captured extraction reports a structured-data data gap, not a confirmed zero.

## Inputs Reviewed

- Seed report `issues/open/crawl-extraction-coverage.md` — symptom, expected behavior, violated intent, recommended direction, acceptance criteria, framework anchors, and the seed's own Doc/Code Tensions.
- `integrations/seo-spider/shared.ts` — `EXPORT_TIER_FLAGS` (lines 109–151; `full.exportTabs` includes `'Structured Data:All'` at line 142), `buildScreamingFrogCommand` (lines 484–518), and the `CrawlManifest` interface (lines 25–39) plus `writeManifest` (lines 586–617).
- `integrations/seo-spider/commands/resolve.ts` — the verification re-crawl command; calls `executeCrawlAndFetch` with `resolveExportTier(ctx)`, inheriting the same tier export config (lines 10–17).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — the `structured-data` Tab Export handler (line 107), the Process present-but-empty path (lines 78–85), and the Conditional Handler Rules `data_not_available` list (lines 138–142).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `structured-data-summary` severity rows (lines 101–103) and the `data_not_available` severity/fixability rows (lines 137, 191) plus the `Data Gaps` build step (line 67).
- Grounding surfaces: `.claude/docs/reference-index.md`, `issues/.scripts/lifecycle.ts`, `issues/config.yaml`.

## Findings

1. **The crawl requests the tab but never enables the extraction (confirmed).** `EXPORT_TIER_FLAGS.full.exportTabs` lists `'Structured Data:All'` (`integrations/seo-spider/shared.ts:142`), but `buildScreamingFrogCommand` emits only `--export-tabs`, `--bulk-export`, `--save-report`, plus an *optional* `--config <name>.seospiderconfig` (`integrations/seo-spider/shared.ts:484-518`). Screaming Frog structured-data extraction (JSON-LD / Microdata / RDFa) is a Spider *extraction setting* that lives in a saved `.seospiderconfig`, not in the export-tab selection. On the default crawl path `options.config` is undefined, so no `--config` flag is emitted and the crawl runs with ambient SF config where structured-data extraction is off. The requested tab is therefore emitted present-but-empty.

2. **The ingest `data_not_available` list omits structured data (confirmed, verbatim to the seed).** The Conditional Handler Rules emit `data_not_available` only when these handlers are absent: `content`, `pagination`, `hreflang`, `javascript`, `pagespeed` (`spider-findings-ingest.md:138-142`). Structured data is not in that list, exactly as the seed asserts.

3. **But the absent-list is not the operative gap — the present-but-empty case is.** The `data_not_available` conditional rule fires only when an export is *absent* (`spider-findings-ingest.md:83,140`). Here the `Structured Data:All` CSV is *present* (the tab was requested); its rows are just uniformly empty. The non-conditional `structured-data` handler (`spider-findings-ingest.md:107`) then emits a `structured-data-summary` "zero-error coverage note" from the empty summary. So merely adding structured-data to the absent-list would **not** fix the reported symptom; the fix must address a present export whose extraction was never enabled.

4. **Ingest currently has no signal to distinguish un-captured from genuinely-absent.** Ingest reads only the manifest and the raw CSVs (`spider-findings-ingest.md:57-77`). The `CrawlManifest` carries `config_profile` and `export_tier` but no structured-data-extraction flag (`integrations/seo-spider/shared.ts:25-39`). So a present-but-empty structured-data export is indistinguishable from a real zero unless a new signal is introduced — this is the crux the seed's recommendation 2 glosses over.

5. **Triage already handles the target state — no triage change is needed.** A `data_not_available` finding already maps to `info` severity (`spider-findings-triage.md:137`), `external` fixability (`spider-findings-triage.md:191`), and is surfaced in the visible `Data Gaps` section (`spider-findings-triage.md:67`). So once ingest emits `data_not_available` for the un-captured structured-data case, the deliverable reports a data gap with no new triage rule. This keeps the fix minimal on the triage side.

6. **The verification re-crawl inherits the same defect.** `resolve.ts` calls `executeCrawlAndFetch` with `resolveExportTier(ctx)` (`integrations/seo-spider/commands/resolve.ts:10-17`), so it requests the same tier with the same missing extraction. Any crawl-layer fix must land in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so both `pull` and `resolve` inherit it (acceptance criterion 4).

## Decision Framing

This phase is at `P-draft`; the consultant positions and one rebuttal round still have to run. Three forks are open.

### Fork A — How does ingest tell "extraction not captured" from "genuinely zero structured data"?

- **Manifest signal (preferred candidate).** The crawl layer records whether structured-data extraction was enabled for the requested tab (e.g. a field on `CrawlManifest`), and ingest emits `data_not_available` when the tab was requested but extraction was off. Clean cross-layer contract; makes the seed's recommendation 3 ("keep the two layers honest") concrete and is the established `shared.ts` extension point (`CrawlManifest` + `writeManifest`).
- **All-empty heuristic.** Ingest treats a present `Structured Data:All` export with uniformly empty rows (every `Total Types = 0`, zero errors/warnings) as suspected extraction-off → `data_not_available`. Needs no crawl-layer change but is brittle: a site that genuinely has zero structured data on every page would be mislabeled as a gap — though that is the safer failure direction than a false confirmed-absent.

### Fork B — How is structured-data extraction actually enabled at the crawl layer?

Extraction is not represented in `shared.ts` at all today; it is a remote Screaming Frog concern. Candidates: (a) ship a committed `.seospiderconfig` profile with structured-data extraction enabled and always pass `--config` to it — new artifact plus remote provisioning across the local/remote boundary; (b) emit a Screaming Frog CLI extraction flag *if one exists* — must be verified against the installed SF CLI, not assumed; (c) document that the VPS default config must enable structured-data extraction. This fork determines whether the faithful-capture acceptance criteria (1 and 4) are achievable within framework-owned scope or depend on a remote/provisioning change.

### Fork C — Structured-data-specific or generalized to every opt-in-extraction tab?

The seed notes the class extends to any opt-in-extraction tab (structured data, and potentially content-quality and performance signals). Lowest-net-complexity candidate: fix structured-data faithfully now and rely on the already-generic `data_not_available` representation for the gap, deferring a broad "every tab declares its extraction dependency" contract unless it is cheap to land in the same pass.

## Detailed Checklist

### Workstream A — Crawl-layer faithful capture (`integrations/seo-spider/shared.ts`)

- [ ] Resolve Fork B (extraction-enablement mechanism) before editing; do not assume an SF CLI flag exists without verifying it against the installed Screaming Frog CLI.
- [ ] Enable structured-data extraction (JSON-LD / Microdata / RDFa) on the crawl path that requests `Structured Data:All`, landing in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so `pull` and `resolve` both inherit it.
- [ ] Preserve the existing tier export-tab / bulk-export / save-report behavior for every other tab; do not alter unrelated tiers.

### Workstream B — Crawl→analysis honesty signal

- [ ] Resolve Fork A. If the manifest-signal candidate wins, add the extraction-enabled signal to `CrawlManifest` (`integrations/seo-spider/shared.ts:25-39`) and populate it in `writeManifest` (`integrations/seo-spider/shared.ts:586-617`).
- [ ] Keep the signal additive; do not change existing manifest fields or downstream readers that do not consume it.

### Workstream C — Ingest gap representation (`validation/spider-findings-ingest.md`)

- [ ] Classify a present-but-unextracted structured-data export as `data_not_available` (extraction not enabled / not captured) rather than a confirmed `structured-data-summary` zero, using the Fork A signal.
- [ ] Keep the `structured-data` handler's genuine-data path intact: a real extraction with present types/errors still emits `structured-data-summary` exactly as today.
- [ ] Confirm `data_not_available` remains in the subroutine's allowed category set (`spider-findings-ingest.md:148-180`) — it already is, so no allow-list change is needed.
- [ ] Add structured-data to the absent-export conditional list as well, so a *missing* structured-data export is also a gap rather than silent.

### Verification and preservation

- [ ] A crawl of a site that genuinely serves JSON-LD reports structured data present and clears the structured-data finding (acceptance 1, 4).
- [ ] A crawl without captured extraction reports a structured-data `data_not_available` gap in the `Data Gaps` section, not a confirmed "zero structured data" (acceptance 2).
- [ ] Triage requires no new rule; the existing `data_not_available` and `structured-data-summary` rows are unchanged (preservation of `spider-findings-triage.md`).
- [ ] Existing structured-data severity/fixability rules are unchanged; no real finding is suppressed.

## Acceptance Criteria

- A crawl that requests the structured-data export tab captures real structured-data extraction, so a page carrying valid JSON-LD is reported as containing structured data.
- When structured-data extraction is not captured for any reason, the audit deliverable reports a data gap for structured data instead of a confident "zero structured data" finding.
- The ingest subroutine's coverage rules explicitly account for extraction-dependent exports so the missing-extraction case is representable and tested.
- A verification re-crawl of a site that genuinely has structured data clears the structured-data finding.

## Done Means

The `seo-spider` crawl faithfully extracts structured data wherever the `Structured Data:All` tab is requested; the crawl→analysis handoff carries an honest signal of whether that extraction occurred; the ingest subroutine represents an un-captured structured-data export as a `data_not_available` gap rather than a confirmed zero; and both the genuine-present and un-captured cases are verified, with no existing structured-data finding behavior weakened.

## Framework Anchors

### Skills

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — the `structured-data` handler and the `data_not_available` conditional-handler list.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `structured-data-summary` and `data_not_available` severity/fixability rules and the `Data Gaps` build step.

### Documentation

- `.claude/docs/reference-index.md` — grounding index / lookup map (consulted, partial: Skills/Principles sections only).

### Workflow

- None consulted beyond the reference index this turn.

### Principles

- None re-read this turn. `.claude/skills/_principles/principles-test.md` is the relevant evidence-based-audit standard named by the seed but was not re-read.

### Root Artifacts

- `integrations/seo-spider/shared.ts` — `EXPORT_TIER_FLAGS` requests the `Structured Data:All` tab without enabling extraction; `CrawlManifest` / `writeManifest` are the candidate signal surface.
- `integrations/seo-spider/commands/resolve.ts` — verification re-crawl that inherits the same export-tier configuration.

## Doc/Code Tensions

- **Seed claim confirmed:** `test-audit-technical-seo` documents structured data as a covered audit dimension and the ingest subroutine commits to emitting `data_not_available` for missing inputs, but the live `data_not_available` rule enumerates only `content`, `pagination`, `hreflang`, `javascript`, `pagespeed` (`spider-findings-ingest.md:138-142`) — structured data is absent. **Confirmed against the live surface.**
- **Seed claim sharpened (divergence from the seed's framing):** the seed's recommendation 2 treats the gap as a present-but-empty export to be reclassified, but the live conditional rule only covers the *absent* case (`spider-findings-ingest.md:83,140`). The reported symptom is a *present* empty export, and the non-conditional `structured-data` handler (`spider-findings-ingest.md:107`) records it as a confirmed `structured-data-summary` zero. Closing the blind spot therefore requires a new signal distinguishing un-captured from genuinely-absent, which ingest cannot derive from the current manifest (`integrations/seo-spider/shared.ts:25-39`). Recorded as Fork A.
- **Seed claim sharpened:** recommendation 1 says to "enable structured-data extraction in the seo-spider integration crawl configuration," but the live `buildScreamingFrogCommand` has no extraction-settings surface — extraction lives in a remote `.seospiderconfig`, not in `shared.ts` (`integrations/seo-spider/shared.ts:484-518`). The enablement mechanism is therefore non-trivial and is recorded as Fork B; no SF CLI extraction flag should be assumed without verification.

## Addendum Log

- Seed imported from `issues/open/crawl-extraction-coverage.md`; planning brief seeded and grounded against live `seo-spider` and `test-audit-technical-seo` surfaces. Single-issue import (no `### Issue Series Breakdown` block present). Claude's initial independent planning position written; Codex position and the rebuttal round are pending.
