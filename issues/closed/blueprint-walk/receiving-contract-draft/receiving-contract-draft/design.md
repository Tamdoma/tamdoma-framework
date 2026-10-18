# Design: receiving-contract-draft

## Binding decisions, verbatim

### System rules (blueprint-walk)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/blueprint-walk/slots/forks-merged.md) and [B's rebuttal](../../../../chart/blueprint-walk/slots/forks-rebuttal-B.md), applying the cross-chart rules in `issues/chart/framework-update-clean/slots/sysmap-merged.md` as corrected by its rebuttal R2 and R3.

1. A phase consumes what an earlier phase of its walk produces. The fix is in the producer chain, never a one-run overlay or a hand-built handoff (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations are labelled synthetic (B).
4. One authority per shape: the receiving contract for dispatch inputs, producer declarations for `skill-dependencies.yaml`, one landing census for landing pages (A,B).
5. A leaf that changes a model procedure runs one real call through its consumer with existing capture machinery and re-records, never hand-editing a recording (standing design line 15, A,B).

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
Excluded: owned by the sibling leaves phase-capture, landing-copy-sequence, landing-census, landing-copy-verify, landing-composition, producer-walk-check.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the shipped website blueprints and skill manifests on main, drafted by the real resolver in a temporary workspace whose component output is the recorded design-create-components output (`.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/`, `meta.json` revision ccfe9dff), then checked by the real admission validator. The website failure is reproduced red before the fix.
- Live run (A,B): the finalize procedure's IA input changes name (`composition-validator.md:16`, `:68`, `:302`), so one real finalize session runs through phase-capture. Its inputs are the composition-spine input set the original composition recording bound (`composition-spine/recordings/stage-2/handoff.json:8-16`, provenance in `composition-spine/recordings/README.md`) and that recording's composer output. The declared-surfaces components output stays with the draft and admission case only, because its unbuilt entries carry empty `astroComponent` paths that Gate 12 cannot read before component-loader lands (A,B). The prep procedure's input names do not change, so prep needs no session. No measured finalize time exists, so the basis is the session timeout, 1,800,000 ms (`.claude/workflow/scripts/lib/session-trace.ts:14`).
- No auth, secret or browser is involved.

## Leaf architecture
Owned surfaces: `.claude/hooks/infrastructure/handoff-resolver.ts` (manifest selection for drafts), the receiving-contract selector in `.claude/hooks/validation/validate-handoff-schema.ts` (reused, not copied), `.claude/skills/design-create-compositions/SKILL.md` and the input declarations of `subroutines/prep/page-planner.md` and `subroutines/finalize/composition-validator.md` (`:13-18`, `:51`, `:68`, `:302`) with their callers, the design-create-components producer declaration for the component map, the website composition-maps-prep and composition-maps-finalize phase inputs, and the generated `.claude/workflow/skill-dependencies.yaml`.

Literal interfaces: input keys `component_map`, `ia_path`, `component_library_path`, `content_path`, and the resolver `draft` output.

States and their consumers: the drafted handoff. Consumers: admission (`handoff-schema.ts`), every skill dispatch from a draft, and producer-walk-check.

Exclusions: the landing composition branch (landing-composition), landing copy entry contracts (landing-copy-sequence).

Dependencies: phase-capture.

Open for the plan:
- Whether the finalize gate's callers derive the IA page list inside the procedure from `ia_path`.
- Which composition-spine recorded outputs the finalize run stages, read from that README.
