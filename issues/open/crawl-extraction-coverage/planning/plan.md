# Planning Brief — crawl-extraction-coverage

Seed: `issues/open/crawl-extraction-coverage.md`

## User Intent Snapshot

**Requested change.** Stop the technical-SEO audit from emitting a confident "zero structured data" finding for pages that actually serve valid JSON-LD. The crawl phase requests the `Structured Data:All` export tab without enabling Screaming Frog's structured-data extraction, so the export is uniformly empty, and the analysis phase ingests that empty export as a factual confirmed-absent finding.

**Outcome sought.** Two guarantees. (1) Faithful capture: a crawl that requests the structured-data tab actually extracts structured data, so a page carrying valid JSON-LD is reported as having structured data and a verification re-crawl clears the finding. (2) Honest gap: when structured-data extraction is not captured for any reason, the audit reports a `data_not_available` data gap for structured data instead of a confident "zero structured data" finding. An un-captured signal must never masquerade as a confirmed-absent signal.

**Why this matters now.** The defect produces a confident false negative that no verification re-crawl can ever clear regardless of the site's true state — the audit deliverable reports a problem that does not exist and cannot be signed off. It also violates two stated framework intents the `test-audit-technical-seo` skill advertises: that structured data is a covered validation dimension, and that absent evidence is reported as a `data_not_available` gap rather than invented as a confirmed negative. The defect is wholly framework-owned; the consumer site only surfaced it.

**Constraints and exclusions.** Framework-owned only — exclude consumer-app remediation, the specific site, and consumer file paths. Do not weaken or remove existing structured-data severity/fixability rules; the goal is faithful capture plus a representable gap state, not suppression of real findings. Limit scope to the `seo-spider` integration crawl configuration and the `test-audit-technical-seo` ingest/triage contract; do not redesign unrelated audit dimensions.

**Decision trigger.** Planning resolves three questions: (A) what reliable signal lets ingest tell "extraction not captured" from "genuinely zero structured data," (B) how structured-data extraction is actually enabled at the crawl layer given that extraction config is not represented in `shared.ts` today, and (C) whether the fix is structured-data-specific or generalized to every opt-in-extraction export tab. **All three are resolved in `## Decision` below; the phase is at `P-synth`, awaiting approval to begin implementation planning.**

## Scope

In scope (framework only):

- **Crawl layer — faithful capture.** Make the `seo-spider` crawl that requests `Structured Data:All` actually enable Screaming Frog structured-data extraction (JSON-LD / Microdata / RDFa), so the export reflects the crawled HTML. Surface in `integrations/seo-spider/shared.ts`. *(Primary; mechanism resolved at Fork B — verification-gated.)*
- **Crawl→analysis honesty signal.** Give the ingest subroutine a reliable way to know structured-data extraction was not enabled, so a present-but-empty extraction-dependent export is representable as a gap rather than a confirmed zero. *(Primary; mechanism resolved at Fork A — manifest evidence.)*
- **Ingest layer — gap representation.** In `validation/spider-findings-ingest`, classify a present-but-unextracted structured-data export as `data_not_available` (extraction not enabled / not captured) rather than a confirmed `structured-data-summary` zero, mirroring the existing conditional-handler discipline. *(Primary.)*
- **Two-layer honesty.** The analysis phase must never assert a confirmed-absent finding for a signal the crawl phase did not actually capture.

Out of scope: consumer-app schema implementation, the specific site, any non-`seo-spider` audit path, and redesign of unrelated audit dimensions.

## Non-Goals

- Weakening, removing, or suppressing existing `structured-data-summary` / `structured-data-detail` severity and fixability rules.
- Inventing field-level structured-data fixes without a detail export (the ingest contract already forbids this).
- Broad redesign of the handler registry or the crawl export tiers beyond what the structured-data gap requires.
- A general profile-trust validator or an "every export tab declares its extraction dependency" registry (Fork C — deferred).
- Any consumer-app behavior, schema work, or site-specific remediation.

## Deliverables

