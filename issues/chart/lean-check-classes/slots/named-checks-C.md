# Named-checks notes: lean-check-classes (slot C)

Notes on `issues/chart/lean-check-classes/forks/named-checks.md` (three questions; `dev-render-satellite` `photos-placed-this-visit` already routes to `lean-walk-control`, map E5). Evidence searches run across `.git/tamdoma-blocks.jsonl`, `.claude/scoreboard/census.md`, `issues/closed/`, `git log --since="2026-10-01"`, and `gh search issues --owner tamdoma` (0 matches; per map E6, gate failures bypass the hook block log).

---

## Q1 · The 14 non-astro/emdash blocking gates in `verification-gates.json`

- **Decision status:** **Decided by taken answers (`4a` objective facts + N3 protection).** Zero of the 14 gates score subjective quality. Only **one optional name decision**: keep or drop `token-contrast`'s `contrast_verified` sha256 stamp ceremony (it checks `surface_foreground` key completeness + digest only — **no** WCAG ratio math).
- **What they protect + evidence:** Output contracts, live-deploy readback, and public/brand leaks across 6 skills. History: `issues/closed/area-facts-follow-the-place/` (`verify-section-traceability.ts` caught real `AREA_SECTION_MISSING` gaps); commit `8692c4a8c4` fixed `editorial-direction-complete` false stops on `contact`/`thank_you`; `check-homepage-directions.ts` (`satellite-spread-copy`) already turned spread variety into stdout evidence. **N3 rows:** `markdown-leak-dist-pitch` (public HTML leak), `homepage-directions-valid` client/brand/domain denylist (`map-merged.md` `## After rebuttals`), and `analytics-apply-output` (live GTM/GA4 publish readback).

### Per-check table (14 gates outside `dev-build-astro`, `dev-build-emdash`, `dev-render-satellite`)

| Skill | Gate / script | What it stops | Class | Stops / source | Still catches if cut | Rec | Name? |
|---|---|---|---|---|---|---|---|
| `arch-create-analytics-config` | `analytics-apply-output` (`verify-analytics-apply.js`) | Apply-elected run passing without live published readback / valid GTM import | **objective fact** *(N3-adj)* | 0 (E6) | None (stale `outputs.json`) | **Keep** | No (`4a`) |
| `arch-create-wireframe` | `prep-evidence` (`check-prep.ts`) | Missing page disclosures (`DISCLOSURE_TEXT_MISSING`), stale overrides | **objective fact** | 0 (E6) | Traceability catches overrides late; none for prep disclosure | **Keep** | No (`4a`) |
| `arch-create-wireframe` | `section-traceability` (`verify-section-traceability.ts`) | Unbacked stems/briefs/sidecars, missing `local-area`, unresolved locks | **objective fact** | `issues/closed/area-facts-follow-the-place/` | Late writing/build failure | **Keep** | No (`4a`) |
| `design-create-design-system` | `satellite-tokens-schema` (`verify-satellite-tokens.mjs`) | Non-canonical/invalid satellite `tokens.yaml` before image bootstrap | **objective fact** | 0 (E6) | `site-dist.ts` fails late | **Keep** | No (`4a`) |
| `design-create-design-system` | `token-contrast` ×3 (`default`/`satellite`/`targeted`, `verify-token-contrast.ts`) | Missing/unparseable `surface_foreground` roles + stale `contrast_verified` sha256 stamp *(no ratio math)* | **objective fact** | 0 (E6) | Rendered contrast runs later; none checks roles at design | **Keep** *(opt: drop stamp)* | **Opt** (stamp) |
| `design-satellite-homepage` | `homepage-directions-valid` (`check-homepage-directions.ts`) | Client/brand/domain token leak (**N3**), duplicate/missing sites, bad enums, exact duplicate direction/idea *(spread already stdout)* | **protection (N3) + objective** | 0 (E6; spread cut `satellite-spread-copy`) | None for brand leak | **Keep** | No (N3+`4a`) |
| `dev-create-pitch` | `markdown-leak-dist-pitch` (`verify-markdown-leak.js`) | Raw markdown, HTML comments, authoring lexemes (`TODO`/`TBD`) in pitch `dist/**/*.html` | **protection (N3)** | 0 (E6) | None before client publish | **Keep** | No (N3) |
| `dev-create-pitch` | `pitch-motion-mount` (`verify-pitch-motion-mount.js`) | Missing observer mount, duplicate observer, missing `prefers-reduced-motion` | **objective** *(astro shared)* | 0 (E6) | Visual review only | **Keep** | No (`4a`) |
| `dev-create-pitch` | `pitch-motion-coverage` (`verify-pitch-motion-coverage.js`) | CSS-hidden `data-animate` elements without observer driver | **objective** *(astro shared)* | 0 (E6) | Visual review only | **Keep** *(shared -> astro)* | No (`4a`) |
| `write-satellite-content` | `chrome-copy-complete` (`check-chrome-set.ts`) | Missing/invalid `chrome.json` (`nav_routes` for renderer >=1.12.0) | **objective fact** | 0 (E6) | `verify-network.ts` / renderer late | **Keep** | No (`4a`) |
| `write-satellite-content` | `editorial-direction-complete` (`check-editorial-direction.ts`) | Missing/invalid `editorial-direction.json`, unlandable facts, exact cross-site intent collision | **objective fact** | Fixed `8692c4a8c4` (`contact`/`thank_you`) | None before batch | **Keep** | No (`4a`) |
| `write-satellite-content` | `home-display-complete` (`check-home-display.ts`) | Missing/invalid `home-display.json`, unknown proper nouns, unbound dossier claims | **objective fact** | 0 (E6) | `verify-network.ts` late | **Keep** | No (`4a`) |

