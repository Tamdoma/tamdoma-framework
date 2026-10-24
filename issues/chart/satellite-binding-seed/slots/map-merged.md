# Merged opening map, #381 to #386 (A, B, C)

Sources: map-A.md, map-B.md, map-C.md in this folder. Tags name the seats whose map holds the line. All six reports are real on main 9586d0127 and no active leaf delivers any of them. (A,B,C)

## #381 rubric vs hero scrim

- Conflict: `rendered-satellite-review.md` P1 "Text over photos" fails any translucent scrim; renderer 1.10.3/1.11.0 emits `hero-band-card hero-scrim` (`styles.ts`, `render-page.ts`), pinned by `check-colour-allowlist.ts` and `hero-photo.test.ts`. One rubric line only. (A,B,C)
- Options: remove the opaque/class veto, judge actual readability (A,B); accept the renderer's `.hero-scrim` by name when the PNG reads clearly (C, citing worst-case white photo under .65 black composites near 7:1, model-knowledge); renderer back to opaque card, rejected (A,B,C).
- C's objection to removal: the audit's measured contrast may not composite text over photo plus scrim, so removal could leave only the reviewer's PNG judgment. A notes that the reviewer judging the PNG is exactly what the remaining P1 contrast bullet and round 3 already do.
- `section-background` scope: C asks whether section text is still on an opaque card (strict wording correct there).
- Model-facing input of the opus rendered-review stage. Recordings may carry it (`run-unit-outcome-proof.ts`, variant-count-proof transcripts, C); establish the input graph before planning (B). Not the unit homepage-chain-recording records (C).
- Review routing for renderer defects (`page_content` has no repair route): C raises an optional renderer-defect route; belongs with #381 if taken.

## #382 phone menu toggle over brand

- `.site-menu[open]` fixed `inset:0` z-60 column, summary first, per-variant `align-items`, no backing on the toggle row; nav alone carries `bg-surface-card` (B). 1.10.1 to 1.11.0. `phone-chrome.test.ts` checks link/toggle overlap and closed brand fit, not open toggle vs brand. (A,B,C)
- Options: open menu owns an opaque full-viewport surface including the toggle row, delete per-variant align overrides (B,C; A's fallback); panel below the header using measured offsets (A's first pick, B,C reject: offset coupling); custom dialog (B rejects).
- Cost of opaque surface: brand hidden while open; drawer variant gains a full backdrop beside its 22rem nav (C). Check pinned-bar topbar's own `.site-menu` (C). Summary foreground roles in both schemes, last link reachable on short screens (B).
- Proof: extend the existing browser suite across drawer/overlay/sheet x header variants x longest brand and logo. (A,B,C)

## #383 YAML front matter

- `site-dist.ts` `parseFrontmatter` line splitter strips one quote pair, never unescapes; js-yaml `dump` emits `'A reader''s checklist: license.'` (A ran it). Bundled in every frozen `render.js`. Other `FM_RE` readers read only slug and body (C). (A,B,C)
- Pick: renderer reads with js-yaml `load` (already imported in `site-dist.ts`), required keys must be non-empty strings else `CONTENT_FRONTMATTER`. (A,B,C) B: do not import the writer's whole contract module into the bundle. Rejected: unescape in the hand parser; constrain writer quoting. (A,B,C)
- Pitfalls: typed values (number-like title, dates) must halt not coerce (A,C); round-trip test through the real `serializeMarkdownDocument` (B,C).

## Renderer release shape (#382, #383)

- Both need a new frozen version. renderer-pair-release is already freezing the version after 1.11.0. (A,B,C)
- One freeze ships both fixes, after renderer-pair-release lands (A,C; B: release later on top of it unless that leaf absorbs the scope, which changes its locked brief). One leaf owns both fixes and the freeze, per precedent `issues/chart/satellite-renderer-1-10-3` fork leaf-shape (A); two leaves sharing one freeze (C).
- Existing networks heal only by `run-sites.ts --upgrade` plus re-review, a consumer operator step. (A,B,C)

## #384 identity binding

- `identityBindingFor` seeds from the live config hash; planner seeded from the plan-time ledger `config_hash`. (A,B,C)
- Pick: seed from ledger `config_hash`; identity inputs (entity_intake, persona_id, effective geography) stay live, so real identity edits still fail. Missing `ledger_path` or `config_hash` halts, no live fallback. (A,B,C) Rejected: identity-only hashing everywhere (migration of every ledger); full replan; deleting the binding. (A,B,C)
- Wider: `init.ts`, `network-plan.ts` and `run-drip-cadence.ts` also halt `CONFIG_HASH_MISMATCH` on live vs ledger drift (C). B and C: leave init/plan halting. C's open question: `drip_cadence` is edited after planning by design (#302) yet cadence asserts the live hash, so how does any network update cadence?
- Proof: audit passes after a calibration-only edit, still halts after a target_city/persona/intake change. (A,B,C)

## #385 photo size

- Optimizer reads source metadata, resizes `width: 1920, withoutEnlargement`, WebP q80; gate refuses only missing/stale/failed/unsupported. (A,B,C) The reported project likely never ran intake, so an intake signal would not have caught it. (B,C)
- Options: non-blocking intake flag below a floor asking for the original (A; C via the existing triage/excluded flow with proceed, floor ~1600px matching satellite `photo-image.ts`); judge at placement where slot size is known (B; C rejects as a new system); guidance only, ask for originals (C, combinable).
- 1920 cap: raise (A); keep, bounds bytes and recipe bump churns every derivative (C); generate larger derivatives only for demonstrated large slots (B).
- Scope question: do satellites share this intake or floor their own photos? (C)

## #386 sizes guidance

- `performance-checklist.md` and `kit/pattern-optimized-image-template.astro` (C) teach only box/viewport `sizes`. (A,B,C)
- Pick: one rule plus example, painted width `max(box width, box height x image aspect)` for object-cover (A,B,C; B prefers a matching crop first, MDN object-fit cited). Mechanical rendered under-fetch probe (C optional; A,B reject as machinery).
- The incident's `sizes` was written by a technical-SEO pass that may not read this file (C, Q386-1). Recording check for the checklist (A,B,C).

## Split and order

- #384 alone. (A,B,C)
- #381 with #382+#383 as one chart (A,B); #381 separate from the renderer chart (C).
- #385 with #386 as one chart (A,B); separate charts (C: different stacks, grouping by theme).
- Order: #384 first (B,C: smallest, unblocks an in-flight network, no freeze, no recording); A had review fixes first.
