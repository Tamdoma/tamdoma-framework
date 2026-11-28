# Scout report: remaining `_approved/` readers and mirror-write step

Repo: /home/ivan/.akrogon/worktrees/framework/remove-agent-extraction (read-only inventory for the removal leaf)

## 1. approved-page-data.js — surface and callers

`.claude/skills/dev-build-astro/scripts/approved-page-data.js` (158 lines, CommonJS, no exports — CLI only, calls `main()` at line 158):

- CLI: `approved-page-data.js save --root <data-root>` / `diff --root <data-root>` (usage enforced at lines 146-155).
- `save` (85-113): copies every `*.json`/`*.ts` under the root into `<root>/_approved/` preserving relative paths, prunes mirror files with no counterpart. `walk` (30-44) excludes `shared/`, `_approved/` itself, and `_*` files.
- `diff` (115-144): compares current files vs mirror, prints unified drift (`new:`/`drift:`/`removed:`), exits 1, prints `recheck: rerun check-extracted-entries.js over <root>`. Never auto-overwrites.
- Offer runs pass the offer data root; mirror lives under it (header lines 15-17).

Importers/callers repo-wide (no module importers exist — script has no export surface):

1. `.claude/skills/dev-build-astro/scripts/verify-approved-page-data-fixtures.ts:19` (script path) and `:54` (`spawnSync('bun', [script, ...resolved])`) — its own fixture runner.
2. `.claude/hooks/tests/approved-render-coverage.test.ts:23-26` — spawns `save --root <tmp>/src/data` in a bun:test, then asserts render-coverage pairing reads the mirror (lines 29-37). Live test caller.
3. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts:757` — recording-capture script runs `approved-page-data.js save --root <site>/src/data` inside `saveAndRender()`. Produces the recorded scripts.json artifacts.
4. Doc instructions: `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md:98,122,126`; `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md:255`; `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:166` (rewrite lane rerun list).
5. Anti-reference (asserts absence): `.claude/hooks/tests/page-data-build-entry-docs.test.ts:87-91` — parallel.md rewrite lane must NOT contain `approved-page-data.js save`. parallel.md is already clean (no hits under .claude/workflow/).
6. verification-gates.json: NONE of the 8 gates files reference approved-page-data or `_approved` (see item 4).

## 2. verify-approved-page-data-fixtures.ts

`.claude/skills/dev-build-astro/scripts/verify-approved-page-data-fixtures.ts` (81 lines):

- Fixture runner for approved-page-data.js. Each case dir under `test/approved-page-data/` holds a `project/` tree plus `fixture.json` with `commands[]` (`{args, expectStatus, expectIncludes[]}`) and `expectFiles[]` (header lines 3-9). Copies fixture to a tmp dir, runs the CLI via bun, asserts exit codes, output substrings, and post-run file existence (lines 44-75).
- Fixture root: `process.env.APPROVED_PAGE_DATA_FIXTURE_ROOT || test/approved-page-data` (line 18).
- Invocation: package.json:105 `"test:approved-page-data": "bun .claude/skills/dev-build-astro/scripts/verify-approved-page-data-fixtures.ts"`; chained into `framework:verify:rest-b` at package.json:202. No verification-gates.json entry, no hooks test invokes it.
- Fixtures (3 cases): `.claude/skills/dev-build-astro/test/approved-page-data/`
  - `save-roundtrip/` — save then diff-clean; expects `project/src/data/_approved/services/{plumbing,drain}.json`.
  - `drift/` — committed `_approved/services/{plumbing,retired}.json` plus working files; expects exit 1 with `drift:`/`new:`/`removed:` lines.
  - `offer-root/` — save rooted at `project/src/offers/winter/data`; expects `.../data/_approved/pages/offer.json`.

## 3. Mirror-write guidance in finalize/coverage.md

`.claude/skills/dev-build-astro/subroutines/finalize/coverage.md`:

- Line 98 (Website lane): "After all media and team integrations, diff any existing approved revision with `scripts/approved-page-data.js diff --root <output_path>/src/data`, resolve the reported drift, and save the integrated snapshot with `scripts/approved-page-data.js save --root <output_path>/src/data`. Continue to Step 4.1."
- Line 120: "...A validation error must be repaired before saving approved data."
- Line 122 (Offer lane): "When a prior approved revision exists, run `scripts/approved-page-data.js diff --root <output_path>/src/offers/<slug>/data`, resolve the reported drift, and rerun the offer check. After the final files pass with zero findings, save the offer's integrated snapshot with `scripts/approved-page-data.js save --root <output_path>/src/offers/<slug>/data`."
- Line 126 (Producer defects): "...After the producer's repair, rerun the applicable lane checks before saving the approved revision."

Related doc instruction outside finalize: `content-extraction.md:255` — "after integrations, run `scripts/approved-page-data.js diff --root <data-root>` to show changed, new, and removed files as a unified drift report, resolve the drift, and rerun the post-extraction check before approving the final revision."

## 4. verification-gates.json entries

Zero entries in any verification-gates.json reference `_approved` or approved-page-data. All 8 files checked:
arch-create-analytics-config, arch-create-wireframe, design-create-design-system, design-satellite-homepage, dev-build-astro, dev-build-emdash, dev-create-pitch, write-satellite-content. Only unrelated prose matches:

- `.claude/skills/dev-build-astro/verification-gates.json:40` — composition-coverage description contains the word "approved" once: "Prevents approved sections or written data keys from silently dropping off a built page..." (not a path reference).
- `.claude/skills/dev-build-emdash/verification-gates.json:207` — "the approved static origin (read from dist-static/.build-origin.json...)" and `:284` — "differs from the approved static build in text..." (both mean the approved static build, unrelated to `_approved/`).

## 5. EmDash seed build — tolerance shims, not readers

None of these read `_approved/` data themselves; they strip an optional `_approved/` segment when parsing page-map `data_file` strings so legacy maps still resolve:

- `.claude/skills/dev-build-emdash/scripts/build-seed.ts:740-745`:
  - 740: "/** The src/data/<family>/ segment of a page-map data file, or null when it names no family; an _approved/ segment is skipped. */"
  - 744: `if (parts[2] === "_approved") return parts[3] ?? null;`
- `.claude/skills/dev-build-emdash/scripts/fill-local.ts:500-507`:
  - 502: `const family = (parts[0] === "_approved" ? parts[1] : parts[0]) as string;`
  - Data itself is read at line 513: `collectSectionIds(path.join(projectPath, dataFile))` — verbatim path, whatever the map claims.
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts`:
  - 29: comment "...an _approved/ segment included) stay beside the SSR handler and are made prerendered"
  - 597: "/** A data_file inside a storefront folder, an _approved/ segment included. */"
  - 601: `const dir = parts[2] === "_approved" ? parts[3] : parts[2];`
