# Intake: blueprint-walk

## Scope
An advertising landing page walk gets every input it needs from an earlier phase: copy prep, copy execution and copy verify pass from the section sequence with no wireframe, and composition maps receive their IA and content inputs under the names the hooks require.

Grouping approved by operator 2026-10-15 ("1a | 2a |"). #260 added by the new-seed grouping answer "1a | 2a |" the same day.

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): adds #273 and #277 (landing route inputs) and gives #258 with the phase-zero fork to walk-resume. B conceded keeping this chart apart from check-accuracy (rebuttal R10).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#259
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#260
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#273
- GitHub: Tamdoma/tamdoma-framework#277
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#259
# advertising-landing-page blueprint blocks at copy-prep: write-draft-landing-copy requires wireframe_path but no phase produces one

Source: Tamdoma/tamdoma-framework#259
URL: https://github.com/Tamdoma/tamdoma-framework/issues/259

Unverified intake.

## Observation
`write-draft-landing-copy` declares `wireframe_path` as a required input (`.claude/skills/write-draft-landing-copy/SKILL.md:21`) and Step 1 validates "wireframe_path exists and contains section structure" (line 163). The `advertising-landing-page` blueprint has no wireframe phase, and the blueprint states the wireframing phase is "Replaced by copy prep section sequencing" (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:1356`).

`bun .claude/hooks/infrastructure/handoff-resolver.ts draft write-draft-landing-copy --mode blueprint --blueprint advertising-landing-page --phase copy-prep --workspace landing-pages` returns `status: MISSING` with `wireframe_path` MISSING and `producer_skill: null`.

## Location
Blueprint `advertising-landing-page`, workspace `landing-pages`, phase `copy-prep` (also `copy-execution`, same skill), skill `write-draft-landing-copy`, handoff resolver.

## Reproduction
1. Activate workspace `landing-pages` and select blueprint `advertising-landing-page`.
2. Approve info-gathering and info-gathering-research checkpoints.
3. Draft the copy-prep handoff with the command above.
4. `wireframe_path` is MISSING with no producer skill.

Reproduced 2026-10-15 on release 02952c8ef79817a16b286a3973c020149a7095da. The only local change was adding `entry_phases: [info-gathering]` to the blueprint, which does not touch the copy phases. Expected every run of this blueprint to hit it.

## Expected behavior
copy-prep can start from blueprint outputs alone, with no wireframe input required where the blueprint says copy prep section sequencing replaces wireframing.

## Urgency
Blocks every advertising-landing-page run at copy-prep. Workaround: the operator hand-writes a section-structure file and passes it as `wireframe_path` via overlay.

## Source: Tamdoma/tamdoma-framework#260
# advertising-landing-page copy-verify always ends with residue: check-writing-pages.ts needs a write-content manifest that landing copy never has

Source: Tamdoma/tamdoma-framework#260
URL: https://github.com/Tamdoma/tamdoma-framework/issues/260

Unverified intake.

## Observation
In the advertising-landing-page blueprint, the `copy-verify` phase (skill `test-verify`, route `writing`) runs the `verify/content-writing-coverage` subroutine. That subroutine runs `bun .claude/skills/test-verify/scripts/check-writing-pages.ts` (content-writing-coverage.md:50), which needs `inputs.manifest_path` pointing at a write-content batch `manifest.yaml`. Landing copy comes from `write-draft-landing-copy`, which writes no manifest. The script exits 2 (`inputs.manifest_path: path not found: .../landing-copy/manifest.yaml`). The verifier records this as coverage residue, the dispatch completes with `completion_outcome: blocked`, and the phase does not auto-advance. Even when the hand checks PASS with no findings, the same residue appears on every run.

## Location
Blueprint `advertising-landing-page`, phase `copy-verify`. `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md`, `.claude/skills/test-verify/scripts/check-writing-pages.ts`. Deliverable dir `.spec/workspaces/<ws>/deliverables/writing/landing-copy/`.

## Reproduction
1. Run advertising-landing-page through copy-execution and copy-review.
2. Dispatch copy-verify through the resolver handoff.
3. The log frontmatter shows `result: PARTIAL` with residue "check-writing-pages.ts: exits 2 (no manifest.yaml under landing-copy/)". state.md stays on `copy-verify`.
Reproduced on two runs, 2026-10-15, release 02952c8ef. The only local change is blueprint `entry_phases`.

## Expected behavior
copy-verify on landing copy can finish clean when the copy passes, and the next phase starts.

## Urgency
It blocks every advertising-landing-page run at copy-verify. Operator residue acceptance does not unblock it alone (see the related hard-break issue). No in-workflow workaround is known. The operator has to run later phases outside phase tracking.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: operator 2026-10-15 new seeds
Let's also do the consulting for the new issues that just came in. Map them out and consult with slot B and C so we can resolve those as well.

Grouping answer: "1a | 2a |" (#260 into blueprint-walk, #261 and #262 into walk-resume, #265 into check-accuracy, new charts emdash-speed for #263 and #264, video-range for #266 and redirect-inventory for #267; #268 checked with one fresh test run before closing).

## Source: Tamdoma/tamdoma-framework#273
# advertising-landing-page blocks at composition-maps: design-create-compositions requires ia_path and a content manifest that no phase produces

Source: Tamdoma/tamdoma-framework#273
URL: https://github.com/Tamdoma/tamdoma-framework/issues/273

Unverified intake.

## Observation
At Phase 3d (composition-maps) of the advertising-landing-page blueprint, design-create-compositions requires two inputs that no phase of this blueprint produces:

- `ia_path`: listed in SKILL.md `inputs.required`. Step 1 checks "IA deliverable exists at ia_path" and halts with `HALT: MISSING_INPUT`.
- `manifest.yaml` at `content_path`: Step 1 checks for a write-content manifest, and `prep/page-planner` reads `units[].path` and `units[].route` from it.

The blueprint omits the IA phase ("Information architecture phase | Omitted", blueprint line 1355), and the 3d input list names no IA. Landing copy comes from write-draft-landing-copy, which writes no `manifest.yaml`.

Resolver output:

```
bun .claude/hooks/infrastructure/handoff-resolver.ts draft design-create-compositions --mode blueprint --blueprint advertising-landing-page --phase composition-maps --workspace landing-pages --project pazimojrep-signup
```

This returns `status: MISSING` for `ia_path` (producer_skill `arch-create-ia`) and `content_path` (producer_skill `write-content`).

Same class as #259 (copy-prep `wireframe_path`). Related to #260 (missing manifest at copy-verify).

## Location
advertising-landing-page blueprint, Phase 3d composition-maps, skill design-create-compositions (SKILL.md Step 1, `subroutines/prep/page-planner.md`).

## Reproduction
Run the advertising-landing-page blueprint through design-components, then draft the composition-maps handoff with the command above. Reproduced 2026-10-16 on release 02952c8ef. Happens on every run of this blueprint.

## Expected behavior
Not provided.

## Urgency
Every run of this blueprint blocks at composition-maps. The workaround is for the operator to hand-write an IA page list and a write-content-style `manifest.yaml` for the landing copy.

## Source: Tamdoma/tamdoma-framework#277
# design-create-compositions: handoff resolver drafts component_library_path/ia_path but the pretool hook requires component_map and ia_pages

Source: Tamdoma/tamdoma-framework#277
URL: https://github.com/Tamdoma/tamdoma-framework/issues/277

Unverified intake.

## Observation
`bun .claude/hooks/infrastructure/handoff-resolver.ts draft design-create-compositions --mode blueprint --blueprint advertising-landing-page --phase composition-maps --workspace landing-pages --project pazimojrep-signup` drafts the inputs `component_library_path` and `ia_path`. The pretool hook rejects that handoff with `handoff-schema-invalid` because `component_map` and `ia_pages` are missing from `inputs` and `verified_inputs`. SKILL.md subroutines expect `component_map` (path to `_component-map.json`) and `ia_pages`, and no subroutine uses `component_library_path`.

## Location
handoff-resolver draft for design-create-compositions. The pretool handoff schema check. `.claude/skills/design-create-compositions/SKILL.md` subroutine table.

## Reproduction
1. Draft the handoff with the command above.
2. Dispatch design-create-compositions with it. The hook blocks the skill.
Reproduced 2026-10-16 on release 02952c8ef. Related to #273.

## Expected behavior
The resolver drafts the input names the hook and skill require.

## Urgency
Every dispatch from a drafted handoff is blocked. Workaround: add `component_map` and `ia_pages` to the handoff by hand.

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #259 (A,B,C): `write-draft-landing-copy/SKILL.md:21` requires `wireframe_path`, while the blueprint replaces wireframing with copy-prep sequencing (`advertising-landing-page.md:497,531,1355`). Execution must read the section sequence from prep and prep gets the campaign and business inputs, with manifests and body instructions changed together (B,C). Making the field optional alone leaves execution dependent on it (B).

New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](../emdash-speed/slots/map-merged.md), [map-A](../emdash-speed/slots/map-A.md), [map-B](../emdash-speed/slots/map-B.md), [map-C](../emdash-speed/slots/map-C.md), rebuttals [B](../emdash-speed/slots/map-rebuttal-B.md) and [C](../emdash-speed/slots/map-rebuttal-C.md).
- #260 (A,B,C): copy-verify runs `test-verify/scripts/check-writing-pages.ts`, which resolves a write-content manifest (`:38-46`) and exits 2 when it is missing (`:132,161-164`). Landing copy writes no manifest (`write-draft-landing-copy/SKILL.md:296-304`). The seed's `landing-copy/` path is wrong, the blueprint uses `landing-page-copy/` (A).
- #260 fix (B,C): the verifier gets a landing-copy route that checks the landing deliverables against `prep/section-sequence.md`, and still fails closed when neither a manifest nor a section sequence exists (C). A's manifest option was dropped: the blueprint separates landing copy from write-content on purpose (`advertising-landing-page.md:1357`, C).
- Fixture gap (A): the landing happy spine fixture reports copy-verify PASS without running the checker (`hooks/tests/fixtures/client-voice-spine/landing/happy/04-copy-verify/return.txt`). Tests must run the real checker on handoffs built from the real blueprint phase.

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #273 (A,B): design-create-compositions requires `ia_path` and a content manifest that no advertising-landing-page phase produces. The missing input is found at run time, not when the blueprint is written (late sensor).
- #277 (A,B): the handoff resolver drafts `component_library_path` and `ia_path` while the pretool hook requires `component_map` and `ia_pages`, two names for one input. A's fact pass did not trace where the required names come from.
- Producer-chain class (A,B): a phase with no producer for a required input. The fix is in the producer chain, not a one-run overlay.
