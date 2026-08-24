Archived: imported into satellite-producer-contracts/weaver-cross-site-convergence on 2026-08-24
# Seeded Issue

## User Intent Snapshot

**Requested change:** Give the satellite content weaver a mechanism for producing genuinely distinct prose across sites that share a page kind, so a network can satisfy the cross-site content-overlap gate that the audit enforces against it.

**Outcome sought:** Two sites of the same site type, in the same geography and niche, produce pages of the same `page_kind` whose prose differs the way two independently written sites would differ — different section framing, different sentence construction — rather than differing only in brand name. The producer can reach the standard the consumer measures.

**Why this matters now:** The first end-to-end run of the merged `cross_site_content_overlap` metric measured 0.879 five-gram containment between two sites' contact pages, with the network's worst 25 page pairs concentrated in `contact`, `about`, `index`, and same-topic service pages. Re-running the weave phase cannot clear this, because nothing in the weaver's inputs or contract makes a second run diverge from the first.

## Observed Symptom

`write-satellite-content` weaves each site in isolation from that site's persona, sitemap, link plan, and layout plan. It has no input describing what any sibling site already wrote, and its `validation/post-weave` subroutine checks dilutor uniqueness within a site only. For two sites sharing a `site_type`, a `page_kind`, a niche, and a geography, the prompt differs essentially only in brand name and voice-seed parameters.

The resulting pages are near-verbatim. Two `review_or_comparison` sites' contact pages carry the identical H2 sequence — `Reach the editors`, `What we can and cannot help with`, `Who reads your note`, `Neighbors, not a directory`, `Before you write` — and sentences that differ by one or two words (`we can point you to the right list` against `we can point you to the right review`). Both pages selected the same `signature_transitions` entry in the same position.

The differentiation machinery is present and non-trivially populated: the two personas differ in temperament, formality, sentence-length band, clause-depth target, and transition ordering. It is not enough to overcome the shared page-kind anatomy at `prose_generation_temperature: 0`, where the same skeleton and the same constraints resolve to the same prose.

The effect is strongest exactly where the page kind is most constrained. `page-kind-contact` prescribes four required sections and forbids inventing a phone number, street address, hours, or form, so there is almost no factual surface on which two sites can legitimately differ, and the model fills the remaining space the same way twice.

## Expected Behavior

A weave run should be able to produce a page that is distinct from its already-written siblings of the same kind, either because the weaver is given those siblings as material to diverge from, or because the network's differentiation contract varies the page skeleton itself across sites. A second weave run of an offending page should measurably reduce cross-site overlap. Where the page kind genuinely has no factual surface to differentiate on, the framework should say so, rather than leaving a gate the producer cannot satisfy.

## Violated Intent

- The network's stated purpose — sites that do not read as one operator's output — is not served by pages that differ only in brand name.
- The audit's cross-site overlap gate is a real measurement with no corresponding producer capability, so a blocked network has no remediation path within the documented phase order.
- The per-site persona differentiation intent is broken: distinct temperament, formality, and voice-seed parameters are computed, threaded, and then not reflected in the output.
- The operator remedy named in the runbook for this phase — "fix content inputs and rerun content weave" — cannot work, because the inputs that would need fixing are exactly the ones already differentiated.

## Why This Is Systemic

The weaver's per-site isolation, the page-kind anatomy templates, and the network-level overlap threshold are shared surfaces used by every satellite network on every run. The convergence is not data-dependent: it follows from a deterministic generation setting applied to a shared skeleton with shared constraints, so any network containing two sites of the same type in the same niche reaches it. It is worst for the page kinds every network has — contact, about, home — and it cannot be escaped by re-running, because the run is deterministic by contract.

## Broken Systemic Contract

The blueprint pairs a producer with no cross-site visibility against a consumer that measures cross-site similarity, and documents a remediation ("rerun content weave") that is a no-op under the producer's own determinism guarantee. The network-level gate is therefore not a quality control the pipeline can pass, but a report on a property the pipeline has no means to influence.

## Scope Of The Problem

In scope (systemic): whether the weaver receives sibling-site context for the page kind it is writing; whether page-kind anatomy varies across sites within a network; how determinism and cross-site divergence are reconciled; what the framework asserts about page kinds with no differentiable factual surface.

