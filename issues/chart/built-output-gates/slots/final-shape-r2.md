# Proposed final shape: built-output-gates (round 2)

Changes to `slots/final-shape.md` after `slots/final-check-{B,C,D,E}.md`. Everything not named here stands as in round 1. Corrections are marked **[r2]** with the seats that drove them. A's checks at head `def6a2465a`, 2026-11-18, are marked **[A checked]**.

## F1

- **[r2 C]** Round 1's "membership still reports without Source" is withdrawn. `Source` joins `LINK_REQUIRED_COLUMNS` under the existing gap contract: a missing required column omits `sitemap_membership` and emits one `data_not_available` finding (`map-sitemap-membership.ts`, `test/sitemap-membership.test.ts`, `spider-findings-ingest.md`).
- **[r2 B,C,D]** The incomplete-export rule is replaced. A member is "link export incomplete" when its count of `Hyperlink` rows as Destination (self rows included, counted per row) is below its crawl `Inlinks`. Only a member with complete rows and no row from a different internal Source is an orphan. A real export has equal counts (C), so #683's shape (Inlinks 1, one self row) is still an orphan. On `triage-rule-edges`, `/` and `desc*` are incomplete and `/orphan/` alone is an orphan.
- **[r2 C]** Incomplete members are carried in the `sitemap_membership` section data, never as a `findings[]` URL item, so triage (`spider-findings-triage.md`, a recorded model input that stays unedited) sees no new category.
- B's unbound maps path: no change. An unbound `composition_maps_path` is a loud dispatch stop by the existing binding check, never a pass.

## F2

- **[r2 B,C,E]** Round 1's "build record wins for URL tokens" is withdrawn. It contradicts the injector, which merges `{...globals, ...routeFacts, ...binding.tokens}` with plan route tokens winning (`_shared/scripts/inject-schema-facts.ts`) **[A checked]**, and the worker emits that graph verbatim (E).
- New rule: the verifier uses the injector's order. Build defaults stand in for the injector's globals and route facts: `site-url` and `home-url` are the record's `site` (the same astro.config value the injector's globals carry), and `current-url` and `page-url` are the page URL from the Q1 policy. Then `binding.tokens` override, as in the injector. **[r2 C]** Expected and found `@id` values are compared as parsed URLs (WHATWG), so `https://host#x` equals `https://host/#x` by the URL standard, not by a special case. This keeps the recorded `schema-spine` ids (`https://spine.example.com#organization`) passing.
- **[r2 D]** Route-valued tokens such as `[Location_URL]` and `[Service_URL]` need no special rule: the injector and verifier both take the plan value, so the expected id equals the emitted id.
- **[r2 E]** The fixture rebuild aligns the record `site`, plan tokens and emitted ids together, not only the dist file shape.
- Proof cases: a plan with no URL tokens (defaults used), and a plan with an explicit route `site-url` without trailing slash (override used). Both pass, and a wrong id fails.

## F3

- **[r2 D,E]** `subroutines/phases/whole-skill-default.md` documents the post-build command with `--strict` and no `--dist-root`. The leaf adds `--dist-root` to that line. No recording hashes this file **[A checked]**.
- **[r2 B]** A legacy `--dist-dir` argument keeps its named rejection in both modes (`scripts/lib/dist-dir.js`).

## F5

- **[r2 B,C]** Round 1's "the e2e imports the kit observer" is withdrawn. A direct import breaks Check 23's import rule and the tmpdir copy in `run-meta.test.mjs` (C), and the kit's listeners live in the layout template, not the observer (B). Instead, `test/mpa-navigation/run.js` adds two drift checks in the existing `KIT_CONFIG_DRIFT` style: the fixture's `src/scripts/motion-observer.js` equals `kit/pattern-motion-observer.js` byte for byte, and the fixture layout's lifecycle `<script>` (the block importing `motion-observer.js`) equals the kit template's. The two blocks differ today only by a `PageTransitionEvent` cast that `window` typing makes unneeded **[A checked]**. The red proof switches the fixture's registration to `document`, and the bfcache e2e fails.
- **[r2 D]** Check 23's finding says to bind the listener on `window` and names `migrate-to-baseline.js` only as the shortcut for kit-shaped lines. The docs list includes `libraries/view-transitions-guide.md` and `libraries/prohibitions.md`.

## F7

- **[r2 B,C,D]** Round 1's "unclosed fence is an error" is withdrawn. Throwing would crash unguarded callers (`structure-checks.js`, `css-checks.js`, `verify-href-gate.js`) (C), and `@astrojs/compiler` gives no diagnostic for an unclosed fence, so the build does not catch it either **[A checked]**. `splitFrontmatter` keeps today's no-match result for a file with no closing fence. It accepts a closing fence at end of file and an empty block (`---\n---`) (B). A file with no opening fence stays valid for all three callers (D).
