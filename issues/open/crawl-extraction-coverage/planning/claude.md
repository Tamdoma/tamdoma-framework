# Position

The seed's diagnosis is correct and both of its factual claims hold against the live code: the `full` tier requests `'Structured Data:All'` without enabling extraction (`integrations/seo-spider/shared.ts:142`, `:484-518`), and the ingest `data_not_available` rule omits structured data (`spider-findings-ingest.md:138-142`). My independent read changes the shape of the fix in one material way: **the reported symptom is a *present-but-empty* export, and neither of the seed's two ingest-side framings actually covers that case as written.** The conditional `data_not_available` rule fires only when an export is *absent* (`spider-findings-ingest.md:83,140`); the `Structured Data:All` CSV here is present, so it flows through the non-conditional `structured-data` handler (`spider-findings-ingest.md:107`) and is recorded as a confirmed `structured-data-summary` zero. Simply adding structured-data to the absent-list — the literal reading of recommendation 2 — would not change the deliverable at all for the case that was reported.

That reframing splits the work cleanly into two halves with very different cost and certainty:

- **The honesty half (acceptance 2, 3) is fully framework-owned, low-complexity, and high-certainty.** Ingest must represent an un-captured structured-data export as a gap. The only missing piece is a reliable signal, and the host codebase already gives us the right extension point: `CrawlManifest` + `writeManifest` in `shared.ts`. Triage already maps `data_not_available` to a visible `Data Gaps` entry (`spider-findings-triage.md:67,137,191`), so this half needs no triage change.
- **The faithful-capture half (acceptance 1, 4) carries the real open question.** Extraction is not represented in `shared.ts`; it is a remote Screaming Frog `.seospiderconfig` concern (`integrations/seo-spider/shared.ts:484-518`). "Enable extraction" is therefore not a one-line array edit — it depends on a mechanism we have not yet confirmed (committed config profile + always-`--config`, an SF CLI flag that may not exist, or remote-config provisioning).

My recommendation is to treat the honesty half as the guaranteed deliverable that satisfies the "never confident false-negative" intent unconditionally, and to gate the faithful-capture half on resolving Fork B rather than assuming a clean code edit exists. Even if extraction enablement turns out to need a remote/provisioning change, the audit stops lying the moment the ingest signal lands — which is the actual harm the operator reported.

# Recommended Direction

**1. Add a structured-data-extraction signal to the crawl manifest (Fork A → manifest, not heuristic).** Record on `CrawlManifest` (`integrations/seo-spider/shared.ts:25-39`) whether structured-data extraction was enabled for this crawl, and populate it in `writeManifest` (`:586-617`). Prefer this over the all-empty heuristic: the heuristic mislabels a site that genuinely has zero structured data on every page as a data gap, and it bakes a guess into the ingest layer instead of stating a fact at the layer that actually knows. The manifest field is the host-native cross-layer contract and makes the seed's recommendation 3 concrete.

**2. Ingest emits `data_not_available` for the un-captured case, keyed off that signal.** In `spider-findings-ingest.md`, when the `Structured Data:All` export is present but the manifest says extraction was not enabled, emit one `data_not_available` finding (handler `structured-data`, reason "extraction not enabled / not captured") instead of running the summary handler that produces the confirmed zero. Keep the genuine-extraction path unchanged: when extraction was enabled, the handler emits `structured-data-summary` exactly as today. Also add `structured-data` to the absent-export conditional list (`spider-findings-ingest.md:140`) so a *missing* export is a gap too — that closes the seed's literal point without it being the load-bearing fix.

**3. No triage change.** `data_not_available` already triages to `info` / `external` and lands in `Data Gaps` (`spider-findings-triage.md:137,191,67`); `structured-data-summary` rows stay untouched. Call this out explicitly so synthesis does not invent triage edits and so the "do not weaken existing structured-data rules" constraint is provably honored.

