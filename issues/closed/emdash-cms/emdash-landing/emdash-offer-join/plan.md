# Plan: emdash-offer-join

Slug `emdash-offer-join`. Phase `plan.synthesis`, slot A. Debate off: direct synthesis from brief, locked design and live surfaces in the worktree.
Both blockers are in the worktree: `offer-join-deploy` (join prep, bring_up, `hub-check.ts`, `unchanged-output.ts`) and `emdash-launch` (`launch-core.ts`, extension `emdash-cms`). No dependency forces an ordering beyond the waves below.

## Notes for review (brief/design vs live code)

- N1 Paths: the design names `emdash-kit` and `emdash-conversion` files by their old leaf names. Live paths: `schema-slug.ts`, route patterns and `worker-redirects.ts` are in `.claude/skills/dev-build-astro/kit/emdash/`. `checkSelectOptions` is exported from `.claude/skills/dev-build-astro/scripts/verify-emdash-seed.ts`. `mapSectionsToSchema` is in `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts`, and `capturePage` and `comparePages` are in `scripts/lib/compare.ts`. `captureSite`, `compareSites` and `hub-check.ts` are in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/`. Call all of them unchanged.
- N2 REST client: no `emdash-api.ts` exists. `content-update.ts` has a private `authedJson` for content and menus only. The live scripts folder is `scripts/lib/`, so the client goes to `scripts/lib/emdash-api.ts` (the design says `scripts/libraries/`). `content-update.ts` is left alone (scope).
- N3 Route file path: brief criterion 7 says `src/pages/<slug>/index.astro`. The first-offer conversion (`write-profile.ts:549`) and the static fixture write `src/pages/<slug>.astro`. The brief wins because it is a testable criterion (D8). The old static file is deleted in the same commit so no route conflict exists. Offer 1 and later offers then differ in file shape, with the same URLs.
- N4 Receipt path: brief path `.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/…`. `validate-spec-path.ts` extracts category `emdash`, which is not in the known-agent list. Scripts write through Bun and are not path-gated, but a `produces:` declaration is checked by `hooks:verify` (lesson 2026-09-12 orchestrator-path-allowlist). U3 declares no `produces:` for these receipts unless `hooks:verify` passes with it. Do not change the brief's path.
- N5 Join gate on an EmDash hub: `deploy-core.ts:1617-1631` builds `dist` at the live and candidate commits and compares routes. This leaf's route commit changes only the offer's own declared routes. Whether the gate behaves on an EmDash build is not proven locally. Criterion 10 proves it. If it fails for `offer-join-deploy` code, that is outside this leaf's repair scope (D14).
- N6 `applyOfferEnd` gets a fourth `deps` parameter (`joinDeploy`, `writeWorkerTable`) that the design signature lacks. The off-site target needs a deploy step. The three-parameter call stays valid for `on_site` and `gone`.
- N7 `add-offer.ts` is edited by two units in different waves (U4 then U5), never in the same wave.

## Credentials (checked by name, values never read)

Checked with `bun --env-file=.env -e '…'` printing present/absent.
- Worktree `.env`: absent for every name. The worktree has no `.env`.
- Registered checkout `/home/ivan/Work/infra/tamdoma/framework/.env`: `EMDASH_TOKEN`, `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`, `TAMDOMA_EMDASH_ADMIN_EMAIL`, `TAMDOMA_EMDASH_FOOTER_LABEL`, `TAMDOMA_EMAIL_SENDER_DOMAIN`, `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`: all present.
- No blocker. Every script that needs values runs as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <script>`. Nothing opens, prints or edits any `.env*` file, including `.env.example`.
- Not checked: the hub hostname on a Tamdoma zone for criterion 10. The design gives no variable name. U7 reads it from the deploy-accounts registry as `emdash-launch` does. If no name resolves, U7 writes the blocker and runs `akrogon phase emdash-offer-join failed` (human-only prerequisite).
- `EMDASH_TOKEN` in the registered `.env` belongs to an existing site. The criterion 10 hub gets its own token from its own launch, written to the hub project's `.env`, never to the framework `.env`.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `learnings/LESSONS.md`
- `.claude/skills/dev-build-emdash/SKILL.md`, `kit/quickref.md`, `subroutines/launch/first-boot.md` (subroutine doc shape)
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` (offer plan at 546-552, 643-651, media plan 852), `write-profile.ts` (offer routes 547-552), `fill-local.ts`, `content-update.ts:300-345` (REST error shape), `launch-core.ts` (`CodedError`, `commitExactFiles` use, `cliMain`), `lib/block-mapping.ts`, `lib/compare.ts`, `lib/step-record.ts`
- `.claude/skills/dev-build-emdash/test/landing/` (spring-sale offer fixture), `test/helpers/`, `test/fill-local.test.ts`, `test/e2e.spec.ts`
- `.claude/skills/dev-build-astro/kit/emdash/` (`pattern-emdash-offer-route.astro`, `pattern-emdash-offer-variant-route.astro`, `schema-slug.ts`, `worker-redirects.ts`, `pattern-emdash-worker.ts`, `local-dev.ts`), `scripts/verify-emdash-seed.ts`, `test/emdash-kit/worker-response.test.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (join prep 1548-1660), `libraries/hub-check.ts`, `libraries/unchanged-output.ts`, `SKILL.md` Join Mode
- `.claude/extensions/emdash-cms/extension.yaml` and `extension.md`, `.claude/schemas/extension.schema.yaml`, `.claude/hooks/tests/extension-verify-gates.test.ts`, `extension-selection-flow.test.ts`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (extension_points at 188, phase table 355-362, bringup 839-893)

