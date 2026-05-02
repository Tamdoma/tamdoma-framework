# Planning Plan — 09 backlink-audit-coverage-checks

## User Intent Snapshot

**Requested change.** Round out the backlink-audit analysis pass with two subroutines: `analysis/service-page-coverage` (cross-reference exact-match clusters against the target's service pages) and `validation/temporal-distribution-sanity` (catch the failure mode where the surge detector was skipped or miswired).

**Outcome sought.** The blueprint emits structured `CoverageFinding` observations for every exact-match cluster — including zero-coverage and one-coverage clusters that drive client-report recommendations — and a postcondition validator structurally proves that `patent-surge-detection` actually ran on temporal `first_seen` data rather than producing a clean-looking report from a skipped or misconfigured detector.

**Why this matters now.** Coverage findings drive a key client-report recommendation: "Cluster X has 12 inbound anchors but no dedicated service page." Without this subroutine the recommendation is hand-derived and unstable. The sanity check is a defensive measure against a specific past failure mode the parent seed flags — a mis-ordered or miswired surge detector that produces a report that looks fine but skipped the surge step.

**Constraints and exclusions.**
- Service-page coverage uses two sources, in order of preference: (a) the promoted `technical-seo-audit` shared pack at `.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/` *only when* it exposes concrete URL-scoped page evidence; (b) sitemap fallback via `<target>/sitemap.xml` (resolving `robots.txt` if needed). Never crawl.
- The technical-seo-audit shared pack is **not** changed in this sub-issue. The coverage subroutine adapts to whatever shape the pack already exposes today (`findings.json` URL-scoped findings).
- The temporal sanity check is a postcondition validator under `subroutines/validation/`, not an analysis detector under `subroutines/analysis/`.
- The sanity check must hard-fail the phase when surge metrics are missing, when temporal fields are absent, when `daily_counts` is empty, or when non-empty `first_seen` input was provably not counted.

**Decision trigger.** Both consultants now converge on the contract; user approves before I-draft.

## Scope

In scope:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md` — coverage observation generator.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/temporal-distribution-sanity.md` — postcondition validator (creates the new `validation/` subroutine category for this skill).
- Coordinated back-edit to `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-surge-detection.md` (and the shared `libraries/patent-finding-contract.md` metrics typing) so that surge findings carry required temporal metrics and a clean-baseline trace finding is emitted when no surge is detected.
- Registration of both new subroutines in `.claude/skills/test-audit-backlink-portfolio/SKILL.md` via `meta-update-skill-subroutines`.

Out of scope:

- Patent detectors themselves ([08] — already merged into main).
- Diff vs prior run ([10]).
- Renderer logic ([12]).
- Source-citation and anti-AI-smell validators ([13]).
- Any change to the `technical-seo-audit` skill, its consumer contract, or the promoted pack shape.

## Non-goals

- Do not crawl the target for service pages. Use only the technical-seo-audit promoted pack (when usable) or `sitemap.xml` (with `robots.txt` resolution) — never both, never broader.
- Do not turn the sanity check into a post-hoc analyst review. It is a structural assertion: did the surge detector run with the right inputs and produce required temporal evidence? Yes/no.
- Do not introduce a `critical` severity tier for `CoverageFinding`. The seed and renderer expect a `info | low | medium | high` vocabulary; `critical` would expand the renderer and diff state machines without justification.

## Deliverables

### `CoverageFinding` shape

```typescript
interface CoverageFinding {
  detector_id: "service-page-coverage";
  severity: "info" | "low" | "medium" | "high";
  cluster_id: string;
  cluster_anchor_count: number;
  coverage_status: "zero" | "one" | "covered" | "unavailable";
  service_page_count: number;
  service_page_urls: string[];
  source_used: "technical-seo-audit" | "sitemap-fallback" | "unavailable";
  unavailable_reason?: string;        // populated only when source_used === "unavailable"
  recommendation_seed?: string;       // pre-computed phrase for the renderer; populated for zero and one only
}
```

Emit one structured observation per exact-match cluster. `covered` and `unavailable` observations are kept in the stream so [10]'s diff pass can compare coverage state across runs; the renderer in [12] is the layer that filters down to `zero` and `one` for prose recommendations.

### Severity table (bound to `coverage_status`)

| `coverage_status` | `cluster_anchor_count` | severity |
|---|---|---|
| `zero` | `> 10` | `high` |
| `zero` | `[3, 10]` | `medium` |
| `zero` | `< 3` | `low` |
| `one` | `> 10` | `medium` |
| `one` | `[3, 10]` | `low` |
| `one` | `< 3` | `info` |
| `covered` | any | `info` |
| `unavailable` | any | `info` |

### Service-page sourcing rule

```
1. Try the promoted technical-seo-audit shared pack at
   .spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/findings.json.
   The pack is "usable" if it exposes concrete URL-scoped page evidence — that is,
   findings whose required `address` field carries a target-domain URL. Build the
   service-page candidate list from the distinct `address` values across URL-scoped
   findings, restricted to apex or first-level path depth and excluding obvious
   non-service paths (e.g. /blog/, /tag/, /author/).
2. Otherwise, fetch <target>/sitemap.xml (resolving the sitemap URL from
   <target>/robots.txt when present). Build the candidate list from sitemap entries,
   restricted to apex or first-level path depth.
3. If neither source yields a usable candidate list, emit one CoverageFinding per
   exact-match cluster with coverage_status = "unavailable", source_used =
   "unavailable", and a structured unavailable_reason. Do not block the phase.
```

Token matching against candidate URLs uses the cluster vocabulary already produced upstream by `analysis/anchor-cluster-keywords` (manifest-first), not re-derived tokens from anchor text. This avoids drift between cluster keyword extraction and coverage matching.

### `temporal-distribution-sanity` validator contract

```
Read PatentFinding[] produced earlier in the analysis phase.
Filter to detector_id == "patent-surge-detection".
Assert at least one finding exists (either a real surge finding or the
clean-baseline trace finding).
For each filtered finding, assert evidence.metrics contains:
  - window_start (ISO date string)
  - window_end (ISO date string)
  - daily_counts (number[], length > 0)
  - input_row_count (number, >= 0)
  - first_seen_row_count (number, >= 0)
Hard-fail with a structured reason when:
  - no patent-surge-detection finding is present                  (failure: missing-surge-output)
  - any required metric field is absent                            (failure: missing-temporal-metrics)
  - daily_counts is empty                                          (failure: empty-daily-counts)
  - first_seen_row_count > 0 AND sum(daily_counts) == 0           (failure: first-seen-not-counted)
The last condition catches the precise miswiring case where the detector ran
against ref-domain counts only and never bucketized first_seen dates.
```

### Coordinated back-edit to `patent-surge-detection` and `patent-finding-contract`

This sub-issue lands two changes in already-merged [08] code:

**1. Widen `evidence.metrics` typing in `libraries/patent-finding-contract.md`** so arrays are legal:

```typescript
metrics: Record<string, number | string | number[]>;
```

**2. Extend `analysis/patent-surge-detection.md`** so every emitted `patent-surge-detection` finding (including the new clean-baseline trace) carries a required temporal metrics object alongside the existing `surge_ratio`/`window_link_count` fields:

```typescript
// Required for detector_id == "patent-surge-detection"
{
  window_start: string;          // ISO date
  window_end: string;            // ISO date
  daily_counts: number[];        // length > 0
  input_row_count: number;       // count of rows fed into the time series
  first_seen_row_count: number;  // count of rows whose first_seen date fell within [window_start, window_end]
  // existing fields remain:
  window_days: number;
  median_lookback_days: number;
  surge_ratio: number;
  window_link_count: number;
  lookback_median_daily_count: number;
}
```

**3. Add the clean-baseline trace finding** — when the detector's existing emit condition (`surge_ratio >= 2.0 && surge_window_link_count >= 10`) is not met, emit one finding with:

```typescript
{
  detector_id: "patent-surge-detection",
  severity: "info",
  pattern_name: "no surge detected",
  evidence: {
    anchor_rows: [],
    referring_domain_rows: [],
    backlink_rows: [],
    metrics: { /* full required temporal metrics; surge_ratio reflects the observed value */ }
  }
}
```

The trace finding lets `temporal-distribution-sanity` distinguish "ran cleanly" from "didn't run." [08]'s existing severity table for non-trace findings is unchanged.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (current subroutine table; lacks `analysis/patent-surge-detection` registration in this worktree because [08] merged after this worktree branched).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-surge-detection.md` (read in main; defines the existing surge metrics: `window_days`, `median_lookback_days`, `surge_ratio`, `window_link_count`, `lookback_median_daily_count`).
- `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md` (read in main; `evidence.metrics` is currently typed `Record<string, number | string>` — strings allow date fields, but arrays are illegal until widened).
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` (promoted shared pack contains `findings.json` plus `remediation-plan.md`; URL-scoped findings expose `address`).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md` (cluster vocabulary source; coverage matching reuses this manifest, not re-derived tokens).
- The Buffalo run's coverage analysis prose (parent-seed reference).

## Findings

- The seed names a specific past failure mode — "the failure mode where a mis-ordered subroutine produces a report that looks fine but skipped the surge check" — and the only structural answer is the trace + assertion pattern. Without the trace, the validator must choose between false positives on legitimate clean baselines or false negatives on skipped detectors.
- The technical-seo-audit promoted shared pack contract documents only `findings.json` and `remediation-plan.md`. There is no dedicated service-page inventory artifact. URL-scoped findings (with required `address`) are usable as URL evidence when present, but the coverage subroutine must shape-gate that source rather than assume an inventory file.
- [08]'s existing `patent-surge-detection` emits only when a surge is detected. The current `evidence.metrics` typing of `Record<string, number | string>` admits date strings but rejects `daily_counts: number[]`. Both the trace-on-empty contract and the metrics-type widening are required.
- `coverage_status` must be a first-class enum (`zero | one | covered | unavailable`) rather than implicit from `service_page_count`. Without the enum, `unavailable` and `zero` collapse into `service_page_count === 0` and downstream consumers cannot distinguish them.
- This worktree's HEAD predates [08]'s merge into main. Implementation cannot land the back-edit until main is merged or rebased into the worktree.

## Judge synthesis

Both consultants reached the same architecture and the same set of contract refinements after rebuttal. The merged plan adopts:

- **From Codex's independent position:** shape-gating the technical-SEO source rather than assuming a named inventory file; structured `coverage_status` / `source_used` / `unavailable_reason` fields on `CoverageFinding`; emit-per-cluster instead of emit-on-flag; widened surge metrics shape with `input_row_count` / `first_seen_row_count` so the validator can catch miswiring as well as skipping; manifest-driven token matching reusing `anchor-cluster-keywords`.
- **From Claude's independent position:** the soft-binding sourcing strategy as the architectural frame; the trace-on-empty pattern from the [08] coordinated back-edit; the operational definition `first_seen_row_count > 0 && sum(daily_counts) === 0` for the "first_seen not counted" failure mode; severity-gating to prevent small-cluster severity inflation.
- **Concession from Claude's position:** the four-tier severity table including a `critical` level was severity inflation that did not appear in the seed; the merged plan keeps the simpler three-tier table from the original brief, scoped to the new `coverage_status` enum.
- **Reframing of the [08] dependency:** Codex framed it as a metrics-type widening; Claude framed it as a trace-on-empty addition. Both are required and the merged plan enumerates them as a single coordinated back-edit covering metrics typing, required temporal fields, and the clean-baseline trace finding.

## Decision

Land two subroutines plus one coordinated back-edit:

1. `analysis/service-page-coverage.md` — emits one `CoverageFinding` per exact-match cluster with the structured shape above; severity bound to `coverage_status`; soft-binding source order with sitemap fallback; manifest-first token matching against cluster vocabulary.
2. `validation/temporal-distribution-sanity.md` — postcondition validator that hard-fails on missing surge output, missing temporal metrics, empty `daily_counts`, or `first_seen_row_count > 0 && sum(daily_counts) === 0`.
3. Coordinated back-edit to `analysis/patent-surge-detection.md` plus `libraries/patent-finding-contract.md` so that surge findings (including a new clean-baseline trace) carry required temporal metrics with array support.

No `critical` severity tier on `CoverageFinding`. No change to `technical-seo-audit`. No crawling.

## Dependencies

- **Worktree must be brought up to date with main before implementation begins.** [08]'s merge commit `8fa3215 feat(08-backlink-audit-patent-detectors): finalize changes` exists in main but not in this worktree, which means `subroutines/analysis/patent-surge-detection.md` does not exist here yet. Merge or rebase main into the worktree as the first implementation step; the back-edit modifies existing files that are not yet present in this worktree.
- **No back-edit to `technical-seo-audit`.** This sub-issue depends only on the existing promoted shared pack shape; if that shape lacks usable URL evidence the coverage subroutine falls back to sitemap and never errors.
- **`analysis/anchor-cluster-keywords` cluster vocabulary is the canonical token source** for coverage matching. Reuse it; do not re-derive tokens from anchor text.

## Detailed checklist

### Workstream A — Worktree alignment (must run first)

- [ ] Merge or rebase `main` into the `worktree-09-backlink-audit-coverage-checks` branch so [08]'s `patent-surge-detection.md` and `patent-finding-contract.md` are present locally.
- [ ] Re-verify the `evidence.metrics` typing in `libraries/patent-finding-contract.md` after the merge; confirm it is `Record<string, number | string>` so the widening is needed.

### Workstream B — Coverage subroutine

- [ ] Create `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/service-page-coverage.md` matching peer subroutine frontmatter shape (see `analysis/anchor-cluster-keywords.md`).
- [ ] Document the soft-binding sourcing strategy: technical-seo-audit shared pack first (only when it exposes URL-scoped page evidence), then sitemap fallback (`sitemap.xml` with `robots.txt` resolution), then `unavailable`.
- [ ] Document the candidate filter: apex or first-level path depth only; exclude common non-service path prefixes (`/blog/`, `/tag/`, `/author/`, etc.) — list the excluded prefixes deterministically.
- [ ] Document manifest-first token matching: read the cluster vocabulary produced by `analysis/anchor-cluster-keywords` and use it as the authoritative match input.
- [ ] Specify the `CoverageFinding` shape, including `coverage_status`, `source_used`, optional `unavailable_reason`, optional `recommendation_seed`.
- [ ] Specify the severity table bound to `coverage_status`; confirm no `critical` tier.
- [ ] Specify that one `CoverageFinding` is emitted per exact-match cluster regardless of coverage state.
- [ ] Specify `recommendation_seed` population: required for `zero` and `one`; absent for `covered` and `unavailable`.
- [ ] Specify HALT conditions for missing required inputs only — never block on unavailable sources.

### Workstream C — Sanity check subroutine

- [ ] Create the `subroutines/validation/` directory under `test-audit-backlink-portfolio` (does not exist yet — this is the first validator under this skill).
- [ ] Create `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/temporal-distribution-sanity.md` with `subroutine_kind: "validation"` frontmatter.
- [ ] Specify the validator's read input: the `PatentFinding[]` produced earlier in the analysis phase.
- [ ] Specify the four hard-fail conditions: `missing-surge-output`, `missing-temporal-metrics`, `empty-daily-counts`, `first-seen-not-counted`.
- [ ] Define the `first-seen-not-counted` rule precisely as `first_seen_row_count > 0 && sum(daily_counts) === 0`.
- [ ] Specify the structured failure reason format so the orchestrator can surface it cleanly.
- [ ] Specify that the validator emits no findings on success — it is a postcondition assertion, not a finding generator.

### Workstream D — `[08]` coordinated back-edit

- [ ] Edit `libraries/patent-finding-contract.md` to widen `evidence.metrics` typing to `Record<string, number | string | number[]>`.
- [ ] Edit `subroutines/analysis/patent-surge-detection.md` to add the required temporal metrics fields (`window_start`, `window_end`, `daily_counts`, `input_row_count`, `first_seen_row_count`) for every emitted finding under this `detector_id`.
- [ ] Edit `subroutines/analysis/patent-surge-detection.md` Procedure to emit the clean-baseline trace finding when the existing emit threshold is not met. Severity `info`, pattern_name `"no surge detected"`, empty evidence row arrays, full temporal metrics object.
- [ ] Update [08]'s addendum log entry in its merged history references (in this sub-issue's planning brief addendum log, since [08]'s issue folder has been removed; cross-reference the back-edit there).

### Workstream E — Registration

- [ ] Add `analysis/service-page-coverage` to the SKILL.md subroutine table with key inputs (`ClusteredAnchorSummaryRow[]`, `target_url`, optional shared pack path) and key outputs (`CoverageFinding[]`).
- [ ] Add `validation/temporal-distribution-sanity` to the SKILL.md subroutine table with key inputs (`PatentFinding[]`) and key outputs (none — postcondition only).
- [ ] Run `meta-update-skill-subroutines` to regenerate the SKILL.md table consistently.

### Workstream F — Verification

- [ ] Coverage runs against a fixture target with a usable technical-seo-audit shared pack (mocked URL-scoped findings) → emits per-cluster findings, `source_used == "technical-seo-audit"`.
- [ ] Coverage runs against a fixture target without a usable shared pack but with a reachable `sitemap.xml` (mocked) → falls back, `source_used == "sitemap-fallback"`.
- [ ] Coverage runs against a fixture with neither source → emits per-cluster `unavailable` findings with structured `unavailable_reason`, does not block.
- [ ] Coverage produces correct severity per the table for zero, one, covered, and unavailable states across small (`< 3`), medium (`[3, 10]`), and large (`> 10`) cluster sizes.
- [ ] Coverage's `recommendation_seed` is populated only on `zero` and `one`.
- [ ] Sanity check passes after a normal [08] run with a real surge finding.
- [ ] Sanity check passes when the surge detector emits trace-only on a clean baseline (verify against the canonical fixture's clean editorial baseline expectation).
- [ ] Sanity check hard-fails when the surge detector is skipped (simulate by removing surge findings from the stream) → reason `missing-surge-output`.
- [ ] Sanity check hard-fails when surge findings exist but lack temporal metrics → reason `missing-temporal-metrics`.
- [ ] Sanity check hard-fails when `daily_counts` is empty → reason `empty-daily-counts`.
- [ ] Sanity check hard-fails when `first_seen_row_count > 0 && sum(daily_counts) === 0` → reason `first-seen-not-counted`.
- [ ] [08] back-edit verification: run the existing [08] verification step against the canonical fixture and confirm both the real surge finding (severity `critical` per [08]'s existing table) and the trace-on-empty path produce required temporal metrics.

### Workstream G — Sign-off prerequisites

- [ ] User approves the synthesized planning brief before I-draft.
- [ ] No new disagreements introduced between synthesis and approval.

## Acceptance criteria

This sub-issue lands when:

1. `analysis/service-page-coverage.md` and `validation/temporal-distribution-sanity.md` both exist under the canonical paths and are registered in `SKILL.md` via the subroutine table.
2. `CoverageFinding` matches the synthesized shape exactly (`coverage_status`, `source_used`, `unavailable_reason?`, `recommendation_seed?`) with severity in `info | low | medium | high` only.
3. Coverage emits one observation per exact-match cluster across `zero | one | covered | unavailable` states.
4. Sourcing fallback is documented and verified; no crawling.
5. The sanity validator hard-fails for all four enumerated failure modes and passes on the trace-only clean baseline.
6. `libraries/patent-finding-contract.md` admits `number[]` in `evidence.metrics`.
7. `subroutines/analysis/patent-surge-detection.md` requires the five temporal metric fields for every `patent-surge-detection` finding and emits the clean-baseline trace when the existing surge threshold is not met.
8. The verification matrix in Workstream F passes on the canonical fixture.

## Done means

The renderer in [12] can read `CoverageFinding[]` and produce service-page-coverage prose using `recommendation_seed` for `zero` and `one` states. The diff pass in [10] can compare coverage state across runs without re-deriving it from counts. The sanity check catches the seed-flagged failure mode at phase time, not at user review time, and distinguishes a skipped detector from a clean baseline.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference noted: small contract back-edit to [08]'s `patent-surge-detection` (emit trace on empty).
- 2026-04-29: Claude independent planning position written from the parent seed.
- 2026-05-02: Codex independent planning position written from `planning/plan.md` plus repository context.
- 2026-05-02: Codex planning rebuttal addendum written against Claude's independent position.
- 2026-05-02: Claude planning rebuttal addendum written against Codex's independent position.
- 2026-05-02: Synthesis pass — merged both consultant positions and rebuttals into the current brief. Adopted Codex's contract refinements (shape-gated technical-SEO source, structured `coverage_status` / `source_used` / `unavailable_reason`, emit-per-cluster, widened surge metrics including `input_row_count` and `first_seen_row_count`, manifest-driven token matching). Adopted Claude's architecture (soft-binding sourcing, trace-on-empty, severity gating). Conceded Claude's `critical` severity tier. Reframed the [08] dependency as a coordinated back-edit covering metrics typing, required temporal fields, and the clean-baseline trace. Surfaced one new prerequisite from repo inspection: this worktree predates [08]'s merge into main and must rebase before implementation begins.
- 2026-05-02: Cross-reference: [08]'s coordinated back-edit covers `libraries/patent-finding-contract.md` (metrics-type widening to admit `number[]`) plus `subroutines/analysis/patent-surge-detection.md` (required temporal metrics fields and clean-baseline trace emission). Track in [08]'s history via this addendum log since [08]'s issue folder has been removed.
