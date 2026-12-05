# Signposts that show where each answer leads

**T1 · Make the diagram the comparison, not a second explanation.** In Akrogon’s `skills/chart-issues/assets/questions.md`, replace only the first sentence of “The signposts round is the one light exception”. Keep the question count, reply key, challenge, copy and unanswered-answer rules. Proposed text:

> Each signpost asks one question, recommends one of two or three routes, and shows one short text tree with a branch per option. Use the branches instead of repeating option bullets. For each route show the future default it creates, which concrete chart decisions follow, and the material pitfalls it avoids and how. Show what it exposes instead. Make the weight tangible: who would have to change what to undo it, or which effect cannot be undone. Share common consequences once. Say when a consequence depends on an unverified assumption. Draw every signpost, including policy choices; use plain words and lines that fit a 60-column terminal. Keep the reply key and challenge check; no research line.

**T2 · Follow-through.** In `assets/autopilot.md`, extend the existing requirement that a recommendation names its signpost:

> In a later pick, name the answered route and the consequence that applies. If the signposts were silent, say so. Use the existing pass-end line to flag a departure or an assumption that failed; otherwise don’t recap the choices.

T1 + T2 are the entire proposed instruction change (under 160 words). No edit to `SKILL.md`: Open already points to questions.md. No edit to `shapes.md`: put the presented tree in the existing signposts `## Question`, the operator's actual answer in `## Taken`; copies remain verbatim. Keep their direct request in the seed’s Operator decision section and this design in **proposed background**.

**T3 · What the branches mean.** “Leads to” is the default the operator will see again, not a prediction about a date. “Steers” names chart and decision, not just a chart count. “Avoids” names a credible failure **and why the route prevents it**. “Costs/undo” names the downside and what restoring the old position would take. These are content cues, not required labels. No importance score: “the publisher can restore the file, but each affected customer still has to update” tells the operator more than “high impact”.

**T4 · Terminal example, unused parts.** Illustrative options, not an operator decision. A short common premise avoids repeating uncertainty. No diagram exception for nonvisual questions; a needs-sheet approval is not a signpost.

```text
S2  No recorded runs. Retire this part by default?
    Missing runs do not prove nobody calls it.
|
+- 2a  Retire proven orphans (recommended).
|  Removals: archive after checking outside callers.
|  Tests: drop checks only for the retired part.
|  Avoids carrying a runner nobody can reach.
|  If we missed a caller, restoring the tag does
|  not repair its install; it needs an update.
|
+- 2b  Keep until an owner marks it for removal.
   Removals: wait. Tests: keep critical coverage.
   Avoids stranding a caller absent from our logs.
   We maintain the part until the owner decides;
   that owner can approve retirement later.
```

**T5 · Proof.** Read one recorded mini-session end to end: the door presents a real tradeoff as a tree, the operator selects a branch, and A applies it to one later fork. Give the reviewer the intake first: can they explain the failure each route avoids, who pays if it is wrong, and whether A’s pick follows the answer? A decorative tree with the same outcome on both branches fails. A clear equivalent with different wording passes. Use an existing transcript/acceptance record when available; no scorer, diagram parser, new fixture engine or mandatory paid replay. On the existing pass-end line report a divergence only when there was one.

**R1 · Length.** Cover every *material* pitfall identified from the intake and consultant exchange, not every imaginable risk. If both routes share one, print it once. Move details that don’t change the choice into the later fork.

**R2 · False certainty.** Use observed counts only with their scope; conditional consequences stay conditional. “No known external caller” is not “safe to delete”.

**R3 · Padding.** If the branches lead to the same decisions and expose the operator to the same consequences, drop the question. Don’t invent differences to fill a diagram.

**Source:** [Architecture plugin ADR-0008 review, merged Nov 13, 2026](https://github.com/Integral-Productivity/software-architecture-claude-plugin/pull/80). Their audit found: “The options table had `n/a` cells and no reversibility row. The revisit triggers could not be measured.” The revised comparison makes one route’s cost concrete: “call sites to repoint.” Use that specificity without importing a rating scale.
