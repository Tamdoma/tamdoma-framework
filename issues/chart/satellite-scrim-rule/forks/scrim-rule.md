# scrim-rule (#381)

## Question

Q1. What should the rendered-review rubric's P1 "Text over photos" rule say about text on the renderer's translucent `.hero-scrim` (rgba(0,0,0,.65), white foreground) so the reviewer's verdict no longer depends on reading the rule literally?
- (a) remove the opaque-surface and class veto and judge the PNG's actual readability, like the other P1 contrast bullet;
- (b) keep the opaque-pair rule and also pass the renderer's `.hero-scrim` by name when the PNG reads clearly;
- (c) another wording.

Q2. Does the rule's `section-background` half change too, or does it stay strict (section text still on the opaque `bg-surface-card` pair)?

### Carries

- Rubric: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, Step 2 "Judge P1", bullet "Text over photos".
- Renderer: `.claude/skills/dev-render-satellite/templates/styles.ts` `.hero-scrim`; `render-page.ts` section-background placement; allowlist `scripts/check-colour-allowlist.ts` `isHeroScrimRgba`; `test/hero-photo.test.ts`.
- Lock (inspected): `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` test "recording revisions pin the current rubric" requires each rendered-review recording (`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,distinct-15}`) to carry the current rubric bytes, so any rubric edit forces a re-record of both through `run-unit-outcome-proof.ts --kind rendered-review` (paid model launches; needs an operator-approved grant, precedent `issues/closed/satellite-visual-design/phone-chrome-fit/readiness.yaml` grants).
- Rejected at the opening map (A,B,C): renderer back to an opaque card.
- Carried from the map rebuttals: a renderer-defect repair route for `page_content` is adjacent scope (B); removal (a) and naming (b) are not equal, since the scrim has a roughly 7:1 worst-case bound (C).
- Shared opening map: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-binding-seed/slots/map-merged.md` section "#381 rubric vs hero scrim".

## Findings

Full notes: ../../satellite-render-defects/slots/forks-B.md, ../../satellite-render-defects/slots/forks-C.md, merged ../../satellite-render-defects/slots/forks-merged.md section "scrim-rule (#381)", rebuttals ../../satellite-render-defects/slots/forks-rebuttal-B.md, ../../satellite-render-defects/slots/forks-rebuttal-C.md (R1).

- better-than-training, `check-colour-allowlist.ts` `isHeroScrimRgba`, read 2026-10-24: accepts only 0,0,0,.65, so the scrim is one pinned value. (B,C)
- derived, 2026-10-24: white over .65 black over a white photo is about 6.98:1, above the 4.5:1 floor. (B; C model-knowledge)
- better-than-training, `render-page.ts` section emission, read 2026-10-24: section-background text sits in `<div class="bg-surface-card">`. (A,B,C)
- better-than-training, `check-unit-outcome-proof.test.ts` "recording revisions pin the current rubric", read 2026-10-24: any rubric edit forces a paid re-record of `unit-outcome/rendered-review/{stub,distinct-15}`. A grep finds no other byte-pinned recording; homepage-chain-recording reviews through network-variety-review (its design D15). (A,B,C)
- Open question C raised (R1): add the composited scrim pair to `contrast_pairs` so a machine judges it. Proven cost: a `page-measure.mjs` producer change and a capture-contract bump; C corrects A that no second re-record is established when done in the same leaf.
- Proof under grant G1, 2026-10-24T13:25:15Z: `env -u ANTHROPIC_API_KEY claude -p --output-format json --model claude-opus-5-5 --effort medium "Reply with the single word OK."`, identity the operator's Claude Code login on this host (ANTHROPIC_API_KEY unset), Claude Code 2.1.310. Result: type result, subtype success, is_error false, result "OK", session 975763b8-38ae-4550-8183-826697602142, modelUsage claude-opus-5-5 only, total_cost_usd 0.1651716, 4966 ms. Cleanup: none needed; the call creates only the local session transcript and no remote resource. Limits: proves login and access to claude-opus-5-5/medium only, not the claude-sonnet-5-5/low dispatcher launch, slot dispatch, child tier or recorder behaviour.
- `run-unit-outcome-proof.ts --kind rendered-review --dry-run` (no launch), 2026-10-24: the top-level launch argv carries `--model claude-sonnet-5-5 --effort low`; both recordings' evidence.json record child model claude-opus-5-5, dated 2026-10-22, source revisions 31130fd4 (stub) and d8a1a877 (distinct-15) (better-than-training).
- Neither committed case (`.claude/hooks/tests/fixtures/unit-outcome/rendered-review/{stub,distinct-15}/case`) contains a `.hero-scrim` page (grep, 2026-10-24), so the re-records prove the strict half and no regression, not the scrim pass itself; a scrim case would be a new recording outside G1's two-case operations.

## Taken

A's pick (autopilot), 2026-10-24.

Q1: (b). The P1 hero-background clause passes the opaque stamped surface pair, or the renderer's `.hero-scrim` with its black .65 backing and white foreground, only when the PNG shows all text clearly readable; every other translucent or non-pair surface fails. Reason: the scrim is one pinned value with a worst-case bound near 7:1, so the pass rests on a measured bound and the strict rule still catches anything else. Rejected: (a) removing the veto, which passes any future faint scrim on reviewer taste and brings back the #381 dependence (A,B,C); (c) a numeric composited rule, and C's `contrast_pairs` scrim pair, because compositing text over arbitrary photo pixels is a new producer and capture-contract change for a value the allowlist already pins. Binding: a done-criterion that the class the rubric names is the class `hero-photo.test.ts` and `isHeroScrimRgba` pin; both rendered-review recordings re-recorded under an operator-approved grant, read from the case set on disk.

Q2: section-background stays strict (opaque pair only), written as its own clause naming placement and surface together. Reason: the renderer already complies there. (A,B,C)

Standing dissent: none on the picks. C (R1) holds that the `contrast_pairs` question was an open question, now answered here as A's pick.
