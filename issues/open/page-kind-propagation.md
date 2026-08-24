Archived: imported into satellite-producer-contracts/page-kind-propagation on 2026-08-24
# Seeded Issue

## User Intent Snapshot

**Requested change:** Guarantee that a per-site page's `page_kind` reaches every downstream phase that needs it — most acutely the content-weave phase — regardless of which supported IA-producer path or site type the operator chose, and reconcile the content-weave phase's declared input source with the skill's actual required input.

**Outcome sought:** A satellite site built from a bespoke information-architecture (any non-`partner_business` site type — `info_or_blog`, `review_or_comparison`, `local_qa`) can run per-site-content-weave without the orchestrator hand-fabricating a page-kind-bearing sitemap.

**Why this matters now:** The site-1 canary of the current rebuild wave hard-blocked at content-weave; it could only proceed via an orchestrator-authored workaround artifact. Every remaining non-`partner_business` site in this network (and any future one) hits the same wall.

**Constraints and exclusions:** Framework-contract fix only. The single-site workaround that unblocked the canary is explicitly out of scope. The already-merged page-identity fix (nested route slug in the link plan) is a different contract and is not reopened. The persona/deliverables two-tree path-resolution concern is a separate queued issue and is not folded in.

## Observed Symptom

During a per-site content-weave, the weaver could not be dispatched against the site's real information-architecture output. The IA output the framework produced for the site carried each page's slug, title, and URL but **no `page_kind`**, while the weaver's per-site flow selects a page-kind-specific body generator and skeleton per page — so it has no valid page source. Separately, the phase's authoritative declared input (a schema artifact that *does* carry `page_kind`) does not match the input the weaver skill actually reads (a sitemap). The phase only proceeded after an out-of-band artifact was hand-assembled to carry `{slug, url, page_kind}` together.

## Expected Behavior

Given a legitimately produced per-site IA for any supported site type, the content-weave phase receives each page's `page_kind` through a first-class, framework-produced input — with no orchestrator-authored bridge artifact — and the phase's declared input contract and the weaver skill's required input name the same source.

## Violated Intent

A blueprint phase's declared inputs are supposed to be sufficient for that phase's skill to run. Here the declared/produced upstream artifacts are structurally insufficient for the consuming skill's own contract: the producer omits a field the consumer requires, and the phase's declared input source and the skill's required input source have diverged. The orchestrator had to manufacture the missing contract by hand, which is exactly the "framework never fabricates a producer artifact by hand" boundary the pipeline otherwise holds.

## Why This Is Systemic

The blueprint supports two per-site IA-producing paths:

- a deterministic anatomy producer that emits a sitemap **with** a page-kind mix, and
- a bespoke IA producer that emits a page-inventory carrying slug/title/URL but **no** `page_kind`.

The content-weave consumer's contract assumes the page-kind-bearing shape. Any site built through the bespoke IA path — which is a first-class, supported choice for every non-`partner_business` site type — therefore arrives at content-weave with no page-kind-bearing input. Two earlier phases (schema discovery, authority links) survive only because they are agent phases into which the orchestrator can inject a non-manifest `page_kinds` map; the content-weave skill exposes no such input, so the gap becomes hard-blocking there. The failure recurs for every future non-`partner_business` site and is independent of the single site that exposed it.

## Broken Systemic Contract

Two coupled contracts are broken:

1. **Page-kind propagation:** per-site `page_kind` is not guaranteed to reach the phases that require it across *both* supported IA-producer paths; the bespoke IA path drops it, and the page-inventory schema has no field to carry it.
2. **Phase-input coherence:** for the content-weave phase, the blueprint's authoritative phase-input map and the consuming skill's required-input contract name **different** source artifacts (a schema artifact vs a sitemap), so neither one alone is a truthful description of what the phase consumes.

## Scope Of The Problem

- The per-site IA output contract (page-inventory shape) and its producer.
- The content-weave phase's input declaration and the content-weave skill's required-input contract, including the legacy sitemap-vs-schema source-name divergence.
- The upstream phases that currently rely on an orchestrator-injected page-kind map as an informal workaround (schema discovery, authority links) — in scope to the extent the chosen fix should make their workaround unnecessary, not to re-architect them.

