# Intake: mockup-lane-false-stops

## Scope

Destination framework. Three Korvat 2026-10-24 mockup-phase stops with no real defect, grouped as one chart with independent outcomes: #390 trailing-slash output_dir marks every batch unit unresolved, #391 controlled motion-probe items measured in a hidden tab, #392 batch-lane repair refuses every gate log that emitted repairs.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#390
- GitHub: Tamdoma/tamdoma-framework#391
- GitHub: Tamdoma/tamdoma-framework#392
- Operator: door session wA:pMT 2026-10-25, messages quoted below

## Source: Tamdoma/tamdoma-framework#390

# Every batch-lane unit ends "unresolved" although workers wrote their outputs, when the manifest output_dir has a trailing slash

Source: Tamdoma/tamdoma-framework#390
URL: https://github.com/Tamdoma/tamdoma-framework/issues/390

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

In design-create-mockup's mockups phase, 5 batches (r2-b1..b5, dispatched via meta-batch-slot-1..5) all passed and every worker wrote its HTML and log with result done, but every `unit-outcomes.json` record ended with disposition `unresolved` (request sha256:c175d7e8...). The manifest's `output_dir` was `/.spec/workspaces/website/deliverables/design/mockups/korvat/` (trailing slash). After removing only the trailing slash and re-dispatching (r3), all 5 units ended `complete`. No error or warning pointed at the slash.

## Location

Korvat repo, workspace `website`, blueprint `ecommerce-website`, phase `mockups`, design-create-mockup batch lane (`batch-lane.ts create`, design-variant-batch workers, unit-outcomes recording), 2026-10-24.

## Reproduction

1. Write a design-create-mockup manifest with a repo-absolute `output_dir` ending in `/`.
2. Create and dispatch batches through `batch-lane.ts`.
3. Let workers finish with result done.
4. Read `unit-outcomes.json`: every unit is `unresolved`.

Seen on every unit of one full round (5 of 5). Removing the slash made the next round fully complete.

## Expected behavior

A trailing slash on `output_dir` either resolves to the same paths as without it, or is rejected at plan or create time with an error naming `output_dir`.

## Urgency

A whole batch round is wasted and the phase cannot close, with no message naming the cause. Workaround: remove the trailing slash from `output_dir` and re-dispatch.

## Suspected cause

Supported hypothesis (reporter and agent): the two scripts normalize `output_dir` differently. `resolveOutdir` in `.claude/skills/_shared/scripts/batch-lane.ts:87-92` keeps the trailing slash, so `work.items[]` paths become `.../korvat//variant-NN-<slug>.html`. `unitPathOf` in `.claude/skills/_shared/scripts/unit-outcomes.ts:211-223` detects an already-rebased item path with `resolvePath(unitPath) === unitPath`. The double slash makes that comparison false, so it prefixes `output_dir` a second time, builds a path that does not exist, and the unit is recorded as missing its output. `unit-outcomes.ts` already strips trailing slashes in its other branches (lines 221 and 440), so the slash is anticipated there but not in `batch-lane.ts`. Contributing condition: the variant-planner contract (`.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md:325`) only says `output_dir: [output_path, repo-absolute with a leading /]`, and nothing earlier rejects a trailing slash.

Files read: `.claude/skills/_shared/scripts/batch-lane.ts`, `.claude/skills/_shared/scripts/unit-outcomes.ts`, `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`. These are the consumer's copies from framework release d42932e4a, not the destination source.

Not inspected: `resolvePath` internals and whether other batch lanes (write-batch, design-compose-batch) hit the same path. Would disprove: a trailing-slash manifest producing `complete` records on the current source.

Related reports: none found (Tamdoma/tamdoma-framework, `--author @me created:>=2026-10-22` and `"batch-lane output_dir"`, state all, limits 20 and 10).

## Source: Tamdoma/tamdoma-framework#391

# Rendered variant review reports controlled items (search fields, mobile menu) as not_visible although the control worked, because the motion probe does not activate the tab after control clicks

Source: Tamdoma/tamdoma-framework#391
URL: https://github.com/Tamdoma/tamdoma-framework/issues/391

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

In the rendered variant review (test-audit-design-impeccable, route rendered-variants, phase mockups-impeccable-audit), the motion probe recorded `not_visible` for `controlled` items on all 4 reviewed homepage variants: the expanding search fields (variants 01 mobile, 11, 15, 16 mobile) and the variant-15 mobile menu. For each, the control click took effect (`effect: true`, `aria-expanded="true"`), but the target measured opacity 0 for the full 5 s poll. A separate run with the same browser library in an active tab showed every one of these targets at opacity 1, visible, full width. The targets use 150 to 200 ms CSS transitions and a fade-in animation that never advanced in the probe tab.

## Location

`.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs`, the `controlled` branch of item measurement (around lines 470-475) and `loadState` (around lines 371-398). Run via `kit/scripts/review-variants.mjs`.

## Reproduction

1. A mockup with a toggle control that reveals its target through a CSS opacity transition (for example a search icon that expands a field, or a mobile menu drawer).
2. Map it as a `controlled` probe item and run `review-variants.mjs`.
3. The probe records `not_visible` although the control worked.

