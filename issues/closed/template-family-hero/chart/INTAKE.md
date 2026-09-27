# Intake: template-family-hero

## Scope
Hero subheadline projection and its fixture runner (#54). Direct item.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#54
- Operator 2026-09-23: "Look at all the issues that came in. Lets consolidate and chart them out. Use slot B, its in the next pane."
- Operator 2026-09-25: Q3 A (six-chart split). Q6 "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

## Source: Tamdoma/tamdoma-framework#54

# extract-template-family.ts never sets subheadline, halting every hero

Source: Tamdoma/tamdoma-framework#54
URL: https://github.com/Tamdoma/tamdoma-framework/issues/54

Unverified intake.

## Observation

`extract-template-family.ts` halts on the first page of every template family it processes:

```
HALT: SECTION_FIELD_EMPTY: <slug>/hero:hero:subheadline
```

`section-shape-contract.ts` declares the `hero` role with `required_fields: ['heading', 'eyebrow', 'subheadline']`, and its `extractor_projection` reads: "Project hero H1 into heading; project the first post-H1 paragraph into subheadline; project remaining paragraphs into body and blocks."

In `applyRoleProjection`, the `case 'hero'` branch sets `entry.heading` and `entry.body` but never sets `entry.subheadline`. The required-field loop immediately after it then halts. `subheadline` can otherwise only arrive from a composition prop, and a shared template renders many pages, so there is no per-page value a composition can supply.

The framework's own fixture runner fails the same way on unmodified code:

```
$ bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts
[PASS] fail-field-empty
[FAIL] fail-shape-mismatch/services expected output to include SECTION_SHAPE_MISMATCH
HALT: SECTION_FIELD_EMPTY: plumbing/hero:hero:eyebrow
```

`verify-extract-template-family-fixtures.ts` does not appear in `framework:verify:core` in `package.json`.

## Location

`.claude/skills/dev-build-astro/scripts/extract-template-family.ts`, function `applyRoleProjection`, `case 'hero'`.

Related: `.claude/skills/_shared/schemas/section-shape-contract.ts` (hero role), `.claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts`, `package.json` script `framework:verify:core`.

Observed in a consumer repo running the `local-business-website` blueprint at phase `development-data-extraction`, against upstream `661df5789` (release snapshot `ea4d094a1`), with `.claude/` otherwise byte-identical to upstream.

## Reproduction

Reported steps: run the family extractor for any template family whose composition declares a `hero` section, for example

```
bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts \
  --family service-location \
  --composition <template-composition-v1 json with a hero section> \
  --writer <writer pages dir> \
  --out <artifact root> \
  --meta-lookup <meta-lookup.json>
```

Frequency: every run, on the first discovered page. Also reproduces with no project inputs by running `verify-extract-template-family-fixtures.ts`.

## Expected behavior

The hero projection populates `subheadline` from the first post-H1 paragraph and `body` from the remaining paragraphs, as `extractor_projection` documents, so the required-field check passes without a composition prop.

## Urgency

Blocking: no template family can be extracted, which stops the development block for any blueprint that uses one. 

Known workaround applied locally in the consumer, which the next framework update will overwrite:

```diff
-    case 'hero':
+    case 'hero': {
       entry.heading = heroHeading;
-      entry.body = lead?.body ?? '';
+      const heroParagraphs = (lead?.body ?? '')
+        .split(/\n{2,}/)
+        .map((paragraph) => paragraph.trim())
+        .filter((paragraph) => paragraph.length > 0);
+      entry.subheadline = heroParagraphs[0] ?? '';
+      entry.body = heroParagraphs.slice(1).join('\n\n');
       break;
+    }
```

The separate `fail-shape-mismatch/services` fixture failure above is also present and not addressed by that change.

## Agent findings
Territory map and peer exchange: issues/chart/satellite-network-simplify/slots/map-merged.md, map-rebuttal-B.md.
- extract-template-family.ts applyRoleProjection case 'hero' sets heading and body and never subheadline. section-shape-contract.ts requires heading, eyebrow and subheadline for hero (#54 seed).
- The fixture runner fails on unmodified code and is absent from framework:verify:core.
- Pitfall (B): a negative fixture must satisfy earlier fields to reach its intended failure. fail-shape-mismatch/services halts on eyebrow first.