## Decisions

- D1 Extension `emdash-add-offer` (`activation_mode: insert-or-skip`, `nesting: forbidden`, `contributions: []`) has exactly the six design phases in order. 1 `emdash-add-offer-check` (`dev-build-emdash`, route `add-offer-check`, `checkpoint: false`). 2 `emdash-add-offer-schema` (route `add-offer-schema`, false). 3 `emdash-add-offer-routes` (route `add-offer-routes`, false). 4 `emdash-add-offer-prep` (`dev-cf-workers-deploy`, `scope: prep`, `checkpoint: true`, inputs bind `offer_slug`). 5 `emdash-add-offer-bringup` (`dev-cf-workers-deploy`, `scope: bring_up`, false). 6 `emdash-add-offer-publish` (route `add-offer-publish`, false). Phase names are unique across all extensions.
- D2 Attach: `advertising-landing-page.md` `extension_points` gets a second entry `after_phase: deployment-bringup`, `extension_ids: [emdash-add-offer]` beside the existing `analytics-apply-execute` entry. Prose and Phase Index name it. A non-EmDash walk and a first-offer EmDash walk are unchanged (the extension is skipped when not selected).
- D3 One REST client `scripts/lib/emdash-api.ts`: typed methods `listCollections`, `getManifest`, `createBlockType`, `createCollection`, `updateCollection`, `createField`, `uploadMedia`, `setMediaAlt`, `createEntry`, `getEntry`, `listEntries` (pages until no `nextCursor` key), `previewUrl`, `publish`, `unpublish`, `createRedirect`. The token comes from `resolveSecret("EMDASH_TOKEN")` (`secret-env`), never logged. Writes send `X-EmDash-Request: 1`. Errors are one `EmDashApiError` carrying method, path, status, EmDash code and the first 500 bytes of the body (same fields as `content-update.ts`). No retry, no fallback: every call hits the site once and a failure stops the run. There is no `delete*` method, so no DELETE can be sent.
- D4 Offer content mapping is shared with the first-offer conversion. `build-seed.ts` and `write-profile.ts` already map an offer's `src/offers/<slug>/data/pages/<slug>.json` and composition map into a schema plan and entry data, and generate its route files. U2 moves that logic unchanged into `scripts/lib/offer-content.ts` (`planOfferCollection`, `buildOfferEntry`, `offerMediaPlan`) and `scripts/lib/offer-routes.ts` (`offerRouteWrites`, `offerRouteRules`). Both old scripts call the moved code, with their tests as the guard. `add-offer.ts` calls the same code. This avoids a second copy of the mapping rules.
- D5 `planOfferSchema(offerData, blockMap, language)` is pure. It calls `mapSectionsToSchema({collection: toSchemaSlug(offer_slug), urlPattern: "/" + slug, group: "Offers", …})`, so block type slugs are `toSchemaSlug(<collection>_<role>)` (`spring_sale_body_prose` for `spring-sale` + `body-prose`). `group` is `OFFER_GROUP` from `build-seed.ts` (the landing group), `supports` includes `seo`, labels come from the client's working-language catalog (`detectLang`, `labels/`). Hero and footer are fixed fields and every other section a block (mapping rule, unchanged). `checkSelectOptions(fields)` runs on every block type's fields and on the collection field list; any issue throws `NON_STRING_OPTION` before the first POST. The write order is block types, then the collection, then fields (a blocks field naming a missing block type fails `BLOCK_TYPE_NOT_FOUND`).
- D6 Receipt `add-offer-receipt-v1` is `{offer_slug, collection, steps: [{name, status, ids, rev?, at}], captures_before, captures_after}`. It is written atomically (`writeJsonAtomic`) after each step. Step names: `manifest`, `block_types`, `collection`, `fields`, `manifest_check`, `media`, `draft_entry`, `entry_id`, `route_commit`, `preview_compare`, `publish`, `served_checks`. On resume every done step's IDs are read back (manifest or `GET /content/{slug}/{id}`) before the next step. A missing ID throws `RECEIPT_DRIFT` and creates nothing. A step marked done is never re-run.
- D7 Media: every image of the offer goes through `POST /_emdash/api/media` then `PUT /_emdash/api/media/{id}` `{alt}`. An image over `IMAGE_SIZE_BUDGET` (20 MB, from `lib/compare.ts`) throws `IMAGE_TOO_LARGE` before any upload. After upload the stored `contentHash` must equal `"sha1:" + sha1hex(file bytes)` or the step throws `MEDIA_HASH_MISMATCH`. `$media` is not used (SSRF guard).
- D8 Routes: `add-offer-routes` writes through `offerRouteWrites`: `src/pages/<slug>/index.astro` and `src/pages/<slug>/v/[variant].astro` from the kit patterns (import depth adjusted for the extra folder), and the two `routeRules` lines in `astro.config.mjs`. It deletes the offer's static page files (`src/pages/<slug>.astro` or `src/pages/<slug>/index.astro` when static, and the static variant route). `writeOfferEntryId` writes `offers[toSchemaSlug(slug)]` into `src/emdash/entry-ids.json`, keeps every other key, records the ID in the receipt, and on resume requires the same ID (`ENTRY_ID_CONFLICT` otherwise). One commit via `commitExactFiles` holds the route files, the deleted static files, `astro.config.mjs` and `entry-ids.json`. A test asserts no file under `src/components/` or `src/layouts/` calls `Astro.cache.set`.
- D9 Deploy: phases 4 and 5 are the existing join prep (push checkpoint) and join bring_up of `dev-cf-workers-deploy`, called with the bound `offer_slug`, not re-implemented here. This leaf calls them through the extension phases and, in the real run, through the same scripts. `hub-check.json` and join prep evidence are the inputs of phase 1.
- D10 Phase 1 `add-offer-check` throws one named refusal each: `HUB_CHECK_NOT_PASSED` (`hub-check.json` missing or `pass: false`, or join prep evidence `offer_slug` differs from the bound slug), `RUNTIME_NOT_EMDASH` (`deploy.yaml` `worker.runtime` is not `emdash`), `SETUP_NOT_COMPLETE` (anonymous `POST /_emdash/api/setup/admin` on the hub domain is not 400 with `SETUP_COMPLETE` in the body). The POST sends an empty body and no auth. It never creates anything.
- D11 Preview compare: `POST /content/{collection}/{id}/preview-url` returns a relative `url`. It is resolved against the hub base URL and each variant route is loaded with the same `_preview` value. Playwright (headless Chromium, trace on, no video) loads each and requires `cache-control: private, no-store`. `capturePage` captures each. The approved side is the static build of the same routes from the pre-run commit (the join prep's live `dist`, served locally). `comparePages(emdash, approved)` runs unchanged. Any issue throws `PREVIEW_MISMATCH` before publish and keeps both captures and the trace in the evidence folder.
- D12 Publish: `GET /content/{collection}/{id}` for the current `_rev`, then `POST …/publish` `{_rev}`. Evidence records entry ID, `_rev` and `updated_at` (never `published_at`). Served checks: anonymous `GET /<slug>` and each variant path return 200 and match the static capture. Every running offer's routes return 200 and match the `captureSite` taken before the run (`compareSites`, offer's own routes declared). They poll up to 60 s.
- D13 `end-offer` (`scripts/end-offer.ts`): `planOfferEnd(offer, target)` is pure and discriminated on `EndTarget`. Sources are `/<slug>` plus each `/<slug>/v/<variant>` read from `variant-manifest.json`, one source per path. `applyOfferEnd(plan, api, receipt, deps)` writes `end-offer-receipt-v1` after each step, in this order: ads-stopped confirmation, list published entries, redirects (`on_site` and `gone` through `createRedirect` with `type 301` plus destination or `type 410` and no destination, `groupName: offer-end-<slug>`; `off_site` through `deps.writeWorkerTable` plus `deps.joinDeploy`), unpublish every published entry, `updateCollection {hidden: true}`, read-back. A run without `--confirm-ads-stopped` throws `ADS_NOT_CONFIRMED` before any call. `endedChecks` runs only after unpublish. The disclaimer and privacy routes are never sources.
- D14 Repair scope for the real run: this leaf's code only. Each fix has a fail-first test, then reruns from the receipt's last verified step. A defect in `offer-join-deploy`, `emdash-launch`, `emdash-kit` or `emdash-conversion` code outside D4's moved functions is not fixed here: the implementer writes it down and stops with `akrogon phase … failed`. Final proof is a run at the final commit.
- D15 Tests use real EmDash. Each fixture test run copies the fixture to a temp dir and starts its own `startLocalEmDash` with a unique port and `localId`, so no two units share a running site. Responses are never recorded or replayed. Off-site end target: the Worker table is checked through `matchWorkerRedirect` and the real kit `worker.ts` under pinned workerd (`worker-response.test.ts` pattern, lesson 2026-09-30 worker-redirect-runtime-parity). `astro dev` alone does not run the custom Worker.

