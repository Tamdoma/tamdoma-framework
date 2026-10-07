# shape-acceptance: A view (written before reading B)

HEAD 09f8b8047, inspected 2026-10-06.

## Surface
- One shape_kind per role (section-shape-contract.ts:3-130). Writer picks one pattern per section from its wireframe role (write-content/kit/contracts.md:331-342, kit/templates.md:291-296). Composer declares `shape` later (composition-validator.md:116-124, vocabulary only, no content check).
- Detection lives only in the build: splitUnits/detectShapeKind (extract-template-family.ts:175-222), first-match order table > blockquote > qa > ordered > unordered > linked H3 > paragraphs. One stray list anywhere flips body-prose to bullets. HALT at :438-447.
- Projections (:305-370): hero subheadline = first lead paragraph (H1 inside the section leaks), list-items reads bullets only, cta reads only an inline link, section H2 survives only when lead text exists (#165).

## D1 · Where a mismatch is caught
- 1a (recommended): one shared detector and accept table in `_shared` (moved out of the extractor). The composition validator runs it on the writer section when `shape` is declared (new gate, HALT at design time). The extractor runs the same code. Pitfall avoided: two detectors drift, and the first sign is no longer a build HALT. Settles fog A D6.
- 1b: build only (today, with wider acceptance). Mismatch still surfaces late, after compositions are approved.
- 1c: design-time only, extractor trusts the gate. Build still has to project, so it needs the detector anyway.

## D2 · Which writer structures each role accepts
- 2a (recommended): each role in the shape contract lists accepted kinds, each with a named projection. From #154: body-prose accepts any markdown, lists and tables stay inside block content. client-gallery accepts framing-only copy (heading + intro), photos come from media assignment. cta accepts heading + paragraph, with link fields from an inline link or props (who must supply them is role-fields). list-items accepts bullets or H3 rows (H3 -> items[].title, body -> items[].description), items never silently empty. Writer canonical pattern stays the first entry.
  - Point fixes inside the leaf (no fork): section H2 always projects to heading (#165), anchor comments are never content, hero H1 is the heading wherever it sits and never the subheadline.
- 2b: strict patterns, composer must pick a different role. Breaks approved component consumes_shape (list-items for feature rows) and forces redesign, against the lock.
- 2c: accept any structure, project best effort. Silent empty items or wrong fields.

## D3 · Multi-source groups (authority 1a)
- 3a (recommended): each source is detected and checked on its own against the role's accept table. List fields (items, blocks, steps, faq) concatenate in source order, each source's H2 kept as a block heading. Scalar fields (heading, subheadline, body, headline) come from approved composition props or a named projection, else HALT naming the conflicting sources.
- 3b: first source owns scalars. Order silently decides content.

## Effects
- role-fields: D2 cta and hero depend on who supplies eyebrow/ctaText/ctaHref.
- Writer contract and templates.md list accepted alternatives so the writer and the gate share one table.

## Done-criteria (pending)
Fixture with body-prose + list + table, framing-only gallery, H2+paragraph CTA, H3-row feature list, H1 inside hero, H2 directly followed by H3, anchor comment after H2, two-source list-items group, two-source scalar conflict HALT. Same detector produces the same verdict at design gate and extractor. Old suites pass.
