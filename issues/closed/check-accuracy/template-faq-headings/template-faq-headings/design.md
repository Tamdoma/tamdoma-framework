# Design: template-faq-headings

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Template FAQ headings and lead-ins (#252, settled at the 2026-10-15 map, A,B,C)
Verbatim from INTAKE `## Agent findings`: "`extract-template-family.ts:389-391` builds faq without a heading, and `:301-306` strips `**` before splitting on `:` or em dash. Set the heading and split a leading bold title first."

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the deterministic extraction script run on the composition spine's recorded writer copy and stage 2 composition (`.claude/hooks/tests/fixtures/composition-spine/recordings/`), its output fed to the existing consumer check. The stage 6 recording is a `dev-extract-batch` model run (`stage-6/meta.json:3`), not this script, so it stays only a downstream compatibility case and is never hand-edited (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F2).
- Synthetic, labelled: an FAQ section and `**Lead-in.** body` list items, as variations of recorded writer copy. No recording holds them.
- Proof runs the real extraction script on those inputs, extending its existing tests.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (`applyRoleProjection` faq case, `splitTitleDescription`) and its tests.

Literal interfaces: the faq role's `heading` field in `section-shape-contract.ts`.

States and their consumers: the faq entry's `heading` and list items' `title` and `description`. Consumers: the built components and render coverage.

Exclusions: render coverage (coverage-roles).

Dependencies: none.

Open for the plan: whether the title keeps the lead-in's trailing period, decided from what the components render.