## Needed interfaces

Used unchanged: `mapSectionsToSchema`, `capturePage`, `comparePages`, `IMAGE_SIZE_BUDGET`, `toSchemaSlug`, `checkSelectOptions`, `captureSite`, `compareSites`, `HUB_CHECK_FILE_NAME`, `startLocalEmDash`, `matchWorkerRedirect`, `commitExactFiles`, `resolveSecret`, `writeJsonAtomic`, `recordStep`, `CodedError`.

New (all in `.claude/skills/dev-build-emdash/scripts/`):
- `lib/emdash-api.ts`: `EmDashApi` (D3), `EmDashApiError`.
- `lib/offer-content.ts`, `lib/offer-routes.ts` (moved code, D4).
- `add-offer.ts`: `planOfferSchema`, `applyOfferSchema`, `uploadOfferMedia`, `createDraftEntry`, `writeOfferEntryId`, `previewCompare`, `publishEntry`, `servedChecks`, `runAddOfferCheck`, and a CLI `bun add-offer.ts <check|schema|routes|publish> --project … --workspace … --offer …` that the four routes call.
- `end-offer.ts`: `planOfferEnd`, `applyOfferEnd`, `endedChecks`, and a CLI.
- Types: `OfferSchemaPlan`, `AddOfferReceipt`, `EndTarget`, `OfferEndPlan`, `EndOfferReceipt`, `EndOfferDeps`, `ServedResult`.

