# Design: media-identity

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Media identity (Q1: where do the assignment's and the bundle's path forms meet?)
Verbatim from [media-identity](../../../../chart/check-accuracy/forks/media-identity.md) `## Taken`:

1. Option (b): the publisher normalizes the assignment identity and the bundle's delivered path into one contained identity, applied to closure, lookup, dedupe and rewrite, and keeps the source identity for the published map and data rewrite (B, A adopts: the composition's identity contract stays as it is and no bundle-root knowledge moves upstream).
2. The byte and assigned-hash checks stay (`site-media-publisher.ts:367`, `:394`). There is no basename or hash-only join (B).
3. A nonempty reviewed CUSTOM fill whose bytes are missing is a named failure with page, section, slot and source path. Template placeholders and unfilled slots keep their existing paths (`:175`, `:182`, `:186`, `:294`, `:341`) (A, scoped by B R2).
4. Rejected: option (a), a basename join and a hash-only join.

Dissent: none open.

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the real `image-slot-assignment.ts` producer run over a staged reviewed bundle and composition in the test's temporary directory, its unedited output fed to the publisher. Both stages are deterministic scripts, so no model run is involved.
- Synthetic, labelled: wrong derivative hash, identity outside the bundle, two paths sharing a basename, missing reviewed bytes.
- Proof extends `.claude/hooks/tests/site-media-publisher.test.ts` and `image-slot-assignment.test.ts`.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` (identity normalization at closure, lookup, dedupe and rewrite) and `.claude/skills/_shared/scripts/image-slot-assignment.ts` (the reviewed missing-bytes failure), and their tests.

Literal interfaces: assignment `source_identity`, `derivative_hash`, `pool_revision: 'reviewed'`, bundle `delivered_path`, error `SITE_MEDIA_DERIVATIVE_MISSING`.

States and their consumers: the normalized identity. Consumers: publisher closure, planned identity, lookup and the data rewrite. The failure at assignment is read by the assignment caller's halt handling.

Exclusions: the composition `media_path` contract, mockup-delivery's bundle contract.

Dependencies: none.

Open for the plan: none.
