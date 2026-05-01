# Planning Plan — 06 backlink-audit-classification

## User Intent Snapshot

**Requested change.** Encode the five-bucket anchor taxonomy and the service-intent keyword clustering as framework subroutines, replacing the ad hoc Python script that drove the Buffalo Exterminators run.

**Outcome sought.** Every anchor row gets classified into exactly one of five buckets (Exact Match, Branded, Naked URL, Generic, Other/Spam) with Spam always broken out separately. Exact Match anchors are clustered by service intent (pest control, exterminator, bed bug, bee removal, ant, mice/rodents, roach, wasp, tick, flea, mosquito, termite, plus per-domain extension hooks). Both classifiers are deterministic and reproducible.

**Why this matters now.** Classification is the foundation for [07] (competitor benchmark), [08] (patent detectors — surge and branded share both run on classified data), [10] (diff vs prior run), and [12] (report rendering). If classification is ad hoc here, the same ambiguity propagates everywhere downstream.

**Constraints and exclusions.**
- Spam is its own bucket. Never folded into the four legitimate buckets. The seed treats "Other/Spam" as the fifth bucket label, with Spam always broken out in reporting.
- The classifier emits one row per anchor with bucket and confidence. Confidence is for audit, not for prescribing thresholds in deliverables.
- The keyword clusterer runs on Exact Match anchors only. Branded, Naked URL, Generic, Other/Spam don't have service intent worth clustering.
- Per-domain extension hooks live in skill config or per-target manifest, not hardcoded.

**Decision trigger.** Both consultants agree the bucket rules, the cluster keyword set with its extension shape, and the confidence-emission contract. User approves before I-draft.

## Scope

In scope (two subroutines plus one shared library):

- `subroutines/analysis/anchor-classification` — applies the five-bucket taxonomy. Emits classified rows.
- `subroutines/analysis/anchor-cluster-keywords` — clusters Exact Match anchors by service intent. Emits cluster assignments.
- `libraries/free-text-stripping` — canonical free-text-stripping algorithm (URL → bare-domain → brand, in that exact order, then whitespace collapse and lowercase). Used by `anchor-classification` for branded-vs-exact-match disambiguation, and consumed by [16]'s `analysis/toxicity-tiering` subroutine for tier-1-vs-tier-2 disambiguation. Single source of truth — no duplicate regex.

Out of scope:

