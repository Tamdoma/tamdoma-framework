# Intake: blueprint-walk

## Scope
A fresh blueprint walk reaches its first real work phase without a fabricated dispatch, and an advertising landing page walk passes copy prep, copy execution and copy verify from the section sequence, with no wireframe.

Grouping approved by operator 2026-10-15 ("1a | 2a |"). #260 added by the new-seed grouping answer "1a | 2a |" the same day.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#258
- GitHub: Tamdoma/tamdoma-framework#259
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#260
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".

## Source: Tamdoma/tamdoma-framework#258
# Blueprint walk cannot leave phase 0 project-init (manual, system, no checkpoint): no completion path, so info-gathering is unreachable

Source: Tamdoma/tamdoma-framework#258
URL: https://github.com/Tamdoma/tamdoma-framework/issues/258

Unverified intake.

## Observation
A fresh blueprint walk stays at phase 0 `project-init` (`skill: manual`, `checkpoint: false`, `actor: system`) and cannot move on to `info-gathering`. The reporter found no completion path:
- The skill-completion hook matches a phase only when `phase.skill === skillName` (posttool-core.ts:125-140). No skill is named `manual`.
- `bun .claude/workflow/scripts/enter-blueprint.ts ...` was followed by `advance-phase.ts --from project-init`, which refuses with "advances from its completion" because no `skill_dispatches` record exists for the phase (advance-phase.ts:134-153, 750-754).
- Checkpoint approval needs a `checkpoint_gate`, and that gate is armed only for `manual` + `checkpoint: true` (hook-state-checkpoint.ts:217, 477-483).
- `enter-blueprint.ts --at <phase>` needs `entry_phases:`, which these blueprints do not declare.

The docs say non-checkpoint phases auto-advance from the completion hook (state-and-modes.md:27, orchestrator.md:34). A manual phase has no completion event, so that never happens.

Business writes stay blocked by `user-phase-write` during `project-init` (blank-template writes only), so intake cannot start.

## Location
The blueprint walk at phase 0 `project-init`. Seen in `landing-pages/advertising-landing-page`. The same phase 0 definition is in `website/ecommerce-website`, `website/local-business-website` and `website/national-brand-website`.

## Reproduction
1. `/admin-activate-workspace landing-pages`
2. `/admin-select-blueprint advertising-landing-page`. Its steps were run by hand because the Skill call hit the effort-pin block (#256): wrote `.spec/schema.md`, set `mode: blueprint`, then ran `bun .claude/workflow/scripts/enter-blueprint.ts advertising-landing-page --bind offer_slug=<slug>`.
3. Try to reach `info-gathering`. `advance-phase.ts --from project-init` refuses, and nothing else advances the phase.

This happens every time on a fresh entry.

## Expected behavior
Once setup is done, `project-init` should complete and the walk should enter `info-gathering`, which arms its user checkpoint gate.

## Urgency
It blocks every walk of the affected blueprints at phase 0, so no intake or later phases can run. Known local workaround: add `entry_phases: [info-gathering]` to the blueprint and re-enter with `enter-blueprint.ts ... --at info-gathering`. A framework update reverts that edit.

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

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #258 (A,B,C): project-init is phase 0 with `skill: manual`, `checkpoint: false`, `actor: system` in all four blueprints (C, A spot-check). posttool-core.ts needs a matching phase skill, `hook-state-checkpoint.ts:217` arms only manual checkpoints, and `advance-phase.ts:749-753` needs a completed dispatch (B,C). Phase 0 prose asks the operator to run commands that already ran before entry (C).
- #259 (A,B,C): `write-draft-landing-copy/SKILL.md:21` requires `wireframe_path`, while the blueprint replaces wireframing with copy-prep sequencing (`advertising-landing-page.md:497,531,1355`). Execution must read the section sequence from prep and prep gets the campaign and business inputs, with manifests and body instructions changed together (B,C). Making the field optional alone leaves execution dependent on it (B).

New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](../emdash-speed/slots/map-merged.md), [map-A](../emdash-speed/slots/map-A.md), [map-B](../emdash-speed/slots/map-B.md), [map-C](../emdash-speed/slots/map-C.md), rebuttals [B](../emdash-speed/slots/map-rebuttal-B.md) and [C](../emdash-speed/slots/map-rebuttal-C.md).
- #260 (A,B,C): copy-verify runs `test-verify/scripts/check-writing-pages.ts`, which resolves a write-content manifest (`:38-46`) and exits 2 when it is missing (`:132,161-164`). Landing copy writes no manifest (`write-draft-landing-copy/SKILL.md:296-304`). The seed's `landing-copy/` path is wrong, the blueprint uses `landing-page-copy/` (A).
- #260 fix (B,C): the verifier gets a landing-copy route that checks the landing deliverables against `prep/section-sequence.md`, and still fails closed when neither a manifest nor a section sequence exists (C). A's manifest option was dropped: the blueprint separates landing copy from write-content on purpose (`advertising-landing-page.md:1357`, C).
- Fixture gap (A): the landing happy spine fixture reports copy-verify PASS without running the checker (`hooks/tests/fixtures/client-voice-spine/landing/happy/04-copy-verify/return.txt`). Tests must run the real checker on handoffs built from the real blueprint phase.
