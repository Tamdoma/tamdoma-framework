# Readers: fix-loop reader, baseline window, ledger gaps

## Question

1. Who reads the fix-loop records?
   - 1a (rec, A,B) File a seed in akrogon for one command that prints repair rounds, first-run and final verify red, and merge red for a window. Until it lands, the baseline record holds the exact commands that produced each number.
   - 1b (C) A script in this repo now with a fix-loop part, deleted when akrogon's command lands.
2. Which window does the fix-loop baseline use?
   - 2a (rec, C) Two windows: the last 30 days for repair rounds and merge red; from 2026-11-23 (rerun start) for verify red. Always all and non-satellite. A change counts only beyond the two-sample range (about ±12 points at 130 runs a side).
   - 2b (B) From 2026-11-25 (attempt link start), the last 100 merged leaves.
3. Fix the block ledger gaps in this chart?
   - 3a (rec, B,C after rebuttal) Yes, in this chart: the ledger records the real sub-code, spec-path refusals carry the standard prefix and ledger row, and the hooks that block without a ledger row write one.
   - 3b Leave them to lean-check-classes; the reader works around them.

Settled by evidence, no question: the client-run reader lives in a code folder added to the release-drop list (`release-build.ts` `RELEASE_DROPS`; map-merged E8), since 3a (bench fork) counts this machine only and a leaf cannot write under `issues/`. Akrogon seed for the merge red reason and verify run id on each attempt row (A,B,C).

### Carries

Signposts 1a, 3a, 4a, 8a (seeds into akrogon; one implementation per job). Taken: forks/bench.md, forks/false-stop.md. Merged map K3-K5, E8-E10.

## Findings

- Blind notes are the map returns (map brief questions 3-5): map-A.md K3 K4 K5, map-B.md K3 K4 K5, map-C.md Forks 3-5; rebuttals map-rebuttal-C.md 3, 6, 7, map-rebuttal-B.md D8, D9.
- Evidence: akrogon writes and parses the four fix-loop files with schemas (`akrogon/src/log.ts`, `attempts.ts`, `verify.ts`, `flaky.ts`); a field added there does not parse under an older reader (`akrogon/src/AREA.md`) (B). Rerun began 2026-11-23, attempt link 2026-11-25 (B,C). Since 2026-11-25 the numbers sit on a spike: repair cycles 1.84 vs 1.52 over 30 days, first-run verify red 54.5% vs 49.6% since 2026-11-12 (C). Ledger gaps: Write/Edit refusals logged under the hook name (`index.ts`), spec-path refusals carry no `[tamdoma][BLOCK]` prefix, `pretool-personal-browser.ts` and `userprompt/typed-entry.ts` block without a ledger row (Explore pass, B, C).
- Research: Yakovenko, LeadDev, 2026-09-07, https://leaddev.com/technical-direction/we-halved-our-continuous-integration-pipeline ("CI speed needs an owner and a target, not a one-time fix") (B); Coveo ui-kit flake report, 2026-11, https://github.com/coveo/ui-kit/issues/8850 (two-week rolling window; rerun passes counted as flaky) (B); Wiedmann et al., 2026-10-01, https://arxiv.org/abs/2610.01618 (about 54% of score variance is run-to-run noise) (B).

## Partial answers (operator, 2026-12-03, round 4 reply, verbatim)

1 - elid, I don't understand | 2a, you don't have to refix what's already been actually fixed | 3a |

- Question 1 open: the operator asked for a simpler explanation; asked again.
- 2a taken. Reading of "you don't have to refix what's already been actually fixed" (A's, operator may correct): the baseline and later charts count only problems still present on today's code; what was already fixed (the four retired checks, the record changes of 2026-11-23 and 2026-11-25) is reported as history, never planned as work again.
- 3a taken: fix the block ledger gaps in this chart (real sub-code in the ledger, spec-path prefix and ledger row, the two hooks that block without a ledger row write one); log lines only, no change to what any check allows or blocks.

## Taken

Operator, 2026-12-03, verbatim, in order: "1 - elid, I don't understand | 2a, you don't have to refix what's already been actually fixed | 3a |"; after re-asking: "1 - what button? what do you mean by button?"; after the explanation (a terminal command such as `akrogon scoreboard`, living in akrogon, versus a separate script here): "1a".

- 1a: seed akrogon for one command that prints repair rounds, first-run and final verify red, and merge red for a window; until it lands, the fix-loop baseline record holds the exact commands. Reason: akrogon writes and owns these records (8a one implementation per job). Foreclosed: 1b a repo script now.
- 2a: last 30 days for repair rounds and merge red; from 2026-11-23 for verify red; all and non-satellite; a change counts only beyond the two-sample range; only problems still present on today's code are planned as work (A's reading of the operator's addition, above). Foreclosed: 2b.
- 3a: fix the ledger gaps in this chart, log lines only. Foreclosed: 3b.

Binding avoidance mechanisms: first-run and final verify red always shown together; every number shows its n and range.

Handoff review, operator 2026-12-03, verbatim: "1a | 2a" (hand off the three leaves after the peer leaf review; file akrogon seeds for the `akrogon scoreboard` command and the merge red reason now; the other three seeds stay noted in CHART.md Off route).