- Competitor classification dispatch ([07] re-uses these subroutines, doesn't re-implement them).
- Patent detectors that consume classified data ([08]).
- Service-page coverage ([09]).
- Report-side rendering of bucket distribution ([12]).

## Non-goals

- Do not collapse Spam into Other. The seed is explicit on this.
- Do not add a sixth bucket. Bucket count is fixed at five.
- Do not bake pest-control vocabulary into the classifier as if it's the only vertical. Per-domain extension is mandatory.

## Deliverables

**Bucket rules** (documented in `anchor-classification/SUBROUTINE.md`):

1. **Branded** — anchor matches the target's brand name (or known variants) with reasonable string normalisation. Example: target = `pestpro.com`, anchors = "Pest Pro", "PestPro", "PestPro Inc.".
2. **Naked URL** — anchor is a URL or bare domain pointing to the target. Examples: "pestpro.com", "https://pestpro.com/", "www.pestpro.com".
3. **Exact Match** — anchor is a service or product keyword without brand. Examples: "pest control", "exterminator", "bed bug treatment".
4. **Generic** — anchor is filler with no service intent. Examples: "click here", "read more", "this article", "here", "website".
5. **Other/Spam** — anchor matches a known spam pattern: foreign-language anchors on an English site, gibberish, gambling/pharma/adult terms unrelated to the target, etc.

**Classification order** (deterministic):

1. Naked URL check first (highest specificity).
2. Branded check second.
3. Spam check third.
4. Generic check fourth.
5. Exact Match — default fallback for service/product-shaped anchors that match the target's vertical vocabulary.
6. Anything that falls through all five → Other/Spam (with low confidence flag).

**Output shape**:

```typescript
interface ClassifiedAnchor {
  ...AnchorRow;             // preserves the full BacklinkPull row
  bucket: "branded" | "naked-url" | "exact-match" | "generic" | "other-spam";
  bucket_confidence: "high" | "medium" | "low";
  bucket_evidence: string;  // short human-readable reason, audit trail
}
```

**Service-intent cluster keywords** (default set):

```yaml
clusters:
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
extension_hooks:
  per_domain_keywords: <read from skill config or per-target manifest>
```

`anchor-cluster-keywords/SUBROUTINE.md` documents how a per-target manifest can extend the cluster set without forking the subroutine.

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- The Buffalo run's ad hoc classification logic in `.spec/workspaces/seo/logs/anchor_analysis.py` (capture rule shape, even though the seed mandates we replace it with a subroutine).
- The Buffalo report's cluster set (pest control, exterminator, bed bug, etc.).

## Findings (initial)

- The Buffalo script is the closest existing reference to the bucket logic the seed mandates. Read it for rule shape, not for code-quality patterns.
- The default cluster keyword set is pest-control-shaped because Buffalo Exterminators is a pest-control vertical. The extension-hook contract is what makes the subroutine reusable for other verticals.
- Confidence emission is for audit only. Reports must not paraphrase "low confidence" findings as definitive claims.

## Decision framing

Three real decisions:

1. **Classification order matters.** "Branded" and "Exact Match" can both match an anchor like "Pest Pro pest control" — the order resolves ambiguity. Recommend Naked URL → Branded → Spam → Generic → Exact Match → fallback to Other/Spam, because Branded is more specific than Exact Match for a target's known brand variants.

2. **Spam detection — heuristic or list?** Recommend a heuristic with a published rule set: foreign-language anchors on an English-domain target, anchors containing high-density adult/gambling/pharma terms unrelated to vertical, anchors on referring_domains with sub-15 DR and high-volume identical anchor text. The rule list is documented in the subroutine; not user-configurable per run.

3. **Cluster extension shape.** Recommend per-target manifest takes precedence over skill config defaults. If a target's manifest declares additional clusters (e.g. for a plumbing audit), those clusters merge into the default set. Per-target manifest is editable without touching framework code.

## Detailed checklist

**Workstream A — Read references.**
- [ ] Read `.spec/workspaces/seo/logs/anchor_analysis.py` to capture existing rule shape.
- [ ] Read the Buffalo report's bucket distribution to confirm the rule shape produces sensible buckets.

**Workstream B — Author classification subroutine.**
- [ ] `subroutines/analysis/anchor-classification/SUBROUTINE.md` — bucket rules, classification order, confidence emission, output shape.
- [ ] Document spam heuristic explicitly. List the heuristic's signals.
- [ ] Document evidence-string format (audit trail).
- [ ] `libraries/free-text-stripping/LIBRARY.md` — canonical regex order (URL → bare-domain → brand), whitespace collapse, lowercase normalisation. Inputs (anchor text, target_site_tokens.domain_tokens, target_site_tokens.brand_tokens), outputs (free-text residual). Documented as the single source of truth; consumed by `anchor-classification` and by [16]'s `analysis/toxicity-tiering`.
- [ ] Library contract is order-sensitive: full URLs stripped before bare domains before brand variants. Order documented and verified by tests.

**Workstream C — Author cluster subroutine.**
- [ ] `subroutines/analysis/anchor-cluster-keywords/SUBROUTINE.md` — default keyword set, extension-hook contract, output shape (cluster_id per anchor).
- [ ] Document per-target manifest path and merge semantics.

**Workstream D — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register both.

**Workstream E — Verification.**
- [ ] Run both subroutines against `kit/fixtures/canonical-pull/`. Confirm bucket distribution matches the seeded composition.
- [ ] Confirm Spam bucket is reported separately, not folded into Other.
- [ ] Confirm Exact Match anchors get cluster assignments; other buckets do not.
- [ ] Confirm per-target manifest extension works (test with a synthetic plumbing extension).
- [ ] Confirm confidence is emitted but not used as a hard threshold anywhere yet.

## Acceptance criteria

This sub-issue lands when:

1. Two subroutines exist under `subroutines/analysis/` and are registered.
2. Bucket rules and classification order are documented in `anchor-classification/SUBROUTINE.md`.
3. Default cluster keyword set is encoded; extension hooks for per-target manifests are documented.
4. Spam is always a separate top-level bucket.
5. Output shape preserves the full `AnchorRow` and adds `bucket`, `bucket_confidence`, `bucket_evidence`.
6. Subroutines are deterministic against the canonical fixture.

## Done means

[07], [08], [10], [12] can read the classified anchor stream from one canonical place and consume buckets and clusters without re-implementing classification logic. Reports cite "Branded share" with the same definition every run. The Buffalo run's ad hoc Python script is no longer the source of truth.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Added `libraries/free-text-stripping/` as a canonical shared library inside [06]. The library encodes the methodology's precise regex order (URL → bare-domain → brand, with whitespace collapse and lowercase normalisation as a final pass). [06]'s `anchor-classification` subroutine uses it for branded-vs-exact-match disambiguation; [16]'s `analysis/toxicity-tiering` subroutine consumes it for tier-1-vs-tier-2 disambiguation. The library is the single source of truth — no duplicate regex anywhere in the framework. Inputs come from `manifest.target_site_tokens.domain_tokens` and `target_site_tokens.brand_tokens` (authored per-target by [04]'s `target-resolution`).