1. Crawl-layer change in `integrations/seo-spider/shared.ts` so a crawl that requests the `Structured Data:All` tab enables structured-data extraction, landing in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so `pull` and the `resolve` verification re-crawl both inherit it. The enablement mechanism is verified against the installed Screaming Frog CLI during implementation (Fork B).
2. A structured-data-extraction-state field on `CrawlManifest`, populated by `writeManifest`, that records whether a verified extraction contract was actually exercised for this crawl (Fork A). The field is non-null with a fail-safe "not captured" value for every unverified state.
3. Ingest change in `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` so a present-but-unextracted structured-data export emits `data_not_available` (keyed off the manifest field, before the summary handler runs) instead of a confirmed `structured-data-summary` zero, plus addition of `structured-data` to the absent-export conditional list.
4. Verification in the existing `integrations/tests/` suite plus an extraction-capture acceptance check: a crawl of a site that genuinely has structured data clears the structured-data finding; a crawl without captured extraction reports a structured-data data gap, not a confirmed zero.

## Inputs Reviewed

- Seed report `issues/open/crawl-extraction-coverage.md` — symptom, expected behavior, violated intent, recommended direction, acceptance criteria, framework anchors, and the seed's own Doc/Code Tensions.
- `integrations/seo-spider/shared.ts` — `EXPORT_TIER_FLAGS` (lines 109–151; `full.exportTabs` includes `'Structured Data:All'` at line 142), `buildScreamingFrogCommand` (lines 484–518), and the `CrawlManifest` interface (lines 25–39) plus `writeManifest` (lines 586–617).
- `integrations/seo-spider/commands/pull.ts` and `integrations/seo-spider/commands/resolve.ts` — both call `executeCrawlAndFetch` with `resolveExportTier(ctx)` (resolve at lines 10–17), inheriting the same tier export config, so the fix must land in the shared crawl path, not either command wrapper.
- `integrations/seo-spider/docs/spider-config.md` — profiles are remote `.seospiderconfig` files on the VPS, `--config` forwards only a profile name, and the documented `recommended` profile's suggested settings (lines 39–46) never mention structured-data extraction.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — the `structured-data` Tab Export handler (line 107), the Process present-but-empty path (lines 78–85), and the Conditional Handler Rules `data_not_available` list (lines 138–142).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `structured-data-summary` severity rows (lines 101–103) and the `data_not_available` severity/fixability rows (lines 137, 191) plus the `Data Gaps` build step (line 67).
- `integrations/tests/seo-spider-shared.test.ts`, `integrations/tests/seo-spider.test.ts`, `integrations/tests/seo-spider-subroutines.test.ts` — the host-native test surfaces for command construction, pull/resolve manifest behavior, and the documented conditional-gap contract.
- Grounding surfaces: `.claude/docs/reference-index.md`, `issues/.scripts/lifecycle.ts`, `issues/config.yaml`.

## Findings

1. **The crawl requests the tab but never enables the extraction (confirmed).** `EXPORT_TIER_FLAGS.full.exportTabs` lists `'Structured Data:All'` (`integrations/seo-spider/shared.ts:142`), but `buildScreamingFrogCommand` emits only `--export-tabs`, `--bulk-export`, `--save-report`, plus an *optional* `--config <name>.seospiderconfig` (`integrations/seo-spider/shared.ts:484-518`). Screaming Frog structured-data extraction (JSON-LD / Microdata / RDFa) is a Spider *extraction setting* that lives in a saved `.seospiderconfig`, not in the export-tab selection. On the default crawl path `options.config` is undefined, so no `--config` flag is emitted and the crawl runs with ambient SF config where structured-data extraction is off. The requested tab is therefore emitted present-but-empty.

2. **The ingest `data_not_available` list omits structured data (confirmed, verbatim to the seed).** The Conditional Handler Rules emit `data_not_available` only when these handlers are absent: `content`, `pagination`, `hreflang`, `javascript`, `pagespeed` (`spider-findings-ingest.md:138-142`). Structured data is not in that list, exactly as the seed asserts.

