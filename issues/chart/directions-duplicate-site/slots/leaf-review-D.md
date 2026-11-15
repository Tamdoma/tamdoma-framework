# Leaf review: directions-duplicate-site, slot D

Read at `7f6b9be9a4`: the five drafts, INTAKE.md, forks/duplicate-row.md, CHART.md Off route, shapes.md `## Leaf files` and `## Preflight and validation`, standing-design.md, `check-homepage-directions.ts` (whole file), `verification-gates.json`, `network-plan.md`, `design-prep.ts` (`planHandoff`, `emitPlanOnly`, the top-level validation and `directionBySiteId`), `test/homepage-directions.test.ts` (helpers and case names), `test/design-prep.test.ts` (`design-prep directions revalidation`, `design-prep repair bound`), `homepage-chain-spine.test.ts` (the directions fixture case).

Not read: the rest of `design-prep.ts` and `design-prep.test.ts`, `check-design-instructions.ts`, `design-instructions.test.ts`, the other slots' returns.

Four disagreements. Criteria 1, 2 and 4 can pass inside the owned surfaces, and nothing the leaf needs is owned elsewhere.

## D1. The design says every criterion's test fails on the base. Three parts cannot.

Evidence:
- Criterion 3 passes on the base. I ran `bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts <chain>/design-plan/homepage-directions.json <chain>/seed/control/satellite-network-config.json <chain>/seed/sites` (`<chain>` = `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain`): exit 0, no output. readiness.yaml proof 1 also records the plan valid in file order and reversed on the base.
- Criterion 2, second sentence ("after the repeat is cut to one row, the next prep run goes on") passes on the base, because a one-row-per-site file is already valid.
- Criterion 4's "other problems are still listed" half passes on the base. Only the repeat line is new.

design.md, Standing design paragraph, says "this is a bug fix, so each criterion's test fails on the base and passes after". An implementer cannot meet that for these parts and has to guess what is wanted.

Proposed change, design.md Standing design paragraph. Replace "this is a bug fix, so each criterion's test fails on the base and passes after;" with:

"this is a bug fix: the tests for criteria 1, 2 (first sentence) and 4 (the repeat line) fail on the base and pass after. Criterion 3, the second sentence of criterion 2 and the other-problems half of criterion 4 hold on the base and must still hold after; they guard the accepted variation and are not red-first;"

## D2. Criterion 3's chain-plan clause is already proven by an existing test outside the owned surfaces, and its readiness proof rests on a limit.

Evidence:
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`, case "the widened directions fixture is committed, labelled hand-written, and passes the real check", runs the real CLI over the committed chain plan with the seed config and `seed/sites`, and expects exit 0. It goes red if the leaf refuses the chain plan.
- The owned test surface is `.claude/skills/design-satellite-homepage/test/` only. A new case there for the chain plan is a duplicate of the spine case (standing-design: no vanity tests, a test exists only as the proof of a criterion).
- readiness.yaml proof 1 `limits`: "does not run the CLI or prep, and derives sitemap kinds from the plan instead of the fixture's sitemaps". The key part "the committed chain plan is valid against its own config and sitemaps" therefore rests on a limit. shapes.md `## Preflight and validation` refuses that. The command in D1 closes it: exit 0.

Proposed changes:
1. readiness.yaml: add a proof. operation: "the directions check command over the committed chain plan with the chain seed config and seed sites (criterion 3 key part)". command: the command in D1 with the full paths. identity: local, no credential. target: framework checkout at `7f6b9be9a4`. version: bun 1.4.4. date: 2026-11-13. result: "exit 0, no output". cleanup: none. limits: "does not run prep". record: forks/duplicate-row.md (add the observation there as F9 so the record exists).
2. design.md Standing design paragraph, add: "Criterion 3's chain-plan clause is proven by the existing spine case in `homepage-chain-spine.test.ts` that runs the real check over the committed plan. The leaf adds no second chain-plan case. Its own case covers a reordered file only."

## D3. Criterion 2 says "the same refusal line", but the CLI line and the handoff entry differ by a prefix.

Evidence: `check-homepage-directions.ts` `main` prints `directionsPath + ': ' + violation`. `design-prep.ts` `emitPlanOnly` writes the bare violation strings. The existing prep cases strip the prefix before comparing (`line.slice(directionsPath.length + 2)` in "the gate CLI and design-prep report the same violations for the same file").

Proposed change, brief.md criterion 2. Replace "the same refusal line appears in that handoff's `directions_violations`" with "the same violation text the check command prints after the file path appears in that handoff's `directions_violations`".

## D4. Criterion 5 is a done-criterion with no allowed proof form.

Evidence:
- design.md: "Criterion 5 is a text statement and gets no test ... it is checked by reading the diff."
- standing-design.md: "Each done-criterion is proven by the cheapest sufficient test that catches its failure." shapes.md allows a `checks` command or the own-test, end-to-end, real-outside-call and live-run forms. Reading the diff is none of these.
- I agree a test on description words would be a vanity test. No code reads the description: the only reader of `verification-gates.json` in the owned tests ("the gate file binds this check to the network-plan route") checks `routes` and `blocking`, and I found no reader of gate `description` in `.claude/hooks` or `.claude/workflow` outside tests.

So the content is right and the form is wrong: it is required work, not a provable criterion.

Proposed change:
1. brief.md: delete criterion 5.
2. brief.md What, second paragraph. Replace it with: "The gate's `description` in `.claude/skills/design-satellite-homepage/verification-gates.json` states the outcome this refusal prevents (a site's plan picked by row order, a mixed returned row, an unused row bending the spread counts) and the variation it accepts (any row order with one complete row per site)."
3. design.md Standing design paragraph. Replace the last sentence with: "The gate description statement (L5) is required work under What, not a done-criterion, because a test asserting description words would be a vanity test. Review reads it in the diff."

L5 keeps its home in design.md and in What.

## A's two picks

- L5 place (gate `description`): agree. Evidence under D4: nothing parses the description, and it already states what the gate refuses.
- Repeat line for configured sites only: agree. Evidence: in `validateHomepageDirections` the unknown-site loop walks the `directionIds` Set, so a repeated unknown id still gets one "direction for unknown site" line, and the per-site loop skips unconfigured ids (`if (!configIds.has(entry.site_id)) continue`). L1's mechanism (fill `directionIds` while walking the entries, push when the id is already in the Set and in `configIds`) gives this with no second Set.

## Checked, no disagreement

- No criterion names a test file, assertion, test count or a `merge_checks` command.
- Every binding decision (Taken, 1a, foreclosed 1b and 1c, pitfalls, L1 to L6, signposts, locks) has a home in design.md.
- Criterion 2's two prep runs fit the existing helpers: "directions without the fields send prep into plan repair, and a repaired file lets prep continue" already does a plan-only run followed by a continuing run.
- state.yaml and readiness.yaml match the shapes.
