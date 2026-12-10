# Website lane recordings

FIXTURE data for the website-writing-brief replay tests. Hollow Brook Physical Therapy is an invented business. Never publish it.

- `business/` is based on the chart fixture `issues/chart/client-voice-writing/fixtures/website/business/`. Prep carries the homepage review from `customers/google-reviews-by-page.md` and allocates the Summit area rows from `facts/local.md`.
- `inputs/` holds the FIXTURE IA (a `## Page Hierarchy` tree), the page plan stamped from it by `stampPlan`, wireframes, meta mapping and batch objective for six pages (home, services hub, new patients, sports injury service, Summit location, contact), plus the refine inputs.
- `inputs/rewrite/` holds the rewrite case's FIXTURE inputs: a six-page IA tree, its stamped page plan, a meta mapping with an H1 column, a wireframes set for the six routes with one page brief per service route, the rewrite and extraction objectives, the extraction seed (composition maps, component map with `.astro` stubs, extraction assignments), the site seed (extraction manifest, meta lookup, a render scaffold that prints every string of `src/data/_approved/<family>/<slug>.json`), and the saved-source edits that add the `sports-injury` and `summit` tokens.
- `inputs/spec-sections/` holds the spec-sections case's FIXTURE inputs: a three-page IA (home, sports injury service, privacy), its stamped page plan, a meta mapping with an H1 column, wireframes whose service list has 18 sections opening on `hero-centered` and whose legal list opens on `hero-minimal`, and a `business/` overlay that adds an effective date for legal pages and a `customers/google-reviews-by-page.md` row for the service route.
- `inputs/unique-pages/` holds the unique-pages case's FIXTURE inputs: a four-page IA for Larkspur Pest Control, an invented pest-control business in Summit, NJ (home, the bed bug service page, and two town pages for New Providence and Chatham under it), its stamped page plan (the service page is `city_service` holding `service/bed-bugs` and `city/summit/bed-bugs`, each town page is `city_service` with its `area` and no service key), a meta mapping with an H1 column, wireframes (an 18-section service list, an 8-section town list with one page brief per town naming its `area`, and a short home), and a whole `business/` folder that replaces `business/` for this case. Its `facts/local.md` copies the New Providence and Chatham entries from `../local/recording/snapshots/s1/business/facts/local.md`.
- `<case>/` holds one real capture per case: `meta.json`, one numbered folder per session (handoff, session record, child transcript, hook captures, return text), `scripts.json` (real script runs and their output) and `artifacts/workspaces/website/` (the consumer's deliverables, unit specs, logs and handoffs). The consumer root is written as `<consumer>`.

Replayed by `.claude/hooks/tests/client-voice-spine.test.ts` (stage 3 and 4 website cases), `.claude/hooks/tests/website-writer-voice.test.ts` and `.claude/hooks/tests/website-rewrite.test.ts` (the `rewrite` case). The `spec-sections` case is replayed by the client-voice-spine stage 4 spec-sections describe, and the `unique-pages` case by its unique-pages describe.

## Recapture

Each case runs on a clean, committed tree and builds its own scratch consumer under `<evidence-root>/<case>-<pin>`, where `<evidence-root>` is `--evidence-root`, then `$AKROGON_EVIDENCE`, else a fresh mkdtemp under `os.tmpdir()` printed at run start. Cleanup and the absence check run on success and on failure. Live runs need an operator grant.

```bash
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case stop
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case neutral
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case refine+repair
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case rewrite
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case spec-sections
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case unique-pages
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case no-voc
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case no-voc-approved
```

`spec-sections` runs alone on its own inputs and runs the happy lane (prep, batch-lane create, one write slot, sync, verify). Recapture it when its inputs, the write-content unit files, `libraries/writer-brief.md`, `kit/quickref.md` or `kit/contracts.md` change.

`unique-pages` runs alone on its own inputs and runs the happy lane. Prep runs without `voc/research.md`, with `no_customer_words_approval`. Recapture it when its inputs, the write-content unit files, `libraries/writer-brief.md`, `kit/contracts.md` or `scripts/carry-wireframe-briefs.ts` change.

`rewrite` runs alone and builds its consumer under a `selected-page-rewrite-` mkdtemp (or the `--evidence-root`/`$AKROGON_EVIDENCE` root, which counts as caller-named) at `<root>/rewrite-<pin>`; its absence check also requires that root to be gone unless the root came from `--evidence-root` or `$AKROGON_EVIDENCE`. After the writer sync it plants one sentence of at least 12 words (the `find-repeated-passages.ts` floor, so the review's `--units` evidence lists it) from untouched `pelvic-floor` into `sports-injury` and runs a `write-review-copy` route `website` review session (`review`) on the writer dispatch set, with `check-review-edit` record and check `--units`, before the extraction rewrite. It records `artifacts/site/` (extraction manifest, outcomes, page JSON, rendered HTML), `hashes-before.json` / `hashes-post-sync.json` / `hashes-after.json` and `plants.json` (the planted unit, source unit, section and sentence) beside the usual layout.

`refine` and `repair` seed from the `happy` recording. `refine+repair` runs both in one consumer, so `repair` continues from the live refine state and each case still gets its own recording folder. The refine inputs (`inputs/refine/`) are built from the recorded happy homepage, and the repair finding (`inputs/repair/`) quotes the approved block the refine writer sync writes, so recapturing `happy` means rebuilding both before recapturing `refine+repair`.

The refine inputs carry three client annotations: `hb-a1` replaces a whole hero line, `hb-a2` extends a phrase inside a longer passage, and `hb-a3` renames three section headings, one replacement each.

`refine` records two sessions: mockup-refine, which records the approved literals and never writes the writer page, then the write-content `apply-change` writer sync, which writes them inside the approved marker. The driver then runs the blueprint's refine coverage on `final.html` and records it in `scripts.json`.