3. **But the absent-list is not the operative gap — the present-but-empty case is.** The `data_not_available` conditional rule fires only when an export is *absent* (`spider-findings-ingest.md:83,140`). Here the `Structured Data:All` CSV is *present* (the tab was requested); its rows are just uniformly empty. The non-conditional `structured-data` handler (`spider-findings-ingest.md:107`) then emits a `structured-data-summary` "zero-error coverage note" from the empty summary. So merely adding structured-data to the absent-list would **not** fix the reported symptom; the fix must address a present export whose extraction was never enabled.

4. **Ingest currently has no signal to distinguish un-captured from genuinely-absent.** Ingest reads only the manifest and the raw CSVs (`spider-findings-ingest.md:57-77`). The `CrawlManifest` carries `config_profile` and `export_tier` but no structured-data-extraction flag (`integrations/seo-spider/shared.ts:25-39`). So a present-but-empty structured-data export is indistinguishable from a real zero unless a new signal is introduced — this is the crux the seed's recommendation 2 glosses over.

5. **Triage already handles the target state — no triage change is needed.** A `data_not_available` finding already maps to `info` severity (`spider-findings-triage.md:137`), `external` fixability (`spider-findings-triage.md:191`), and is surfaced in the visible `Data Gaps` section (`spider-findings-triage.md:67`). So once ingest emits `data_not_available` for the un-captured structured-data case, the deliverable reports a data gap with no new triage rule. This keeps the fix minimal on the triage side.

6. **The verification re-crawl inherits the same defect.** `resolve.ts` calls `executeCrawlAndFetch` with `resolveExportTier(ctx)` (`integrations/seo-spider/commands/resolve.ts:10-17`), so it requests the same tier with the same missing extraction. Any crawl-layer fix must land in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so both `pull` and `resolve` inherit it (acceptance criterion 4).

## Judge Synthesis

Both consultants ran independent positions, one rebuttal round each, and an operator-requested deeper round. They converge on every load-bearing call; the synthesis below records the agreements as decisions and resolves the one framing tension that the deeper round closed.

**Shared diagnosis (both consultants, confirmed against live code).** The reported symptom is a *present-but-empty* `Structured Data:All` export, not a missing one. The seed's literal recommendation 2 — "add structured data to the absent-export list" — does not touch the reported case, because a present export flows through the non-conditional `structured-data` handler and is recorded as a confirmed `structured-data-summary` zero (`spider-findings-ingest.md:107`). The real fix needs a signal that distinguishes "extraction not captured" from "genuinely zero structured data," and that signal must originate at the only layer that knows — the crawl.

**The one framing tension, and how it resolved.** Claude's independent position framed the honesty half (ingest gap representation) as the *guaranteed* deliverable and the faithful-capture half (crawl extraction enablement) as stageable. Codex read that as quietly demoting capture to optional and insisted both halves stay in the main workstream, because the brief's outcome-sought names *both*. In the deeper round Claude conceded the framing — "guaranteed deliverable" did read as "capture is optional" — and adopted Codex's wording: both halves sit in the main workstream, and honesty-only is a *bounded fallback* triggered solely if the Screaming Frog extraction mechanism cannot be verified during implementation. The surviving nuance is not a disagreement but a fact: the honesty half is fully resolvable in-repo today, while the capture half depends on the installed SF CLI and the remote VPS `.seospiderconfig` state — surfaces this repo cannot inspect from the phase brief. So capture is in the main workstream *and* explicitly verification-gated. That is honest dependency-tracking, not demotion.

**Convergence on the manifest truth source.** Both consultants' rebuttals independently landed on the same rule: the manifest's extraction-state field may read "enabled" *only* when a framework-owned, verified extraction contract was actually exercised on the crawl. Every other state — an old manifest without the field, a bare `--config <name>` whose remote profile the integration cannot inspect, the documented `recommended` profile (whose settings never mention extraction, `spider-config.md:39-46`), or any unverified remote config — resolves to "not captured." This preserves the issue's no-false-zero invariant without asking ingest to know Screaming Frog internals, and it means Fork A's signal *value* is partly downstream of Fork B's *mechanism*. The field belongs on per-crawl `CrawlManifest` evidence, never on the static `EXPORT_TIER_FLAGS` tier intent: the tier records what the crawl *requested*; only the manifest records what the crawl *did*.

