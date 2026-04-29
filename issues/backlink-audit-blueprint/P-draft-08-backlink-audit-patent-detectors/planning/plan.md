# Planning Plan — 08 backlink-audit-patent-detectors

## User Intent Snapshot

**Requested change.** Encode the four patent-bound detection passes — surge detection, context fingerprint, source topicality, branded share — as framework subroutines that bind directly to entries in [02]'s patent kit and emit structured findings for [12]'s renderer to consume.

**Outcome sought.** Each detector reads classified anchors (from [06]) plus referring-domain data, applies its patent-grounded heuristic, emits a structured finding object with patent citation, evidence rows, and severity. Detectors do not render prose — that's [12]'s job. Every finding's citation resolves through `kit/patent-reference/INDEX.md` ([02]).

**Why this matters now.** These four detectors are the analytical heart of the blueprint. Without them, the report has no patent-grounded findings, only bucket distributions. The Buffalo run hand-drove all four; this sub-issue makes them framework subroutines.

**Constraints and exclusions.**
- One subroutine per patent-pattern, not one mega-detector.
- Findings emit citation_keys (from [02]'s INDEX), not free-text patent strings. The renderer resolves keys at render time.
- Detectors run on the target AND on each competitor (so [07]'s benchmark can include patent-pattern comparisons).
- No percentage-target prescriptions in detector output. Findings describe pattern presence and severity, not "you should be at X%."
- Heuristic thresholds are documented in subroutine config and grounded against the canonical fixture before locking.

**Decision trigger.** Both consultants agree the four subroutine contracts, the finding output shape, the threshold-derivation rule, and the runs-on-competitors-too dispatch. User approves before I-draft.

## Scope

In scope (four subroutines):

- `subroutines/analysis/patent-surge-detection` — temporal-clustering check (US 8,577,893 + US 8,407,231). Detects sudden inbound count surges within narrow first-seen windows.
- `subroutines/analysis/patent-context-fingerprint` — rare-word context collapse (US 8,577,893). Detects near-clone permutation clusters.
- `subroutines/analysis/patent-source-topicality` — body-vs-anchor topicality (US 7,603,345 + US 10,235,423). Flags off-topic anchors and low-quality source-domain blurbs.
- `subroutines/analysis/patent-branded-share` — branded-share ratio (US 6,285,999). Computes branded-share and editorial-citation gap.

Out of scope:

- The patent kit itself ([02]).
- Service-page coverage and sanity checks ([09]).
- The diff vs prior run ([10]).
- Disavow tail building ([11]) — though it consumes `patent-source-topicality` output.
- Renderer logic ([12]).
- Validators ([13]).

## Non-goals

- Do not produce prose findings here. Findings are structured objects.
- Do not output recommendations. The detectors describe; the report explains.
- Do not bake percentage prescriptions into detector logic. The branded-share detector reports the ratio plus the editorial-citation gap; it does not assert "this is too low."

## Deliverables

**Finding shape** (the contract every detector emits):

```typescript
interface PatentFinding {
  detector_id: string;          // "patent-surge-detection", etc.
  citation_keys: string[];      // from kit/patent-reference/INDEX.md
  severity: "info" | "low" | "medium" | "high" | "critical";
  scope: "target" | "competitor";
  competitor_slug?: string;     // present when scope == "competitor"
  pattern_name: string;         // human-readable label
  evidence: {
    rows: AnchorRow[] | ReferringDomainRow[];   // the actual anchors/domains supporting the finding
    metrics: Record<string, number>;            // surge window, density, ratio, etc.
  };
  caveat?: string;              // pulled from kit when the bound patent's claim is interpretive
}
```

**Per-detector heuristics** (each detailed in its `SUBROUTINE.md`):

1. `patent-surge-detection` — sliding window over `first_seen` dates. Configurable window size (default 14 days) and surge threshold (default >2× the per-day median for the surrounding 90 days). Bound to US 8,577,893 + US 8,407,231 (both speculative-mapping flagged in kit).

2. `patent-context-fingerprint` — for each anchor, look at 5-token surrounding text from referring URL (or referring page snippet if available). Cluster anchors whose surrounding text shares ≥3 of 5 rare tokens (defined as tokens with corpus frequency below configurable cutoff). Bound to US 8,577,893 (speculative-mapping flagged in kit).

3. `patent-source-topicality` — compare anchor's apparent topic (from cluster_id or anchor token analysis) against the referring_domain's apparent topic (from referring-domain text/title where available). Flag mismatches. Bound to US 7,603,345 + US 10,235,423.

4. `patent-branded-share` — compute branded count / total count. Compute editorial-citation gap = (branded count) - (naked URL count + exact match count). No percentage targets. Bound to US 6,285,999.

**Threshold derivation rule:**

Each subroutine declares thresholds in its config. Defaults are derived from the canonical fixture's seeded patterns: a threshold should fire on the seeded pattern and not fire on the seeded clean baseline. Document the derivation in each subroutine's `## Threshold derivation` section.

**Competitor dispatch:**

Each detector runs once per `BacklinkPull` (target + each competitor's pull). Findings tag scope and (where applicable) competitor_slug. The benchmark in [07] consumes findings cross-target.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `kit/patent-reference/INDEX.md` ([02]).
- `kit/fixtures/canonical-pull/README.md` ([05]).
- The Buffalo run's hand-driven analysis prose for what the patent findings should look like.

## Findings (initial)

- Surge and context-fingerprint both bind to US 8,577,893 (Patterson/Haahr "Ranking based on reference contexts"); the kit entry must mark both bindings. Surge also binds to US 8,407,231 (Document scoring based on link-based criteria).
- Source-topicality binds to two patents; its evidence list will include both anchor rows and referring-domain rows.
- Branded-share is the simplest detector but the most dangerous to misuse — its ratio invites percentage-prescription thinking. The output shape must be ratio + gap, with explicit no-prescription text.

## Decision framing

Three real decisions:

1. **Severity vocabulary.** Recommend five levels: info / low / medium / high / critical. The renderer maps severity to report-section emphasis. Five levels distinguishes "noticed but unremarkable" from "should be in the executive summary."

2. **Threshold derivation discipline.** Recommend that each subroutine documents the exact fixture cluster that calibrates its threshold, and the threshold value gets exercised in [13]'s test corpus. This prevents thresholds from drifting silently across maintenance passes.

3. **Detector independence.** Should detectors be able to read other detectors' findings? Recommend no — each detector reads only `BacklinkPull` + classified anchors. Cross-detector synthesis is the renderer's job. This keeps the detectors as pure functions over data.

## Detailed checklist

**Workstream A — Surge detector.**
- [ ] `subroutines/analysis/patent-surge-detection/SUBROUTINE.md`. Sliding-window contract. Threshold derivation against fixture surge cluster. Citation keys: `us-8577893`, `us-8407231`.
- [ ] Output: PatentFinding with severity scaled by surge magnitude.
- [ ] Caveat string sourced from US 8,577,893 kit entry (speculative mapping).

**Workstream B — Context fingerprint detector.**
- [ ] `subroutines/analysis/patent-context-fingerprint/SUBROUTINE.md`. Rare-token cluster contract. Threshold derivation against fixture context-fingerprint cluster. Citation key: `us-8577893`.
- [ ] Caveat string sourced from US 8,577,893 kit entry.

**Workstream C — Source topicality detector.**
- [ ] `subroutines/analysis/patent-source-topicality/SUBROUTINE.md`. Anchor-vs-source topic matching. Threshold derivation against fixture off-topic cluster. Citation keys: `us-7603345`, `us-10235423`.

**Workstream D — Branded share detector.**
- [ ] `subroutines/analysis/patent-branded-share/SUBROUTINE.md`. Ratio + gap output. Citation key: `us-6285999`.
- [ ] Subroutine documentation explicitly states no percentage prescriptions in output.

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register all four.

**Workstream F — Verification.**
- [ ] Each detector fires on the corresponding seeded fixture cluster.
- [ ] Each detector does not fire on the clean editorial cluster.
- [ ] Findings include citation_keys that resolve through `kit/patent-reference/INDEX.md`.
- [ ] Caveat strings present where bound patent kit entries flag speculative mapping.
- [ ] Each detector runs on target and competitors; findings tag scope correctly.
- [ ] No percentage-target prescriptions in any output.

## Acceptance criteria

This sub-issue lands when:

1. Four subroutines exist under `subroutines/analysis/` and are registered.
2. Each emits PatentFinding objects with citation_keys, severity, scope, evidence.
3. Citation keys resolve through `kit/patent-reference/INDEX.md`.
4. Thresholds are documented per detector and exercised by canonical fixture.
5. Detectors run on target and competitors; scope tagged accordingly.
6. No percentage prescriptions in any detector output.

## Done means

[12]'s renderer can iterate the findings list and render each finding's prose using the bound patent kit's citation string and caveat. [13]'s source-citation validator can confirm every finding's citation_key resolves. [10]'s diff can compare findings across runs by detector_id and pattern_name.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: New sibling sub-issue [15] backlink-audit-link-grading adds an `analysis/ahrefs-spam-signals` detector that consumes Ahrefs vendor signals (SS, link_type, source_traffic, DR) as primary-source toxicity input. [08]'s detectors and [15]'s detector are complementary: patent-source-topicality reasons heuristically about anchor-vs-source topic; ahrefs-spam-signals reasons from Ahrefs' own assessment. The disavow builder in [11] consumes both. No change required to [08]'s subroutines themselves — [15] is sibling, not back-edit.
- 2026-04-29: New sibling sub-issue [16] backlink-audit-toxicity-tiering adds an `analysis/toxicity-tiering` classifier that produces a per-link 4-tier toxicity CSV grounded in the same patents that bind [08]'s detectors. The two sub-issues are complementary, not redundant: [08]'s detectors emit `PatentFinding` objects (one per detected pattern, with severity and evidence) for the renderer to surface as report findings; [16]'s classifier emits per-link `ToxicLinkRow` rows (one per inbound link, with tier and reason) for [11]'s disavow builder to consume as the primary disavow source. Both bind to `kit/patent-reference/INDEX.md`. The relationship is enumerated explicitly: `patent-source-topicality` (this sub-issue) supplies one per-pattern severity-tagged finding; `toxicity-tiering` ([16]) supplies a per-link tier assignment. The disavow builder ([11]) treats [16]'s tiers as primary and [08]'s topicality findings as augmenters requiring corroboration. No change required to [08]'s subroutines themselves — [16] is sibling, not back-edit.