Out of scope: the overlap metric itself, its shingle construction, and its invariant suppression, all of which measure what they claim to; the per-site quality gates (banned words, sentence-length variance, link plan), which passed; the `cross_site_content_overlap_threshold` value, which is a calibration question downstream of this defect.

## Recommended Direction

- Give the weaver the already-woven sibling pages of the same `page_kind` within the network as divergence context, so the second site through a page kind can be required to differ from the first.
- Vary the page-kind skeleton per site — section ordering, which optional sections appear, and the framing of required sections — from the network differentiation seed, so identical anatomy is not the starting point for every site.
- Reconcile determinism with divergence explicitly: state whether `prose_generation_temperature: 0` is compatible with a cross-site uniqueness gate, and if it is, make divergence come from varied inputs rather than from sampling.
- Add a cross-site overlap check to the weave phase itself, so convergence is caught by the producer that can still fix it rather than three phases later by the auditor that cannot.
- Where a page kind has no differentiable factual surface, state that in the page-kind contract and decide once, at framework level, how the overlap gate should treat it — not per network, and not by moving the threshold.

## Acceptance Criteria

- Two sites sharing a site type, niche, and geography produce same-kind pages whose measured containment is comparable to the network's distinct-pair distribution rather than its worst pairs.
- Re-running the weave for an offending page measurably reduces its cross-site overlap.
- The weave phase reports cross-site convergence before the build phase consumes the content.
- No page kind is left where the gate is unsatisfiable by construction without the framework saying so.

## Constraints And Exclusions

- Do not clear the block by raising `cross_site_content_overlap_threshold` above the observed convergence; the threshold is not the defect.
- Do not resolve it by exempting `contact`, `about`, or `index` from the metric without a stated framework-level decision about page kinds with no differentiable surface.
- Do not introduce invented business facts — addresses, phone numbers, hours, staff names — as a differentiation strategy; the page-kind contracts forbid this for good reason and it would trade a similarity defect for a fabrication defect.
- Preserve per-site determinism unless the framework decides explicitly that it is incompatible with the uniqueness gate.

## Sanitized Evidence Summary

Measuring the merged `cross_site_content_overlap` metric across a 10-site network's 45 site pairs, using the audit's own shingle construction and containment function, returned min 0.0026, median 0.0227, p90 0.6248, max 0.8793. Twenty-five page pairs exceeded 0.3 containment, implicating 33 pages. The clusters were `contact` across eight sites (worst pair 0.8793), `about` across eight sites (worst 0.7335), same-topic service pages across three sites (worst 0.8161), `index` across four sites (worst 0.4289), and one `reviews` and one guides pair. The two worst contact pages share five identical H2 headings in the same order and sentences differing by one or two words, while their personas differ in temperament, formality, sentence-length band, clause-depth target, and transition ordering. The network config sets `prose_generation_temperature: 0`.

## Grounding Anchors

- .claude/skills/write-satellite-content/SKILL.md
- .claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md
- .claude/skills/write-satellite-content/subroutines/validation/post-weave.md
- .claude/skills/test-audit-satellite-network/scripts/audit-core.ts
- .claude/workspaces/seo/satellite-network/runbook.md

## Doc/Code Tensions

- The runbook's failure table tells the operator to "fix content inputs and rerun content weave" for this phase, while the weave is deterministic at `prose_generation_temperature: 0` and its inputs are already differentiated — the documented remedy and the producer's behaviour disagree.
- `SKILL.md` describes the weaver as producing per-site content from per-site persona inputs and never mentions cross-site uniqueness, while the network config carries `cross_site_content_overlap_threshold` as a calibrated gate over exactly that property — the producer's stated responsibility and the network's enforced contract disagree.
- `validation/post-weave` validates "dilutor uniqueness" within a site, implying uniqueness is a weaver concern, but the only uniqueness the network actually gates on is cross-site and is checked nowhere in this skill.
- `page-kind-contact` requires four fixed sections and forbids inventing NAP details, leaving no differentiable factual surface, while the overlap gate judges the resulting prose against a threshold that assumes one exists.
