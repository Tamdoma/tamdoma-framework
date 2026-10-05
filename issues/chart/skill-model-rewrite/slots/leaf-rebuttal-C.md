# Slot C rebuttal: K10 with K6 leaf shape

Read 2026-10-05 at main `852bf22ef`: `leaf-merged.md`, `leaf-A.md`, `leaf-B.md`. Disagreements only. `LM:<line>` is `leaf-merged.md`. Sizes are my own script counts on tracked markdown, line endings normalised, test and fixture folders and generated slots left out.

## 0. New measurement used below

- E1 I re-ran the count with route targets resolved the way the builder does. Result matches B: 304 frozen files, 1,405,665 characters, no unresolved target. Headers outside those files are 397,790. Eligible text is 3,304,325 of 5,107,780, which is 65%.
- E2 Eligible text per skill, families merged (71 units): 3 above 200K (write-content with write-batch 307K, dev-build-astro with two workers 300K, test-audit-backlink-portfolio 265K). 47 units are under 20K each and hold 313K together. 34 single skills are under 5K. The 12 workers hold 2.8K to 8.0K each.
- E3 arch-create-ia: 105,773 eligible of 174,517. Route targets are 60,976.

## 1. D1-D7

### D1 Subcommand lock. I change to B: content is frozen.
- X1 The lock says "stay byte for byte and in place" (`forks/protected-text.md:51`), and the operator said "That shouldn't be touched at all" (`:49`). My path-only reading does not fit those words.
- X2 Cost, so the operator sees it: to cut 20% of the corpus, the eligible text must shrink 31%. To cut 30%, it must shrink 46%. The prototype reached 15.1% on a skill where it also rewrote 14 of 15 route files (`LM:14`). The 20-30% figure is reported, not a gate, so this breaks no lock. See Q1.
- X3 K4 fix commits may still change a route file before the base (`forks/contradictions.md`, B F2). Only rewrite commits are barred.

### D2 Unit. Keep size as the rule, with two changes.
- X4 Change 1: the cap counts eligible characters, not all characters. Then only three units need a split (E2), not eight skills.
- X5 Change 2: I drop "a family must stay whole" as a dependency. B is right that the parent body is not injected and the interface is frozen (`skills/_shared/scripts/context-build.ts:160-165`). A worker rides in its parent's leaf for cost only.
- X6 Strongest objection (B): one owner per leaf is simpler, and size should change scheduling, not ownership. Removed by E2: per-skill leaves give 34 leaves with under 5K to rewrite and 12 worker leaves under 8K, each paying a full prep, audit and merge cycle. Grouping keeps one owner per file. Acceptance stays per skill inside the leaf.
- X7 A's split by route inside one leaf also works for the three large units. I have no objection to it.

### D3 Prep leaf per unit. Keep, and add B's cross-owner leaf.
- X8 Strongest objection (A M1): two leaves per unit doubles the queue. Removed: grouping (X6) cuts units from 71 to about 35 before `_shared`, so the pair costs less than per-skill single leaves.
- X9 B's F1 (two bases per leaf) is a cost of B's own option. With a prep leaf the branch base is the post-fix base, so one base serves the lifecycle and the proof.
- X10 The lock "rewrite commits touch no test, fixture or code file" becomes a check on the whole leaf diff. Inside one leaf it needs a commit-range rule that an agent can get wrong.
- X11 I adopt B's point: a K4 row that spans several owners gets its own fix leaf that owns every occurrence.

### D4 Order. I change two things.
- X12 I drop "largest and most pinned last". A is right, it is not a dependency.
- X13 My wave 2 (three first-of-kind units) is not a prerequisite in the `shapes.md` sense, so it cannot be a `blocked-by` edge. It is a rollout rule and belongs to K11. I still recommend it: arch-create-ia has no worker, no shared file with several users, and is not a group.
- X14 Against B's two lanes: no evidence supports two. The dispatcher allows 12 (`akrogon config`, `max_active: 12`). The limit is audit capacity, and the pilot measures it.
- X15 Section 0 adds one real order rule that none of us wrote: each skill in the run set waits on the run harness and on its own scripted judge and frozen input.