**4. Resolve Fork B before committing to the capture half; do not assume an SF CLI extraction flag.** Verify against the installed Screaming Frog CLI whether structured-data extraction can be turned on without a saved config. If it cannot, the honest options are a committed `.seospiderconfig` profile that the crawl always loads via `--config`, or a documented remote-config requirement. Whichever wins must land in the shared `EXPORT_TIER_FLAGS` / `buildScreamingFrogCommand` surface so `pull` and `resolve` both inherit it (`integrations/seo-spider/commands/resolve.ts:10-17`).

**5. Keep generalization deferred (Fork C).** Fix structured-data faithfully now; rely on the already-generic `data_not_available` representation for the gap. Only generalize "every opt-in-extraction tab declares its extraction dependency" if it falls out cheaply from the manifest-signal shape — do not redesign the tier model speculatively (YAGNI; the seed scopes broad generalization as "secondary and systemic," not required).

# Risks

- **Fork B has no in-repo solution.** If SF extraction genuinely requires a saved `.seospiderconfig` and the framework ships none, the capture half pulls in a remote-provisioning dependency that the issue's "framework-owned only" constraint did not anticipate. Mitigation: land the honesty half independently (it is fully in-repo) so the audit stops emitting false negatives even if capture enablement is staged separately or documented rather than coded.
- **Manifest signal must fail safe.** If the signal is absent or unknown for an older crawl, ingest should treat structured-data as un-captured (gap), not as a confirmed zero. A signal that defaults to "enabled" would re-introduce the exact false-negative. Mitigation: define the absent/unknown signal as gap-producing.
- **Heuristic temptation.** Under time pressure the all-empty heuristic looks cheaper because it needs no crawl-layer change. It trades the operator's reported failure (false confirmed-absent) for a quieter one (false gap on genuinely-empty sites) and hides a guess in ingest. Mitigation: prefer the manifest signal; only fall back to the heuristic if a manifest change is rejected, and label it as a heuristic if so.
- **Capture fix not inherited by `resolve`.** If extraction enablement is wired into `pull` only, the verification re-crawl (`resolve.ts`) keeps failing acceptance 4. Mitigation: land it in the shared crawl-command surface, not a per-command path.

# Simpler Alternative

Honesty-only, capture deferred. If the phase wants the smallest change that kills the reported harm: ship the manifest signal + the ingest `data_not_available` reclassification (Recommended Direction 1–3) and explicitly defer the extraction-enablement half to a follow-up once Fork B is verified. This satisfies acceptance criteria 2 and 3 fully and in-repo, and converts acceptance 1 and 4 from "confident false negative" to "honest, visible data gap" — which is the framework intent the seed actually invokes. It is a strictly smaller, fully framework-owned surface than attempting the remote SF-config change in the same pass. I would still pursue the capture half, because an honest gap is not the same as a cleared finding, but if only one half can land now, this is the half that removes the lie.

# Checklist

- [ ] Add a structured-data-extraction-enabled signal to `CrawlManifest` and populate it in `writeManifest`, defaulting absent/unknown to "not captured" (`integrations/seo-spider/shared.ts:25-39,586-617`).
- [ ] Ingest emits `data_not_available` (handler `structured-data`) for a present-but-unextracted export and preserves the `structured-data-summary` path when extraction was enabled (`spider-findings-ingest.md:107`).
- [ ] Add `structured-data` to the absent-export conditional `data_not_available` list (`spider-findings-ingest.md:140`).
- [ ] Verify no triage change is needed; `structured-data-summary` and `data_not_available` rows stay as-is (`spider-findings-triage.md`).
- [ ] Resolve Fork B against the installed SF CLI before editing `buildScreamingFrogCommand`; land any enablement in the shared crawl-command surface so `pull` and `resolve` both inherit it.
- [ ] Verification: genuine-JSON-LD site clears the finding; un-captured crawl reports a structured-data gap; existing structured-data severity/fixability unchanged.

## Rebuttal Addendum

Pending Codex's independent position.

## Addendum Log

- Initial independent planning position written from the seed and the grounded live `seo-spider` / `test-audit-technical-seo` surfaces. Key independent move: the reported symptom is a present-but-empty export that the seed's literal recommendation 2 does not cover, so the fix splits into a fully-in-repo honesty half and a Fork-B-gated capture half; manifest signal preferred over the all-empty heuristic.
