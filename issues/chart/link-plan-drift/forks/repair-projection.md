# repair-projection

## Question

Which shared projection builds every writer-facing client_link, and is the repair brief validated at write (#572)?

### Carries

- Signposts: forks/signposts.md (A's picks).
- Opening map: issues/chart/ended-child-launches/slots/map-merged.md, section link-plan-drift.

## Findings

Merged A/B notes: slots/repair-projection-merged.md; B rebuttal: slots/repair-projection-rebuttal-B.md (B withdrew the batch instruction; no disagreement).

- better-than-training · verify-network.ts repairBrief assigns the whole `planRow.client_link` in the topn_list branch only; repair payloads go to atomicWrite without schema validation (A,B), read 2026-11-08.
- better-than-training · prepare-briefs.ts clientLinkFor builds url, anchor_type, anchor_text, position; prep validates the whole brief with page-brief.schema.json (A,B).
- better-than-training · content-weaver-contract.ts owns the writer ClientLink type and is imported by prep, verify and assembly (B).
- better-than-training · synthesized repair bases copy the full persona editorial_identity while prep projects five fields (B).
- better-than-training · write-satellite-batch SKILL.md Work requires assembly against the unit's spec_path; assemble-page.ts validates its brief independently (B).

### Charting proof P1 (2026-11-08)

- command: `bun <scratchpad>/proofs.ts` compiling `.claude/skills/write-satellite-content/data/page-brief.schema.json` `client_link` with the repo's Ajv2020 + ajv-formats, as assemble-page.ts does.
- inputs: `{url, anchor_type: 'branded', anchor_text, position: 'body'}` and the same plus `body_link_planning: {target_slug}`.
- identity: local operator shell, no credentials. version: framework 654ed8b6a2, bun 1.4.4.
- result: four-field link valid `true`; with body_link_planning valid `false`, keyword `additionalProperties`.
- cleanup: none needed (read-only, scratch script deleted).
- limits: proves the existing schema contract only; does not prove any emitted repair brief passes, which is the leaf's own criterion.

### Base observation (2026-11-08)

- command: `NO_COLOR=1 bun test ./<file>` at framework 654ed8b6a2, bun 1.4.4, local shell, no credentials.
- result: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts (53 pass); .claude/skills/write-satellite-content/test/verify-network.test.ts (144 pass); 0 fail.
- cleanup: none needed. limits: today's cases at the base only.

## Taken

A's pick under full autopilot (not operator words), 2026-11-08: **1a**.

Decision: prep's client-link projection moves into a pure helper in `scripts/content-weaver-contract.ts` that builds a fresh writer link (url, anchor_type, anchor_text, position 'body') or none for an absent or footer placement. prepare-briefs uses it. verify-network repairBrief removes any copied `client_link` and overlays the projection for every page-style repair (copied prep base and synthesized no-prep base, every page kind); dilutor-choice envelopes and display/chrome contexts carry none. verify-network validates every composed page-style repair brief, after overlays and refreshed update blocks and before write or dispatch, against `data/page-brief.schema.json`, halting through the existing verifier halt path with a named code (for example `VERIFY_REPAIR_BRIEF_SCHEMA_INVALID`), site, slug, repair path and schema errors. Assembly keeps its own check.

Binding avoidance mechanisms: one projection for both writers; overlay replaces stale copied links and fills synthesized bases; every emitted page-style base must pass, with minimal projection fixes for other illegitimate fields such as the full editorial_identity, never a weaker schema; validation on the final payload inside the existing halt path, before dispatch; display/chrome contexts outside the page schema; proof through the emitted spec_path and the real assemble-page.ts.

Reason: removes the copy-instead-of-derive class at its source and makes the producer refuse its own invalid deliverable (signpost 5a, 6a).

Rejected: strip at the topn copy site only; widen the schema or strip upstream; validate only at assembly; rebuild from or fall back to prep; a batch instruction (B, withdrawn: producer validation and the spec_path contract already exclude substitution).

Standing dissent: none.

Drawing:

```text
link-plan row --> project (4 fields | none) --> prep brief   --> validate --> write
                                          \--> repair brief --> validate --> write / halt
```
