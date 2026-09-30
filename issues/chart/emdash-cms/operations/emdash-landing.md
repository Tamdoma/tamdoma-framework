# Operations: emdash-landing

Every external operation named by a brief or design in this issue. The proof column names the fork Probe line, or `UNPROVEN`. "Local" means proven on the local dev fixture only. Deployed proofs used an `admin`-scoped token (editor-access S6).

## emdash-offer-join: add-offer
| Operation | Proof |
|---|---|
| Anonymous `POST /_emdash/api/setup/admin` returns 400 `SETUP_COMPLETE` (deployed) | editor-access S3 gate removal and verification S5 gate close ("After 20 s, anonymous `POST /_emdash/api/setup/admin` 400 `SETUP_COMPLETE`"). |
| `GET /_emdash/api/manifest` as admin | verification S6 manifest (200). editor-access S6: needs scope `admin`. |
| `POST /_emdash/api/schema/block-types` `{slug, label, fields}` | verification S6 schema: 201. Local: landing-hub S1. |
| `POST /_emdash/api/schema/collections` `{slug, label, urlPattern, group, supports}` | verification S6 schema: 201 with `{slug, label, urlPattern, supports}`. landing-hub S9: 201 with `group`, read back. |
| `POST /_emdash/api/schema/collections/{slug}/fields` (block types first, else `BLOCK_TYPE_NOT_FOUND`) | verification S6 schema: 201. The `BLOCK_TYPE_NOT_FOUND` order is local (landing-hub S1). |
| `GET /_emdash/api/schema/collections` (receipt read-back on resume) | verification S6 schema: 200 listing the new collection. |
| `POST /_emdash/api/media` (multipart `file`) returns `contentHash` (`sha1:<hex>`), width, height | verification S6 media: 200. |
| `PUT /_emdash/api/media/{id}` `{alt}` | verification S6 media: 200, read back. |
| `POST /_emdash/api/content/{collection}` `status: draft` | verification S6 content: 201. |
| `GET /_emdash/api/content/{collection}/{id}` returns `{item, _rev}` | verification S6 content: 200. |
| `POST /_emdash/api/content/{collection}/{id}/preview-url` | verification S6 content: 200 `{url: "/<slug>?_preview=<sig>", expiresAt}`. landing-hub S6. |
| `GET` of the signed preview URL on the main route (Playwright) | verification S6: "the relative URL served the draft with `cache-control: private, no-store`". Playwright issues the same anonymous GET that verification S6 proved with fetch. The header check reads the Playwright response. (A,C) |
| `GET` of variant routes with the same `_preview` value | Not an outside call: these are the leaf's own routes, proven by its fixture test (criterion 10). The token is bound to `collection:id`, not a path (`emdash/src/preview/tokens.ts:7-20`). `POST .../preview-url` is proven (verification S6). |
| `POST /_emdash/api/content/{collection}/{id}/publish` `{_rev}` | verification S6 content: 200. |
| Publish evidence read of `updated_at` | verification S3 publish and cache refresh: "Only `updated_at` moves on republish". |
| Anonymous `GET /<slug>` and variants on the domain after publish | Plain anonymous GET (deploy-runtime S5 deployed domain). Entry-tag purge is proven on `/` (verification S3) and on a `pages` route (landing-hub S9, the unpublish purge within 1 s). The first-publish timing of a new collection's route is not measured, so the leaf polls up to 60 s (landing-hub S6 limit). |
| Route commit with `src/emdash/entry-ids.json`: `git push` (operator push checkpoint), Workers Builds deploy, `GET /accounts/{id}/workers/scripts/{name}/deployments` | deploy-runtime S4, S2, S5 and S8, through `offer-join-deploy` (A,B) |
| Hub check calls (GitHub repo read, Worker list, domain liveness) | `landing-multi-offer/OPERATIONS.md`, `offer-join-deploy`: all proven (deploy-runtime S5). |

## emdash-offer-join: end-offer
| Operation | Proof |
|---|---|
| `GET /_emdash/api/content/{collection}?status=published` (paged) | verification S6 content: `?status=published` 200, no `nextCursor` key on the last page. |
| `POST /_emdash/api/redirects` `{source, destination, type: 301, groupName}` for an exact path | landing-hub S9 (deployed, 201, `isPattern: false`), seo-surfaces S1 (local) |
| `POST /_emdash/api/redirects` `{source, type: 410, groupName}` with no destination | landing-hub S9 (deployed, 201, `destination: ""`) |
| `POST /_emdash/api/redirects` for each exact variant path `/<slug>/v/<variant>` from `variant-manifest.json`, one source per path (A,C) | landing-hub S9 (deployed exact-path create, 201, `isPattern: false`). The same call as the row above with another path |
| `POST /_emdash/api/content/{collection}/{id}/unpublish` | landing-hub S9 (200, reads back as `draft`, purges the cached page) |
| `PUT /_emdash/api/schema/collections/{slug}` `{hidden: true}` | landing-hub S9 (deployed, 200, still listed with `hidden: true`), landing-hub S1 (local) |
| Anonymous `GET /<slug>`, `/<slug>/` and every variant path after end: 301 with `Location` or 410, served before the page route | landing-hub S9 (301 and 410 on the deployed Worker, and 410 on a warm cached page once unpublish purged it) |
| Off-site target: one Worker redirect table entry per path through join prep, push and Builds | seo-surfaces S5 (local Worker table, exact match, the kit normalizes the trailing slash) and deploy-runtime S4 (push and Builds deploy) and S5 (deployments read, matched by `created_on` after `prep_at` through `offer-join-deploy`) (A,C) |
| Anonymous `GET /<slug>/disclaimer`, privacy page and `/sitemap.xml` after end | Plain anonymous GET (deploy-runtime S5). Sitemap content is `emdash-kit`'s. |

## emdash-offer-join: agency test hub (A,B)
| Operation | Proof |
|---|---|
| Hub launch through `emdash-launch`'s extension: preflight, conversion, gated launch, first-boot and baseline go-live on a fixture hostname | `emdash-build/OPERATIONS.md` rows 47 to 88, the same calls on a landing fixture |
| Hub cleanup: `wrangler delete`, custom domain delete, `d1 delete`, R2 object and bucket delete, `kv namespace delete`, GitHub repo and Builds trigger delete, each read back by listing | operations S10, deploy-runtime S9 (custom domain delete returns an empty body, list read-back) |
