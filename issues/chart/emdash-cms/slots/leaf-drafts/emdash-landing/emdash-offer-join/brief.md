# Brief: emdash-offer-join

## What
A new extension `emdash-add-offer` ("add to client site") attaches after `deployment-bringup` in `advertising-landing-page`. On a later offer walk whose hub is a launched EmDash site, it turns the approved static offer into its own EmDash collection. It runs a new `add-offer` route in `dev-build-emdash`, in this order:
1. Map the offer's `src/data` to block types with the conversion's mapping.
2. Create the offer's block types, then its collection (sidebar group, SEO on, `urlPattern` `/<slug>`), then its fields, over the REST schema API.
3. Upload the offer's images and set their alt text.
4. Create one draft entry.
5. Switch the offer's routes from static pages to EmDash routes through the join deploy.
6. Compare the signed preview of the draft with the approved static build.
7. Publish.
8. Check the admin manifest, the served offer pages and every running offer.

A receipt records each step and ID so a stopped run resumes without duplicates.

`dev-build-emdash` also gains the on-demand route `end-offer`. An agent runs it when the operator asks to end one EmDash offer. The offer's path redirects to a chosen on-site or off-site target or returns 410, the offer's entries are unpublished, and its collection is hidden. Legal pages stay reachable and no data is deleted.

## Why
A client with EmDash edits every landing offer in one site. The static join adds a later offer's code, but the offer's content is not in EmDash, so the client cannot edit it. Import-based conversion only works once, on an empty site, so later offers need a REST path. An ended offer must stop serving without losing its content, its legal pages or the client's other offers.

## Done-criteria
1. `.claude/extensions/emdash-add-offer/extension.yaml` and `extension.md` pass `bun test .claude/hooks/tests/extension-verify-gates.test.ts`. `advertising-landing-page.md` declares an `extension_points` entry `after_phase: deployment-bringup` listing `emdash-add-offer`, and the production-registry test in that file passes.
2. The extension's first phase refuses with a named reason unless three things hold. Each refusal is tested:
   - `offer-join-deploy`'s `hub-check.json` for this offer passed.
   - `deploy.yaml` records `runtime: emdash`.
   - An anonymous `POST /_emdash/api/setup/admin` on the hub domain returns 400 `SETUP_COMPLETE`.
3. `dev-build-emdash` `add-offer` builds a schema plan from the offer's `src/data` with `emdash-conversion`'s mapping:
   - Block types are named `<collection>_<role>`.
   - The collection slug is the offer slug with `-` replaced by `_`.
   - The collection has the landing group and `supports` with SEO.
   - Labels are in the client's working language, and select options are plain string arrays.
   - Hero and footer are fixed fields, and every other section is a block.

   Unit tests cover the plan order (block types, collection, fields) and refuse a non-string option before any write.
4. Against a local EmDash fixture (starter-cloudflare, dev-bypass admin) that already holds one offer collection, the route runs every step for a second offer with real REST calls:
   - `GET /_emdash/api/manifest` then lists every collection slug.
   - The first offer's served page is unchanged under `offer-join-deploy`'s `captureSite` and `compareSites`.
   - The new offer's entry is published.
5. Images go through `POST /_emdash/api/media` and `PUT /_emdash/api/media/{id}` with `{alt}`. Each stored `contentHash` equals `sha1:` plus the sha1 hex of the source file, and an image over 20 MB fails before upload. Tested on the fixture.
6. The route writes `.spec/workspaces/<workspace>/deliverables/emdash/<offer_slug>/add-offer-receipt.json` after each step. It holds the step name, the created IDs, the `_rev` values and the time. The fixture test covers:
   - A run stopped after the entry is created resumes. It creates no second block type, collection or entry, and it finishes.
   - A receipt ID that the site no longer returns stops the run with `RECEIPT_DRIFT`.
7. The offer's EmDash route files are generated from `emdash-kit`'s route template:
   - `src/pages/<slug>/index.astro`, plus `src/pages/<slug>/v/[variant].astro` rendering the one entry with headline and CTA from code.
   - Every `Astro.cache.set` is in route frontmatter.

   They replace the offer's static pages in one commit that goes through `offer-join-deploy`'s join prep (gate and push checkpoint) and join bring_up. A test asserts no component file calls `Astro.cache.set`.
