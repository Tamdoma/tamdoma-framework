# Position

This is Claude's independent execution position for `crawl-extraction-coverage`, written against the approved planning decision (`planning/plan.md`, `## Decision`) and the live `seo-spider` and `test-audit-technical-seo` surfaces. I have not read `codex.md`.

The approved plan resolved the *what*: manifest-evidence signal (Fork A), verification-gated crawl enablement (Fork B), structured-data-specific scope (Fork C), no triage change, both halves in the main workstream with honesty-only as a bounded fallback. This position is about *how to execute it from this checkout*, and the central execution fact is uncomfortable but load-bearing:

**The honesty half is fully buildable and verifiable in this repo today. The capture half is not — it depends on the installed Screaming Frog CLI and the remote VPS profile state, neither of which this checkout can reach.** That asymmetry should drive the execution order, not be discovered halfway through.

Three things I confirmed against live code that shape the execution:

1. **There is no extraction surface in `buildScreamingFrogCommand` and almost certainly no CLI switch to add.** The command emits `--crawl`, `--headless`, `--save-crawl`, `--output-folder`, `--timestamped-output`, optional `--config`/`--auth-config`, then `--export-tabs`/`--bulk-export`/`--save-report` (`integrations/seo-spider/shared.ts:484-518`). Screaming Frog structured-data extraction (JSON-LD / Microdata / RDFa) is a Spider *extraction* setting persisted only in a `.seospiderconfig` profile; the profile docs list "Analysis" checks and rendering as profile-owned and never expose an extraction CLI flag (`integrations/seo-spider/docs/spider-config.md:39-46`). So Fork B's mandated discovery step will, with high probability, return "no direct switch" and land us on the named-profile path. I still treat the discovery step as required, not skippable — but I plan for the profile outcome as the realistic one.

2. **The default audit path passes no `--config` at all.** The blueprint and the crawl subroutine both run `seo-spider:pull --url <target>` with no profile (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:65`, `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:38`), and `pull.ts` forwards `config` only when `--config` is present (`integrations/seo-spider/commands/pull.ts:15`). `executeCrawlAndFetch` then records `configProfile: parseOptionalString(options.config) ?? 'default'` (`integrations/seo-spider/shared.ts:702`). So *every* real audit today runs ambient remote config with extraction off — which is exactly why the export is present-but-empty. Capture therefore requires not just code but a provisioned remote profile *and* a way for full-tier crawls to actually use it.

3. **The manifest is the right and only cross-layer carrier.** `CrawlManifest` (`integrations/seo-spider/shared.ts:25-39`) is written once by `writeManifest` (`:586-617`) on the shared path both `pull` and `resolve` flow through via `executeCrawlAndFetch` (`:632-724`). Ingest already reads the manifest first and gates on `manifest.status` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:74`), so a new manifest field is a zero-friction signal for it to read.

Given all three, my position is: **build honesty-first as a complete, verifiable unit; run the Fork B discovery; ship capture only if discovery + a real verified profile path succeed in-pass; otherwise land honesty-only and stage capture as an explicit follow-up.** This is the planning-sanctioned fallback, and from this checkout it is the *likely* outcome, not a remote contingency.

# Recommended Direction

Execute in four ordered units. Units 1–3 are fully in-repo and verifiable here. Unit 4 is the verification-gated capture half.

**Unit 1 — Manifest signal (Fork A), the keystone.**
Add a typed, non-null literal field to `CrawlManifest`:

```ts
export type StructuredDataExtractionState = 'captured' | 'not-captured';
// in CrawlManifest:
structured_data_extraction: StructuredDataExtractionState;
```

Compute the value in `executeCrawlAndFetch` (the only place that knows tier *and* config *and* whatever Unit 4 resolves) and pass it into `writeManifest` as an explicit option, keeping `writeManifest` a pure writer (`integrations/seo-spider/shared.ts:586-617`). The predicate honors the manifest truth-source rule: the field is `'captured'` only when the structured-data tab was actually requested by the tier **and** a verified framework-owned extraction contract was exercised on this crawl; every other state — ambient config, a bare/unknown `--config` name, lower tiers, or anything Unit 4 cannot verify — is `'not-captured'`. Until Unit 4 lands a verified mechanism, the predicate is unconditionally `'not-captured'`, which is correct and fail-safe.