Judged through the six planning lenses: **Intent** — the manifest-evidence path is the only one that satisfies "an un-captured signal must never masquerade as confirmed-absent." **Systems / DRY** — `CrawlManifest` + `writeManifest` is the established cross-layer extension point, and landing enablement in the shared crawl command (not the `pull`/`resolve` wrappers) reuses `executeCrawlAndFetch` so both crawl paths inherit one fix. **QA** — the existing `integrations/tests/` files are the host-native verification surfaces; the all-empty heuristic is rejected because it mislabels genuinely-empty sites as gaps and hides a guess in ingest. **Security / Scale** — not materially implicated; no new external surface, no per-page cost change.

## Decision

**Fork A — how ingest tells "not captured" from "genuinely zero": manifest evidence, not heuristic.** Add a non-null structured-data-extraction-state field to `CrawlManifest` (`integrations/seo-spider/shared.ts:25-39`), populated by `writeManifest` (`:586-617`) on the same shared execution path that writes `config_profile` and `export_tier`. Ingest keys off this field. The all-empty-CSV heuristic is rejected: it mislabels a site that genuinely has zero structured data as a gap and bakes a content-shape guess into the analysis layer.

**Manifest truth-source rule (the single rule governing the field's value).** The field reads "enabled" only when a framework-owned, verified extraction contract was actually exercised on the crawl. Old manifests without the field, bare profile names, missing or unverified remote profiles, and ambient default config all resolve to "not captured." Absent/unknown is always treated by ingest as "not captured" (gap-producing), never as a confirmed zero.

**Fork B — how extraction is enabled at the crawl layer: verify the mechanism in-pass, capture is verification-gated.** Implementation runs one explicit discovery step against the installed Screaming Frog CLI before editing `buildScreamingFrogCommand`. If a direct CLI extraction switch exists, use it and test the emitted command. If it does not, require a named framework-owned `.seospiderconfig` profile for full-tier crawls, loaded via `--config`, with a provisioning-and-verification contract — and the manifest reads "not captured" unless that contract is actually used or otherwise verified. No SF CLI extraction flag is assumed to exist. Whatever wins lands in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so `pull` and `resolve` both inherit it.

**Both halves in the main workstream; honesty-only is the bounded fallback.** Faithful capture (acceptance 1, 4) and honest gap (acceptance 2, 3) are both primary. If, and only if, the Screaming Frog extraction mechanism cannot be verified during the implementation pass, ship honesty-only — the manifest field plus the ingest `data_not_available` reclassification, which is fully in-repo and immediately removes the false negative — and stage the capture half as explicitly deferred follow-up. Honesty-only is never presented as this issue's successful end state, because the user asked for valid JSON-LD to clear on verification re-crawl.

**Fork C — scope: structured-data-specific, generalization deferred.** Fix structured data now and rely on the already-generic `data_not_available` representation for the gap. Generalize "every opt-in-extraction tab declares its dependency" only if it falls out cheaply from the same tiny typed manifest shape; a standalone extraction-dependency registry or profile-trust validator is out of scope.

**No triage change.** `data_not_available` already triages to `info` / `external` and lands in `Data Gaps`; `structured-data-summary` rows are untouched (`spider-findings-triage.md:67,137,191`). This is stated explicitly so implementation does not invent triage edits and the "do not weaken existing structured-data rules" constraint is provably honored.

No unresolved fork remains. The phase is ready to advance to implementation planning on approval.

## Detailed Checklist

### Workstream A — Crawl-layer faithful capture (`integrations/seo-spider/shared.ts`)

- [ ] Run one explicit discovery step against the installed Screaming Frog CLI to determine whether a direct structured-data extraction switch exists; do not assume one.
- [ ] If a direct CLI switch exists, enable structured-data extraction (JSON-LD / Microdata / RDFa) in `buildScreamingFrogCommand` and test the emitted command. If not, require a named framework-owned `.seospiderconfig` profile for full-tier crawls, loaded via `--config`, with a provisioning-and-verification contract.
- [ ] Land the enablement in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so `pull` and `resolve` both inherit it through `executeCrawlAndFetch`; do not duplicate command logic in the wrappers.
- [ ] Preserve the existing tier export-tab / bulk-export / save-report behavior for every other tab; do not alter unrelated tiers.

### Workstream B — Crawl→analysis honesty signal (`integrations/seo-spider/shared.ts`)

- [ ] Add a non-null structured-data-extraction-state field to `CrawlManifest` (`integrations/seo-spider/shared.ts:25-39`) and populate it in `writeManifest` (`:586-617`) alongside `config_profile`, `export_tier`, and `files`.
- [ ] Apply the manifest truth-source rule: write "enabled" only when a verified extraction contract was actually exercised; default absent/unknown/bare-profile/unverified states to "not captured."
- [ ] Record the signal on per-crawl `CrawlManifest` evidence, never on the static `EXPORT_TIER_FLAGS` tier intent.
- [ ] Keep the signal additive; do not change existing manifest fields or downstream readers that do not consume it.

### Workstream C — Ingest gap representation (`validation/spider-findings-ingest.md`)

- [ ] When the `Structured Data:All` export is present but the manifest field says extraction was not captured, emit one `data_not_available` finding (handler `structured-data`, reason "extraction not enabled / not captured") *before* the `structured-data` summary handler runs.
- [ ] Keep the `structured-data` handler's genuine-data path intact: a verified extraction with present types/errors still emits `structured-data-summary` exactly as today.
- [ ] Add `structured-data` to the absent-export conditional `data_not_available` list (`spider-findings-ingest.md:140`) so a *missing* structured-data export is also a gap, not silent.
- [ ] Confirm `data_not_available` remains in the subroutine's allowed category set (`spider-findings-ingest.md:148-180`) — it already is, so no allow-list change is needed.

### Verification and preservation

- [ ] `integrations/tests/seo-spider-shared.test.ts` — cover command construction (extraction enablement mechanism) and manifest contents (the new extraction-state field and its fail-safe default).
- [ ] `integrations/tests/seo-spider.test.ts` — cover pull/resolve manifest behavior on full-tier crawls so both crawl paths carry the signal.
- [ ] `integrations/tests/seo-spider-subroutines.test.ts` — extend the documented conditional-gap contract so it includes structured data (present-but-unextracted and absent cases).
- [ ] Acceptance: a crawl of a site that genuinely serves JSON-LD reports structured data present and clears the structured-data finding (acceptance 1, 4). Faithful capture cannot be proven by unit tests alone — include one real or fixture-equivalent crawl where JSON-LD appears in `structured_data_all.csv`.
- [ ] Acceptance: a crawl without captured extraction reports a structured-data `data_not_available` gap in the `Data Gaps` section, not a confirmed "zero structured data" (acceptance 2).
- [ ] Triage requires no new rule; the existing `data_not_available` and `structured-data-summary` rows are unchanged (preservation of `spider-findings-triage.md`).
- [ ] Existing structured-data severity/fixability rules are unchanged; no real finding is suppressed.

## Acceptance Criteria

- A crawl that requests the structured-data export tab captures real structured-data extraction, so a page carrying valid JSON-LD is reported as containing structured data.
- When structured-data extraction is not captured for any reason, the audit deliverable reports a data gap for structured data instead of a confident "zero structured data" finding.
- The ingest subroutine's coverage rules explicitly account for extraction-dependent exports so the missing-extraction case is representable and tested.
- A verification re-crawl of a site that genuinely has structured data clears the structured-data finding.

## Done Means

The `seo-spider` crawl faithfully extracts structured data wherever the `Structured Data:All` tab is requested (or, if the SF mechanism cannot be verified in-pass, the capture half is explicitly deferred while honesty lands); the crawl→analysis handoff carries an honest manifest signal of whether that extraction was verifiably captured; the ingest subroutine represents an un-captured structured-data export as a `data_not_available` gap rather than a confirmed zero; and both the genuine-present and un-captured cases are verified, with no existing structured-data finding behavior weakened.

## Framework Anchors

### Skills

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — the `structured-data` handler and the `data_not_available` conditional-handler list.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — `structured-data-summary` and `data_not_available` severity/fixability rules and the `Data Gaps` build step.

### Documentation

- `.claude/docs/reference-index.md` — grounding index / lookup map (consulted, partial: Skills/Principles sections only).
- `integrations/seo-spider/docs/spider-config.md` — remote `.seospiderconfig` profile model; `--config` forwards a profile name only; the documented `recommended` profile omits structured-data extraction.

### Workflow

- None consulted beyond the reference index this turn.

### Principles

- None re-read this turn. `.claude/skills/_principles/principles-test.md` is the relevant evidence-based-audit standard named by the seed but was not re-read.

### Root Artifacts

- `integrations/seo-spider/shared.ts` — `EXPORT_TIER_FLAGS` requests the `Structured Data:All` tab without enabling extraction; `CrawlManifest` / `writeManifest` are the signal surface.
- `integrations/seo-spider/commands/pull.ts`, `integrations/seo-spider/commands/resolve.ts` — fresh crawl and verification re-crawl, both inheriting the shared crawl path via `executeCrawlAndFetch`.
- `integrations/tests/seo-spider-shared.test.ts`, `integrations/tests/seo-spider.test.ts`, `integrations/tests/seo-spider-subroutines.test.ts` — host-native verification surfaces.

## Doc/Code Tensions

- **Seed claim confirmed:** `test-audit-technical-seo` documents structured data as a covered audit dimension and the ingest subroutine commits to emitting `data_not_available` for missing inputs, but the live `data_not_available` rule enumerates only `content`, `pagination`, `hreflang`, `javascript`, `pagespeed` (`spider-findings-ingest.md:138-142`) — structured data is absent. **Confirmed against the live surface.**
- **Seed claim sharpened (divergence from the seed's framing):** the seed's recommendation 2 treats the gap as a present-but-empty export to be reclassified, but the live conditional rule only covers the *absent* case (`spider-findings-ingest.md:83,140`). The reported symptom is a *present* empty export, and the non-conditional `structured-data` handler (`spider-findings-ingest.md:107`) records it as a confirmed `structured-data-summary` zero. Closing the blind spot therefore requires a new manifest signal distinguishing un-captured from genuinely-absent, which ingest cannot derive from the current manifest (`integrations/seo-spider/shared.ts:25-39`). Resolved as the Fork A manifest-evidence decision.
- **Seed claim sharpened:** recommendation 1 says to "enable structured-data extraction in the seo-spider integration crawl configuration," but the live `buildScreamingFrogCommand` has no extraction-settings surface — extraction lives in a remote `.seospiderconfig`, not in `shared.ts` (`integrations/seo-spider/shared.ts:484-518`), and `--config` forwards only a profile name to a profile the integration cannot inspect (`integrations/seo-spider/docs/spider-config.md`). The enablement mechanism is therefore non-trivial and verification-gated; no SF CLI extraction flag is assumed. Resolved as the Fork B decision.

## Addendum Log

- Seed imported from `issues/open/crawl-extraction-coverage.md`; planning brief seeded and grounded against live `seo-spider` and `test-audit-technical-seo` surfaces. Single-issue import (no `### Issue Series Breakdown` block present). Claude's initial independent planning position written; Codex position and the rebuttal round were pending.
- Both independent planning positions and one rebuttal round each completed, plus an operator-requested deeper rebuttal round. Both consultants converged with no unresolved fork.
- Planning synthesis written: `## Decision Framing` (open forks) replaced with `## Judge Synthesis` + `## Decision` recording the resolved decisions — Fork A manifest evidence with the single manifest truth-source rule, Fork B verification-gated enablement in the shared crawl path, Fork C structured-data-specific, both halves in the main workstream with honesty-only as the bounded fallback, no triage change. Deliverables, checklist, inputs, and anchors updated to match. State stays `P-synth` pending approval to begin implementation planning.