Seen on 4 of 4 variants in one run on 2026-10-24.

## Expected behavior

A `controlled` item whose control works and whose target becomes visible after its transition records `visible`.

## Urgency

Every working toggle with a CSS transition becomes a P1 false failure. The reviewing agent has to disprove each one by hand in a separate browser run before it can pass the variant. If the agent misses that, a repair round is wasted on a non-defect. Workaround: verify each `controlled` item manually in an active tab and record the probe result as a harness artifact.

## Suspected cause

The `scrolled` branch calls `activateTab(browser.port, target)` right before measuring, with the comment that headless Chrome re-hides the tab between ops and a hidden document stops IntersectionObserver delivery. The `controlled` branch (`probeControls` / `loadState`) clicks and polls with no `activateTab` call. In a hidden document, CSS transitions and animations do not advance, so the target stays at its start opacity for the whole poll. Contributing condition: the poll only reads the snapshot and gives no time-advance signal, so a stalled transition and a broken control look the same.
View: both (agent measured it, reporter confirmed).
Files read: `kit/scripts/lib/motion-probe.mjs` (installed framework copy in the consumer repo, not the destination source), `subroutines/phases/rendered-variant-review.md`.
Not inspected: `activateTab` implementation and the `probeControls` body. Would disprove: a probe run where the tab is activated after the click and the item still records `not_visible`.
Related reports: Tamdoma/tamdoma-framework#272 (closed) is a different motion-probe controlled-item failure, `control_no_effect` under `scroll-behavior: smooth`. Searched Tamdoma/tamdoma-framework, states all, "motion-probe controlled" limit 10, and own reports from the last two days limit 20.

## Source: Tamdoma/tamdoma-framework#392

# batch-lane repair refuses every rendered-variants repair with GATE_LOG_HALTED, because the review must write HALT: VALIDATION_FAIL exactly when it emits repairs

Source: Tamdoma/tamdoma-framework#392
URL: https://github.com/Tamdoma/tamdoma-framework/issues/392

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

`batch-lane.ts repair` refuses every repairs.json emitted by the rendered variant review with `GATE_LOG_HALTED:<gate log path>`. In Korvat (blueprint ecommerce-website, phase mockups-impeccable-audit, 2026-10-24) test-audit-design-impeccable ran route `rendered-variants`, found one P1 failure (v15 skip link contrast 1:1), wrote findings.json and repairs.json, and its log stated `HALT: VALIDATION_FAIL: anti-ai-design-smell` as the subroutine requires. The log frontmatter says result DONE, status success, coverage complete. The repair command then exited 1 with `batch-lane: GATE_LOG_HALTED:/.spec/workspaces/website/logs/testing/test-audit-design-impeccable/2026-10-24-korvat-mockups-impeccable-audit.md`.

## Location

`.claude/skills/_shared/scripts/batch-lane.ts` repair subcommand, with `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md`.

## Reproduction

1. Run test-audit-design-impeccable route `rendered-variants` on a variant set where one variant fails P1, so repairs.json is emitted.
2. Run `bun .claude/skills/_shared/scripts/batch-lane.ts repair <repairs.json> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> mockups-impeccable-audit design-variant-batch <gate-handoff>`.
3. Exit 1, `GATE_LOG_HALTED`. Happens every time a repair exists.

## Expected behavior

A gate log that completed its review and emitted repairs should be accepted by the repair lane, since the repair lane exists for exactly that case.

## Urgency

Every rendered-variants repair is blocked, so the documented repair path never runs. Workaround: fix the reference file, run `batch-lane.ts rewrite --units <variant>` with a targeted objective, dispatch a slot, then rerun the gate as a fresh run.

## Suspected cause

The two contracts contradict each other. batch-lane.ts lines 442-450 fail with GATE_LOG_HALTED when the gate log matches `/HALT:/i` or `status: failed` (comment: "Same outcome rule as skill-completion.ts"). rendered-variant-review.md line 238 requires the log to state `HALT: VALIDATION_FAIL: anti-ai-design-smell` "when any variant has a P1 failure or P2 convergence with a pending repair", which is the only case that produces repairs. composition-slot-audit.md line 142 has the same HALT rule, so that route is likely affected too (not tested).
Whose view: agent.
Files read: batch-lane.ts (repair, lines 420-460), rendered-variant-review.md (lines 230-260), composition-slot-audit.md (line 142). skill-completion.ts not inspected.
Related reports: none found. #317 (closed) is a different repair-batch block (phase-sequence). Searched Tamdoma/tamdoma-framework, all states: "GATE_LOG_HALTED", "batch-lane repair gate log", "rendered-variant-review repairs" (limit 10), plus own issues since 2026-10-22.

## Source: operator 2026-10-25 open

10 new issues came in. We need to consolidate them and chart them out. Use slot b and c consultants (already here in this herdr tab). Show me what these issues are about after you consolidate them, and then I'll decide on the autopilot mode.

## Source: operator 2026-10-25 autopilot switch-on

yes close both, autopilot on G1 G2 G3 with B and C

## Agent findings

See the opening map in mockup-lane-false-stops/slots/ and this chart's forks.
