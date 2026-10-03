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
   - `deploy.yaml` records `worker.runtime: emdash` (A,C).
   - An anonymous `POST /_emdash/api/setup/admin` on the hub domain returns 400 `SETUP_COMPLETE`.
3. `dev-build-emdash` `add-offer` builds a schema plan from the offer's `src/data` with `mapSectionsToSchema` from `emdash-conversion`'s `lib/block-mapping.ts` (A,B):
   - The collection slug is `toSchemaSlug(offer_slug)` and each block type is `toSchemaSlug(<collection>_<role>)`, both from `emdash-kit`'s `schema-slug.ts` (A,B).
   - The collection has the landing group and `supports` with SEO.
   - Labels are in the client's working language.
   - Hero and footer are fixed fields, and every other section is a block.
   - `checkSelectOptions(fields)` from `emdash-kit` runs on every block type and field list before the first `POST` (A,C).

   Unit tests cover the plan order (block types, collection, fields), a hyphenated offer slug `spring-sale` with role `body-prose` giving `spring_sale` and `spring_sale_body_prose`, and a non-string option refused before any write.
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

   - The template reads the entry through `entryIds.offers[toSchemaSlug(offer_slug)]`.

   Before the route commit, the route writes the new entry ID into `src/emdash/entry-ids.json` under `offers[toSchemaSlug(offer_slug)]` and keeps every existing offer ID (A,B). The file and the route files replace the offer's static pages in one commit that goes through `offer-join-deploy`'s join prep (gate and push checkpoint) and join bring_up. Tests assert no component file calls `Astro.cache.set`, the first offer's ID is unchanged in the file, and a run stopped after the entry-ID write resumes with the same ID and writes no second one.
8. The preview compare works like this:
   - It gets `{url, expiresAt}` from `POST /_emdash/api/content/{collection}/{id}/preview-url`. The `url` is relative (`/<slug>?_preview=<sig>`) and is resolved against the hub base URL. Each variant route is loaded with the same `_preview` value.
   - It loads the URL and each variant in Playwright (headless Chromium, trace on) and requires `cache-control: private, no-store` on each.
   - It captures each page with `capturePage` and compares it against the approved static build of the same routes with `comparePages`, both from `emdash-conversion`'s `lib/compare.ts`, called unchanged (A,B).
   - A mismatch stops before publish and keeps both captures. Tested on the fixture with one matching and one changed block.
9. Publish uses `POST /_emdash/api/content/{collection}/{id}/publish` with the current `_rev`. Evidence records the entry ID, the revision and `updated_at`, not `published_at`. After publish:
   - Anonymous `GET /<slug>` and each variant route on the domain return 200 and match the static build.
   - Every running offer's routes answer 200 and match `captureSite` taken before the run.
10. This leaf provisions its own agency test hub through `emdash-launch`'s launch contract (A,B). A two-offer-capable landing fixture on the Tamdoma account runs the `emdash-cms` extension (`launch-preflight`, `convert`, `launch`, `first-boot`) and the baseline `deployment-go-live` on a fixture hostname, with the recorded prerequisites below. One real run on that hub then adds a second offer end to end. The receipt, manifest read, preview compare trace and served-page captures are kept as the artifact. After criterion 12, cleanup deletes the hub's Worker, custom domain, D1, R2 buckets, KV namespace, GitHub repo and Builds trigger and proves each delete by listing (operations S10, deploy-runtime S9). Repair scope: the real run fixes this leaf's code only, each fix with a fail-first test, and reruns from the receipt's last verified step. Final proof is a run at the final commit (A,B).
11. `dev-build-emdash` route `end-offer` (subroutine `subroutines/end-offer/end-offer.md`, script `scripts/end-offer.ts`) takes the offer slug and one end target: an on-site path, an off-site URL or `gone`. It first stops at an operator checkpoint that confirms the offer's ads are stopped. Then it runs, in this order, writing `end-offer-receipt.json` in the offer's deliverables folder after each step:
    - The sources are `/<slug>` plus each real variant path `/<slug>/v/<variant>` read from the offer's `variant-manifest.json`, one source per path (A,C). EmDash's middleware and the kit's Worker table both normalize the trailing slash (landing-hub S9, `emdash-kit`).
    - On-site path or `gone`: `POST /_emdash/api/redirects` for each source, with `type: 301` and the destination, or `type: 410` and no destination, both with `groupName: offer-end-<slug>`.
    - Off-site URL: each source goes into `emdash-kit`'s Worker redirect table in one commit through `offer-join-deploy`'s join prep and join bring_up. EmDash redirects skip destinations that are not site-relative.
    - `POST /_emdash/api/content/{collection}/{id}/unpublish` for every published entry of the offer's collection.
    - `PUT /_emdash/api/schema/collections/{collection}` with `{hidden: true}`.

    The fixture test runs all three targets on a two-offer site whose ended offer has two real variants, and asserts: each variant path answers the chosen end, the redirect exists before the unpublish call, no `DELETE` call is sent, each unpublished entry still reads back by ID as a draft, `GET /_emdash/api/schema/collections` still lists the hidden collection, and a stopped run resumes from the receipt without a second redirect.
12. After `end-offer`, anonymous checks on the domain pass: `/<slug>` and every variant route from `variant-manifest.json` return the chosen 301 with its `Location` or 410, `/<slug>/disclaimer` and the privacy page the offer uses return 200, `/sitemap.xml` no longer lists `/<slug>` or its variant routes, and every other running offer's routes match `captureSite` taken before the run. The checks run after the unpublish step, never after the redirect alone, because creating a redirect does not purge a cached page (landing-hub S9). They poll for up to 60 s. Tested on the fixture, then run for real on the agency test hub by ending the second offer from criterion 10 with target `gone`. The receipt and served checks are kept as the artifact.
13. `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run contracts:verify` and `bun run hooks:selftest` pass, as do the `dev-build-emdash` tests.

## Credentials
- `EMDASH_TOKEN`: the client EmDash site's API token with scope `admin`, in the client `.env`. `emdash-launch` creates it at launch through the agent-run setup claim (editor-access S6). `admin` is required because the manifest read needs it, and `admin` satisfies every other route this leaf calls.
- The account's registry `cf_account_id_env`, `cf_api_token_env` and `github_token_env` (first agency `TAMDOMA_CF_ACCOUNT_ID`, `TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN`, `TAMDOMA_GITHUB_REPO_TOKEN`). They are used through `offer-join-deploy` to wait for the Builds deployment of the route commit and of an off-site end-offer commit, and to read the client repo for the join hub check. Names come from the registry, never from the label (A).
- For the criterion 10 hub launch: the names `emdash-launch` lists, read the same way (A,B).

## Human-only prerequisites
Recorded before the leaf opens, owned by the operator, for the criterion 10 hub (A,B):
- The prerequisites `emdash-launch` records: Workers Paid and Images Paid on the Tamdoma account, `sendemail.tamdoma.ai` onboarded in Email Sending, Zero Trust opened once.
- A GitHub OAuth app in the Tamdoma org with the hub's workers.dev and domain callbacks, and a hub hostname on a Tamdoma zone.

## Operator-owned steps
The extension's yes or no answer, the join push checkpoint, the end-offer choice of target and the "ads stopped" confirmation are product-flow choices made at run time. They are not leaf prerequisites.