### D5 Auditor measured on the old patch. Keep, with a correction to my own text.
- X16 Correction: only `slots/probe-repair.patch` is on disk. It holds the 4 losses left after repair, not 50. The 36 and 10 are already fixed in it. The test needs the pre-repair diff rebuilt from the prototype branch, or it has 4 cases, which is too few.
- X17 Strongest objection: the 50 were found by audits of the same kind, so a high score proves little. Removed in part: the score is used only as a stop signal when low, never as proof when high.

### D6 Handoff timing. Keep, narrowed.
- X18 Strongest objection (B): `shapes.md` refuses a handoff while any fork is open, and a side chart goes around that. Removed only by an operator decision, see Q3. The reason to allow it: lane fix, vacuous-test repairs, size fixture, components verifier and run harness depend only on K3 and K4, which are closed.
- X19 Narrowed: the IA checker cannot go early. See Y3.

### D7 Cost. I change my numbers.
- X20 With E1, text to rewrite drops by 35%. With section 0, live runs are added for the named set. My estimate becomes 30M to 55M tokens.
- X21 B's 6-15M is too low. The scan alone measured 120K to 140K tokens per mid-size skill (`leaf-A.md:50`, from the contradictions round). Thirty units of that size is about 4M before any rewrite, audit loop or register work.
- X22 Leaves: about 35 skill units, about 12 `_shared` units, 1 `_principles`, each as a pair, plus about 10 tooling leaves and cross-owner fix leaves. About 110.

## 2. Facts and agreed points

- Y1 My own `leaf-C.md` U2 said 221 `_shared` files. Tracked files are 161, as B says. My U1 said 84 real skills. It is 83.
- Y2 `LM:12` N3 says most `_shared` files are used by one skill. By file count among those named by path, yes (35 of 46). By size, no: A counts 855K of 1.04M in units with two or more users (`leaf-A.md:9`). Planning should use the size figure.
- Y3 `LM:23` G3 lists the IA checker as a pilot gate with no blocker. A and B both say it needs the C10 fix first (`leaf-A.md:21`, `leaf-B.md:38`, `forks/leaf-shape.md:7`). That gives one serial chain: render-ready fix and lane fix, harness, pilot prep (K4 fixes and register), IA checker, pilot rewrite. Five steps in a row. This chain sets the earliest date for everything else.
- Y4 B P2 says the render-ready fix waits on corrected IA rows (`leaf-B.md:39`). That would make a cycle with Y3, because the harness needs the render-ready export and the pilot prep needs the harness. Removed: the fix pins today's slug set. A later K4 commit that changes the table updates the pin in the same fix commit, under the red-green rule.
- Y5 `leaf-A.md:56` M2 says 3+3 runs exist only for the pilot. Section 0 corrects this.
- Y6 `leaf-A.md:39` says about 32 SKILL.md files name a lane verb. The lane fix triggers on the lane sentence, which five skills hold (`LM:15`). Only those five wait.
- Y7 B F3 and my M3 differ on where records live. The register is checker input, so it must be in the tree at the base commit. Acceptance evidence can go where B says, in the lifecycle's own review record. See Q4.

## 3. Missing operator decisions

- Q1 After D1, which number is reported: shrink of the whole corpus or of the eligible text? Recommended: both, with eligible as the headline, because 35% of the corpus cannot change.
- Q2 Is the first-of-kind wave (X13) wanted? It is a K11 rule. Recommended: yes, three units.
- Q3 May the tooling issue be handed off while K5, K7 and K11 are open? Recommended: yes, for the leaves named in X18.
- Q4 The register's path in the code tree, and whether a last leaf removes it when the chart ends.
- Q5 The run set needs a list per skill: judge command, frozen input, and which leaf owns the input. Without it the leaves for those skills cannot be written.

## 4. Result

Changes of position: D1 to content frozen, D2 cap on eligible text and families not a dependency, D4 without size order, D7 down to 30M-55M tokens and about 110 leaves. The point that sets the schedule is Y3: five steps must run in a row before the pilot rewrite starts, and the IA checker sits fourth because it waits on the pilot's own fix commits.
