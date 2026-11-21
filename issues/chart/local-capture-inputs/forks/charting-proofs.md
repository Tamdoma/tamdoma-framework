# Charting proofs: local-capture-inputs

## Question

What do the local case's prep scripted steps do on capture-inputs-stamped's head?

## Findings

- P1, 2026-11-20, door seat A, framework f729db0d8a (capture-inputs-stamped worktree, read-only), bun 1.4.5: `map-unit-types.ts website/inputs/rewrite/page-plan.yaml LOCAL` exit 0, pages homepage, sports-injury, pelvic-floor, post-surgical-rehab, summit, contact. `carry-wireframe-briefs.ts --wireframes local/inputs/wireframes ...` exit 1, thrown in `readWireframes` (`_shared/libraries/wireframe/wireframe.ts:317`). The same carry with `--wireframes website/inputs/rewrite/wireframes` exit 0. Scratch specs discarded.

## Taken

Recorded observation; it sets the leaf's scope (forks/settled.md).

- P2, 2026-11-20, slot B, same head and bun: a prototype local set (rewrite set plus `local-context` after `what-to-expect` in the service stem, service brief, three page briefs and section-source map, `client_fact` `facts/local.md`) passes `read-wireframes.ts` for six routes, `carry-wireframe-briefs.ts` in create and rewrite mode and `carry-page-reviews.ts`. A page brief missing the section still passes both scripts. Record: slots/leaf-review-B.md D5.
