# Plan: competitor-brand-names

Debate: off (`debate: "no"`). Synthesized directly from brief.md, design.md, and live surfaces.

## Decisions

- **D1 — Vocabulary schema.** `seo/[site_slug]/target-vocabulary.yaml` gains an optional `competitor_brands` map keyed by registrable domain (apex host): `competitor_brands: { "<apex>": { brands: [string], source: "<short note>" } }`. Entries are operator-editable and never overwritten by extraction.
- **D2 — Manifest import.** `prep/target-resolution.md` imports `competitor_brands` verbatim into `manifest.competitor_brands`, preserves unknown entries for sites not in this run, and HALTs `MISSING_COMPETITOR_BRANDS` naming the host when a pulled competitor (`manifest.competitors[]` host, or side `manifest.json` target_url fallback per `resolveCompetitorHost`) has no entry. The HALT is gated on `manifest.pulled_at`: it fires only on the analysis phase's post-pull re-dispatch after extraction ran, never at setup where CSV-mode competitor folders already exist and extraction has not run (check.fix correction of the earlier "cannot fire during pull" wording).
- **D3 — Classifier source.** `competitorTokens` in `scripts/lib/pull-rebuild.ts` reads brand tokens only from `manifest.competitor_brands[apex].brands`; the side-manifest `brand_tokens` read and the second-level domain-label fallback are deleted (criterion 5's "domain-label-only brand detection is deleted"). A competitor with no imported entry classifies with `brand_tokens: []`. `verify-canonical-pull-fixture.py` keeps oracle parity: same `competitor_brands` source, secondLevel fallback removed.
- **D4 — `&`/`and` normalization.** `stripFreeText` normalizes `&` to ` and ` in both anchor text and token patterns before matching (documented in `libraries/free-text-stripping.md`). Existing word-boundary regex unchanged. A text form that names only the web address still leaves a non-branded residual because the domain strip runs first and the brand hit list is consulted only on brand evidence.
- **D5 — Extraction is an analysis-phase agent step.** In `subroutines/phases/whole-skill-analysis.md`, a new step between "resolve run_root" and the rebuild invocation: for each pulled competitor folder, derive brand names from the resolved host and that competitor's own anchor texts, append `competitor_brands` entries with a short source note to `seo/[site_slug]/target-vocabulary.yaml` (missing only — operator and replay entries win), then re-dispatch `prep/target-resolution` to re-import the vocabulary into the manifest. Pull-phase classification keeps working because absent entries degrade to `[]` (D3); the pull-phase competitor classification is a transient return value, so correctness lands at the analysis rebuild. This placement satisfies criterion 5: extraction is inside the recorded `route: analysis` session and is replayed from the new recording.
- **D6 — One brand-share denominator.** The branded-share finding's `branded_share` for target scope reads `analysis/shares.json.brand_share` verbatim; for competitor scopes it computes branded-refdomain sum over all refdomain sums from that pull's classified anchors (same formula, no persisted shares file exists for competitors). `total_legitimate` remains emitted as a metric but no longer feeds `branded_share`. `competitor-benchmark.md`'s `branded_share_vs_competitor_median` observation documents `shares.json` as the target-side source. Diff (D7) reads the same value.
- **D7 — Diff counting disclosure.** `run-diff.ts` accepts prior `schema_version` 1 or 2 (`EXPECTED_PRIOR_SCHEMA_VERSION` becomes a set check; `PRIOR_SCHEMA_VERSION` still refuses 0/absent and ≥3). `RunDiff.brand_share` gains `counting_changed: true` and `counting_note` only when the prior pack reports version 1; both numbers stay under `current`/`prior` and no gained/lost wording exists anywhere in the value. `libraries/run-diff-contract.md` and `subroutines/analysis/diff-vs-prior-run.md` document the field; `render-team-report.md`/`render-client-report.md` add one rendering instruction: when `counting_changed` is present, print the counting-changed notice with both numbers and never a links-gained/lost line.
- **D8 — findings schema_version → 2.** `findings-consolidate.md` `BacklinkAuditFindings.schema_version` becomes `2` (interface + build step). `shares.json` `schema_version` stays 1 — the brief versions findings, not shares.
- **D9 — Recording mechanics.** `capture-audit.ts` gains a `site/` mirror under `recordings/<case>/`: seed copies a `site/target-vocabulary.yaml` fixture from the pull-slice dir into `<consumer>/seo/[site]/target-vocabulary.yaml`, records `site-input/` and `site-output/` trees run-adjacent. The analysis-happy seed vocabulary carries an operator-authored `competitor_brands` entry for one pulled competitor, so the recording proves operator-edit-wins (criterion 1) and extraction-fills-missing (the other competitor) in one capture. `replay.ts` gains `siteInputFiles()`, `siteOutputFiles()`, `seedSiteTree(root)`, and `overlayExtraction(runRoot, root)`: write recorded `site-output` files under `seo/[site]/` and merge `competitor_brands` from recorded `output/manifest.json` into the seeded manifest before the rebuild stage runs. Both analysis recordings are re-captured; `analysis-second` inherits brands through the re-promoted run-1 manifest + vocabulary (no re-extraction — criterion 1's replay reuse).
- **D10 — Slice additions.** `pull-slice` gains a second competitor folder (`fixture-rival-two-test` / `fixture-rival-two.test`, minimal 3 CSVs) so "missing entry" and "operator entry wins" are exercised on different competitors; `fixture-rival-test/anchors.csv` gains one row whose anchor text matches the extraction-derived brand so the replayed rebuild produces ≥1 branded competitor row. Slice manifests drop `brand_tokens` (D3 makes them dead). Both slices' seed vocabulary fixtures added under `pull-slice*/site/target-vocabulary.yaml`; `pull-slice-second`'s seeds `competitor_brands` already populated (post-run-1 state).
- **D11 — Brief/design conflict note (for review).** Brief's importer subject is "the analysis agent … saved in a `competitor_brands` section of the site vocabulary file that `subroutines/prep/target-resolution.md` loads"; D5 places extraction inside the analysis route because the spine can only record the analysis session (pull route is unrecorded and pulls are paid). Consequence: the pull phase's transient competitor classification runs without brands on first runs. Recorded for review; design's spine-replay constraint wins.

## Read-first paths

- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` — `stripFreeText`, `classifyAnchors`, `competitorTokens`, `resolveCompetitorHost`, `writeTargetOutputs` (shares.json writer).
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts` — `readPriorPack` schema check, `RunDiff.brand_share`.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md` — vocabulary schema + manifest import.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md` — dispatch order for the extraction step.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/{anchor-classification,competitor-benchmark,patent-branded-share,findings-consolidate,diff-vs-prior-run}.md`, `libraries/{free-text-stripping,run-diff-contract,patent-finding-contract}.md`, `subroutines/data/csv-normalise.md`, `subroutines/report/render-{team,client}-report.md`.
- `.claude/hooks/tests/backlink-audit-spine.test.ts`, `.claude/hooks/tests/fixtures/backlink-audit-spine/{replay.ts,scripts/capture-audit.ts}` — replay/record seam.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice{,-second}/` — scrubbed slices; `scripts/verify-canonical-pull-fixture.py` — python oracle.
- `.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` — tmp-workspace entry-invocation pattern to reuse.

## Needed interfaces

- `manifest.competitor_brands: Record<string, { brands: string[]; source: string }>` — keyed by apex host.
- `RunDiff.brand_share` → `{ current, prior, delta, counting_changed?: true, counting_note?: string }`.
- `stripFreeText(anchor, domainTokens, brandTokens)` — signature unchanged; `&`→` and ` normalization inside.
- `replay.ts` additions per D9 (`seedSiteTree`, `overlayExtraction`, `siteInputFiles`, `siteOutputFiles`).

## File/criterion checklist

### Wave 1 — product code + docs (planned tests already committed and red)

**W1a — classifier + vocabulary/manifest plumbing** (owns: `scripts/lib/pull-rebuild.ts`, `subroutines/prep/target-resolution.md`, `subroutines/phases/whole-skill-analysis.md`, `subroutines/phases/whole-skill-pull.md` scope note, `libraries/free-text-stripping.md`, `subroutines/analysis/anchor-classification.md`, `subroutines/data/csv-normalise.md` doc line, `scripts/verify-canonical-pull-fixture.py`, `kit/fixtures/pull-slice*/` slices + `site/target-vocabulary.yaml` seeds)
- Add `&`→` and ` normalization in `stripFreeText` (D4).
- `competitorTokens`: read `manifest.competitor_brands[apex].brands ?? []`; delete side-manifest `brand_tokens` read and secondLevel fallback (D3).
- target-resolution.md: `competitor_brands` schema, import into manifest, `MISSING_COMPETITOR_BRANDS` HALT, template gains the section (D1/D2).
- whole-skill-analysis.md: extraction + target-resolution re-dispatch step before rebuild (D5).
- Slices per D10; python verifier parity per D3.
- Proves criteria 1, 2, 5 (classifier half).

**W1b — share/findings/diff semantics** (owns: `subroutines/analysis/patent-branded-share.md`, `competitor-benchmark.md`, `findings-consolidate.md`, `diff-vs-prior-run.md`, `libraries/run-diff-contract.md`, `scripts/lib/run-diff.ts`, `subroutines/report/render-team-report.md`, `render-client-report.md`)
- Finding denominator → branded refdomains / all refdomains; target scope reads `shares.json` (D6).
- `schema_version: 2` in findings-consolidate (D8).
- Prior schema_version 1|2 accepted; `counting_changed` disclosure (D7).
- Proves criteria 3, 4.

### Wave 2 — recording machinery + re-capture (depends on W1a + W1b landed; single unit, owns `capture-audit.ts`, `replay.ts` test-support additions already committed, `recordings/*`, spine test residual greens)
- Extend `capture-audit.ts` site seed/record (D9); re-capture `analysis-happy` then `analysis-second` (`bun .claude/hooks/tests/fixtures/backlink-audit-spine/scripts/capture-audit.ts [--case analysis-second]`; requires clean committed tree).
- Existing spine assertions updated to `schema_version: 2` go green on the new recordings.
- Proves criteria 1, 4, 5 end-to-end.

Wave 2 is serial-solo-safe work done inside implement; every wave above holds ≤3 units. Units in wave 1 are disjoint in owned paths and share no test resource (W1a runs the entry on tmp workspaces; W1b edits docs + run-diff lib only — its runtime proof is the spine test in wave 2).

## Proof map (criterion → test → command → failure caught → size → rerun trigger)

- **C1** (saved names, source note, manifest import, replay reuse, operator edit wins): spine replay tests "extraction output feeds branded matching", "recorded vocabulary preserves operator entry verbatim", and analysis-second "input manifest carries competitor_brands". Command: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`. Catches: extraction skipped/overwritten, manifest not carrying brands, replay not seeding site tree. Size: minutes (selftest member; targeted run is seconds). Rerun: any change to capture/replay/slice or vocabulary schema.
- **C2** (5 brands branded; testimonial/PBN/truncated not; `&`/`and`; word boundaries): `test/competitor-brand-matching.test.ts` (new) — rebuild entry on tmp workspaces per case. Command: `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/` (`test:ahrefs-env-runner` member; file lives under `scripts/test/` per standing design). Catches: missing brands source, leftover domain-label fallback, absent `&` normalization, boundary regressions. Size: seconds. Rerun: classifier or fixture changes.
- **C3** (one denominator everywhere): spine test asserts recorded target `patent-branded-share` finding `metrics.branded_share` equals fresh `analysis/shares.json.brand_share` equals recorded `diff.json.brand_share.current`; pull-rebuild.test.ts existing shares test stays. Command: spine test (minutes) + `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` (seconds). Catches: total_legitimate denominator, stale finding metric, diff divergence. Rerun: share computation or finding metric changes.
- **C4** (v2 findings; v1 prior disclosed, both numbers, never gained/lost): spine test "v1 prior discloses counting change" flips recorded prior-pack `schema_version` to 1 (existing in-test mutation pattern, same as the v0 refusal case) and asserts `counting_changed`; recorded analysis-second findings carry `schema_version: 2`. Command: spine test. Catches: refusal on v1, missing disclosure, version not bumped. Rerun: diff contract or findings schema changes.
- **C5** (replayed extraction → real branded matching → feeds next stage; domain-label detection deleted): the C1/C2 tests plus spine test "competitor pull has ≥1 branded classified row after extraction overlay" and "no side-manifest or domain-label fallback" — the latter proven by a competitor anchor carrying the bare domain label string with no `competitor_brands` entry classifying non-branded in `competitor-brand-matching.test.ts`. Commands as above. Rerun: extraction step or rebuild changes.

Existing `checks` (`cheap`/`verify`) already reach both test files via `framework:verify` (`test:ahrefs-env-runner`, `test:backlink-audit-spine` inside `selftest`/cheap). No new proof machinery needed.

### Observed planning reds (2026-10-15, this worktree)

- `akrogon run-check --name 'competitor-brand-matching criterion tests' -- bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/competitor-brand-matching.test.ts`: 8 fail / 1 pass. `Expected: "branded" / Received: "other-spam"` on all real-name anchors; `Expected: not "branded"` fails on the bare label anchor (live `[secondLevel]` fallback). PBN/truncated negatives pass on the fallback-free path.
- `akrogon run-check --name 'backlink-audit-spine criterion tests rerun' -- bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`: 9 fail / 33 pass — `schema_version Expected 2 Received 1` (known-good, promotion, prior-pack assertions); site trees absent for extraction tests; `counting_changed Expected true Received undefined`; branded-share finding `Expected 0.16666666666666666 Received 0.24324324324324326` (the `total_legitimate` denominator bug reproduced against `shares.json`).

## Env/grants

`akrogon status` shows no `Missing:` env names; `env_names: []`. Re-capture uses the operator Claude Code login on this machine (readiness proof `claude -p … session 6dce2365`, 2026-10-12): no grant or produces entry required.

## Restart boundaries

Re-capture (the slow step) is bounded per case: `capture-audit.ts` refuses a dirty tree, writes only `recordings/<case>/`, and cleans its evidence dir + trust key on exit. A failed `analysis-happy` re-capture leaves no committed residue; `analysis-second` re-runs only after run-1's recording is committed.

## Affected docs

- `libraries/free-text-stripping.md` — `&`→`and` normalization rule.
- `libraries/run-diff-contract.md` — accepted prior versions + `counting_changed` semantics.
- `subroutines/prep/target-resolution.md`, `subroutines/phases/whole-skill-analysis.md`, `whole-skill-pull.md`, `analysis/anchor-classification.md`, `competitor-benchmark.md`, `patent-branded-share.md`, `findings-consolidate.md`, `diff-vs-prior-run.md`, `data/csv-normalise.md`, `report/render-team-report.md`, `render-client-report.md` — one-line rule changes per decisions above.
- `.claude/hooks/tests/fixtures/backlink-audit-spine/README.md` — new recording layout note (site/ trees).
- `kit/fixtures/pull-slice*/PROVENANCE.md` — added competitor/anchors/vocabulary provenance line.
- No agent `.md` or operator doc beyond the skill's own subroutine/library files is affected.