## Checklist by wave

A unit's tests run with `bun test ./<path>` (the `./` prefix is required). Units in one wave have disjoint owned paths, no shared test resource and no dependency on each other.

### Wave 1 (3 units)

- U1 REST client. Owns `scripts/lib/emdash-api.ts`, `test/unit/emdash-api.test.ts`. Needs: none. Shared resource: none.
  - [ ] D3 methods typed, no delete method, `X-EmDash-Request` on writes, error carries method/path/status/code/body.
  - [ ] Unit tests: header on writes only, `listEntries` pages until `nextCursor` is absent and throws on a partial listing, token never in an error message, a non-2xx throws `EmDashApiError` (tested against a `Bun.serve` stub of HTTP behavior only: this proves the client's own request shape, not EmDash behavior, which U4 and U6 prove on real EmDash).
- U2 Shared extraction. Owns `scripts/build-seed.ts`, `scripts/write-profile.ts`, `scripts/lib/offer-content.ts`, `scripts/lib/offer-routes.ts`, `test/unit/offer-content.test.ts`, `test/unit/offer-routes.test.ts`. Needs: none. Shared resource: none.
  - [ ] D4: functions moved with no behavior change. Existing `test/build-seed.test.ts`, `test/write-profile.test.ts`, `test/unit/block-mapping.test.ts` pass unmodified.
  - [ ] `offerRouteWrites` supports the `index.astro` shape with correct import depth (D8) and returns the delete list for static pages. The first-offer path (`<slug>.astro`) still produces the same bytes (existing write-profile tests).
  - [ ] New unit tests for the moved functions, including `spring-sale` + `body-prose` slug pair.
- U3 Wiring and extension. Owns `.claude/extensions/emdash-add-offer/extension.yaml`, `extension.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/skills/dev-build-emdash/SKILL.md`, `kit/quickref.md`, `subroutines/add-offer/add-offer-check.md`, `add-offer-schema.md`, `add-offer-routes.md`, `add-offer-publish.md`, `subroutines/end-offer/end-offer.md`, `.claude/hooks/tests/extension-selection-flow.test.ts`, `package.json`. Needs: none. Shared resource: none.
  - [ ] D1/D2: manifest, `extension.md` with Phase Contracts and Coverage table over the six phases, blueprint attach entry, prose and Phase Index rows (landing blueprint only).
  - [ ] SKILL.md: routes `add-offer-check`, `add-offer-schema`, `add-offer-routes`, `add-offer-publish`, `end-offer` mapped to the subroutine files, Subroutines and Routes tables extended, `offer_slug`, `site_url`, `end_target` inputs where the new routes need them. Each subroutine doc states its one script call, evidence path and refusal codes without restating rules the script owns.
  - [ ] `extension-selection-flow.test.ts`: splice case (six phases inserted right after `deployment-bringup`, each route resolves) and a not-selected unchanged case.
  - [ ] `package.json`: `test:emdash-offer-join` running `test/add-offer.test.ts`, `test/end-offer.test.ts`, `test/unit/emdash-api.test.ts`, `test/unit/offer-content.test.ts`, `test/unit/offer-routes.test.ts`, wired exactly like `test:emdash-launch` is wired.
  - [ ] Done when `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` and `extension-selection-flow.test.ts` pass, and `bun run skills:scan` has no new finding.

### Wave 2 (1 unit; needs U1, U2)

- U4 Schema, media, draft entry, receipt and the fixture harness. Owns `scripts/add-offer.ts` (create), `test/add-offer.test.ts`, `test/helpers/offer-hub.ts`, `test/fixtures/add-offer/` (second-offer sources, one offer collection preloaded by the existing convert and fill-local flow from `test/landing`). Needs: U1, U2. Shared resource: local EmDash fixture (own copy, own port per run, D15).
  - [ ] `planOfferSchema` (D5), `applyOfferSchema`, `uploadOfferMedia` (D7), `createDraftEntry`, `runAddOfferCheck` (D10), receipt write and resume (D6).
  - [ ] Harness starts a real EmDash that already holds one offer collection (`spring-sale`) and a second offer source (`autumn-promo`, two sections, one image, two variants).
  - [ ] Tests, each failing for one named reason: plan order (block types, collection, fields); `spring-sale`/`body-prose` slugs; non-string option refused before the first POST (assert zero requests); each of the three check refusals; full schema+media+draft run on the fixture then `GET /manifest` lists every slug; first offer's served page unchanged under `captureSite`/`compareSites`; `contentHash` equals `sha1:`+sha1 of the file; image over 20 MB fails before any upload request; stop after `draft_entry`, resume creates no second block type, collection or entry; a receipt ID the site no longer returns (collection removed through the site's own delete in the test setup, not through this leaf) stops with `RECEIPT_DRIFT`.

