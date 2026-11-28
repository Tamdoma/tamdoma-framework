# Merged map: satellite-fit-checks

Sources: map-A.md, map-B.md, map-C.md (blind, 2026-11-24). Tags name the slots that wrote the line. A checked the disputed facts on main `5351fc6f3f` after the merge inputs arrived (marked "A checked").

## Facts

- M1 The four reports have four different producers and no shared mechanism (A,B,C). No report's fix consumes another's output (A,B,C).
- M2 Renderer freeze: `site-package-render.ts` imports `CONTACT_FIELD_PROFILES`, and `styles.ts` ships inside `renderers/<v>/render.js`; `render-sites.ts` `RENDERER_VERSION = "1.18.1"` (A checked). A catalog change (#866) and a hover rule change (#867) each need a new frozen renderer version; `freeze-renderer.ts` refuses to overwrite one (B,C). B reads this as a real dependency (#867 after #866). C reads it as artifact serialization, and #866 avoids it if the catalog does not change.
- M3 Contact draws: profiles are unique per network; `CONTACT_PAIRS_EXHAUSTED` halts when sites exceed `CONTACT_FIELD_PROFILES.length` in `site-draws.ts` and `network-plan.ts`; `package.size` is `[5, 10, 15]` (B,C; A checked). Removing the 5 no-message profiles makes every 15-site network halt (A,B,C). Operator 2026-10-03 (`verify-gate/forks/satellite-size.md`): sizes 5/10/15 and allocation without reuse stay, "1c reuse pairs" foreclosed (B). #469 (`satellite-sameness`) asked for distinct field sets per site (B,C).
- M4 Old profile ids must stay resolvable: recorded pairs replay (`recordedContactPair ?? drawContactPair`) and `checkContactForm` / `design-prep.ts` resolve by id from the live catalog; 2a forbids migration code (B).
- M5 The writer never sees the fields (`page-brief.ts` passes `contact_pair` only; `page-brief.schema.json` is closed); the designer does (`design-prep.ts` `contact_profile.fields`) (A,B,C). All 10 consumer contact pages invite a typed question (B). `form-silence` (#440) makes "request a callback" copy a promise the site cannot keep (C).
- M6 #867 has two renderer defects in `styles.ts` `packageStylesheetLines`: (1) `.text-role-link:hover` at 0,2,0 beats package link colors (A,B,C); (2) with `theme_mode: both`, hover and the focus ring read `--brand-light-*` / `--focus-light-ring` in dark mode too, since `primary` is `schemes[0]` (B,C).
- M7 No check sees a hover or focus state: pair table rows are token-only, rendered contrast (blepsis, `page-measure.mjs` `EXPR_CONTRAST`) is rest-only, the review phase has no hover line (A,B,C). `pinned-renderer-check.ts` already launches a browser on the prepared home preview at 360/390/1024/1440 for `SITE_PACKAGE_HEADER_FIT` inside the design save check (C; A checked).
- M8 Earlier hover decisions: `satellite-check-latitude/forks/declared-contrast.md` Q3 (A's autopilot pick 2026-10-24, C dissent) accepted the gap; reason: a declared token check halts on pairs no page renders; state capture rejected as new machinery (A,B,C). `satellite-network-simplify/forks/design-tokens.md` Findings "Agreed (all)" listed hover/focus among rendered checks on final bytes; the operator's 9a Taken text says only "Rendered checks on final bytes stay" (C; A checked the wording).
- M9 Photo rule: one text in three places, drift-checked; carry key hashes rule text and version, so a bump re-judges every photo and 6a already holds (A,B,C). #869's carried miss is intended carry, not a defect (A,B,C). A separate plausibility field or text outside the rule would carry stale passes (C).
- M10 The reported photos came from outside the framework lane; prompt constraints proved unable to guarantee visual properties (`image-generation-lane/forks/producer-shape.md` P2/P3) (C). The placement lane is the first judge every photo crosses (B,C).
- M11 Bumping the rule changes `rendered-satellite-review.md`, whose committed `unit-outcome/rendered-review` cases and tests pin `"1.0.0"` (B,C). An example JSON block in that file sits outside the drift check (B).
- M12 Earlier photo wording defects left because of bump cost: "spa" in a cross-niche rule, the home clause read two ways in 7 of 10 flips, "setting" refusing equipment close-ups (`independent-fixes/forks/homepage-photo-subjects.md`) (B).
- M13 Network-plan rule 3 names mood as a source of difference and rule 4 demands divergence; nothing limits named motifs to the subject (A,B,C). The planner reads `network_config_path`, which holds `sites[].persona_angle` and `target_keywords` (B,C). The designer follows the direction verbatim (`frontend-design/SKILL.md` "the brief's own words always win") (B,C), and a redesign keeps the old direction (B).
- M14 `chain-network-design-plan` and `chain-per-site-site-design` replay hand-written fixtures; the `s2-network-design-plan` recording is deleted, so editing `network-plan.md` or `site-design.md` needs no paid re-record (A,C; A checked `homepage-chain-spine.test.ts`). B's P16 ("paid re-record") is contradicted.
- M15 `check-design-instructions.ts` already enforces verbatim rule constants across design units (`SITE_DESIGN_CONSTRAINT_RULE`, spread notes) (C).

## Forks

### 1 contact-profiles (#866)

- O1 Keep the catalog, add 5 new message-bearing profiles with new distinct field sets, and draw only from profiles that carry a `message` field, the pool derived from the fields; the exhausted guard counts the drawable pool (B F1-F3, C 2a). Cost: one renderer freeze; baselines and fixtures move (B P2, C). Keeps distinct field sets per site (#469, operator 2026-10-03).
- O2 Draw only from the 11 message profiles and make uniqueness `(field_profile, layout)` (C 2b). No freeze. Cost: up to 4 site pairs share a field set on a 15-site network, reopening #469.
- O3 Keep all 16 and give the writer the resolved fields (A, C option B). Cost: brief schema and content recordings change; the mismatch stays possible; clashes with form-silence (C).
- Writer field list as an addition: no (B F4 O1); optional writer rule against naming absent fields (C).
- Pitfalls: removal alone halts 15-site networks (A,B,C); appending `message` to `split_basic` / `email_only` duplicates `split_message` / `compact` (C); `generate-sitemap.ts` falls back to `contactPairs()[0]` (B P4).

### 2 hover-contrast (#867)

- Renderer rule: O1 delete the hover color change (A,B); O2 `:where()` on both `.text-role-link` rest and hover so package rules win (C; C notes wrapping only the hover rule breaks hover everywhere); O3 per-carrier hover alias (B, rejected). Focus ring and any kept hover variable take the scheme-correct variable (B,C).
- Measurement (3a re-decision): O1 none, recorded unproven (B; A's map listed it); O2 rendered hover/focus measurement inside the existing save-time browser pass in `pinned-renderer-check.ts`, math through `contrast-core.ts` `evaluateTextStyleEvidence`, unresolved backgrounds never fail (C); O3 rendered measure in review capture (`page-measure.mjs`) (B O2, C D); O4 blepsis forced pseudo-state (A) — ruled out by cross-repo cost (C); O5 static ban on state colors in package CSS (A,B rejected: #389).
- Pitfalls: `forcePseudoState` on the link misses ancestor `:hover` rules, so use a real pointer move and settle transitions (C); `hover` `link` pair rows guard nothing after O1 and limit palettes (A,B); frozen bundles keep the defect, sites get it via `renderer-upgrade.json` (B).

### 3 photo-plausibility (#869)

- One clause in `PHOTO_RELEVANCE_RULE_TEXT` plus a version bump; no new field, record or carry change (A,B,C).
- Same bump also fixes "spa" and the home clause (B G4 O2) or clause only (C; A).
- Generation lane `photo-generate.ts` constraints: add (C) or leave out (A, B P13).
- Placement instructions name the concrete inspection; `photos.json` gets no field (C 869-3, B G3).
- Pitfalls: medical niches show real abnormal anatomy, so fail only what cannot exist (B P9, C); catch rate unproven without client photos (B P10, C); every live network re-judges its photos on the next review (A,B G5); the example JSON outside the drift check (B P12); rendered-review cases re-record (B,C).

### 4 motif-fit (#870)

- Rewrite rules 3 and 4: motifs and artwork come from the site's subject; variety comes from composition, type, nav, lockup, pinning, arrangements (A,B,C).
- Same rule in `site-design.md` and `site-design-repair.md`, subject fit overriding an off-topic direction (B O2, C 870-1).
- One rule constant checked verbatim by `check-design-instructions.ts` (C 870-1).
- Planner reads `sites[].persona_angle` and `target_keywords` (B M3, C 870-3).
- Second reader: none beyond the designer (B); a rendered-review `design` finding (C 870-2 A).
- Pitfalls: abstract geometry is not an off-topic motif (C); fit-limited art may converge and the variety judge may push it off-subject again (B P14); keyword lists refused (A,B,C).

## Split

- Four standalone issues, one leaf each, so each report closes on its own delivery (A,C). One issue with four leaves (B).
- Ordering: #867 blocked-by #866 for the renderer freeze (B); no blocked-by, serialization only (C).

## Where slots differ

- D-a #866 O1 vs O2 (renderer freeze vs field-set reuse).
- D-b #867 renderer rule: delete vs `:where()` on rest and hover.
- D-c #867 measurement: none vs save-time rendered measure.
- D-d #869 extra wording in the same bump; generation constraints.
- D-e #870 rendered-review fit line.
- D-f Split and the freeze ordering.
