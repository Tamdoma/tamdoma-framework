# Design: landing-census

## Binding decisions, verbatim

### System rules (blueprint-walk)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md), applying the cross-chart rules in `issues/chart/framework-update-clean/slots/sysmap-merged.md` as corrected by its rebuttal R2 and R3.

1. A phase consumes what an earlier phase of its walk produces. The fix is in the producer chain, never a one-run overlay or a hand-built handoff (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations are labelled synthetic (B).
4. One authority per shape: the receiving contract for dispatch inputs, producer declarations for `skill-dependencies.yaml`, one landing census for landing pages (A,B).
5. A leaf that changes a model procedure runs one real call through its consumer with existing capture machinery and re-records, never hand-editing a recording (standing design line 15, A,B).

### Landing source
Verbatim from [landing-source](../../../../chart/blueprint-walk/forks/landing-source.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). Copy prep takes campaign, business and research inputs and writes `prep/section-sequence.md`. Execution, section drafting, named-proof checks and repair read that sequence as the single section authority. A supported direct wireframe call stays an explicit mode, never a silent pick of whichever file exists (B).
2. One landing census reads the landing deliverables: the base page, the variants present, the declared legal pages as SECONDARY, and the section sequence. Verify and composition both use it, and composition feeds it into the existing family rule (`family-membership.ts:49`, `:75`) (B, A adopts).
3. Scope (B, A adopts): no variants is a valid empty variant scope. A missing base page, sequence or required legal page fails. Routes follow the existing offer contract (`dev-build-astro/subroutines/prep/offer-reservation.md:84-85`), never filenames.
4. Rejected: (b) (A,B: the blueprint omits these phases on purpose, `advertising-landing-page.md:1355-1357`), (c) (B: it changes the separate landing pipeline and adds redundant artifacts), (d) (A,B: body and section procedures still need a wireframe, `write-draft-landing-copy/SKILL.md:201`, `sections/hero.md:19`).

Dissent: none open.

2026-10-17 correction to items 2 and 3, A's under autopilot after [B's leaf review](../../../../chart/blueprint-walk/slots/leaf-review-B.md) F3, F4 and F6:
- Variant pages leave this chart (A). The landing writer writes no variant pages and no alternatives bundle (`write-draft-landing-copy/SKILL.md:300-303`), though the blueprint lists `landing-page-variants.md` (`advertising-landing-page.md:553`, `:567`). No input selects which variant IDs publish, and reservation needs at least one (`dev-build-astro/scripts/reserve-offer.ts:108`). The census reads the base page, the legal pages and the sequence, and reports no variant pages. Composition plans the base page and the legal pages. The variant chain goes to the operator as a new seed, and producer-walk-check lists the bundle as an output with no producer (A).
- Offer routes come from the existing route calculation in `reserve-offer.ts:72-80`, shared as a pure function, so composition never reserves and no second route list exists (A,B).
- Copy verify fails with findings naming page, section and the landing producer. No landing repair loop is added: the landing writer has no repair entry and the copy-verify phase declares no `repairs_with`, so a repair loop is new work (A). The writing checks that read the write-content manifest, coverage and proper-noun consistency, read landing pages through the census (A,B).

### Other blueprint-walk decisions
Excluded: owned by the sibling leaves phase-capture, receiving-contract-draft, landing-copy-sequence, landing-copy-verify, landing-composition, producer-walk-check.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/` (`happy/meta.json`, revision 50babe6894, real prep and execution sessions).
- Synthetic, labelled: each missing file.
- Deterministic script, so no live run.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: one census reader script and its test.

Literal interfaces: the landing deliverable names `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `field-mapping.md` (`write-draft-landing-copy/SKILL.md:300-303`), `prep/section-sequence.md`, and the writing contract that requires both legal pages (`advertising-landing-page.md:568`, `write-draft-landing-copy/SKILL.md:302`, `:314`). The deployed privacy route stays optional (`offer-reservation.md:85`), which does not change the writing contract (A,B).

States and their consumers: the census. Consumers: landing-copy-verify, landing-composition and producer-walk-check.

Exclusions: what verify or composition do with the census, routes (landing-composition), and variant pages (correction in landing-source).

Dependencies: none.

Open for the plan: where the reader lives so test-verify, design-create-compositions and dev-build-astro import it without a cross-skill relative path.