### Wave 3 (2 units; need U4)

- U5 Routes, preview, publish. Owns `scripts/add-offer.ts` (extend), `test/add-offer-publish.test.ts`. Needs: U1, U2, U4. Shared resource: local EmDash fixture (own copy).
  - [ ] `writeOfferEntryId`, route generation and the one commit (D8), `previewCompare` (D11), `publishEntry` and `servedChecks` (D12), CLI modes `routes` and `publish`.
  - [ ] Tests: route files generated from the kit template with `entryIds.offers[toSchemaSlug(slug)]`; no component or layout calls `Astro.cache.set`; first offer's ID unchanged in `entry-ids.json`; stop after the entry-ID write resumes with the same ID and writes no second one; `ENTRY_ID_CONFLICT` on a changed ID; preview compare with one matching and one changed block (changed block stops before publish, both captures kept); publish records `_rev` and `updated_at`; served checks pass for the new and the running offer on the fixture.
- U6 End offer. Owns `scripts/end-offer.ts`, `test/end-offer.test.ts`. Needs: U1, U4 (harness only). Shared resource: local EmDash fixture (own copy).
  - [ ] D13: `planOfferEnd`, `applyOfferEnd`, `endedChecks`, CLI, `ADS_NOT_CONFIRMED`.
  - [ ] Fixture: a two-offer site whose ended offer has two real variants, run for each target (`on_site`, `off_site`, `gone`). Asserts: each variant path answers the chosen end; the redirect exists before the first unpublish call; the request log holds no DELETE; each unpublished entry reads back by ID as a draft; `GET /schema/collections` still lists the hidden collection; a stopped run resumes from the receipt with no second redirect; the disclaimer route and the privacy route still return 200; the sitemap no longer lists `/<slug>` or its variants; the running offer matches its earlier `captureSite`.