- `.claude/skills/dev-build-emdash/subroutines/convert.md:98` — one long classification sentence: "...a bound storefront rest file (all members under `src/data/products/`, `categories/` or their `_approved/` dirs) stays beside the SSR handler..."

Fixture status: modern fixtures already use derived paths (`dev-build-emdash/test/fixture/.page-map.json` and `fixture-simple-banner/.page-map.json` name `src/data/pages/home.json`, `src/data/locations/...` — no `_approved`). The legacy fixture `dev-build-emdash/test/fixture-root-routes/` is fully `_approved`-based: `.page-map.json:56-114` (and its `dist/.page-map.json` copy) plus page templates importing mirror data: `src/pages/[...service].astro:3-4`, `[...service_location].astro:3-5`, `[...product].astro:3`. Negative write-profile fixtures repeat the same: `test/negative/write-profile/ROOT_STATIC_FAMILY_NO_TEMPLATE/files/.page-map.json:56-125`, `ROOT_SSR_FAMILY_TEMPLATED/files/src/pages/[...service].astro:3`, `ROOT_SSR_REST_CONFLICT/files/src/pages/[...product].astro:3`. `test/route-buckets.test.ts:201-210` writes additional `_approved` entries into the map inside one test.

## 6. render-paragraph-coverage route pairing

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts:8-10` — comment only: "// Each claim resolves verbatim: the page map records the data file each page // imports (assembled pages their _approved mirror file, finalize status pages // their src/data/pages file)." No code keys on `_approved`; claims resolve verbatim (lines 15-35). Only skip-rules exist for `.ts`, `_*` files and `shared/` (38-45).
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md:19` — step 3 of the algorithm: "the map records the file each page imports (assembled pages their `src/data/_approved/` mirror file, finalize status pages their `src/data/pages/` file)."
- Kit fixtures with committed `_approved` dirs (the only two in the kit):
  - `kit/fixtures/pass-approved-mirror-boundary/project/` — `.page-bindings.json:16-19` claims `src/data/_approved/pages/about.json` for /about while / claims plain `src/data/pages/home.json`; tree has `src/data/_approved/{analytics.public.json,pages/{about,home}.json,ui/menu.json}` beside plain `src/data/pages/`.
  - `kit/fixtures/pass-verbatim-status-mirror/project/` — `.page-bindings.json:5-7` claims `src/data/_approved/pages/home.json` for / and `src/data/pages/404.json` for /404.
  - Both run through the generic fixture runner `scripts/verify-fixtures.ts` (fixture root default at line 30), invoked by package.json:161 `validators:verify-render-coverage-fixtures` and chained in `framework:verify:rest-d` (package.json:244). No test names these fixtures individually.

