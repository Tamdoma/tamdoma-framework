# Brief 4 (U4): add-offer schema, media, draft entry, check, receipt and the fixture harness

## 1. Goal
Plan D5, D6, D7, D10, D15, I1, I2, I5. Create `scripts/add-offer.ts` with the check, schema, media and draft-entry steps plus a resumable receipt, and the real-EmDash fixture harness that U5 and U6 reuse. Wave 2, needs U1 (`lib/emdash-api.ts`) and U2 (`lib/offer-content.ts`, `lib/offer-routes.ts`), both landed on your base.

## 2. Numbered acceptance criteria
1. `planOfferSchema(...)` is pure and returns an `OfferSchemaPlan` from `planOfferCollection`. Block type slugs follow `toSchemaSlug(<collection>_<role>)`: offer `spring-sale` with a `body-prose` section gives `spring_sale_body_prose`. The write order in the plan is block types, then the collection, then the fields. `checkSelectOptions` (from `.claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts`) runs on every block type's fields and on the collection field list before any call, and any issue throws `CodedError("NON_STRING_OPTION", …)` with zero requests sent.
2. `applyOfferSchema` creates block types, the collection, then fields through `EmDashApi`, records each step in the receipt, then reads `getManifest()` and requires every created block type slug and the collection slug to be listed (step `manifest_check`).
3. `uploadOfferMedia`: every image of `offerMediaPlan(ctx)` goes through `uploadMedia` then `setMediaAlt`. An image over `IMAGE_SIZE_BUDGET` (from `lib/compare.ts`) throws `IMAGE_TOO_LARGE` before the first upload request. After each upload the returned `contentHash` must equal `"sha1:" + sha1hex(file bytes)`, else `MEDIA_HASH_MISMATCH`. `$media` is not used.
4. `createDraftEntry` calls `buildOfferEntry`, replaces each image reference with the uploaded media reference the same way `fill-local.ts` does for the first offer (read how it maps `media_path`), and calls `createEntry(collection, {slug, status: "draft", data})`. It stores the entry id and `_rev` in the receipt (steps `draft_entry`, `entry_id`).
5. Receipt `add-offer-receipt-v1` is `{offer_slug, collection, steps: [{name, status, ids, rev?, at}], captures_before, captures_after}`, written atomically with `writeJsonAtomic` after every step into `<evidence-dir>/add-offer-receipt.json`. Step names (U5 adds the later ones): `manifest`, `block_types`, `collection`, `fields`, `manifest_check`, `media`, `draft_entry`, `entry_id`. A step marked done is never run again. On resume every done step's ids are read back first (manifest for block types, collection and fields, `getEntry` for the entry). A missing id throws `RECEIPT_DRIFT` and creates nothing.
6. `runAddOfferCheck` throws one named refusal each and creates nothing: `HUB_CHECK_NOT_PASSED` (`hub-check.json` in the evidence dir missing or `pass: false`, or the join prep evidence's `offer_slug` differs from `--offer`), `RUNTIME_NOT_EMDASH` (`deploy.yaml` `worker.runtime` is not `emdash`), `SETUP_NOT_COMPLETE` (an anonymous `POST /_emdash/api/setup/admin` with an empty body and no auth does not answer 400 with `SETUP_COMPLETE` in the body). It writes `add-offer-check.json` on success. Find where join prep writes its evidence and the `deploy.yaml` path from `dev-cf-workers-deploy/scripts/deploy-core.ts` lines 1548-1660 and `libraries/hub-check.ts` (`HUB_CHECK_FILE_NAME`, `HubCheckResult`), and read them with the same helpers, do not redefine the shape.
7. CLI: `bun add-offer.ts <check|schema> --project <p> --workspace <w> --offer <slug> --site-url <url> --evidence-dir <dir> [--composition-maps <dir>]`. `schema` needs `--composition-maps` and runs `check` first, then schema, media and draft entry, as one resumable run. Any other mode word throws an unknown-mode error (U5 adds `routes` and `publish`, so keep mode dispatch a plain lookup, not a switch with flags). The token is read with `resolveSecret("EMDASH_TOKEN")` and passed to `createEmDashApi` (I1). Errors exit non-zero with the error code and `EmDashApiError` fields in the output, never the token.
8. First offer unaffected: with a one-offer site, after the full `schema` run for the second offer, `captureSite` of the first offer's page before and after matches under `compareSites` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`). Record both in the receipt's `captures_before` and `captures_after`. Check the exports of that file and call them unchanged. If its inputs need a built `dist` that the local fixture cannot give, capture through the live local server with `capturePage` (`lib/compare.ts`) for the first offer's route, and say so in your report.
9. Fixture harness `test/helpers/offer-hub.ts` plus `test/fixtures/add-offer/`: each call copies fixtures to a temp dir, builds the project with the existing convert and fill-local flow from `test/landing` so a real local EmDash holds one launched offer collection (`spring-sale`), starts it through `startLocalEmDash` on its own `freePort()` and a unique `localId`, polls the origin up to 180 s, and returns `{origin, token, projectDir, evidenceDir, stop()}`. The token is the dev-bypass token (see `test/fill-local.test.ts`). The fixture holds a second offer source `autumn-promo`: a custom composition (`page: "/autumn-promo"`) with two sections (one `body-prose`, one section with a single image), the data file `src/offers/autumn-promo/data/pages/autumn-promo.json`, one image under `public/`, and two variants in a `variants.ts` like `spring-sale`. Also write `hub-check.json` (pass true), `deploy.yaml` with `worker.runtime: emdash` and the join prep evidence file the check reads into the project so `check` passes by default. No recorded or replayed responses.
10. Tests in `test/add-offer.test.ts`, each failing for one named reason (extend nothing, new file): plan order and the `spring_sale_body_prose` slug pair (pure, no server); non-string select option refused before the first POST (assert zero requests, use a stub server or the real server with a request counter in front, your choice, say which); each of the three check refusals (`SETUP_NOT_COMPLETE` runs against the real server only if the real server can honestly answer it, else against a minimal `Bun.serve` that returns the real EmDash status and body shape you captured from a real call, and you state that in the report); full schema+media+draft run on the real fixture then `GET /manifest` lists every new slug; first offer's page unchanged (criterion 8); `contentHash` equals `sha1:`+sha1 of the file; an image over 20 MB fails before any upload request; stop after `draft_entry`, resume creates no second block type, collection or entry (count them through `listCollections` and `listEntries`); a receipt id the site no longer returns (remove the collection through the site's own admin delete in the test setup, not through this leaf) stops with `RECEIPT_DRIFT`.
Per-test timeout 900 s, the way `fill-local.test.ts` is run.