### Wave 4 (1 unit; needs U5, U6)

- U7 Real hub run, cleanup, final proof. Owns the leaf's `implementation/hub-run/` evidence folder (registered checkout, not the worktree), plus any in-scope repair under the `emdash-offer-join`-owned paths above. Needs: U3, U5, U6. Shared resource: the Tamdoma Cloudflare account, GitHub org and the hub hostname (nothing else uses them in this wave).
  - [ ] Credential presence check by name for the hostname variable (see Credentials). Absent: `akrogon phase … failed` with the exact operator action.
  - [ ] Provision the hub from a two-offer-capable landing fixture through `emdash-cms` (`launch-preflight`, `convert`, `launch`, `first-boot`) and baseline `deployment-go-live`, with the env file passed as `--env-file`. Take `captureSite` of the hub.
  - [ ] Run `emdash-add-offer` phases 1 to 6 for the second offer. Keep `add-offer-receipt.json`, the manifest read, the preview-compare trace and the served-page captures.
  - [ ] Run `end-offer` on that second offer with target `gone`, with `--confirm-ads-stopped`. Keep `end-offer-receipt.json` and the served checks.
  - [ ] Cleanup: delete the Worker, custom domain, D1, R2 buckets, KV namespace, GitHub repo and Builds trigger, and prove each delete by listing. Evidence of the listing is kept.
  - [ ] Final proof: a rerun of the real flow at the final commit if any repair landed after the first pass.

## Docs affected