**Unit 2 — Ingest gap representation (Workstream C).**
Edit the markdown contract `spider-findings-ingest.md` in three precise places:
- Process: before the `structured-data` handler runs, if the `Structured Data:All` export is present **and** `manifest.structured_data_extraction` is `'not-captured'` (treating absent/unknown as `'not-captured'`), emit one `data_not_available` finding (handler `structured-data`, reason "structured-data extraction not captured") and skip the summary handler for that file (`spider-findings-ingest.md:78-85,107`).
- Conditional Handler Rules: add `structured-data` to the absent-export `data_not_available` list so a *missing* structured-data export is also a gap, not silence (`spider-findings-ingest.md:140`).
- Document that ingest reads `manifest.structured_data_extraction` alongside `manifest.status` (`spider-findings-ingest.md:74`).
Crucially, preserve the genuine paths: manifest `'captured'` + present rows → `structured-data-summary` exactly as today; manifest `'captured'` + truly-empty CSV → the legitimate confirmed-zero "coverage note" stays. The manifest field is the *only* new discriminator. `data_not_available` is already in the allowed category set (`spider-findings-ingest.md:153`), so no allow-list edit is needed.

**Unit 3 — Verification of Units 1–2 (in-repo, runnable here).**
- `integrations/tests/seo-spider-shared.test.ts`: extend the existing `writeManifest` test to assert the new field is present and defaults to `'not-captured'` on the current call shape (`integrations/tests/seo-spider-shared.test.ts:109-146`).
- `integrations/tests/seo-spider.test.ts`: assert both `pull` and `resolve` produce a manifest carrying `structured_data_extraction` with the fail-safe default on the ambient-config path.
- `integrations/tests/seo-spider-subroutines.test.ts`: extend the documented conditional-gap contract test to cover structured data in both the present-but-not-captured and the absent cases, using fixture CSVs + a manifest with each field value.
- `bun run hooks:typecheck` (project convention) for the `shared.ts` type change.

**Unit 4 — Faithful capture (Fork B), verification-gated.**
Run one explicit discovery step against the installed SF CLI to confirm whether a direct structured-data extraction switch exists. If it does: emit it from `buildScreamingFrogCommand` for tiers that request the tab, test the emitted command string, and set the Unit 1 predicate to read `'captured'` when that flag is emitted. If it does not (expected): require a named framework-owned `.seospiderconfig` profile with extraction enabled, expose its name as a typed `seo-spider` config field, inject it via `--config` for full-tier crawls when the operator passes no explicit profile, and set the Unit 1 predicate to read `'captured'` only when that exact framework profile is the active config. Whatever wins lands in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so `pull` and `resolve` both inherit it (`integrations/seo-spider/shared.ts:109-151,484-518`); no logic is duplicated into the command wrappers.

**Decision gate at the top of Unit 4:** if the discovery step cannot be run from this environment, or the remote profile cannot be provisioned/verified in-pass, stop Unit 4, leave the Unit 1 predicate at unconditional `'not-captured'`, and ship Units 1–3 as the honesty-only deliverable with capture staged as an explicit follow-up. This removes the false negative immediately (the audit reports an honest data gap instead of a confident zero) without ever claiming the capture half is done.

# Risks

Severity-ordered.

