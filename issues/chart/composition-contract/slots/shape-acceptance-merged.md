# shape-acceptance: merged A + B

Sources: slots/shape-acceptance-A.md, slots/shape-acceptance-B.md. HEAD 09f8b8047, 2026-10-06. No real disagreement. Both recommend 1a 2a 3a.

## Q1 · One check at design and at build (A,B)
- 1a recommended: one shared structure parser plus role compatibility/projection functions in `_shared`, used by the composition validator (new read-only projection check on every custom page and template instance) and by extraction (template script and custom lane, content-extraction.md:201,216). Settles fog A D6.
- Parser returns source/unit structure, not one winning kind for a whole section (regex precedence at extract-template-family.ts:213-221 is replaced). B proposes markdown-it, already a declared dependency (package.json:200, verified by A) but not installed in this checkout, so unprobed. Code blocks never count as headings or lists. Same marker and metadata boundary rules both sides (:132-172).
- A design pass never replaces the build check on changed inputs. Props-only entries skip writer detection. Canonical sections keep dataset checks. Mechanical check = supported structure and nonempty required values. Agent judges meaning and layout. (B)
- 1b: build only with one shared core. Mismatch still found after design approval.

## Q2 · Accept the five structures through named projections (A,B)
- 2a recommended, writer guidance and shared contract updated together:
  - body-prose: any markdown narrative, order and markdown kept in prose blocks. Detected honestly, prose projection chosen.
  - client-gallery: heading + intro as framing, real assigned images from media binding. No fake H3 cards.
  - cta: H2 -> headline, paragraph -> body. Label and href from the intended action link or composition props by existing override precedence. The first prose link is not automatically the CTA (B). Who must supply them is role-fields.
  - list-items: bullets or H3 rows (H3 -> items[].title, body -> description, links kept). Section H2 kept as framing.
  - hero: H1 -> heading wherever it sits, removed from prose, first prose paragraph after it -> subheadline. No tagline substitute.
- Repairs inside the leaf (A,B): section H2 kept when H3 follows directly (#165, :196-209), anchor comments never content, hero found by declared role not key spelling (finalize coverage.md:76-78). The old passing fixture places H1 before the hero marker so it proves nothing about in-section H1 (B).
- 2b: strict canonical spellings plus only the H1/H2 repairs. Legit prose tables, framing galleries and H3 rows stay rejected.

## Q3 · Multi-source groups (A,B, B detail adopted)
- 3a recommended: role-specific combiners. Narrative roles keep ordered source headings and blocks. List-items, FAQ, stats, child-listing append items in source order. Process-steps keep group boundaries. Gallery combines framing with assigned media. Hero and CTA singular values come from approved props or a named projection, else a conflict. Mixed groups (contact copy + opening-hours rows) need a named projection into the component's real props.
- N:1 slices resolve before combining. Source/unit provenance kept for coverage. Combined result validated against component Props after overrides. Atom-mode sections distribute groups to declared atoms and verify consumption.
- 3b: every multi-source consumer names its own projection. More declarations that drift.

## Done-criteria (pending, A,B)
Five #154 cases reach expected props, H2 with immediate H3 kept, anchor comment not content, in-section H1 not subheadline, design and build give the same verdict on the same fixtures, writer change after design rechecked, mixed prose+table not misclassified, props-only band not parsed, reversed source order reverses groups, two CTA actions conflict, shared sliced source emits only its units, atom section cannot drop a source group, missing required CTA/subheadline/image still surfaces.

## Rebuttal applied (slots/shape-acceptance-rebuttal-B.md)
- F1: hero and CTA singular values keep an unambiguous writer value. Approved props or a named projection are required only when several sources compete.
- F2: process-steps combine by the carried component's real sequence contract. If it cannot show the groups faithfully, a named projection or a reported incompatibility. Fixture: two-source process checks emitted sequence and rendered grouping.
- F3: A withdraws "H2 always projects to heading". Each source heading goes to the component's supported framing or group projection once, and is verified in the rendered page where the design shows it (section-content.ts:38-51 reads content without block headings). Criterion restored: two source H2s survive without duplicate framing.