- Agent docs (one line each): `.claude/extensions/emdash-add-offer/extension.md` (new, Phase Contracts), `.claude/skills/dev-build-emdash/SKILL.md` (routes, tables, inputs), `.claude/skills/dev-build-emdash/kit/quickref.md` (new libs and routes), five subroutine docs under `subroutines/add-offer/` and `subroutines/end-offer/` (new), `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (attach point, prose, Phase Index). Lesson check: grep each changed doc for every claim describing the changed surface, not one sentence (2026-09-26).
- Human docs: none affected. `emdash-integration.md` is the chart intake note, not user documentation.
- Not touched: `.env.example` (no new variable names), `.claude/hooks/` source.

## Done-criteria to proof

Size is the cost of one run. Rerun trigger names what makes a rerun necessary.

| # | Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Extension files, attach entry, production registry | `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts ./.claude/hooks/tests/extension-selection-flow.test.ts` | bad phase name, unresolved `route:`, missing Coverage row, attach point to an unknown phase | seconds | any edit to extension, SKILL.md routes or the blueprint |
| 2 | Three named refusals | `bun test ./.claude/skills/dev-build-emdash/test/add-offer.test.ts -t refusal` | check passes with a failed hub check, static runtime or incomplete setup | minutes (fixture start) | `add-offer.ts` check code |
| 3 | Schema plan, slugs, options guard | `bun test ./.claude/skills/dev-build-emdash/test/add-offer.test.ts ./.claude/skills/dev-build-emdash/test/unit/offer-content.test.ts` | wrong write order, `spring_sale_body_prose` slug drift, a non-string option reaching a POST | minutes | `block-mapping.ts`, `schema-slug.ts`, `verify-emdash-seed.ts` or `offer-content.ts` change |
| 4 | Full schema run, manifest, first offer unchanged | `bun test ./.claude/skills/dev-build-emdash/test/add-offer.test.ts -t "second offer"` | missing slug in manifest, first offer's served page changed | minutes | `add-offer.ts`, `emdash-api.ts`, fixture |
| 5 | Media hash, alt, 20 MB | same file, `-t media` | wrong hash, alt not set, oversize uploaded | minutes | `emdash-api.ts` media code |
| 6 | Receipt resume and drift | same file, `-t "resume\|drift"` | a second block type, collection or entry on resume, a missing ID ignored | minutes | receipt code |
| 7 | Route files, entry-ID file, cache rule | `bun test ./.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts -t "routes\|entry-id"` | cache call in a component, first offer's ID lost, second ID written | minutes | `offer-routes.ts`, kit route patterns |
| 8 | Preview compare | same file, `-t preview` | a changed block reaches publish, wrong cache header accepted | minutes | `lib/compare.ts`, `add-offer.ts` |
| 9 | Publish and served checks | same file, `-t "publish\|served"` | `published_at` used as evidence, a running offer changed | minutes | `add-offer.ts` publish code |
| 10 | Real hub add-offer, cleanup | U7 steps above, evidence in `implementation/hub-run/` | deployed-only failures: schema calls on the Worker, signed preview, live cache | hours | any repair, final commit |
| 11 | `end-offer` three targets | `bun test ./.claude/skills/dev-build-emdash/test/end-offer.test.ts` | redirect after unpublish, a DELETE sent, a lost draft, a duplicate redirect on resume | minutes | `end-offer.ts`, `worker-redirects.ts` |
| 12 | Ended checks, real | fixture: same test file; real: U7 `end-offer` with `gone` | cached page served after end, legal page redirected, sitemap still listing | minutes fixture, hours real | `end-offer.ts` |
| 13 | Typecheck, hooks, contracts, selftest, skill tests | `bun run hooks:typecheck && bun run hooks:verify && bun run contracts:verify && bun run hooks:selftest && bun run test:emdash-offer-join && bun run test:emdash-conversion && bun run test:emdash-launch` | any regression in moved code or hook rules | minutes | before check handoff and after each repair |

The leaf `checks` commands `bun run hooks:parity` and `bun run contracts:verify` run before check handoff. The plan adds no `merge_checks` or whole-suite requirement. `bun run test:emdash-conversion` and `test:emdash-launch` in row 13 guard U2's moved code only.

## Restart boundaries (slow run, U7)

The real run restarts at the first step whose receipt entry is not verified, never at the start:
- Launch phases: from `launch.json` (emdash-launch's own boundary).
- Add-offer: from `add-offer-receipt.json`. Each step's IDs are read back on resume (D6).
- End-offer: from `end-offer-receipt.json`.
- Cleanup: restarts per resource. A listing proves each delete, so a rerun deletes only what still lists.

## Risks

- R1 U2 touches working conversion code. Guard: existing build-seed and write-profile tests pass unmodified before the new tests are added.
- R2 Join gate on an EmDash hub (N5). First seen in U7. Stop-and-report path in D14.
- R3 A new collection's route purge after publish is unmeasured (design S6 limit). The served checks poll 60 s and fail loudly. Measure and record it in U7 evidence.
- R4 Fixture start time is minutes. Tests share one hub per group (add-offer group, end-offer group) with distinct offer slugs instead of one hub per test.

## Implementation notes (2026-10-02)

Constraints found at implement start. None changes a locked decision.
- I1 refines D3: `createEmDashApi({siteUrl, token})` takes the token as an argument. The CLI reads it with `resolveSecret("EMDASH_TOKEN")` and calls `registerSecret`. Fixture tests pass the real dev-bypass token (`GET /_emdash/api/setup/dev-bypass?token=1`, as `fill-local.ts` does). No auth stub.
- I2 refines D15: fixture tests follow `test/fill-local.test.ts` (copy a fixture with `copyFixture`, `freePort`, `startLocalEmDash`, poll the origin up to 180 s). Tests that start a site set a per-test timeout of 900 s.
- I3: workers install nothing extra: `bun install --frozen-lockfile` at the worktree root is enough for unit tests. Worker worktrees run it first.
- I4: `bun test` paths always start with `./`. `bunfig.toml` preloads the spec sandbox.
- I5 (wave 1 landed, 2026-10-02) The `add-offer.ts` CLI also takes `--composition-maps <dir>` (required for `schema`, because the offer's sections and data come from a custom composition with `page == "/<slug>"`, as `build-seed.ts --composition-maps` does). The five subroutine docs from U3 list the call without it. A fixes the docs in the final docs pass.
- I6 U2's `offerRouteWrites` returns `deletes` that can overlap `writes` (the chosen shape's route file is also a delete when it exists). U5 applies deletes before writes.
- I7 (wave 2 landed, 2026-10-02) U4's `test/helpers/offer-hub.ts` is read-only for wave 3. U5 adds harness helpers it needs in `test/helpers/offer-hub-publish.ts` and U6 in `test/helpers/offer-hub-end.ts` (new files, one owner each), so the two units never edit one file.
- I8 U6's fixture ends `spring-sale` (the launched offer, which the hub already serves with real routes), with a second variant added by the test's own fixture overlay. Its "running offer unchanged" proof uses the hub's other served routes (home, about, disclaimer, privacy). The two-real-offers case (first offer running, second offer ended) is proven in U7 on the real hub.
- I9 U4 limitations carried to the report: media ids are not read back on resume, a crash between `createEntry` and the receipt write resumes as `ENTRY_ID_CONFLICT`, entry `seo` is not set, a missing `workers-prep.json` is not a refusal.
- I10 (wave 3 landed, 2026-10-02) Two gaps found by U5, carried into repair units R1 (`brief-7.md`) and R2 (`brief-8.md`), which run before U7:
  - M1 The routes step did not register the new offer's block types in `src/emdash/block-registry.ts`, so the offer renders blank (`no component registered for block type "autumn_promo_body_prose"`). D8 and brief criterion 7 did not list it. R1 adds the registry entries to the one route commit.
  - SEO `createDraftEntry` sets no entry SEO, while the static page carries a meta description, so the real preview compare would fail on a faithful static side. R1 sets the SEO the way `fill-local.ts` does.
  - M2 `test/add-offer.test.ts` used `publish` as its unknown-mode word. R1 changes it to a word that is not a mode.
  - R2: the end-offer "hub's other routes match their earlier captureSite" and `ended-checks.json passes` tests fail on the leaf branch (4 fail twice, 57 pass), although U6 reported 61 pass in its worktree. `captureSite` attributes cached Vite assets to the first route in its run, so before and after captures must use the same routes in the same order.

## Implementation notes (check.fix round 1, 2026-10-02)

Repairs for review-A F1 and review-B F2, F3, F4. None changes a locked decision. Review-A F2 and review-B F1 (U7, criteria 10 and 12 real) are not code: U7 runs after the repair unit R3.
- I11 refines D10: the join prep writes `hub-check.json` and `workers-prep.json` into `dirname(handoff.outputs.log_path)` of the deploy handoff (`deploy-core.ts:1560,1592,1652`), not into `deliverables/emdash/<offer>/`. The `check` and `schema` CLI modes take `--deploy-evidence-dir <dir>` (required) and read both files there. `add-offer-check.json` and the receipt stay in `--evidence-dir`. Subroutine inputs gain `deploy_evidence_dir`. The fixture harness writes the join evidence into a separate deploy-shaped folder, never into the evidence dir.
- I12 refines D6: `verifyReceipt` also reads each recorded media id back with `GET /media/{id}`. A 404 is `RECEIPT_DRIFT`. `EmDashApi` gains `getMedia`.
- I13 refines D6: `createDraftEntry` finishes a missing `entry_id` step from the recorded `draft_entry` id and rev, and never creates a second entry.
- I14 refines D12: the before baseline and the served checks cover each running offer's variant routes (`/<slug>/v/<variant>`, names from that offer's `src/offers/<slug>/variants.ts`) next to its `urlPattern` route.
- R3 (`brief-9.md`) is the one repair unit for I11 to I14. It edits `add-offer.ts`, `emdash-api.ts` and their tests, so it cannot run in parallel with another unit.