8. The preview compare works like this:
   - It gets `{url, expiresAt}` from `POST /_emdash/api/content/{collection}/{id}/preview-url`. The `url` is relative (`/<slug>?_preview=<sig>`) and is resolved against the hub base URL. Each variant route is loaded with the same `_preview` value.
   - It loads the URL and each variant in Playwright (headless Chromium, trace on) and requires `cache-control: private, no-store` on each.
   - It compares the result against the approved static build of the same routes with `emdash-conversion`'s compare rules.
   - A mismatch stops before publish and keeps both captures. Tested on the fixture with one matching and one changed block.
9. Publish uses `POST /_emdash/api/content/{collection}/{id}/publish` with the current `_rev`. Evidence records the entry ID, the revision and `updated_at`, not `published_at`. After publish:
   - Anonymous `GET /<slug>` and each variant route on the domain return 200 and match the static build.
   - Every running offer's routes answer 200 and match `captureSite` taken before the run.
10. One real run on the agency test hub (Tamdoma account, a launched EmDash landing site with one offer) adds a second offer end to end. The receipt, manifest read, preview compare trace and served-page captures are kept as the artifact.
11. `dev-build-emdash` route `end-offer` (subroutine `subroutines/end-offer/end-offer.md`, script `scripts/end-offer.ts`) takes the offer slug and one end target: an on-site path, an off-site URL or `gone`. It first stops at an operator checkpoint that confirms the offer's ads are stopped. Then it runs, in this order, writing `end-offer-receipt.json` in the offer's deliverables folder after each step:
    - On-site path or `gone`: `POST /_emdash/api/redirects` for sources `/<slug>` (the middleware also matches `/<slug>/`, landing-hub S9) and `/<slug>/v/[variant]`, with `type: 301` and the destination, or `type: 410` and no destination, both with `groupName: offer-end-<slug>`.
    - Off-site URL: both paths, in both slash forms, go into `emdash-kit`'s Worker redirect table in one commit through `offer-join-deploy`'s join prep and join bring_up. EmDash redirects skip destinations that are not site-relative.
    - `POST /_emdash/api/content/{collection}/{id}/unpublish` for every published entry of the offer's collection.
    - `PUT /_emdash/api/schema/collections/{collection}` with `{hidden: true}`.

    The fixture test runs all three targets on a two-offer site and asserts: the redirect exists before the unpublish call, no `DELETE` call is sent, each unpublished entry still reads back by ID as a draft, `GET /_emdash/api/schema/collections` still lists the hidden collection, and a stopped run resumes from the receipt without a second redirect.
12. After `end-offer`, anonymous checks on the domain pass: `/<slug>` and one variant route return the chosen 301 with its `Location` or 410, `/<slug>/disclaimer` and the privacy page the offer uses return 200, `/sitemap.xml` no longer lists `/<slug>` or its variant routes, and every other running offer's routes match `captureSite` taken before the run. The checks run after the unpublish step, never after the redirect alone, because creating a redirect does not purge a cached page (landing-hub S9). They poll for up to 60 s. Tested on the fixture, then run for real on the agency test hub by ending the second offer from criterion 10 with target `gone`. The receipt and served checks are kept as the artifact.
13. `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify` and `bun run hooks:selftest` pass, as do the `dev-build-emdash` tests.

## Credentials
- `EMDASH_TOKEN`: the client EmDash site's API token with scope `admin`, in the client `.env`. `emdash-launch` creates it at launch through the agent-run setup claim (editor-access S6). `admin` is required because the manifest read needs it, and `admin` satisfies every other route this leaf calls.
- `<LABEL>_CF_ACCOUNT_ID` and `<LABEL>_CF_WORKERS_BUILDS_API_TOKEN`: the registry label's Cloudflare account ID and API token. They are used through `offer-join-deploy` to wait for the Builds deployment of the route commit and of an off-site end-offer commit. Both are already set for the account's deploys.
- `<LABEL>_GITHUB_REPO_TOKEN`: reads the client repo for the join hub check. It is already set for deploys.

## Operator-owned steps
The extension's yes or no answer, the join push checkpoint, the end-offer choice of target and the "ads stopped" confirmation are product-flow choices made at run time. They are not leaf prerequisites.