## 7. page-assembly.md remaining references

`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` has exactly one hit:

- Line 120: "extracted privacy data at `src/offers/<slug>/data/_approved/pages/privacy.json` —" (the Privacy split block, lines 118-128). Note the asymmetry: line 122 compares against the shared vendors in `src/data/pages/privacy.json` — already the derived path, no `_approved`. Only the offer side still names the mirror.

## 8. offer-privacy/run-fixtures.ts

`.claude/skills/dev-build-astro/test/offer-privacy/run-fixtures.ts` — executable model of the page-assembly privacy split, run as `test:sb-offer-privacy` (package.json:126, chained in framework:verify:rest-a:201; directory also swept by test:sb-offer-reporting:240):

- Lines 13-15 header: compares offer vendors "(its approved src/offers/<slug>/data/_approved/pages/privacy.json) with the shared /privacy page's vendors (src/data/_approved/pages/privacy.json)".
- Line 38: DOC_CONTRACTS pins the literal `'src/offers/<slug>/data/_approved/pages/privacy.json'` — greps page-assembly.md, so doc drift fails the test. The doc and this test pin each other.
- Lines 93-96: `applyPrivacySplit()` reads both mirror files; asserts both exist.
- Lines 151, 202-203: hashes and re-asserts the shared `src/data/_approved/pages/privacy.json` is unmodified.
- Lines 167-171: plants `src/offers/<slug>/data/_approved/pages/privacy.json` per leg ("Model content-extraction's offer output as approved: the privacy data lands in the approved mirror after reservation").
- Fixture seed: `vendor-purpose-split/fixture.json:4` plants `project/src/data/_approved/pages/privacy.json`.

## 9. content-extraction.md current behavior

`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`:

- Website Lane derivation, lines 131-144: "On a website run (`offer_slug` absent, `writer_content_path` bound) every page's data file is derived, never agent-extracted" (133). Invokes `bun .claude/skills/dev-build-astro/scripts/derive-page-data.ts --project ... --writer-content ... --compositions ... --component-map ...` (136-141). "After the derivation passes, Steps 2-4 do not run on this lane; go to Step 5" (144). ("spine-rerecord" is not a literal in this file; the leaf name lives in page-data-guidance.test.ts header.)
- Step 4 (offer/batch lane only), lines 253-255 — the mirror claims:
  - 253: "...After those integrations, `finalize/coverage.md` Step 4 checks the final files and saves the approved revision. The mirror at `<data-root>/_approved/` preserves relative paths and is what downstream phases read: page assembly imports from `_approved/`, never the working tree."
  - 255: "Re-extraction never overwrites the mirror silently: after integrations, run `scripts/approved-page-data.js diff --root <data-root>` ... byte-equality is reported, never gated."
