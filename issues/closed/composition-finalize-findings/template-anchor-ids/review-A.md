# Review A: template-anchor-ids

Base: `78ee9bb65c` — reviewed head: `a9683846ca` (branch `template-anchor-ids`).
Diff: 2 product files (checker + new lib), 1 moved verifier, 3 docs, test machinery + 8 fixture cases.

## Evidence read

`plan.md`, `design.md`, `brief.md`, `implementation/report.md`, full `git diff 78ee9bb...HEAD`, `check-candidate-bindings.js` `refValueResolves`/fragments flow, `action-check` and `composition-rules` green logs (`check action-check: 0`, `check composition-rules: 0`), `akrogon verify` receipt green on head.

Docs check: `composition-validator.md`, `SKILL.md`, `contracts.md` edits exist and match the implemented mount-set semantics (except the claim F1 names below). No AREA.md touched; no documented behavior claim outside the diff found stale.

## Findings

### Fix

- **F1 — routeless writer-page members lose their writer heading anchors (regression on DC4).**
  `main` fragments loop keys heading slugs only under `normalizeRouteValue(writerPage.route)` and skips pages with no route; the new pre-pass joins mounted ids into `fragments[memberRoute]` where `memberRoute` falls back to `'/' + slug`, but never adds the writer page's own heading slugs there — while its own comment claims "writer pages lacking a route still contribute their heading slugs under the slug fallback". Realistic source: a template member's writer file without `route` frontmatter (a shape the checker explicitly tolerates, `route: null` is handled everywhere) whose composition binds a `#<heading-slug>` literal or a same-page heading link. Consequence today: before this leaf that member's `#frag` refs passed unproven; now `pageArg.route` falls back to `/slug` and the ref resolves against an anchor list that contains only mounted component ids, so a real writer heading slug fails `unresolved-ref` at Gates 12/13 — a false block on a legitimate composition, violating brief criterion 4 ("writer heading slugs resolve as before"). Same line area: `memberRoute`'s fallback is `'/' + slug` without `normalizeRouteValue`, while `checkBinding` normalizes `page.route` — a non-lowercase or spaced slug would key the map under a different string than `ownRoute` lookups use. Fix shape: normalize the fallback and key the routeless writer page's heading slugs under it (e.g. in the fragments loop, key by `normalizeRouteValue(writerPage.route) || '/' + writerPage.slug`), or remove the false claim. Repair site: `check-candidate-bindings.js` fragments loop + pre-pass comment.
- **F2 — the `--component-library` gate-parity assertion can pass with the flag missing from both gate commands (DC4 untested outcome).**
  `verify-composition-rules-fixtures.js` counts `validatorMarkdown.split('--component-library').length - 1 >= 2`. The current text contains two prose mentions outside the command blocks (Gate 12 paragraph, Gate 13 bullet), so deleting the flag from *both* fenced commands still yields count 2 — the assertion proves nothing about "the finalize instructions pass the library to both gates" (brief DC4). A Gate 13 command regression would merge green. Fix shape: assert `--component-library` inside each gate's command block (or match the two fenced command strings), keeping the same runner. Repair site: `verify-composition-rules-fixtures.js` docs case.

## Nit

- **N1 — nested `comp-*` block ids join the parent's anchor list.** A `comp-*` element inside another block's range contributes its id to the parent's list; real libraries mount nested blocks through their section anyway, so the effect matches reality today. Promoted only if a future library nests an id-bearing `comp-*` block the parent does not render.
- **N2 — `wrapperHref` prop name used for the cross-route ref in `template-anchor-pass`.** Naming mildly confuses reader intent (it is not a wrapper-id ref); cosmetic only.

## Verdict

`fix` — F1 and F2 each carry a realistic source, today's consequence, and the criterion they hit.