- **Options:**
  - **1a (rec) — Keep all 14 gates** (optional 1-line check on `token-contrast` stamp). *Operator effect:* Zero defect escape across wireframe, analytics, pitch, design-system, and satellite prep; zero extra review load. *Cost:* Keeps `--stamp` step in `design-create-design-system`.
  - **1b — Drop `token-contrast` `contrast_verified` stamp (keep `surface_foreground` role check) and update its 3 subroutine callers (`brand-tokens.md`, `satellite-tokens.md`, `apply-change.md`) + `site-dist.ts`.** *Operator effect:* Removes hash-stamp halts on edited `tokens.yaml`. *Cost:* Post-edit color drifts wait until rendered contrast (`measure-text-contrast.ts`/`contrast-core.ts`).
- **Pitfalls & removals:** *Pitfall:* Dropping stamp without updating `dev-render-satellite/scripts/site-dist.ts` (`stampTokensFile`) and the 3 subroutine callers (E10). *Removal:* Edit `verify-token-contrast.ts`, `site-dist.ts`, and callers in one leaf.
- **Smallest proof (unit run; no E2E):** `1a` changes no code. Under `1b`: `bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --verify <tokens.yaml>` **before** refuses unstamped valid `tokens.yaml` (`CONTRAST_VERIFIED_STALE`); **after**, allows it (allowed neighbour) while missing `surface_foreground.bg.link` still refuses (`CONTRAST_SURFACE_FOREGROUND`).

---

## Q2 · Quality judges outside astro/emdash + shared-body ownership

- **Decision status:** **Mixed.** Most scripts are **objective facts (`4a`)** or **already evidence-only (`classes` `3a`)**. Three cuts follow taken answers (`check-writing-pages.ts` 40-char floor; verbatim-prose checks in `check-design-instructions.ts` & `check-photo-relevance-rule.ts` under `classes` `2a`). **One real name decision:** simplify `test-audit-design-impeccable` `default` route (remove dead `hard-fail`/`HALT` + `sanctions-register` shell now that all 8 contract rules have `blocks_phase: false`).

### Per-check table (quality judges, audits, and non-astro dev scanners)