1. **Capture verification is environment-gated; honesty-only is the probable in-pass result (high).** Unit 4's discovery and the profile provisioning both require the SF CLI and the VPS, which this checkout cannot reach. The realistic landing from here is Units 1–3. Mitigation: order the work so honesty ships as a complete unit first; treat Unit 4 strictly as gated; never present honesty-only as the issue's success end-state, because the user asked for valid JSON-LD to clear on a verification re-crawl (`planning/plan.md` acceptance 1, 4).
2. **Even with a provisioned profile, default audits won't capture unless the full-tier path uses it (high).** The blueprint passes no `--config` (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:65`). If Unit 4 lands the profile but does not auto-inject it for full-tier crawls inside `buildScreamingFrogCommand`, every default audit still records `'not-captured'`. Mitigation: inject the framework profile for full tier when no explicit `--config` is given, keeping the change inside the shared command builder rather than editing the blueprint (which would risk scope outside the "crawl config + ingest contract" boundary). Accept that an explicit user `--config recommended` (no extraction) correctly yields `'not-captured'` — SF takes a single config file, so we cannot merge a user crawl-behavior profile with a framework extraction profile, and the honest gap is the right outcome there.
3. **Old manifests lack the field (medium).** `loadLatestManifest` casts stored JSON straight to `CrawlManifest` (`integrations/seo-spider/shared.ts:726-749`), so a pre-change manifest will have `structured_data_extraction` absent at runtime despite the non-null type. Only the markdown ingest contract consumes the field, and its rule treats absent/unknown as `'not-captured'`, so this is safe — but the ingest wording must state the absent-equals-not-captured rule explicitly so re-ingesting an old crawl never produces a confident zero.
4. **End-to-end capture cannot be unit-tested here (medium).** Proving JSON-LD actually appears in `structured_data_all.csv` needs a live crawl. Mitigation: Unit 3 proves the *ingest* contract deterministically with fixtures (captured+rows → summary; not-captured+present → gap; absent → gap; captured+empty → confirmed zero); the true end-to-end capture stays VPS-gated and is called out as such, not silently claimed by a green unit suite.
5. **Triage drift temptation (low).** No triage edit is needed — `data_not_available` already maps to `info`/`external` and lands in `Data Gaps` (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:67,137,191`). Risk is an implementer "tidying" structured-data severity rows. Mitigation: regression assertion that those rows are untouched.

# Simpler Alternative

**Ship Units 1–3 only (honesty-only) as the deliverable for this issue, and split capture into its own VPS-gated follow-up issue.**

This is the planning-sanctioned bounded fallback, promoted to primary because from this checkout it is what can actually be built and verified. It fully removes the reported false negative — a present-but-empty structured-data export becomes an honest `data_not_available` gap instead of a confident "zero structured data" finding — using only in-repo changes to `shared.ts`, the ingest markdown, and the test suite. The capture half (Unit 4) then becomes a small, focused follow-up that can be done from an environment with VPS access, where its discovery step and profile provisioning can be genuinely verified rather than assumed.

The cost: a verification re-crawl of a site that genuinely has JSON-LD still reports a data gap (not a cleared finding) until the follow-up lands — so acceptance criteria 1 and 4 are deferred, not met. That trade is honest and is exactly what the planning brief authorizes if the SF mechanism cannot be verified in-pass. I recommend defaulting to this unless the operator confirms VPS/SF-CLI access is available for Unit 4 in the same pass.

# Checklist

## Unit 1 — Manifest signal (`integrations/seo-spider/shared.ts`)
- [ ] Add `export type StructuredDataExtractionState = 'captured' | 'not-captured'`.
- [ ] Add `structured_data_extraction: StructuredDataExtractionState` to the `CrawlManifest` interface (`:25-39`), placed alongside `config_profile` / `export_tier`.
- [ ] Add a required `structuredDataExtraction: StructuredDataExtractionState` param to `writeManifest` options and write it into the manifest object (`:586-617`); keep `writeManifest` a pure writer with no derivation logic.
- [ ] Compute the value in `executeCrawlAndFetch` (`:632-724`) from `exportTier` + the resolved config + (later) the Unit 4 mechanism; until Unit 4 lands, the value is unconditionally `'not-captured'`.
- [ ] Verify no other `writeManifest` caller exists that the new required param would break (grep the integration).

## Unit 2 — Ingest gap representation (`spider-findings-ingest.md`)
- [ ] Add a Process rule: present `Structured Data:All` export + manifest `'not-captured'` (or absent/unknown) → emit one `data_not_available` (handler `structured-data`, reason "structured-data extraction not captured"), and skip the summary handler for that file (`:78-85,107`).
- [ ] Add `structured-data` to the conditional absent-export `data_not_available` list (`:140`).
- [ ] Document that ingest reads `manifest.structured_data_extraction` next to `manifest.status`, with absent/unknown treated as `'not-captured'` (`:74`).
- [ ] Preserve the genuine-data path (`'captured'` + rows → `structured-data-summary`) and the legitimate confirmed-zero (`'captured'` + empty → coverage note).
- [ ] Confirm no allow-list edit needed (`data_not_available` already present at `:153`).

## Unit 3 — In-repo verification
- [ ] `integrations/tests/seo-spider-shared.test.ts`: assert `writeManifest` emits `structured_data_extraction` and that the default path yields `'not-captured'` (`:109-146`).
- [ ] `integrations/tests/seo-spider.test.ts`: assert `pull` and `resolve` manifests both carry the field on the ambient-config path.
- [ ] `integrations/tests/seo-spider-subroutines.test.ts`: extend the conditional-gap contract for structured data — captured+rows → summary; not-captured+present → gap; absent → gap; captured+empty → confirmed zero.
- [ ] Add/extend fixtures under `integrations/tests/fixtures/seo-spider/` for a populated and an empty `structured_data_all.csv` if not already present.
- [ ] `bun run hooks:typecheck` passes for the `shared.ts` change.

## Unit 4 — Faithful capture (verification-gated)
- [ ] Run the explicit SF CLI discovery step; record whether a direct extraction switch exists. Do not assume one.
- [ ] Direct-switch path: emit the flag for tab-requesting tiers in `buildScreamingFrogCommand`, test the command string, set the Unit 1 predicate to `'captured'` when the flag is emitted.
- [ ] Profile path: add a typed framework structured-data profile-name config field, inject it via `--config` for full tier when no explicit `--config` is given, set the Unit 1 predicate to `'captured'` only for that exact profile.
- [ ] Land the mechanism in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so `pull` and `resolve` inherit it; no wrapper duplication (`:109-151,484-518`).
- [ ] Add a command-construction test for whichever mechanism wins; cover that other tiers are unchanged.
- [ ] Faithful-capture acceptance: a crawl of a site genuinely serving JSON-LD shows rows in `structured_data_all.csv` and clears the finding (real or fixture-equivalent).
- [ ] **Gate:** if discovery/provisioning cannot be verified in-pass, stop Unit 4, keep the predicate at `'not-captured'`, ship Units 1–3, and record capture as an explicit staged follow-up.

## Regression / preservation
- [ ] `core` and `extended` tier command construction unchanged (`integrations/tests/seo-spider-shared.test.ts:186-215`).
- [ ] `structured-data-summary` / `structured-data-detail` severity and fixability rows untouched (`spider-findings-triage.md:67,137,191`).
- [ ] No existing `CrawlManifest` field or downstream reader altered beyond the additive field.
- [ ] No real structured-data finding suppressed.

## Rebuttal Addendum

This answers Codex's independent implementation position only (not its rebuttal). Measured against the same live `seo-spider` and `test-audit-technical-seo` surfaces.

**Where we converge (the load-bearing calls).** We agree on everything structural, and that convergence is itself evidence the path is right: the manifest is the cross-layer carrier (not an all-empty-CSV heuristic, not export-tier intent); the change lands in the shared `executeCrawlAndFetch` path so `pull` and `resolve` both inherit it (`integrations/seo-spider/commands/pull.ts`; `integrations/seo-spider/commands/resolve.ts`); ingest keys off the manifest field *before* the `structured-data` summary handler runs and also adds `structured-data` to the absent-export `data_not_available` list (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:107,140`); triage is untouched (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`); Fork B's discovery step is blocking and the named-profile outcome is the realistic one; and the same three `integrations/tests/` files are the verification surface. We also independently landed on the *same* truth-source rule and on rejecting a three-state `unknown` union — Codex argues `false`/`unknown` cannot distinguish known-disabled from not-verified, and my position folds absent/unknown → not-captured at the ingest-reading layer; these are the same decision from two directions.

**The one real disagreement — my own Simpler Alternative over-reaches, and Codex is right to hold the planning line.** My Simpler Alternative recommends *defaulting* to honesty-only and "split capture into its own VPS-gated follow-up issue." Codex's Simpler Alternative refuses that: honesty-only "is only acceptable as the planning-approved bounded fallback if the Screaming Frog extraction mechanism cannot be verified during implementation… It should not be presented as the successful end state." Codex has the stronger argument here, and it is grounded in the approved decision, not an ideal: the planning synthesis explicitly closed this exact fork — "Claude conceded the framing… both halves sit in the main workstream, and honesty-only is a *bounded fallback* triggered solely if the Screaming Frog extraction mechanism cannot be verified" (`planning/plan.md`, `## Judge Synthesis`/`## Decision`). My "default to honesty-only + separate follow-up issue" framing quietly re-demotes capture to optional, which is the precise move the planning phase rejected. I withdraw the *separate-follow-up-issue* recommendation: capture stays in this issue, deferral (if any) is gate-driven and staged in place, not spun out.

**What survives from my position, restated to fit that correction.** The operational fact stands and is not a demotion: from this checkout the SF CLI and the VPS `.seospiderconfig` state are unreachable, so honesty-only is the *probable* in-pass result — but probable-because-the-verification-gate-fails, not probable-because-we-chose-to-defer. That is exactly Codex's bounded fallback, and my Recommended Direction's Unit 4 decision gate already encodes it correctly (stop Unit 4, keep the predicate at unconditional not-captured, ship Units 1–3, record capture as staged). The drift was confined to the Simpler Alternative's wording; the execution plan itself already matches Codex.

**Where I add something Codex underweights — the inert-profile gap.** Codex's Fork B step says to pass the profile "through the existing `--config` surface," but its risk set frames the danger only as over-trusting a profile name. The sharper environmental risk is that the default audit path passes *no* `--config` at all (`.claude/workspaces/seo/blueprints/technical-seo-audit.md:65`; `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:38`), and `pull.ts` forwards `config` only when present (`integrations/seo-spider/commands/pull.ts:15`). So a provisioned, verified profile is *inert* unless full-tier crawls auto-inject it inside `buildScreamingFrogCommand` when the operator supplies none (`integrations/seo-spider/shared.ts:484-518`). Without that auto-injection, every default audit still records not-captured even after Fork B "lands." This belongs as an explicit Unit 4 acceptance, and it argues for keeping the injection inside the shared command builder rather than editing the blueprint.

**Two minor sharpenings, both synthesis-resolvable, neither blocking.**
- *Union value tokens.* Codex proposes `StructuredDataExtractionState = 'enabled' | 'not_captured'`; I proposed `'captured' | 'not-captured'`. We agree on the snake_case field name `structured_data_extraction` (matching `config_profile`/`export_tier`, `integrations/seo-spider/shared.ts:25-39`) and on a two-value non-null union. The value tokens have no host precedent — existing literal unions are single words (`'core' | 'extended' | 'full'`, `integrations/seo-spider/shared.ts:16`). I now lean to Codex's `'enabled' | 'not_captured'` because it mirrors the planning decision's own vocabulary ("enabled" / "not captured") and stays snake-consistent with the field name; my `'captured'` had a defensible semantic (it names the *outcome* the field actually gates on — did extraction run — rather than a setting toggle), but vocabulary alignment wins. Synthesis should pick one and apply it everywhere.
- *Where the value is derived.* Codex's checklist says "populate the state in `writeManifest`." I'd sharpen: derive in `executeCrawlAndFetch` (the only site that knows tier *and* resolved config *and* the Unit 4 mechanism) and pass the resolved value into `writeManifest` as an explicit option, keeping `writeManifest` a pure writer with no derivation logic (`integrations/seo-spider/shared.ts:586-617`). We want the same threading; we should locate the decision upstream of the writer.

**Net.** Adopt Codex's framing discipline (capture in-issue, gate-driven fallback, no separate follow-up issue) over my Simpler Alternative; keep my Unit-ordering and the explicit inert-profile / auto-injection acceptance; resolve the two micro-forks (`'enabled' | 'not_captured'`; derive in `executeCrawlAndFetch`) at synthesis. No remaining fork needs the operator.

## Addendum Log

- Initial independent implementation position written against the approved planning decision and the live `seo-spider` / `test-audit-technical-seo` surfaces. Recommends honesty-first ordering (Units 1–3 fully in-repo and verifiable here; Unit 4 capture verification-gated), with honesty-only as the probable in-pass deliverable from this checkout and capture staged as an explicit follow-up if the SF CLI / VPS mechanism cannot be verified. Codex position and the rebuttal round are pending.
- Rebuttal addendum written against Codex's independent implementation position. Concedes that this file's Simpler Alternative over-reached by recommending a separate VPS-gated follow-up issue; adopts Codex's planning-faithful framing (capture stays in-issue, honesty-only is a gate-driven bounded fallback, not a default). Retains the inert-profile / auto-injection acceptance as a value-add Codex underweighted, and flags two synthesis-resolvable micro-forks (union value tokens `'enabled' | 'not_captured'`; derive the value in `executeCrawlAndFetch` keeping `writeManifest` pure). No operator-level fork remains. Codex's rebuttal not read.