- Line 253's claim "page assembly imports from `_approved/`" is already stale for the website lane: page-assembly.md's only `_approved` hit is the offer privacy path (item 7); CUSTOM page instructions read `src/data/pages/[slug].json`.

## 10. Per-file one-liners

- `.claude/hooks/tests/approved-render-coverage.test.ts` — live test: spawns `approved-page-data.js save` (24) then asserts pairing reads the mirrored file (29-30, 36). Live reader of the mirror.
- `.claude/hooks/tests/page-map-data-pairing.test.ts` — fixture-shaped strings in tmp dirs: two tests plant `_approved/pages/home.json` as the claimed data_file (94-95, 99, 109-110) to prove verbatim pairing/ambiguity halts. Not a live read.
- `.claude/hooks/tests/composition-spine.test.ts:1765` — negative assertion only: built page must NOT contain `_approved` (derived-lane guard).
- `.claude/hooks/tests/client-voice-spine.test.ts:1401-1402` — live: copies recorded `src/data/_approved/<rel>` JSONs into a tmp render scaffold and astro-builds them (link-4 render test, 1396-1407). Depends on the mirror layout.
- `.claude/hooks/tests/page-data-guidance.test.ts:74-88` — negative assertions: stage-11 bindings must match `^src/data/services/...` and never contain `_approved`; guidance files must not name `_approved` except the stripped offer-privacy literal `src/offers/<slug>/data/_approved` (87 — the carve-out exists because of page-assembly.md:120).
- `.claude/hooks/tests/writer-proof.test.ts` — live proof harness: plants extracted page data into `src/data/_approved/proof/` (274-281), builds the render scaffold, and uses `src/data/_approved/proof/...` in page-bindings fixtures (365-368).
- `.claude/workflow/scripts/lib/blueprint-fixture.ts` — live fixture WRITER: writes per-page data twice, plain + mirror (272-277: `src/data/_approved/<unit>.json` at 276), and offer data only into `src/offers/<slug>/data/_approved/` (290, 295). Imported by `run-formspark-build-wiring-proof.ts:937` and `check-formspark-capture-cases.test.ts:14`.
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — passes `data_files_path: <site>/src/data/_approved` to the batch manifest at 2287 and stamps the same path in the dispatch objective at 1171. Live consumer-facing path.
- `.claude/skills/dev-build-emdash/test/route-buckets.test.ts:201-210` — fixture strings only: pushes `src/data/_approved/service_locations/*.json` entries into the copied fixture-root-routes page map for one seed-validation test.

## 11. Fixture sites inventory

`.claude/skills/dev-build-astro/test/fixtures/` itself holds only `footer-offices/` cases (corrected-address, empty-lane, missing-address, no-lane, with-business) — none contain `_approved`. Site-shaped fixtures actually live across `test/*/{site,project}` and other skills. Committed `_approved` data trees exist in exactly 5 places:

