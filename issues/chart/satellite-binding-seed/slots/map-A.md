# Opening map, seat A

## #381 rubric vs hero scrim

- Real on main. `rendered-satellite-review.md` P1 "Text over photos" bullet requires an opaque `bg-surface-card` wrapper and fails "a translucent scrim". Renderer 1.10.3 and 1.11.0 emit `hero-band-card hero-scrim` (`render-page.ts`, `styles.ts` `.hero-scrim rgba(0,0,0,.65)`), pinned by `check-colour-allowlist.ts` and `hero-photo.test.ts`. No active leaf touches the rubric. (better-than-training, inspected 2026-10-24)
- The rubric is a model-facing input of the opus rendered-review stage (`prepare-rendered-review.ts` injects it; `run-fixtures.ts` pins only the subroutine name and model, not the bullet text).
- Fork: 1a replace the opaque-only bullet with a readability judgment: text over a photo fails only when the PNG shows it unreadable anywhere across its box (pick: function over form, matches what round 3's reviewer did, removes a rule rather than adding one). 1b keep a structural rule but name the renderer's `.hero-scrim` as the accepted surface (couples the rubric to one renderer's class names, breaks again on the next hero change). 1c renderer goes back to an opaque card (reverses #371/#366's locked hero design).
- Pitfall: a later renderer change and the rubric drift again. Removed by 1a, which names no class.
- Pitfall: rubric edit invalidates any recorded rendered-review output. Check whether a recording of this stage exists before planning.

## #382 phone menu toggle covers brand

- Real on main. `styles.ts` phone query: `.site-menu[open] { position: fixed; inset: 0; z-index: 60; flex column; align-items flex-end/center/start by header variant }`, summary first in the column, so it sits in the header row above the z-50 sticky topbar. Present in frozen 1.10.1 to 1.11.0. `phone-chrome.test.ts` hit-tests only panel vs toggle, not toggle vs brand.
- Needs renderer CSS plus a new frozen version.
- Fork: 2a the open panel paints its own opaque top row (toggle on the panel's background, covering the header entirely, so the brand is hidden rather than overlapped). 2b keep the header visible and place the open panel below the header (top offset = header height), toggle stays in the header. 2c move the toggle out of the details into the topbar row. Pick 2b if header height is known at CSS time (there is a measured header offset in `header-measurements.json`), else 2a. Leaf designs this; door names the outcome: in every menu style x header variant at 360 and 390, the open toggle overlaps neither brand nor nav links.
- Pitfall: the fix regresses #373 (toggle reachable) or #344/#79. Done-criterion keeps the existing hit-test and adds the brand box to it.

## #383 doubled apostrophes

- Real on main. `site-dist.ts` `parseFrontmatter` is a line splitter that strips one quote pair and never unescapes `''`. js-yaml `dump` emits `'A reader''s checklist: license.'` (ran 2026-10-24). The frozen bundles all carry their own `parseFrontmatter` copy (1.11.0 `render.js`).
- Fork: 3a renderer reads front matter with `js-yaml` `load` (already a root dependency, already imported by `site-dist.ts`, `tokens-css.ts`), removing the hand parser; non-string values halt as today. 3b writer avoids quoting (impossible for `: ` values). 3c unescape `''` in the hand parser (keeps a second YAML dialect; double-quoted escapes still wrong). Pick 3a.
- Pitfall: pinned sites keep the bug until upgraded. Fix ships in a new renderer version; existing networks need `run-sites.ts --upgrade`, an operator step per network, recorded not done by the leaf.
- Pitfall: js-yaml types (`2026-10-24` becomes a Date, `true` a boolean). Fields are checked as strings; a non-string must halt CONTENT_FRONTMATTER, not coerce.

## Renderer release shape

- #382 and #383 both change code inside the frozen bundle. Precedent `issues/chart/satellite-renderer-1-10-3` fork leaf-shape: one leaf owns several fixes and the single freeze.
- renderer-pair-release (implement) freezes the next version after 1.11.0. A second release built in parallel freezes the same next number from source lacking that fix. That is a real dependency on the version line: the new leaf is blocked-by renderer-pair-release and freezes the version after it.

## #384 identity binding

- Real on main. `audit-core.ts` `identityBindingFor` seeds `siteSeed(configHash, siteId)` with `sha256(stableJsonForHash(live network config))`, while the planner seeded schema bindings with the plan-time hash stored as ledger `config_hash`. Any config edit (calibration threshold, Lighthouse sample size) mismatches every site. `handoff.inputs.ledger_path` already exists on the audit handoff (other checks read it).
- Fork: 4a seed from the ledger `config_hash` (reporter's 4-line workaround); identity inputs (entity_intake, persona_id, effective geography) still come from live config and persona, so a real identity edit still fails. 4b hash only identity fields of the live config (adds a field list to keep in sync with the planner; drifts). 4c add a rebind tool (adds machinery, invalidates nothing but solves the wrong side). Pick 4a: one source of truth, removes the whole class.
- Pitfall: other readers re-hash the live config the same way (network-plan, init `CONFIG_HASH_MISMATCH`, other audit checks). The leaf names every audit-side reader and moves each to the ledger value or states why it must stay live.
- Pitfall: a missing ledger path; today `ledger_path === undefined` halts MISSING_INPUTS in one reader and returns early in another. Binding needs it, so missing halts.

## #385 photo intake size

- Real on main. `photo-intake-optimizer.ts` already reads `sharp(...).metadata()` and resizes `width: 1920, withoutEnlargement: true`; nothing compares source size to use. `validate-photo-intake.ts` refuses only missing, stale, failed or unsupported results.
- Fork: 5a intake reports each source's pixel size and marks those whose long edge is under a floor as "ask the client for the original" in the approval summary, never blocking. 5b slot-aware check at build (needs slot display widths per component; large). 5c record only. Pick 5a, plus a second question: raise the 1920 cap, since a correct original still ships at most 1920 wide, under a 2x full-width hero.
- Pitfall: a hard floor halts real sites whose only photos are small. Removed by warning, not halting.

## #386 sizes guidance

- Real on main. `dev-build-astro/libraries/performance-checklist.md` teaches only viewport/container `sizes` and the checklist item says "Provide `sizes`". Nothing covers `object-cover` in a cell of different aspect.
- Fork: 6a add one rule plus one example: for `object-cover`, `sizes` is the painted width, `max(cell width, cell height x image aspect)`. 6b a build-time check measuring painted width (machinery). Pick 6a.
- Pitfall: the guidance is a model-facing input of dev-build-astro; check for recordings of that stage.

## Proposed split

- Chart satellite-review-fixes: #381 (rubric leaf, no renderer change) and #382 + #383 (one renderer release leaf blocked-by renderer-pair-release). One destination: a network on the current renderer clears rendered review with no false fail and no visible typo or covered brand.
- Chart #384 alone (audit binding).
- Chart #385 + #386 (client site photos sharp): two independent leaves.
- First: satellite-review-fixes, it stops live networks at the human gate.
