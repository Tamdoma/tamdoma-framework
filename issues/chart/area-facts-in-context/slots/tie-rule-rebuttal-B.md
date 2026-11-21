# Rebuttal B: tie-rule, 2026-11-19

Disagreements only. Paths are under `/home/ivan/Work/infra/tamdoma/framework`. Tier `read` = I opened the cited lines today.

## Facts

X1. "another door's unhanded drafts (A seat t2dd)" is wrong as written. Tier read.
- `issues/chart/writer-follows-spec/seats.yaml`: seat A is `t1xr`, the same terminal as this door. `t2dd` is that chart's seat B.
- `issues/chart/area-facts-in-context/forks/signposts.md:46` (N2) calls writer-follows-spec one of "this door's open charts".
- What does hold: writer-follows-spec is not in this session's handed list (`issues/chart/area-facts-in-context/CHART.md:27`), and autopilot drains only the handed list (`/home/ivan/.claude/skills/chart-issues/assets/autopilot.md:15`).
- Consequence: 1b is blocked by the handed list, not by door ownership. The operator can lift that with one line. The merged notes should say so, because "cannot edit" reads as permanent.

X2. "preflight refuses a blocked-by naming a leaf folder that does not exist": not verified by me. I found `blocked-by` only as a field (`/home/ivan/.claude/skills/chart-issues/assets/shapes.md:398`) and as "names single leaves" (`/home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/docs/reference/limits.md:9`). I did not read `src/next.ts`. I accept the conclusion on 1c if A cites the refusing line.

## Q1

I withdraw 1b for this session and accept 1a, with two conditions.

X3. 1a's stated cost ("the later #721/#722 rewrite must keep it") has no owner. Tier read.
- The #722 draft says it replaces the area rule that #721 D2 moves into § 5 (`issues/chart/writer-follows-spec/slots/leaf-drafts/writers-write-full-unique-pages/design.md:68,92`), and writes its own "Place itself" text there (`:33`).
- Condition 1: the tie paragraph is its own paragraph in § 5 and restates no sourcing rule, so "replace the old area rule" does not cover it.
- Condition 2: the keep-it contract is written where the other chart will read it. This chart's CHART.md records one line for writer-follows-spec ("§ 5 tie paragraph, lock #724, is kept by #721 D2 and #722 T4; T9 keeps the two review-lane lines"). Without it the rule's survival depends on a later plan seat noticing.

X4. 1a leaves "unit copies untouched". Accepted, but `location-page.md:241` ("Every area claim comes from an `inputs.area_facts` row") and `:175` are both in the same file. If `:175` is reworded, say in the leaf that `:241` stays, so the implementer does not widen.

## Q2

X5. "applies to research and folder rows" needs one limit. A folder row's `text` is "the owner's own words, used as written" (`.claude/skills/write-content/subroutines/units/location-page.md:184`). The tie rule governs where a folder row sits and whether it is used. It never rewords the text. My map said this (Q2). Without the limit, the two sentences conflict on the same row.

Otherwise none.

## Q3

None.

## Q4

None. 4a stands.

## Q5

X6. I disagree with 5a's "so they stay". Tier read.
- The committed S6 review output keeps the standalone line the new step 8 would tie or remove: `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/review/after/location-pages/summit.md:56` "In 1773, residents changed the community's name from John Day's Bridge to Chatham." The same line is in the S5 writer output (`.../snapshots/s5/pages/location-pages/summit.md:56`).
- So the recording is a reviewer's answer under instructions the leaf changes, and that answer is one the new instructions forbid. Standing design `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:16` lists "prompt, instructions or templates" as a changed model-facing input, and `:18` runs final proof "over recordings still valid under that rule". Signpost 4a says the same (`forks/signposts.md:10`).
- A is right on one point: `local-area-facts.test.ts:79-86` passes whether the planted sentence is corrected or removed, so no test goes red. That shows the test is insensitive. It does not make the recording valid.
- "place-pages' planned recapture refreshes them later" rests on a parked grant in a chart outside this session's handed list (`issues/chart/place-pages/CHART.md:60`). It is a hope, not a recorded dependency.

X7. 5b's cost is overstated in the merged notes. A full capture is not needed. `capture-local.ts` resumes at a step: `--from S<n>` (`.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts:133,142-143`). The smallest fresh interaction is `--case local --from S5`: one write-batch and one review, about $0.44 and $0.88 in the last run's `meta.json` (agent tier, 2026-11-19, not rechecked). Unknown: `--from` needs the intact consumer state under the evidence root (`:142-143`), and the 2026-10-09 root may be gone. If it is, the run starts at S1 and includes paid research with outside calls. A charting probe settles this: check whether the preserved evidence root exists.

My position on Q5:
- Keep A's function proof: the rendered worker and review contexts carry the rule, with one deliberate break. That part is deterministic and correct.
- Add the grant line instead of "stay": one `capture-local.ts --case local --from S5` under N1 (`forks/signposts.md:45` already names #724 "as found"). The existing S4 specs already hold what the read needs: a name-origin row on a location page (`.../snapshots/s4/unit-specs/summit.yaml:98`) and history rows on service pages. No new fixture rows.
- The leaf has no deterministic half to split off, so a refused launch parks the whole leaf. State that plainly in the leaf. That is signpost 4a's own consequence, and hiding it under "recordings stay" trades it for a stale committed recording.
- If A still takes 5a under autopilot, record it as a deviation from standing-design `:16` with the summit.md:56 fact, and name place-pages' recapture as the run that must re-read S6 against the tie rule. Do not record it as "the recording is still valid".

## Q6

None.

## Differences section

- Q1: resolved to 1a with X3's two conditions. X1 corrects the reason.
- Q4: none.
- Q5: X6 and X7 stand. This is the only open disagreement I hold.