1. `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/artifacts/site/src/data/_approved` (recorded artifact)
2. `.claude/skills/dev-build-astro/test/approved-page-data/drift/project/src/data/_approved` (the CLI's own fixture)
3. `.claude/skills/dev-build-emdash/test/fixture-root-routes/src/data/_approved`
4. `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/src/data/_approved`
5. `.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-verbatim-status-mirror/project/src/data/_approved`

Everything else with `src/data` has NO `_approved` (verified by walking every `src/data` dir): all canonical-data-source-fixtures projects, extract-template-family-fixtures expected trees, consent-ad-signals cases, script-execution-gate fixtures, check-extracted-entries, lead-trigger projects, mpa-navigation, dev-build-emdash `fixture/` and `fixture-simple-banner/`, all other render-paragraph-coverage kit fixtures, plus hooks-test fixture sites (schema-spine, media-intake, reader-consistency, deferred-gates-enable, finished-site-review recordings, internal-gate-function, unit-outcome). Two fixtures reference `_approved` paths without shipping the folder: `test-verify/kit/fixtures/finished-site-review/buffalo-cut/project/.page-map.json` (claims-only fixture: project holds only .page-map.json + .build-published.json) and `hooks/tests/fixtures/writer-proof/render/site` (scaffold whose pages import `../../data/_approved/proof/*.json`; data copied in at test time).

Proof-host candidates with NO `_approved`: `.claude/skills/dev-build-emdash/test/fixture-simple-banner/` (small full site: src/data/{locations,pages,shared} + analytics, derived-shape paths) or `.claude/skills/dev-build-emdash/test/fixture/` (same shape plus categories/products); within dev-build-astro, `test/mpa-navigation/` is a complete site fixture on plain paths. The kit fixture `pass-verbatim-status-mirror` minus its mirror row is the smallest render-coverage-shaped host.

## 12. Remaining repo-wide `_approved` hits not covered above

- `.claude/skills/admin-emdash-fleet/test/fixtures/export-raw.sql:319` — false positive: `CREATE INDEX idx_comments_approved` (WordPress schema).
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/rewrite/site/src/pages/[family]/[slug].astro:3,5` — live fixture render scaffold: globs `../../data/_approved/*/*.json`; built during client-voice-spine link-4 renders.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/README.md:7` — doc line describing the scaffold's mirror glob.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/hashes-{before,after,post-review,post-sync}.json:23-28` — recorded sha256 manifests keyed on `website/hollow-brook-site/src/data/_approved/...` paths.
- `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/scripts.json:62,185` — recorded stdout `"saved 6 file(s) to _approved/
"` from the capture.
- Immutable recorded transcripts (inert replay input, quote page-assembly.md privacy text or the save command): `client-voice-spine/website/rewrite/0{3,4,5,6,7}-*/transcript-child.jsonl`, `composition-spine/recordings/stage-10/transcript-child.jsonl`, `schema-spine/recordings/worker/transcript-child.jsonl`, `writer-proof/recordings/extract/transcript-child.jsonl`, `finished-site-review/recordings/review-{acceptable,unacceptable}/transcript-child.jsonl` (approved-page-data save), `internal-gate-function/recordings/{fidelity,pre-page}/child-transcript.jsonl` (ls output listing the script name).
- `.claude/hooks/tests/fixtures/writer-proof/render/site/src/pages/proof/{repair,plans}.astro:2` — scaffold pages import `../../data/_approved/proof/*.json` (covered with writer-proof in item 10 but the files themselves are fixtures).
- `.claude/hooks/tests/fixtures/writer-proof/render/site/.page-bindings.json:5,8,15,18` — same fixture's binding claims.
- `.pi-command-logs/command-dee4582e-*.log:1` — session log copy of the internal-gate transcript; transient artifact, not repo content.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md:166` — rewrite-rerun instruction list still includes "approved-page-data save" (line 166; the only skills-doc reference outside dev-build-astro).

## Removal-leaf dependency summary

Live readers/writers that break when the mirror goes away: approved-render-coverage.test.ts (spawns save), client-voice-spine.test.ts link-4 + its capture script + rewrite artifacts/hashes/scripts.json, writer-proof.test.ts + render scaffold, blueprint-fixture.ts + run-formspark-build-wiring-proof.ts (`data_files_path`), offer-privacy run-fixtures.ts + DOC_CONTRACTS pin on page-assembly.md:120, coverage.md Step 4 (both lanes), content-extraction.md:253-255, finished-site-review.md:166, route-pairing.ts/INDEX.md comments, emdash `_approved`-segment shims + fixture-root-routes + route-buckets strings, page-map-data-pairing.test.ts fixture strings, kit fixtures pass-approved-mirror-boundary/pass-verbatim-status-mirror, package.json `test:approved-page-data` (line 105) + its chain entry in `framework:verify:rest-b` (line 202). Negative guards that survive: composition-spine.test.ts:1765, page-data-guidance.test.ts:74-88, page-data-build-entry-docs.test.ts:87-91. No verification-gates.json entry references any of it.
