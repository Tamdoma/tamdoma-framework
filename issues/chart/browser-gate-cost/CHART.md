# Chart: browser-gate-cost

## Destination

framework (registered key `framework`), five standalone issues: `motion-font-arming` (#776, leaf `motion-arms-after-fonts`), `first-paint-budget` (#757, leaf `first-paint-parallel-pairs`, blocked by `motion-arms-after-fonts`), `lighthouse-family-sample` (#759, leaf `lighthouse-family-sample`), `route-pass-reuse` (#793, leaves `first-paint-reuse`, then `lighthouse-reuse`, `contrast-reuse`, `capture-review-reuse` blocked by it), `site-review-rerecord` (no source, leaf `site-review-rerecord`, blocked by `capture-review-reuse`, `page-unit-from-page-map`, `upstream-findings-to-operator`; paid, waits on N1). Observable outcome: a passing site no longer records first-paint FAIL from a fixed timeout or a font race, Lighthouse scores every multi-route page file, and an unchanged route is not measured or judged again.

Route: lifecycle

## Forks taken

- [signposts](forks/signposts.md): A's picks (verbatim copy; original in issues/chart/verify-red-tests/forks/signposts.md)
- [decision-776](forks/decision-776.md): seed decision, Ivan Juras 2026-11-20
- [decision-793](forks/decision-793.md): seed decision, Ivan Juras 2026-11-20
- [lock-corrections](forks/lock-corrections.md): A's picks, dated corrections C1 to C4 to #776 and #793 under the operator's door words
- [first-paint-budget](forks/first-paint-budget.md): A's pick with correction
- [recopy-line](forks/recopy-line.md): A's pick with correction
- [lighthouse-sample](forks/lighthouse-sample.md): A's pick with corrections
- [rerecord-cases](forks/rerecord-cases.md): A's pick with correction
- [leaf-split](forks/leaf-split.md): A's pick

## Open forks

none

## Fog

## Off route

- `captureSlug` file-name collisions (`/a/b` and `/a-b`) in `site-capture.ts`: pre-existing on main, not from #793 (slots/map-B.md F5e); recorded only.
- `priorPass` reading the review beside the latest capture dir only: loses reuse only when a log dir changes per round, which Buffalo does not do (slots/forks-rebuttal-D.md X8); recorded only.
- Per-route store saves and capture kill-resume: no seed outcome needs them; the cold ceiling (about 460 to 520 routes for first-paint) is a stated limit (forks/first-paint-budget.md).
- Worker Bash timeout guidance for the gate runner and `run-site-capture.ts` (slots/map-D.md Q1): no seed; recorded only.
- Lock #776 Not in scope: older client sites keep their one-time observer copy; `verify-motion-coverage.js` stays contract-only (decision reason).
- Lock #793 Not in scope: the other 17 dev-build-astro gates, render coverage and image coverage; `advance-phase.ts`, `run-verification-gates.ts`, gate receipts and close rules (decision reason).
- Seed #757 lead-agent Not in scope: other gates' timeouts; lighthouse-floor's timeout changes only because #759's sample needs it (forks/lighthouse-sample.md).

## Pending steps

none

## Mode record

- mode 2026-11-20T20:28:27Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/bda61cba-5283-4454-81c4-f67a6a39163f.jsonl: handover 2026-11-20T20:28:27Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/browser-gate-cost/door-reset.log: handed browser-gate-cost, assembly-finalize, extraction-lane, composition-contracts, dist-checker-truth, workers-deploy, framework-update-legacy, seo-audit-lane, analytics-tags, live-site-audit (completion-records handed off 2026-11-20); consultants B fw-slot-b codex gpt-6.2-astra high (t2s6), D fw-slot-d claude claude-fable-5-2 high (t2s7), C dropped; signposts issues/chart/verify-red-tests/forks/signposts.md; instructions operator door message 2026-11-20, verbatim in INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`, scope the whole session: full autopilot including signposts; consultants codex astra 6.2 high, agy neon high, claude code fable 5.2 high; seed decisions ("solutions that I marked as complete in the consumer repos") land as decided unless A finds a mistake, then A fixes it in the chart; after each chart is handed off, nudge w-framework (hc t1xw) to start `akrogon next`; carried from repair-loop-closure (door record, not operator words): browser-gate-cost owns one re-record leaf for `.claude/hooks/tests/fixtures/finished-site-review/recordings/`, blocked by framework leaves `page-unit-from-page-map` and `upstream-findings-to-operator` and its own #793 leaf (issues/chart/repair-loop-closure/forks/rerecord-placement.md, Off route)
- mode 2026-11-20T20:29:39Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/22ca4890-67fe-4d7d-aaa7-7bb4080bd0ec.jsonl: continue autopilot (handover 2026-11-20T20:28:27Z)
- mode 2026-11-20T21:26:29Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/22ca4890-67fe-4d7d-aaa7-7bb4080bd0ec.jsonl: handover 2026-11-20T21:26:29Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/assembly-finalize/door-reset.log: handed assembly-finalize, extraction-lane, composition-contracts, dist-checker-truth, workers-deploy, framework-update-legacy, seo-audit-lane, analytics-tags, live-site-audit (browser-gate-cost: seven leaves handed off 2026-11-20, leaf site-review-rerecord waits on needs row N1); consultants B fw-slot-b codex gpt-6.2-astra high (t2sp), D fw-slot-d claude claude-fable-5-2 high (t2sq), C dropped; signposts issues/chart/verify-red-tests/forks/signposts.md; instructions operator door message 2026-11-20, verbatim in INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`, scope the whole session: full autopilot including signposts; consultants codex astra 6.2 high, agy neon high, claude code fable 5.2 high; seed decisions ("solutions that I marked as complete in the consumer repos") land as decided unless A finds a mistake, then A fixes it in the chart; after each chart is handed off, nudge w-framework (hc t1xw) to start `akrogon next`
- mode 2026-11-20T23:55:25Z t1xr /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/2feab585-6172-49cf-a5e2-aa2782c54e31.jsonl: handover 2026-11-20T23:55:25Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/dist-checker-truth/door-reset.log: handed dist-checker-truth, workers-deploy, framework-update-legacy, seo-audit-lane, analytics-tags, live-site-audit (composition-contracts: 5 leaves handed off 2026-11-21, held assembly-finalize re-records widened, all wait on needs row N1); consultants B fw-slot-b codex gpt-6.2-astra high (t2tm), D fw-slot-d claude claude-fable-5-2 high (t2tn), C dropped; signposts issues/chart/verify-red-tests/forks/signposts.md; instructions operator door message 2026-11-20, verbatim in INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`, scope the whole session: full autopilot including signposts; consultants codex astra 6.2 high, agy neon high, claude code fable 5.2 high; seed decisions ("solutions that I marked as complete in the consumer repos") land as decided unless A finds a mistake, then A fixes it in the chart; after each chart is handed off, nudge w-framework (hc t1xw) to start `akrogon next`

## Autopilot

- switch-on: INTAKE.md `## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)`
- consultant: B fw-slot-b codex gpt-6.2-astra high (t2sp, restarted 2026-11-20 for browser-gate-cost); D fw-slot-d claude claude-fable-5-2 high (t2sq, restarted the same time); C fw-slot-c agy gemini-4-neon-high high dropped 2026-11-20 for the rest of the session.
- signposts: A — original in issues/chart/verify-red-tests/forks/signposts.md
- route: lifecycle
- handed off: motion-font-arming/motion-arms-after-fonts, first-paint-budget/first-paint-parallel-pairs, lighthouse-family-sample/lighthouse-family-sample, route-pass-reuse/{first-paint-reuse, lighthouse-reuse, contrast-reuse, capture-review-reuse} (2026-11-20)
- wait: needs row N1 (paid re-record of `.claude/hooks/tests/fixtures/finished-site-review/recordings/`, proposed bound at most 5 capture sessions and 10 model launches), status pending; notice sent 2026-11-20 (akrogon-notices framework.notice.066bd211-0a4c-4487-a37e-1765930b23e1). Also blocked by capture-review-reuse, page-unit-from-page-map and upstream-findings-to-operator. Leaf draft: slots/leaf-drafts/site-review-rerecord/ — next: approve the grant, write it into readiness.yaml with its bound and stop line, and hand the leaf off as issue `site-review-rerecord`
- seed decisions taken this pass: decision-776 (#776), decision-793 (#793); findings against both corrected as C1 to C4 under the operator's door words (forks/lock-corrections.md), each a held disagreement in the affected designs
- recorded only: seed #789 (pagespeed collect lab sample) matches nearby work and is owned by issues/chart/verify-red-tests; seeds #757, #759, #776, #793 are this chart's own full matches
- friction: this checkout has 1463 files whose working copy is CRLF while git stores LF (`git ls-files --eol`), which makes `test:mpa-navigation` fail locally on `SITEMAP_FINALIZER_STALE`; committed bytes match and leaf worktrees check out LF (forks/leaf-split.md O2)
- usage: chart browser-gate-cost - operator wait 54.8 min, operator turns 1; A=116628, B=26182, D=170606 output (outcome done, before handoff)
- nudge: w-framework (hc t1xw) asked to run akrogon next after the handoff, 2026-11-20 (hc turn 431)
