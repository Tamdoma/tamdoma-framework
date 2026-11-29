# Review A: meta-row-change

Base `a1eaa34974485ccc318d50ae90fbe0995f6be84a`, reviewed head `bb8be02b3f234f9946416b856cdc4ffe4c610590`. Initial review, blind.

## Evidence reviewed

- Diff `a1eaa34974...bb8be02b3f` (9 files, +873/−1): script, additive export, wrapper, SKILL.md registration, regenerated coverage, plan-time tests and fixture.
- `implementation/report.md`: verify receipt `verify leaf bb8be02b3f…: green` (setup 0, cheap 0) on the reviewed head; criterion proofs green on the same head (`final-c1-schema`, `final-c1-resolver`, `final-c2-meta-row-edits` 8/8, `final-c4-skills-scan`, `final-c4-verify-libraries`). No change since; no rerun needed.
- Wrapper read for criteria 3 and 5: the prohibition sentence ("the worker is prohibited from using `Edit` or `Write` on the mapping file", script the ONLY writer) and the plan-check rule (exact `check-seo-plan.ts` invocation with all four flags, exit-1 repair-and-rerun, exit-2 halt, absent-inputs log line) are both present as planned.
- Docs surface: no documented behavior changed beyond SKILL.md (updated in the diff: route, catalog row, context-loading entry) and the regenerated coverage file. `kit/quickref.md` describes context loading generically and names no routes (line 44 checked); `docs/reference-index.md` names no routes of this skill.

## Probes run (live, throwaway copies of the ecommerce fixture)

Two probes against the real script on copies of `.claude/hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/output/meta-mapping.md`, both exited 0.

## Findings

### Fixes

**F1 — Summary H1 cell goes silently stale for any mapping whose H1 lawfully escapes a pipe.**

Realistic source: a pipe inside H1 wording is ordinary user content (the pipe is the most common brand separator in titles and H1s). A writer that produces or a human that hand-edits the mapping escapes it as `\|` per the GFM table convention — which the input contract parser itself honors: `splitMarkdownRow` in `_shared/libraries/meta-slice/meta-mapping.js` unescapes `\|`, so such a mapping parses cleanly, the route resolves, and validation passes. Trace: parsed `h1` is the unescaped text (`Loose-Leaf Sencha | Green Tea`); the summary cell comparison in `applyEdit` (`cell === currentH1.get(routeKey)`) compares the raw cell bytes (`Loose-Leaf Sencha \| Green Tea`) against it; they never match.

Consequence today: on such input the Quick Reference row and the Page-by-Page block update and exit is 0, but the `## Summary` H1 cell keeps the old text with no error and no signal. Probe: planted `\|` into the sencha H1 in all three positions of the ecommerce fixture copy, applied `{route: /shop/sencha, field: h1}` — QR line 39 correctly shows `Fresh Sencha Green Tea` while summary line 66 still reads `Loose-Leaf Sencha \| Green Tea`. This is the exact row/block/summary drift the design's binding pitfalls say the one-script design exists to prevent ("drift between row, block and summary (one script writes all three)"), and it is silent — worse than a failure, because nothing tells the worker the summary is now wrong.

Criterion hit: done-criterion 2's summary rule "the old H1 text becomes the new H1" under its content reading — the old H1 text is present in the cell (escaped) yet not replaced. The strict byte reading ("any other cell stays") is what the script implements, but that reading makes the drift invariant impossible to keep for lawful inputs, so the behavior is wrong behavior, not a spec ambiguity. New values cannot escape this through the write side (pipe values are rejected), so the defect is purely in the match.

### Nits

**N1 — Row rebuild normalizes whitespace of untouched cells inside edited rows.** `rebuildRow` joins cells with single-space padding. A hand-touched mapping with irregular padding in a non-edited cell of an edited row sees those bytes rewritten: probe gave the sencha QR row's description cell 3-space padding; after an h1 edit the padding collapsed to 1 space. Rendered output is byte-irrelevant (markdown tables ignore padding) and the test oracle shares the same normalization, so no test can catch it. Deferred because irregular padding appears only in hand-edited files, content is unchanged, and no consumer reads raw padding today. Promotion evidence: a real workflow where diff noise on untouched cells becomes material, or criterion 2's byte-exactness being applied at strict byte level to hand-maintained mappings.

**N2 — A `## Summary` table present but missing the edited route fails the whole edit.** `validate` throws `no Summary row` even though Quick Reference and block edits could apply and the spec's summary rule is conditional on the row existing. Failure is loud and atomic (nothing written), and a mapping whose summary dropped one route is itself drift the planning pipeline never produces. Deferred as the conservative direction; promotion evidence: a real mapping class where summary rows are legitimately partial.

## Test judgment

Planned tests are smallest-boundary (real script process over copies of the recorded mappings), no mocks of the unit under test; the byte oracle is independent string surgery in the test file, not the implementation. The deliberate-break evidence from planning covers the negative conditions including the vacuous-pass risk on pipe/newline rejection. F1's escape input shape has no test today; that belongs to the repair. Criteria 3 and 5 are read-by-review proofs as planned and pass on the read. No planned test was skipped, filtered or reconfigured.

## Verdict

`fix` — one Fix (F1), two Nits.