Explicitly out of scope: the single-site bridge artifact used to unblock the canary; the merged page-identity/route-slug fix; the separate persona/deliverables path-resolution issue.

## Recommended Direction

Resolve at the framework level via one of these directions (decide in planning; do not pre-commit):

- **A —** Add `page_kind` to the page-inventory output contract and have the bespoke IA producer emit it, so `page_kind` travels end to end from IA onward. Highest-leverage but touches the IA schema and every current consumer's expectation.
- **B —** Reconcile the content-weave consumer to the authoritative phase input: have the weaver source per-page `page_kind`, URL, and identity from the schema artifact it is already declared to consume (which carries all three plus the content-weave markers), and retire the separate sitemap input and the sitemap-vs-schema source divergence. Contained to the consumer + its input declaration.
- **C —** Introduce a deterministic IA→sitemap projection step that derives the page-kind-bearing sitemap from the bespoke IA before content-weave, making the workaround a first-class framework phase.

Whichever direction is chosen must also close the phase-input-map-vs-skill source-name divergence so the two agree.

## Acceptance Criteria

- A non-`partner_business` site built from the bespoke IA path runs per-site-content-weave with only framework-produced inputs — no orchestrator-authored bridge artifact.
- Each woven page is generated by the correct page-kind generator, verifiable end to end.
- The content-weave phase's declared input source and the weaver skill's required input source name the same artifact.
- The two upstream agent phases no longer depend on an ad-hoc injected page-kind map to succeed (or that injection is formalized as a supported input).
- Existing `partner_business` and deterministic-anatomy sites continue to weave unchanged (regression-guarded).

## Constraints And Exclusions

- Framework-contract change only; no per-site data patching and no hand-authored producer artifacts.
- Do not reopen the merged page-identity/route-slug contract.
- Do not fold in the persona/deliverables two-tree path-resolution concern (separate seed).
- Preserve deterministic, replay-testable weave behavior and the "framework never fabricates business identity or producer data" boundary.

## Sanitized Evidence Summary

- The per-site IA output the bespoke producer emits carries slug/title/URL but no `page_kind`; its schema contract has no such field.
- The content-weave skill's per-site flow iterates a sitemap and selects a page-kind body generator per page, but the blueprint's phase-input map declares that same phase consumes a schema artifact (which does carry `page_kind`), not a sitemap.
- The page-kind-bearing sitemap is produced by the deterministic anatomy producer, which the bespoke IA path bypasses.
- Two earlier agent phases avoid the gap only through an orchestrator-injected, non-manifest page-kind map; the content-weave skill exposes no equivalent input, making the gap hard-blocking there.
- Exposed by a rebuild-wave canary site of a non-`partner_business` type; unblocked only by an out-of-band `{slug, url, page_kind}` artifact assembled outside the guarded deliverables tree.

## Grounding Anchors

- `.claude/workspaces/seo/satellite-network/schemas/page-inventory.schema.json`
- `.claude/workspaces/seo/satellite-network/phase-input-map.json`
- `.claude/skills/write-satellite-content/SKILL.md`
- `.claude/skills/write-satellite-content/subroutines/phases/per-site.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json`
- `.claude/skills/arch-create-ia/`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- The reference-index row for `write-satellite-content` and the skill's own `SKILL.md` describe the weaver as consuming a **sitemap**, while the authoritative `phase-input-map.json` declares `per-site-content-weave` consumes the **schema** artifact (`02-schema/schema.json`) and no sitemap. The two descriptions of the same phase's input disagree; this divergence is part of the systemic defect, not incidental.
- `arch-differentiate-satellite-anatomy` is documented as the producer of sitemaps "with page-kind mixes," but the bespoke `arch-create-ia` path (a supported alternative) produces a page-inventory without `page_kind`; the content-weave contract implicitly assumes the former, so the two IA paths are not interchangeable despite both being first-class.
