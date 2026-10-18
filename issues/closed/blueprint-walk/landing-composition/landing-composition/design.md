# Design: landing-composition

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

### Draft contract
Verbatim from [draft-contract](../../../../chart/blueprint-walk/forks/draft-contract.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). The resolver drafts from the same receiving-contract selector as admission, after resolving the effective route, and keeps explicit phase and overlay values.
2. `component_map` is the real `_component-map.json` file, bound from design-create-components' output. The IA file input is `ia_path` throughout the composition prep and finalize boundary, including `finalize/composition-validator.md` (`:16`, `:51`) and its callers. A parsed page list is a different value, never a path alias (B, R1).
3. Website composition prep and finalize drafts both reach admission with the real component map and IA file and no hand-added alias (B R1).
4. Producer declarations are the authority for `skill-dependencies.yaml`, which is generated (`generate-skill-deps.ts:65`), so the leaf edits the declarations and regenerates (B).
5. Rejected: (b) (B: website blueprints and dev-build-astro bind the current names, `local-business-website.md:210`, `dev-build-astro/SKILL.md:41`, `:44`), (c) (B: it requires values before their in-phase producers run and reverses `d2e62388f`).

Dissent: none open.

### Other blueprint-walk decisions
Excluded: owned by the sibling leaves phase-capture, receiving-contract-draft, landing-copy-sequence, landing-census, landing-copy-verify, producer-walk-check.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real inputs: the fresh landing copy recorded by landing-copy-sequence and the recorded design-create-components output (`declared-surfaces/recordings/components/`, revision ccfe9dff). Their combination is labelled synthetic, because no recorded walk produced both.
- The components map holds unbuilt entries with empty `astroComponent` (`declared-surfaces/recordings/components/output/_component-map.json:13`, `:25`, `:76`). Gate 12 crashes on those today (`check-candidate-bindings.js:274-279`). component-loader makes Gate 12 read no file for them, so this leaf waits on it. No component file is created and the recorded map is not edited (A,B).
- Live run: 1 composition session captured through phase-capture, because this leaf changes the page planner procedure. No measured composition time exists (`composition-spine/recordings/stage-2/meta.json` records none), so the basis is the session timeout, 1,800,000 ms (`.claude/workflow/scripts/lib/session-trace.ts:14`).
- Synthetic, labelled: missing base page, missing sequence, broken link and broken fragment.
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` (landing route), `subroutines/finalize/composition-validator.md` Gate 0 and Gate 12 inputs with the `:302` caller (A,B), `scripts/check-candidate-bindings.js` census input (A,B), `build/page-composition.md` entry inputs for the landing route, the routes table in `design-create-compositions/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`, the adapter feeding the census into `.claude/skills/_shared/scripts/family-membership.ts` (`:49`, `:75`), the offer route calculation in `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (`:72-80`) shared without behavior change (A,B), and the composition-maps phase inputs in the blueprint.

Literal interfaces: the CUSTOM unit fields `content_files`, `members: null`, `wireframe_path: null` (`page-planner.md:159`, `:168`, `:197`), the offer routes `/<slug>`, `/<slug>/disclaimer`, `/<slug>/privacy` (`reserve-offer.ts:79-80`), and the checker usage (`check-candidate-bindings.js:178-180`).

States and their consumers: the composition plan and maps. Consumers: compose batch workers, Gate 0, Gate 12, extraction prep, reservation (shared routes) and producer-walk-check.

Exclusions: the census reader, the resolver, the website writer-manifest reader, variant pages, and reservation's at-least-one-variant rule (`reserve-offer.ts:108`), which stay with the variant chain (correction in landing-source).

Dependencies: landing-census, receiving-contract-draft, landing-copy-sequence, phase-capture, component-loader (check-accuracy epic). This leaf adds the census input to `check-candidate-bindings.js`. component-loader owns its Props loading.

Open for the plan: where the shared route function lives so composition imports it without a cross-skill relative path.