| Skill | Gate / script | What it stops | Class | Stops / source | Still catches if cut | Rec | Name? |
|---|---|---|---|---|---|---|---|
| `test-verify` | `check-writing-pages.ts` — **`LANDING_MIN_SECTION_CHARS = 40`** | Rejects valid short landing sections (<40 chars) as "blank" | **quality score** | `issues/closed/blueprint-walk/landing-copy-sequence/`; X9 | `!hasSectionBody()` catches empty sections; `write-review-copy` reviews copy | **Cut floor -> `!hasSectionBody()`** | No (`3a`/X9) |
| `test-verify` | `check-writing-pages.ts` — structure, `[placeholder]`, leaks, proper nouns | Missing files/sections/order, placeholders, leaked labels, unsourced proper nouns | **objective fact** | `landing-copy-verify` | None before build | **Keep** | No (`4a`) |
| `test-verify` | `find-repeated-passages.ts` | **Does not block** (exit 0; JSON candidates to `write-review-copy`) | **quality score (evidence)** | 0 (`website.md` reads stdout) | Already evidence | **Keep as evidence** | No (`3a`) |
| `test-verify` | `measure-text-contrast.ts` | WCAG AA failures (`<4.5:1`/`<3:1`) over built Astro `dist` | **objective fact** *(astro surface)* | 0 (E6) | Visual review misses subtle AA | **Keep** | No (`4a`) |
| `test-verify` | `verify-schema-required.ts`, `verify-redirect-continuity.ts`, `verify-spec-contracts.ts` | Missing JSON-LD props, broken redirect map, drifted verify tokens | **objective fact** | 0 (E6) | None deterministic | **Keep** | No (`4a`) |
| `write-review-copy` | `check-review-edit.ts` — core (`approved_text_changed`, `input_changed`, `body_changed_outside_scope`, markers, links) | Review editing `<!-- approved -->` (**N3**), out-of-scope bodies, markers, link targets | **protection (N3) + objective** | `SKILL.md` E10 (`REVIEW_EDIT_FINDING`) | None deterministic | **Keep** (with `SKILL.md`) | No (N3+`4a`) |
| `write-review-copy` | `check-review-edit.ts` — `deriveWebsiteFindings()` (`extract-template-family.ts --check`) | Website `copy_shape`/`binding_drift` against Astro compositions | **astro-lane** (shared) | 0 (E6) | `dev-build-astro` fails at build | **Keep; owner -> `lean-astro-lane`** | No (split) |
| `design-create-compositions` | `check-candidate-bindings.js`, `check-section-shape-membership.js` | Unresolved refs, contact mismatch, form provenance, `id-collision`, shape mismatch | **astro-lane** (imports 4 `dev-build-astro` libs) | 0 (E6) | `dev-build-astro` late | **Keep; owner -> `lean-astro-lane`** | No (split) |
| `test-audit-design-impeccable` | `kit/scripts/review-variants.mjs`, `landing-measures.mjs`, `check-review-summary.ts` | **Measures only** (no thresholds); `check-review-summary.ts` checks `summary.json` schema | **objective + evidence** | 0 stops | Already evidence | **Keep** | No (`4a`/`3a`) |
| `test-audit-design-impeccable` | `SKILL.md` `default` `HALT: VALIDATION_FAIL` + `sanctions-register` (`impeccable-design-contract/INDEX.md`) | **Stops nothing today** — all 8 rules have `blocks_phase: false` | **quality score** (dead shell) | 0 (`INDEX.md` verified) | Rules stay advisory/calibration evidence in `impeccable-audit.md` | **Simplify `default` to advisory-only** | **Yes** |
| `design-satellite-homepage` & `test-audit-satellite-network` | `check-design-instructions.ts` (`--check-subroutines`), `check-photo-relevance-rule.ts` | Dev-time verbatim-prose pinning in subroutine markdown | **form** (not runtime) | 0 runtime | Code review / `contracts-verify` | **Cut via `classes` `2a`** (keep `--spec` `constraint` check) | No (`2a`) |
| `dev-lens-connector` | `check-review-evidence.ts` | Staged bytes drifting from reviewed/selected SHA-256 before upload | **protection (N3)** | 0 (E6) | None before upload | **Keep** | No (N3) |
| `write-satellite-content` & `test-audit-satellite-network` | `verify-network.ts`, `verify-rendered-review.ts`, `audit-core.ts` per-site/exact checks | Missing pages/links/bindings/hashes, bad JSON-LD/sitemap, exact footprint leaks & repeats | **protection (N3) + objective** | `git log` active fixes | None before deploy | **Keep** *(fuzzy -> Q3)* | No (N3+`4a`) |

