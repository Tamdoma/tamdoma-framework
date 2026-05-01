# Planning Plan — 06 backlink-audit-classification

## User Intent Snapshot

**Requested change.** Encode the five-bucket anchor taxonomy and the service-intent keyword clustering as framework subroutines hosted under the existing backlink audit skill, replacing the ad hoc Python script that drove the Buffalo Exterminators run.

**Outcome sought.** Every anchor row gets classified into exactly one of five buckets (Branded, Naked URL, Exact Match, Generic, Other/Spam). Within `other-spam`, a typed discriminator distinguishes deliberate Spam from un-classifiable Other, so downstream consumers ([12] reports, [07] competitor benchmark, [10] diff, [13] validators) can split Spam out deterministically without re-implementing the rule. Exact Match anchors are clustered by service intent driven by the per-target manifest's `cluster_taxonomy`. Both classifiers are deterministic and reproducible.

**Why this matters now.** Classification is the foundation for [07] (competitor benchmark), [08] (patent detectors — surge and branded share both run on classified data), [10] (diff vs prior run), [12] (report rendering), and [16] (toxicity tiering). If classification is ad hoc here, the same ambiguity propagates everywhere downstream.

**Constraints and exclusions.**
- Spam is broken out via a typed `other_spam_kind: "spam" | "other"` discriminator, not by inventing a sixth bucket and not by relying on prose conventions.
- The classifier emits one row per anchor with bucket and confidence. Confidence is for audit, not for prescribing thresholds in deliverables.
- The keyword clusterer runs on `bucket: "exact-match"` rows only.
- Per-target manifest `target_site_tokens.cluster_taxonomy` is the primary cluster vocabulary; pest-control defaults apply only as a documented fallback when the manifest omits cluster taxonomy entirely.
- Per the framework subroutine convention, deliverables are markdown contracts (`SUBROUTINE.md`, `LIBRARY.md`) plus skill registration, not runtime TypeScript implementation. Runtime materializes when consuming sub-issues land.
- All artifacts live under `.claude/skills/test-audit-backlink-portfolio/`. No repo-root `subroutines/`, `libraries/`, or `kit/` folders.

**Decision trigger.** User approves this synthesized plan before I-draft.

## Scope

In scope (two analysis subroutines plus one shared library, all hosted under the existing backlink audit skill):

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` — applies the five-bucket taxonomy. Emits classified rows.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md` — clusters Exact Match anchors by service intent. Emits cluster assignments.
- `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` — canonical stripping algorithm (URL → bare-domain → brand, then whitespace collapse and lowercase). Returns residual text plus strip evidence; knows nothing about bucket taxonomy or toxicity tiers. Consumed by `anchor-classification` and by [16]'s `analysis/toxicity-tiering`. Single source of truth — no duplicate regex anywhere in the framework.
- Update `.claude/skills/test-audit-backlink-portfolio/SKILL.md` subroutine table to register the two analysis leaves and the shared library.

Out of scope:

