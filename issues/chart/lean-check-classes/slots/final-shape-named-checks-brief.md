# Final-shape check: named-checks round 3 (slots B, C and D)

You are a consultant seat for the chart-issues door (A). Your slot letter is in the prompt that pointed you here. One focused check, under 500 words.

## Operator reply, 2026-12-05, verbatim

"1a - make sure the model does screenshots and comparisons, like real e2e comparison, not just ballparking. Needs to be cheap on tokens and effective | 2a | 3a |"

Round as presented: slots/named-checks-merged.md `## After rebuttals`. 1a = the three similarity scores (overlap, DOM, slug) and their stops are deleted, since no review reads them; exact-copy stops (3a) and the model's rendered variety review stay. 2a = the satellite Lighthouse floor and its retries are deleted (classes 3a); the main build floor stays with lean-astro-lane. 3a = every exact leak and repeat check stays a stop; the per-word client-name split waits for N3.

## Today's model review

`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` (whole file) run as units by `.claude/skills/test-rendered-satellite-batch/SKILL.md`. It already views captured PNGs per site (360, 390, 1024, 1440; default, desktop-chrome, phone-menu-open; favicon) and judges every unordered site pair per page kind and state, with carried verdicts for unchanged pairs. Recordings: `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/` (distinct-15, nav-wrap, photo-carry, stub).

## Proposed final shape ([NEW] marks a correction the operator's words add)

- 1a: delete the three scores, their thresholds, their stop and the skill text's fix-rerun-HALT line; `network-comparison.json` pair values go if nothing else reads them. The rendered variety review is the similarity check. [NEW] It must compare real screenshots of both sites, pair by pair, and decide on what the renders show, never on recorded ids or numbers (already its rule). [NEW] Cheap on tokens: the door's reading is that the review keeps the carry for unchanged pairs and the leaf measures tokens per network before and after any change to how captures are shown (for example one side-by-side sheet per pair at reduced size instead of separate PNGs). [NEW] Effective: the leaf's proof is one small headless end-to-end run on a recorded network holding one planted near-copy pair (same layout, different words and photos) and one distinct pair: the review marks the near-copy `same_design: true` and the distinct pair false.
- 2a: as presented. lean-astro-lane is told the satellite floor is gone.
- 3a: as presented.

## Check

1. Conflicts with taken answers or locks (forks/classes.md, wrong-stops.md, named-checks.md Findings; lean-tests cut-rule Taken 2026-12-05, which keeps only important deterministic tests and proves outcomes by few fast headless end-to-end runs)?
2. Is the [NEW] proof buildable from existing recordings or captures (name the fixture), or does it need a new recording, and what does it cost (paid model run, tokens)? Does an existing recording already show a same-design pair caught?
3. Token cost today: estimate images and tokens per network for a 5-site and a 10-site network from the subroutine and a recording's log. Name the cheapest change that keeps real screenshot comparison (side-by-side sheet, fewer widths, fewer kinds, carry). Say which one you would lock now and which the leaf should measure.
4. Wrong facts in the shape.

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-check-classes/slots/final-shape-named-checks-<your slot letter>.md`, then run `hc send t4vv "done <your slot letter>: <return path>"`.
