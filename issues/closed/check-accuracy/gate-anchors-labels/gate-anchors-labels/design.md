# Design: gate-anchors-labels

## Binding decisions, verbatim

### System rules (check-accuracy)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/check-accuracy/slots/forks-merged.md) and [B's rebuttal](../../../../chart/check-accuracy/slots/forks-rebuttal-B.md). Recorded in the merge's System view and the cross-chart rules of `issues/chart/framework-update-clean/slots/sysmap-merged.md` (as corrected by its rebuttal R2 and R3).

1. The target stays: correct producer output passes and a planted defect fails. The fix is to the sensor, which reads the producer's contract instead of key names, regexes, attribute names or a wrong path base. The check is never retired or weakened (A,B).
2. Missing required evidence fails, and a valid empty scope passes (A,B).
3. Each repaired boundary has one real producer-to-reader good case. Synthetic variations beyond it are labelled synthetic (B).
4. One authority per shape: no new registry and no second copy (A,B).

### Anchor source (Q1: which source says an anchor exists, and how are structural labels told apart from copy?)
Verbatim from [anchor-source](../../../../chart/check-accuracy/forks/anchor-source.md) `## Taken`:

1. Anchors: option (b). A fragment resolves when its route's approved mockup markup carries the id, in addition to the writer heading slugs. Gate 12 reads an artifact that is already bound to it. If none is bound, the binding ships with the checker and is never guessed from the filesystem (B, A adopts).
2. Labels: the writer inventory reads the producer's field roles from the landing copy contract. A structural section label is structure, while the bound display heading, bridge and note bodies stay required. Not every H2 is ignored, and no harmless-string list is added (A,B).
3. That role-aware inventory is shared owner D2, which check-extracted-entries (#288) consumes (B).
4. Rejected: option (a) (B: it certifies ids nobody verifies), ignoring all H2s, and a list of label strings (A,B).

Dissent: none open.

### Other check-accuracy decisions
Excluded: owned by the sibling leaves coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, media-identity, fidelity-wrapper-root, extracted-entries, body-links.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: the recorded composition spine stage 2 composition (`.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json`), which must keep passing Gate 12.
- Landing case: the real writer copy `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/` (recorded `write-draft-landing-copy` run, `happy/meta.json:44`), with a mockup carrying the form ids and a composition, both labelled synthetic (A,B: [B leaf review](../../../../chart/check-accuracy/slots/leaf-review-B.md) F12).
- Proof runs the real Gate 12 checker, extending `composition-spine.test.ts` and the checker's action fixtures.
- No auth, secret, browser outside the named Playwright proof, or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (fragment map) and `scripts/lib/candidate-binding.js` (writer inventory, `refValueResolves`, `unbound-unit`), and the step that binds the approved mockup if Gate 12 has none.

Literal interfaces: the landing copy contract `write-draft-landing-copy/kit/landing-page-copy.template.md` (section labels and labelled fields), the mockup section `id` attributes, findings `unresolved-ref` and `unbound-unit`.

States and their consumers: the role-aware writer inventory. Consumers: Gate 12 here, and `check-extracted-entries.js`, which the extracted-entries leaf points at it.

Exclusions: missing route inputs (blueprint-walk), mockup dependency closure (mockup-dependency-kinds).

Dependencies: none. The extracted-entries leaf depends on this one.

Open for the plan:
- Which approved mockup artifact Gate 12 already has bound, read from `design-create-compositions` step inputs.
- Whether the image-ref check that passes no fragments (`candidate-binding.js` image ref branch) should use them. It is noted, not in scope.