### Shared-body ownership (this chart vs `lean-astro-lane`)
1. `dev-create-pitch/scripts/verify-pitch-motion-coverage.js` -> imports `dev-build-astro/scripts/motion-runtime-fixtures` + `_shared/libraries/motion-vocabulary`: **`lean-astro-lane`** owns shared motion body (must keep pitch's 75L caller passing).
2. `dev-create-pitch/scripts/verify-markdown-leak.js` -> imports `_shared/libraries/markdown-leak-walker`: **this chart** owns N3 pitch leak; `lean-astro-lane` owns non-N3 walker edits without loosening N3.
3. `design-create-compositions/scripts/check-candidate-bindings.js` -> imports 4 `dev-build-astro/scripts/lib/` files (`content-authority.js`, `composition-page-map-resolver.js`, `section-contract.js`, `comp-section-scan.js`): **`lean-astro-lane`** owns both compositions checkers + those libs.
4. `write-review-copy/scripts/check-review-edit.ts` `deriveWebsiteFindings()` -> spawns `dev-build-astro/scripts/extract-template-family.ts`: **this chart** owns `check-review-edit.ts` core & N3; **`lean-astro-lane`** owns `extract-template-family.ts`.
5. `measure-text-contrast.ts` + `verify-token-contrast.ts` -> import `test-audit-satellite-network/scripts/contrast-core.ts`: **this chart** owns `contrast-core.ts`.

- **Options (Q2 name decision — `test-audit-design-impeccable` `default` route):**
  - **2a (rec) — Simplify `default` to advisory-only evidence (drop dead `HALT: VALIDATION_FAIL` & `sanctions-register` check in `test-audit-design-impeccable/SKILL.md`), cut `LANDING_MIN_SECTION_CHARS = 40` in `check-writing-pages.ts`, keep all objective/N3 judges.** *Operator effect:* Drops unused blocking instructions; short landing sections stop falsely failing. *Cost:* Re-adding a future `hard-fail` rule requires an intentional edit.
  - **2b — Keep `default` HALT/sanctions plumbing untouched; cut only `LANDING_MIN_SECTION_CHARS = 40`.** *Cost:* Dead blocking/sanctions prose stays on every `default` run.
- **Pitfalls & removals:** *Pitfall:* Leaving `_shared/libraries/sanctions-register/` broken for `dev-build-astro/scripts/verify-composition-coverage.js`. *Removal:* Leave `_shared/libraries/sanctions-register/` untouched for `lean-astro-lane`; edit only `test-audit-design-impeccable/SKILL.md` + `whole-skill-default.md`. (Grep confirmed `content-writing-coverage.md` never hardcodes `40`.)
- **Smallest proof (unit run; no E2E):** `check-writing-pages.ts` unit test: **before**, a 25-char section (`## CTA\nBook your free inspection.`) refuses (`section body is blank`); **after**, it passes (allowed neighbour) while an empty/heading-only section still refuses.

---

## Q3 · Satellite thresholds (map X12)

- **Decision status:** **Real operator choice by name (one grouped 4-metric batch).**
- **What it protects + evidence:** `test-audit-satellite-network/scripts/audit-core.ts` blocks `network-deploy-readiness.json` (`overall_status: "blocked"`) on **two distinct classes**:
  - **Exact footprint leaks & repeats (N3 protection — keep blocking):** `CLIENT_ORIGIN_VIOLATION`, `GENERATOR_METADATA_FOUND`, `IMAGE_EXIF_NOT_STRIPPED`, `PHOTO_HASH_SHARED`, `FAVICON_HASH_SHARED`/`FAVICON_MARK_SHARED`, `design_system_uniqueness` (identical slug), `CHROME_COPY_REPEAT` (`chrome-repeat.ts`), `network-text/index.ts` exact `repeatGroups` (`>=4` words), `check-homepage-directions.ts` client/brand denylist.
  - **Four fuzzy/noisy numeric thresholds:** (1) `cross_site_content_overlap_threshold` (`0.3` default, shingle containment), (2) `dom_structural_similarity_threshold` (`0.7`, digest Jaccard), (3) `url_slug_jaccard_threshold` (`0.6`, slug Jaccard) — all emit `NETWORK_COMPARISON_FAILED` / `THRESHOLDS_NOT_CALIBRATED`; and (4) `lighthouse_floors` (`LIGHTHOUSE_FLOOR_FAILED`, retried up to `LIGHTHOUSE_MAX_RUNS = 3` for score jitter).
  - **Evidence:** 0 rows in `.git/tamdoma-blocks.jsonl`/`census.md` (E6). Git history shows friction: `network-build-audit-repairs` patched `THRESHOLDS_NOT_CALIBRATED` on `cross_site_content_overlap_threshold`, and `satellite-lighthouse-repeat` added 3× retries for Lighthouse jitter. `network-near-similarity.ts` (`advisory_near_similarity`) and `check-homepage-directions.ts` (`satellite-spread-copy`) already established the evidence-not-refusal pattern.
- **Options:**
  - **3a (rec, C) — Keep exact leaks & exact repeats as N3 hard blocks; turn all 4 numeric thresholds into non-blocking evidence read by `rendered-satellite-variety` / `cast-satellite-status-report` (`classes` `3a`), dropping `THRESHOLDS_NOT_CALIBRATED` and fuzzy `NETWORK_COMPARISON_FAILED` (keep `NETWORK_COMPARISON_FAILED` only for `design_system_uniqueness`).** *Operator effect:* Zero uncalibrated-threshold or Lighthouse-jitter stalls; exact leaks still block; reviewer/operator still see every score. *What still catches convergence:* `rendered-satellite-variety` LLM visual/structural review, exact repeat/hash/EXIF/generator guards, and `admin-satellite-approve`. *Cost:* High fuzzy overlap (`0.45`) passes if both reviewer and operator overlook the score.
  - **3b (B) — Keep exact leaks/repeats as N3; operator decides each of the 4 thresholds in one 4-row reply** (e.g. keep `cross_site_content_overlap` blocking, move the other 3 to evidence). *Cost:* Retained fuzzy cutoffs keep calibration/false-stop drag.
  - **3c — Keep all 4 blocking.** *Cost:* Keeps `THRESHOLDS_NOT_CALIBRATED` stalls and 3-run Lighthouse flakiness.
- **Pitfalls & removals (E10):** *Pitfall:* `verify-rendered-review.ts`, `rendered-review-verify.md`, `kit/quickref.md`, `subroutines/validation/network-*.md`, and `data/network-comparison.schema.json` expect fuzzy failures to emit `NETWORK_COMPARISON_FAILED`. *Removal:* Update all 5 surfaces together in one leaf and wire `rendered-satellite-variety` + `cast-satellite-status-report` to read the 4 evidence fields (`classes` `3a`).
- **Smallest proof (unit run; no E2E):** Targeted `bun test` in `.claude/skills/test-audit-satellite-network/test/`: **before**, 2-site fixture with `url_slug_jaccard = 0.65` (> `0.6`) returns `overall_status: "blocked"`; **after** (`3a`), returns `overall_status: "pass"` carrying `value: 0.65` (allowed neighbour), while `PHOTO_HASH_SHARED`, `GENERATOR_METADATA_FOUND`, or duplicate `design_system_slug` still block (refused input).

---

## Practitioner research (Aug–Dec 2026, additions to `map-merged.md`)

`map-merged.md` holds **Eugene Yan** (2026-11-22), **Hamel Husain & Shreya Shankar** (2026-09-18), and **Wang & Zhang** (`arXiv:2611.16289`). Two late-2026 additions inform Q1–Q3:

- **Deterministic Floor vs. Semantic Ceiling (Anthropic, Hamel Husain, Shreya Shankar, late 2026):** Production content/design harnesses restrict blocking code checks to objective contracts, schemas, and exact leak/safety bounds, moving stylistic, similarity, and design-taste judgment to LLM judges with human calibration — warning that rigid numeric/regex writing thresholds reject valid short/niche outputs.
- **Surge AI (sudo L7 harness benchmark, late 2026):** Multi-gate review bureaucracies underperformed focusing stronger base-model review reasoning on clean deterministic evidence — supporting evidence-fed `rendered-satellite-variety` over brittle fuzzy cutoffs.
- **Searches run (no stronger first-hand Aug–Dec 2026 quantitative study on retiring blocking design/content gates found):**
  - `"LLM-as-a-judge" OR "LLM judge" vs "deterministic" OR "scripted" quality gate content design agent harness evidence 2026 August OR September OR October OR November OR December`
  - `"blocking" quality gate OR threshold "evidence" reviewer agent coding harness 2026 September OR October OR November OR December`
  - `("Anthropic" OR "Hamel Husain" OR "Eugene Yan" OR "Shreya Shankar" OR "Simon Willison" OR "Stripe" OR "Vercel" OR "OpenAI" OR "Surge AI") "deterministic" "judge" OR "grader" OR "gate" content OR design OR writing agent 2026 August OR September OR October OR November OR December`