## 3. Read-first list
- `.claude/skills/dev-build-emdash/scripts/lib/emdash-api.ts`, `offer-content.ts`, `offer-routes.ts`, `block-mapping.ts`, `compare.ts`, `step-record.ts`, `labels.ts`.
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` lines 260-330, 396-420, 600-640 (how `ContentContext`, `rows`, `boundary`, labels and sections are assembled for an offer: copy that glue, do not edit build-seed), `fill-local.ts` (media reference mapping, `listCollection`), `launch-core.ts` (`CodedError`, `cliMain`, `writeJsonAtomic` use, how scripts read env).
- `.claude/skills/dev-build-emdash/test/fill-local.test.ts`, `test/helpers/index.ts`, `test/landing/` (the `spring-sale` offer and its `variants.ts`).
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`, `schema-slug.ts`, `.claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts` (`checkSelectOptions`).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` 1548-1660, `libraries/hub-check.ts`, `libraries/unchanged-output.ts`.
- `.claude/skills/dev-build-emdash/subroutines/add-offer/add-offer-check.md` and `add-offer-schema.md` (the docs for your CLI).
- Plan `plan.md` D5-D7, D10, D15, I1-I5 (path above in the plan).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
New: `.claude/skills/dev-build-emdash/scripts/add-offer.ts` exporting `planOfferSchema`, `applyOfferSchema`, `uploadOfferMedia`, `createDraftEntry`, `runAddOfferCheck`, the types `OfferSchemaPlan` and `AddOfferReceipt`, and the CLI. New `test/add-offer.test.ts`, `test/helpers/offer-hub.ts`, `test/fixtures/add-offer/`.
Owned paths: exactly those. Shared test resource: your own local EmDash per test (own copy, own port, own `localId`). Nothing else runs in this wave. U5 extends `add-offer.ts` next, so export what it needs (the receipt read/write helpers, the api factory, the context builder) as small named functions instead of burying them in `main`.
Use existing helpers: `CodedError` (offer-content), `writeJsonAtomic`, `recordStep` if it fits the receipt, `resolveSecret`, `registerSecret`, `toSchemaSlug`. No new abstraction beyond these exports.

## 5. Do-not, reasons and exceptions
- Do not edit `emdash-api.ts`, `offer-content.ts`, `offer-routes.ts`, `build-seed.ts`, `write-profile.ts`, `fill-local.ts`, or any `dev-cf-workers-deploy` file: wave 1 landed them and U5/U6 depend on their shape. Exception: a real defect you prove with a failing test and report. Then make the smallest fix in its own commit-less change and list it in section 8. If the fix needs an interface change, return a mismatch instead.
- Do not add a DELETE call, a retry or a fallback: the design forbids DELETE and a failed call must stop the run with full context. Exception: none. Setup deletes in tests go through the site's own admin API, not `EmDashApi`.
- Do not record or replay EmDash responses. Exception: one minimal stub for criterion 10's `SETUP_NOT_COMPLETE` case, built from a response you captured from a real call.
- Do not write `routes`, `publish` or end-offer logic: U5 and U6 own them.
- Never open, print, append to or write `.env` or `.env.*`. Use the dev-bypass token for fixtures, as `fill-local.test.ts` does.
- Use `$TMPDIR` for temp files and delete leftovers. Stop every dev server you start (the harness `stop()` plus an `afterEach`).
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.
Reasons and exceptions above stay attached to each exclusion.

## 6. Ordered steps
1. Harness and fixtures (criterion 9), prove they start a real server with `spring-sale`.
2. Tests first (criteria 1, 6 pure cases, red), then `planOfferSchema` and `runAddOfferCheck`.
3. `applyOfferSchema`, `uploadOfferMedia`, `createDraftEntry`, receipt and resume (criteria 2-5), each with its real-server test first.
4. CLI (criterion 7) and the first-offer-unchanged proof (criterion 8).
5. Run the changed-tests command. Run each real-server test file once, not in loops.
Advisory size: 6 files and a fixture folder, under 100 turns.

## 7. Commands
`bun install --frozen-lockfile` first. Then:
`bun test ./.claude/skills/dev-build-emdash/test/add-offer.test.ts --timeout 900000`
`bun test ./.claude/skills/dev-build-emdash/test/unit ./.claude/skills/dev-build-emdash/test/write-profile.test.ts ./.claude/skills/dev-build-emdash/test/build-seed.test.ts`
`AKROGON_BASE=ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f bun run hooks:parity && bun run contracts:verify`
Run the strict typecheck on your new files with the same flags `skills:typecheck` uses (see `package.json`). Record wall time for the real-server run.

## 8. Done-when, evidence and report
Every criterion proven, pasted output. Commit only your chunk with a plain message, no co-author or attribution line, and return the commit ID.
Changed files and reasons: <paths and why>
Tests run: <commands, results, wall time>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