- Runtime TypeScript implementation. The deliverable is contract documentation registered through `meta-update-skill-subroutines`.
- Competitor classification dispatch ([07] re-uses these subroutines, doesn't re-implement them).
- Patent detectors that consume classified data ([08]).
- Service-page coverage ([09]).
- Report-side rendering of bucket distribution ([12]).
- Toxicity tiering ([16] consumes the same library but owns its own bucket-independent rules).

## Non-goals

- Do not collapse Spam into Other. The discriminator must split them.
- Do not add a sixth bucket. The five public bucket values stay fixed.
- Do not bake pest-control vocabulary into the classifier as if it's the only vertical. Manifest taxonomy drives clustering.
- Do not duplicate `[04] target-resolution`'s boundary validation. The classifier trusts that `BacklinkPull.manifest.target_site_tokens` is well-formed; if the input type still allows that field to be optional or empty, narrow the type rather than adding runtime guards.
- Do not let the free-text-stripping library decide buckets. It returns residual text plus evidence; the classifier evaluates rules in canonical order using residual as one input among others.
- Do not block [06] on a future [16] spam-signals kit. Day-1 spam signals must work standalone.

## Deliverables

**Bucket rules** (documented in `subroutines/analysis/anchor-classification.md`):

1. **Naked URL** — anchor is a URL or bare domain matching `target_site_tokens.domain_tokens`. Examples: `pestpro.com`, `https://pestpro.com/`, `www.pestpro.com`.
2. **Branded** — anchor matches `target_site_tokens.brand_tokens` (or known variants) with case-insensitive substring matching, after URL/domain handling.
3. **Spam** — explicit spam signal fired (see signal set below). Never assigned by fallthrough.
4. **Generic** — anchor normalised text appears in a site-agnostic generic set: `click here`, `read more`, `here`, `this article`, `this site`, `website`, `link`, `more`, `learn more`.
5. **Exact Match** — anchor matches a service or product keyword from `target_site_tokens.service_tokens` or the resolved cluster taxonomy. Examples (pest-control vertical): `pest control`, `exterminator`, `bed bug treatment`.
6. **Fallthrough** — `bucket: "other-spam"`, `other_spam_kind: "other"`, low confidence, evidence enumerates which rules tested negative.

**Classification order** (deterministic, evaluated top-down, first-match-wins):

1. Naked URL
2. Branded
3. Spam (requires explicit signal — see below)
4. Generic
5. Exact Match
6. Fallthrough → `other-spam` + `other_spam_kind: "other"`

**Spam signal set** (day-1, standalone — must work without [16]):

- `AnchorSummaryRow.is_spam` flag from Ahrefs (already in the row; cheapest signal).
- Foreign-language anchor on an English-domain target (charset + dictionary heuristic).
- Adult / gambling / pharma terms unrelated to vertical.
- Sub-15 DR referring domain combined with ≥5 identical anchor count from that domain.
- Gibberish entropy heuristic.

Spam confidence is `high` if 2+ signals fire, `medium` if exactly 1 fires. Signal set is documented as extensible; future [16] spam-signals kit may add signals via documented extension hook without modifying [06]'s subroutine.

**Output shape:**

```typescript
type AnchorBucket =
  | "branded"
  | "naked-url"
  | "exact-match"
  | "generic"
  | "other-spam";

type OtherSpamKind = "spam" | "other";

interface ClassifiedAnchorSummaryRow extends AnchorSummaryRow {
  bucket: AnchorBucket;
  bucket_confidence: "high" | "medium" | "low";
  bucket_evidence: string;            // short deterministic evidence string
  other_spam_kind?: OtherSpamKind;    // required when bucket === "other-spam", absent otherwise
  cluster_id?: string;                // present only when bucket === "exact-match"
}
```

The row preserves the full `AnchorSummaryRow` (from `data/csv-normalise`'s existing contract) and adds the four classification fields. `other_spam_kind` is required when `bucket === "other-spam"` and absent otherwise; `cluster_id` is present only on Exact Match rows.

**Service-intent cluster keywords** (default fallback set, used only when manifest omits cluster taxonomy):

```yaml
default_cluster_taxonomy:
  pest-control: [pest control, pest, pests]
  exterminator: [exterminator, extermination, exterminate]
  bed-bug: [bed bug, bedbug]
  bee-removal: [bee, bee removal, beehive]
  ant: [ant, ants]
  mice-rodents: [mice, mouse, rodent, rat, rats]
  roach: [roach, cockroach]
  wasp: [wasp, hornet]
  tick: [tick, ticks]
  flea: [flea, fleas]
  mosquito: [mosquito, mosquitos, mosquitoes]
  termite: [termite, termites]
```

**Cluster taxonomy precedence** (manifest-first):

1. `BacklinkPull.manifest.target_site_tokens.cluster_taxonomy` is the primary vocabulary. When present and non-empty, it is the authoritative cluster set. Defaults do not silently merge.
2. The default pest-control taxonomy applies only when the manifest omits `cluster_taxonomy` entirely. This preserves Buffalo-style runs that pre-date manifest-authored taxonomies.
3. Cluster keyword overlap is resolved by first-match-wins, ordered by specificity (longer keyword tokens before shorter).

**Free-text-stripping library** (`libraries/free-text-stripping.md`):

```yaml
library_id: libraries/free-text-stripping
purpose: |
  Canonical implementation of the methodology's anchor-stripping algorithm.
  Bucket-agnostic and tier-agnostic. Used by [06] anchor-classification
  (as input evidence to Branded and Exact Match rules) and by [16]
  analysis/toxicity-tiering (Tier 1 vs Tier 2 disambiguation). Single
  source of truth; no duplicate regex anywhere in the framework. Does
  NOT decide buckets or tiers — only returns residual text and strip
  evidence.

inputs:
  - anchor_text: string
  - target_site_tokens.domain_tokens: string[]
  - target_site_tokens.brand_tokens: string[]

algorithm_order:        # ORDER IS LOAD-BEARING
  step_1_url_strip:
    - regex: "https?://[^\\s]+|www\\.[^\\s]+"
    - replaces with single space
  step_2_bare_domain_strip:
    - for each token in domain_tokens:
        - regex: "\\b{token}\\.[a-z]{2,}(/[^\\s]*)?\\b"
    - replaces with single space
  step_3_brand_strip:
    - for each token in brand_tokens:
        - regex: "\\b{token}\\b" (case-insensitive)
    - replaces with single space
  step_4_whitespace_collapse:
    - regex: "\\s+"
    - replaces with single space
  step_5_lowercase:
    - normalisation pass

outputs:
  - free_text_residual: string   # what remains after all five passes
  - strip_evidence: string[]     # which passes fired, for audit
```

Order is non-negotiable. Full URLs must be stripped before bare domains (otherwise the bare-domain regex matches the host inside a URL). Bare domains must be stripped before brand variants (otherwise a brand token inside a host gets eaten before the URL regex sees it). The library's contract enforces the order; tests assert it.

**Subroutine relationship:**

`anchor-classification` runs against the full `BacklinkPull.anchors` array. The Branded and Exact Match rules consume `libraries/free-text-stripping` as **evidence**, not as a verdict — the canonical evaluation order remains the source of truth. For example, `PestPro pest control` resolves to Branded because the brand-token rule fires at step 2 (with strip evidence supporting the match), not because residual text alone proves Branded. Output is the input to `anchor-cluster-keywords`, which only operates on `bucket === "exact-match"` rows; other buckets pass through unchanged.

[16]'s `analysis/toxicity-tiering` consumes the SAME library — not its own copy. Both subroutines call the library; the library is the single source of truth; a regex change requires changing one place.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- The Buffalo run's ad hoc classification logic in `.spec/workspaces/seo/logs/anchor_analysis.py` if reachable from another checkout — captured as historical context only, not as an executable contract. Codex's repo scan in this worktree did not find the script; absence is non-blocking.
- The Buffalo report's cluster set (pest control, exterminator, bed bug, etc.) — translated into the default fallback taxonomy.
- `.claude/skills/test-audit-backlink-portfolio/` (host skill scaffold), the existing `data/csv-normalise` contract that defines `BacklinkPull` and `AnchorSummaryRow`, and the canonical fixture under `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/`. The fixture manifest already carries `target_site_tokens.cluster_taxonomy`, which the cluster subroutine consumes directly.

## Findings

- The host skill scaffold and `BacklinkPull` contract already exist; [06] extends them rather than introducing parallel structures.
- The default cluster taxonomy is pest-control-shaped because Buffalo Exterminators is a pest-control vertical. Manifest-first precedence is what makes the subroutine reusable for other verticals without polluting their reports with empty default clusters.
- Confidence emission is for audit only. Reports must not paraphrase "low confidence" findings as definitive claims, and the classifier never filters on confidence internally.
- Three different classifications share anchor text but serve different consumers: [06]'s five-bucket distribution (reporting, competitor benchmarking), [06]'s service-intent clusters (Exact Match only), [16]'s four-tier toxicity classification (disavow decisions). The shared free-text library is the right bridge; the bucket classifier must not absorb [16]'s tiering rules.
- The Buffalo Python script, if found, is a sanity-check target — divergence from it is a documented decision, not an automatic regression.

## Judge synthesis

The two consultants converged on more than they diverged on. After both rebuttal addendums, four real forks remain — and on every one, Codex's contract tightening is the lower-complexity, higher-determinism choice. Claude's rebuttal already conceded skill-relative paths, the typed `other_spam_kind` discriminator, manifest-first cluster precedence, and the bucket-agnostic library scope. The remaining differences resolved as follows:

- **Cluster merge semantics — manifest replaces defaults, defaults only fire when taxonomy is omitted.** Claude's additive merge would silently keep pest-control clusters active for plumbing or dentistry verticals, which clutters reports and forces [12] to learn vertical-specific suppression rules. Codex's manifest-first precedence is cleaner: when the manifest declares cluster taxonomy, it is the answer; when it omits cluster taxonomy, defaults apply. Lower complexity, fewer downstream concerns.
- **Spam representation — typed `other_spam_kind: "spam" | "other"` discriminator.** Prose-level "Spam is broken out separately" is a soft convention that every renderer would re-implement. A typed discriminator on the row gives [12], [10], [13], and [07] one deterministic field to filter on. Five public bucket values stay fixed.
- **Defensive validation — trust [04]'s upstream contract; do not double-check.** The classifier consumes a `BacklinkPull` whose manifest has already been validated by `prep/target-resolution`. Adding a runtime guard inside `anchor-classification` duplicates a boundary check that already fires upstream — a violation of the "trust invariants established upstream" rule. If the input type still allows `target_site_tokens` to be optional, narrow the type at the [06] input contract; do not add fallback or guard logic.
- **Free-text residual rule — residual is evidence, not verdict.** Claude's draft phrasing ("empty residual → Branded, residual containing cluster keywords → Exact Match") leaked classifier logic into the library. The corrected shape: the library returns residual text plus strip evidence; the canonical evaluation order remains the source of truth, with residual feeding the Branded and Exact Match rules as one input among others. This keeps the library usable by [16] without dragging in [06]'s bucket concepts.

What survives from Claude's position: the day-1 spam signal set (Ahrefs `is_spam`, foreign-language mismatch, adult/gambling/pharma, sub-15 DR + repeated anchors, gibberish entropy), the load-bearing free-text stripping order, the strict no-runtime-threshold rule on confidence, the explicit warning about library drift via copy-paste, and the explicit warning about pest-control bias in defaults. Claude's "documentation-first as the actual deliverable" framing is also adopted (Claude conceded this in rebuttal; Codex framed it as a simpler alternative — synthesis adopts it as the canonical deliverable shape per the framework's subroutine convention).

## Decision

Adopt the merged contracts above and proceed to I-draft pending user approval. No fork remains for the user to break.

## Detailed checklist

**Workstream A — Reference acquisition.**
- [ ] Read `.claude/skills/test-audit-backlink-portfolio/SKILL.md` and the existing subroutine table to confirm where the new entries register.
- [ ] Read `data/csv-normalise` for the current `AnchorSummaryRow` and `BacklinkPull` shapes; confirm whether `manifest.target_site_tokens` is already required (non-optional) at the [06] input boundary. If still optional, plan to narrow the input contract — do NOT add runtime guards in `anchor-classification`.
- [ ] Inspect `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/` manifest for the existing `cluster_taxonomy` block; confirm the cluster subroutine can consume it directly.
- [ ] If reachable, read `.spec/workspaces/seo/logs/anchor_analysis.py` for historical rule shape; absence is non-blocking.

**Workstream B — Free-text-stripping library.**
- [ ] Author `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md`.
- [ ] Document algorithm contract: regex order (URL → bare-domain → brand → whitespace collapse → lowercase), inputs (`anchor_text`, `target_site_tokens.domain_tokens`, `target_site_tokens.brand_tokens`), outputs (`free_text_residual`, `strip_evidence`).
- [ ] State explicitly that the library is bucket-agnostic and tier-agnostic — does NOT import or reference `AnchorBucket`, `OtherSpamKind`, or any toxicity-tier names. This is the property that lets [16] consume the library without dragging in [06]'s reporting concepts.
- [ ] Document order-assertion test contracts: full URL stripped before bare domain before brand variant. Reversing order produces wrong residuals — test catches regression.
- [ ] Cross-reference [16]: [16]'s plan must explicitly bind to this library, not re-define the regex.

**Workstream C — Classification subroutine.**
- [ ] Author `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md`.
- [ ] Document the six-step evaluation order (Naked URL → Branded → Spam → Generic → Exact Match → Fallthrough).
- [ ] Document the `ClassifiedAnchorSummaryRow` output shape: `AnchorSummaryRow` plus `bucket`, `bucket_confidence`, `bucket_evidence`, optional `other_spam_kind`, optional `cluster_id`.
- [ ] Document the typed `other_spam_kind: "spam" | "other"` discriminator: required when `bucket === "other-spam"`, absent otherwise.
- [ ] Document the day-1 spam signal set with the four signals plus Ahrefs `is_spam`. State that signal set is extensible without modifying [06]; future [16] signals are additive.
- [ ] Document that fallthrough produces `other_spam_kind: "other"`, NOT spam. Spam requires explicit positive signal evidence.
- [ ] Document that `bucket_evidence` is short, deterministic evidence (e.g. `"naked-url:matches-domain-tokens"` or `"branded:brand-token-pestpro"`), not free-form prose generated per run.
- [ ] Document that `bucket_confidence` is audit metadata only and never used as a downstream filter or threshold.
- [ ] Document that the Branded and Exact Match rules consume `libraries/free-text-stripping` as input evidence; the canonical evaluation order is the source of truth, not the residual alone.
- [ ] Document the input contract: `BacklinkPull` with required `manifest.target_site_tokens`. No runtime defensive validation; rely on [04]'s upstream contract.

**Workstream D — Cluster subroutine.**
- [ ] Author `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-cluster-keywords.md`.
- [ ] Document manifest-first precedence: `manifest.target_site_tokens.cluster_taxonomy` wins when present and non-empty; default pest-control taxonomy fires only when manifest omits cluster taxonomy entirely.
- [ ] Document the default fallback taxonomy.
- [ ] Document overlap resolution: first-match-wins, ordered by specificity (longer keyword tokens before shorter).
- [ ] Document that `cluster_id` is assigned only to `bucket === "exact-match"` rows; all other buckets pass through unchanged.

**Workstream E — Skill registration.**
- [ ] Update `.claude/skills/test-audit-backlink-portfolio/SKILL.md` subroutine table with the two analysis leaves and the shared library entry.
- [ ] Run `meta-update-skill-subroutines` to register both subroutines per framework convention.

**Workstream F — Verification.**
- [ ] Walk the canonical fixture by hand against the documented bucket rules. Confirm the fixture contains examples for Branded, Naked URL, Generic, Exact Match, explicit Spam, and fallthrough Other.
- [ ] Confirm Spam is reported separately via `other_spam_kind === "spam"`, not folded into Other.
- [ ] Confirm Exact Match anchors get cluster_id assignments; other buckets do not.
- [ ] Confirm the fixture manifest's `cluster_taxonomy` drives cluster output (changing the manifest changes output without code changes).
- [ ] Confirm fallthrough rows carry `other_spam_kind: "other"` with low confidence and a deterministic evidence string.
- [ ] Confirm `bucket_confidence` emits but is documented as audit-only.
- [ ] Synthetic non-pest-control check: hand-walk a plumbing-vertical manifest extension (`pipe`, `drain`, `water heater`); confirm new clusters appear and pest-control defaults do NOT apply (because the manifest declares its own taxonomy).
- [ ] Sanity check (optional, only if Buffalo export reachable): compare bucket distribution to Buffalo report. Document any divergence; do not block on it.

**Sign-off prerequisites.**
- [ ] Both consultants converged on the merged plan after one rebuttal round.
- [ ] User approves before I-draft.

## Acceptance criteria

This sub-issue lands when:

1. Two subroutine markdown contracts and one library markdown contract exist under `.claude/skills/test-audit-backlink-portfolio/` and are registered in the host skill's subroutine table.
2. Bucket rules and the six-step classification order are documented in `subroutines/analysis/anchor-classification.md`.
3. `ClassifiedAnchorSummaryRow` is defined as `AnchorSummaryRow` plus `bucket`, `bucket_confidence`, `bucket_evidence`, optional `other_spam_kind`, optional `cluster_id`.
4. `other_spam_kind: "spam" | "other"` is required on `bucket: "other-spam"` rows and absent otherwise. Fallthrough always produces `other_spam_kind: "other"`.
5. Spam requires an explicit positive signal from the documented day-1 set; fallthrough never produces spam.
6. Manifest `target_site_tokens.cluster_taxonomy` precedence is documented; defaults apply only when the manifest omits cluster taxonomy.
7. The free-text-stripping library is bucket-agnostic and tier-agnostic, with the load-bearing five-step order documented and order-assertion tests specified.
8. The library is consumed by both `anchor-classification` and [16]'s `analysis/toxicity-tiering` with no duplicate regex.
9. Confidence is documented as audit-only metadata.
10. Subroutines verify deterministically against the canonical fixture by hand-walk.

## Done means

[07], [08], [10], [12], [13], and [16] can read the classified anchor stream from one canonical place and consume buckets, the typed Spam discriminator, and clusters without re-implementing classification logic. Reports cite "Branded share" with the same definition every run. The Buffalo run's ad hoc Python script is no longer the source of truth. [16] consumes the same free-text-stripping library — drift between [06]'s Branded-vs-Exact-Match disambiguation and [16]'s Tier 1-vs-Tier 2 disambiguation becomes structurally impossible.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Added `libraries/free-text-stripping/` as a canonical shared library. Inputs come from `manifest.target_site_tokens.domain_tokens` and `target_site_tokens.brand_tokens` (authored per-target by [04]'s `target-resolution`).
- 2026-05-01: Claude's independent planning position written from the parent seed.
- 2026-05-01: Codex's independent planning position written from `planning/plan.md` plus live repo context. Peer consultant file was not read.
- 2026-05-01: Both rebuttal addendums written, each responding only to the peer's independent position.
- 2026-05-01: Synthesized. Adopted Codex's contract tightenings on skill-relative paths, `AnchorSummaryRow`-based row type, typed `other_spam_kind` discriminator, manifest-first cluster precedence, library bucket-agnosticism, residual-as-evidence-not-verdict, and trust-upstream validation. Preserved Claude's day-1 spam signal set, load-bearing free-text stripping order, confidence-as-audit-only rule, library-drift warning, and pest-control-bias warning. Documentation-only deliverable shape adopted as the canonical deliverable per framework subroutine convention. No real fork escalated to user; awaiting user approval before I-draft.
