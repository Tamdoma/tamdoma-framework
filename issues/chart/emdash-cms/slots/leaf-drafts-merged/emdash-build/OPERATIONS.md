# Operations: emdash-build

Each row names an external operation from a brief or design and the fork probe line that proves it (`<fork> S<n>` under `issues/chart/emdash-cms/forks/<fork>.md` `## Probes`), or `UNPROVEN` with the reason. All probes used EmDash 1.0.1 and wrangler 4.143.1. "Code only" means the route exists in EmDash source but no probe called it.

## L6 emdash-kit

| # | Operation | Proof |
|---|---|---|
| 1 | `cacheCloudflare()` with `routeRules`, and `Astro.cache.set(hint)` in route frontmatter | seo-surfaces S3 (Fix proven) |
| 2 | `getMenuWithCacheHint` in route frontmatter, menu edit purges cached pages | seo-surfaces S3 (Fix proven), S4 (menu `PUT` shown after 0.3 s) |
| 3 | Settings loader: `getSiteSetting(key)` per key plus the literal `emdash:settings` tag | seo-surfaces S4 (Fix, 0.8 s, 1.9 s, 1.4 s) |
| 4 | `wrangler dev --local` responses carry `cache-tag` and `cloudflare-cdn-cache-control` | seo-surfaces S4 (Local) |
| 5 | `getEmDashEntry(type, <ULID>)`, ULID read from `entry.data.id` | content-model S4 |
| 6 | `getEmDashCollection(type, {limit, cursor})` walk to `nextCursor` undefined | content-model S4 |
| 7 | `getDb()` from `emdash/runtime` for anonymous visitors, listing routable SEO collections | content-model S4 |
| 8 | Project routes at `/sitemap.xml` and `/sitemap-[collection].xml` replacing EmDash's own | seo-surfaces S6 (local, routes present at start) (A) |
| 9 | Project middleware setting media `Cache-Control: public, max-age=3600` | media S3 (local) |
| 10 | `/_image` resize response headers | media S4 (deployed, 200 `image/webp`, `public, max-age=0, must-revalidate`) |
| 11 | Worker `fetch` wrapper answering the redirect table before EmDash, query kept, POST redirected, exact match only | seo-surfaces S5 |
| 12 | EmDash skips file-like `/old.html` redirects | seo-surfaces S1 |
| 13 | `Image` from `emdash/ui` with a stored `ImageValue`: srcset, width, height, `fetchpriority` | media S3 |
| 14 | `getSeoMeta` from `emdash` | seo-surfaces S7 (local, title, description, og, canonical and robots before and after an SEO `PUT`) (A) |
| 15 | `admin.siteName`, `admin.logo`, `admin.favicon` in the admin | admin-branding S2 |
| 16 | `admin.footerLabel` in the admin | editor-access S3 (setup claim) |
| 17 | `toolbar: false`, and `updateCheck: false` giving core-update `latest: null` | admin-branding S2 |
| 18 | `authProviders: [github()]` | editor-access S3 (setup claim), S4 |
| 19 | `cloudflareEmail({ from })` as the only provider, auto-selected | editor-access S3 (email), S7 |
| 20 | `astro dev` plus `GET /_emdash/api/setup/dev-bypass?token=1` | verification S1 |
| 21 | `emdash seed --validate` | verification S1 |
| 22 | Seed apply of a per-offer collection with `group` and its own block types | landing-hub S1 |
| 23 | `startLocalEmDash` sets the site URL to the local origin (sitemap, robots, admin redirect) through a local-only wrangler config passed as `cloudflare({configPath})`, with local binding IDs | deploy-runtime S10 (A,B) |
| 24 | `EMDASH_BASELINE` install | verification S8 (the full pin set with astro 7.3.3 installs with no peer warnings and a matching lock) (A,C) |
| 25 | Playwright against the local admin after dev-bypass | admin-branding S2 |

## L7 emdash-conversion

| # | Operation | Proof |
|---|---|---|
| 26 | `bunx emdash seed --validate` on both seeds | verification S1 |
| 27 | `.emdash/seed.json` wins over `seed/seed.json` | content-model S4 |
| 28 | `dev-bypass?token=1&content=0` creates schema with no entries, but still menus and redirects | content-model S4 |
| 29 | `POST /_emdash/api/media` multipart `file`, sha1 `contentHash` | media S3, verification S6 |
| 30 | `PUT /_emdash/api/media/{id}` `{alt}` | media S1, verification S6 |
| 31 | `GET /_emdash/api/content/{c}/{id}` returns `{item, _rev}` | content-authority S1, verification S6 |
| 32 | `PUT .../{id}` `{data, _rev}` with `X-EmDash-Request: 1` | content-authority S1 |
| 33 | `POST .../{id}/publish` `{_rev}` | content-authority S1, verification S6 |
| 34 | `GET /_emdash/api/content/{c}` list, map seed entries to new ULIDs by slug | content-model S4 (new ULIDs, `site` keeps id), verification S6 (list) |
| 35 | `GET /_emdash/api/manifest` as admin, every seed slug present | content-model S3, verification S6 |
| 36 | Seed `redirects` applied locally | seo-surfaces S1 |
| 37 | `emdash site export --url --output --json` | verification S1 |
| 38 | `GET /_emdash/api/redirects` on the import target | verification S5 |
| 39 | `site import --analyze --json`, principal from `plan.principals[].id` | verification S5 |
| 40 | `GET /_emdash/api/admin/users`, one role-50 user | verification S5 |
| 41 | `--analyze --map-principal <pkg>=<admin> --json`, then `--plan <digest> --confirm --json` without `--map-principal` | verification S5 |
| 42 | Local-to-local import completing with a verified receipt | verification S9 (`verified`, `receiptDigestValid: true`, entry IDs kept) (A) |
| 43 | Entry IDs kept across import, so `entry-ids.json` resolves on the target | verification S7 (package and deployed ID-to-slug pairs match) |
| 44 | Media IDs kept and `storageKey` changed by import | media S3 |
| 45 | `markdownToPortableText` and `portableTextToMarkdown` round trip | content-authority S2 |
| 46 | Playwright on the admin sidebar, block picker, select dropdown, selected value and list view | admin-branding S3 (local, the "Get Started" dialog is dismissed first) (A) |

## L8 emdash-launch

| # | Operation | Proof |
|---|---|---|
| 47 | Sender check: `GET /zones?name=` then `GET /zones/{zone}/email/sending/subdomains` | deploy-runtime S5 |
| 48 | GitHub OAuth app in the agency org (operator, GitHub UI) | editor-access S3 (setup claim, app used), S4 |
| 49 | Access service token and app with Worker destination and two policies, read back (through L5) | editor-access S2, S6 |
| 50 | Anonymous `GET /`, `GET /_emdash/admin/setup`, `POST /_emdash/api/setup/admin` return 302 to Access login | editor-access S2, S6 |
| 51 | Service token headers pass the gate | editor-access S2, S6 |
| 52 | EmDash prep and bringup, Builds push (through L4), agent push with `pushProductionBranch` and `verifyRemoteProductionCommit`, build matched by `commit_hash` | deploy-runtime S2 (second try), S4, S5 (Builds API), S8 (agent push, trigger variables, build record) (A) |
| 53 | `wrangler secret put` for the OAuth client ID and secret (through L4) | deploy-runtime S2 (second try) |
| 54 | `send_email: [{name: "EMAIL"}]` declared, and a missing binding gives invite 500 | deploy-runtime S5 |
| 55 | Headless setup: `GET /setup/status` `step: start`, `POST /_emdash/api/setup` with `includeContent: false`, `POST /setup/admin`, `POST /setup/admin/verify` role 50 | editor-access S6, verification S5 (identity: setup with `includeContent: false`) |
| 56 | Passkey sign-in: `POST /auth/passkey/options`, `POST /auth/passkey/verify`, `GET /auth/me` role 50 | editor-access S6 |
| 57 | `POST /_emdash/api/admin/api-tokens` `{name, scopes: ["admin"]}`, token never printed | editor-access S6 |
| 58 | `admin` scope needed for manifest and `/admin/users` | editor-access S6 |
| 59 | CDP `WebAuthn.getCredentials` export of the virtual passkey | editor-access S6 |
| 60 | Restore with CDP `WebAuthn.addCredential` at the saved `signCount` plus 1000, sign in, then re-export with `WebAuthn.getCredentials` and save the new `signCount` (`openAdminSession`) | editor-access S8 (the saved count 2 got 401, the saved count plus 1000 got 200). Two sequential restores run locally in criterion 7 (A,C) |
| 61 | Gated import through L7's `runSiteImport`, Access headers passed in memory | verification S5 |
| 62 | Gate close: `DELETE /access/apps/{id}`, `DELETE /access/service_tokens/{id}`, list 0 matches | verification S5, editor-access S3 (gate removal) |
| 63 | Anonymous setup `POST` 400 `SETUP_COMPLETE`, `/_emdash/admin` 302 to login | verification S5, editor-access S3 (gate removal) |
| 64 | Deployed crawl including an old URL 301 | verification S3 (served site) |
| 65 | Public pages `cache-control: no-cache`, `cf-cache-status` MISS then HIT, no visible `Cache-Tag` | deploy-runtime S5, seo-surfaces S4, verification S3 (served site) |
| 66 | `GET /_emdash/api/settings` holds no site URL key | verification S6 |
| 67 | Deployed draft, preview URL, publish, stale `_rev` 409, revisions with `authorId` | verification S6 |
| 68 | Publish purges the served page | verification S3 (publish and cache refresh) |
| 69 | `ENTRY_LOCKED` on a held lock | content-authority S2 (local only, verification S6 limit). Criterion 8 check 4 uses the stale token and pending draft, not a lock |
| 70 | Pending draft through `GET .../compare` | content-authority S1 (local) and verification S7 (deployed `compare` 200) |
| 71 | Field fixture draft `POST /_emdash/api/content/{c}` | verification S6, landing-hub S1 |
| 72 | Fixture entry cleanup `DELETE .../{id}` then `/permanent` | verification S6, content-authority S2 |
| 73 | Deployed `POST /_emdash/api/media` and `DELETE /media/{id}` | verification S6 |
| 74 | Deployed media `public, max-age=3600` from the kit middleware | media S3 (local). The header comes from the kit's own middleware, so a deploy runs the same code. Limit: no deployed read yet, and verification S6 shows the deployed default without middleware. L8 go-live checks read it on the domain (A) |
| 75 | `wrangler tail --format json` catches `scheduled` | deploy-runtime S5 |
| 76 | Lens widget absent: `probeReviewWidget(url, "absent")` | existing code, `dev-cf-workers-deploy/scripts/deploy-core.ts` |
| 77 | Signed-in page equals the anonymous page | admin-branding S2, editor-access S7 (both local). Deployed run depends on row 60 |
| 78 | Menu item `PUT` and settings `POST` show on HIT pages within 10 s | seo-surfaces S4 |
| 79 | Label check in dropdown, selected value and list views | admin-branding S3 (local). L8 criterion 8 runs it deployed (A) |
| 80 | Domain callback added to the OAuth app (operator) | editor-access S4 |
| 81 | Go-live switch with `routes` and `EMDASH_SITE_URL` (through L4) | deploy-runtime S4, S9 (custom domain attach and Worker replacement behind a live domain) (A) |
| 82 | Operator GitHub sign-in on the domain | editor-access S4 |
| 83 | GitHub sign-in links to the passkey-created admin by verified email, no second user | Operator checkpoint in `go-live-checks` (code only, `consumer.ts:334-346`, and editor-access S3 had a GitHub-created admin). Risk: the sign-in creates a second user instead of linking. After the operator's sign-in, `GET /_emdash/api/admin/users` must list one user with a GitHub account in `oauthAccounts`. A second user halts with `GITHUB_SECOND_USER` (A) |
| 84 | `GET /_emdash/api/admin/users/{id}` returns `credentials` and `oauthAccounts` | editor-access S8 |
| 85 | DoH lookup and `curl --resolve` | deploy-runtime S5 |
| 86 | workers.dev 404 after the domain route | deploy-runtime S4, S5 |
| 87 | `sitemap.xml` and `robots.txt` name the domain | deploy-runtime S5 |
| 88 | Bearer `GET /_emdash/api/manifest` 200 | verification S6 (workers.dev, bearer after gate close). On the domain it is the same Worker, and editor-access S5 shows the unauthenticated 401 there |
| 89 | Client invite with a provider sends the email and returns no `inviteUrl` | Response shape: code only (`invite/index.ts:59-70`). Delivery: editor-access S3 (email delivered through the UI invite). editor-access S7 shows the invite tried to send (A,C) |
| 90 | Local invite without a provider: `inviteUrl`, accept, `register-options`, `complete` | editor-access S7 (local) |
| 91 | Second passkey through `POST /auth/passkey/register/options` and `/verify` | editor-access S8 (needs a second, empty authenticator) |
| 92 | Editor 403 on `POST /settings` and `POST /admin/api-tokens` | editor-access S7 (local) |
| 93 | `POST /admin/users/{id}/disable` gives `ACCOUNT_DISABLED`, `PUT {disabled: true}` is a no-op | editor-access S7 (local) |
| 94 | Fixture cleanup: `wrangler delete`, custom domain delete, `d1 delete`, R2 object and bucket delete, `kv namespace delete`, GitHub repo and Builds trigger delete, each read back by listing | operations S10 (`wrangler delete`, `d1 delete -y`, `kv namespace delete -y`, R2 object and bucket delete, GitHub repo and Builds trigger delete, each read back), deploy-runtime S9 (custom domain delete, empty body, list read-back) (A) |

## L9 emdash-content-fixes

| # | Operation | Proof |
|---|---|---|
| 95 | Local `astro dev` plus dev-bypass | verification S1 |
| 96 | `GET .../{id}` `{item, _rev}`, `PUT` `{data, _rev}`, stale `_rev` `CONFLICT` | content-authority S1, verification S6 |
| 97 | `GET .../{id}/compare` | content-authority S1 |
| 98 | `POST .../{id}/publish` `{_rev}` | content-authority S1, verification S6 |
| 99 | SEO-only `PUT` live with no publish | content-authority S2, verification S6 (SEO `PUT`) |
| 100 | Editor holds `POST .../{id}/lock`, admin writes get 409 `ENTRY_LOCKED` | content-authority S2 (local) |
| 101 | Local test Editor through invite REST | editor-access S7 (local) |
| 102 | `GET /_emdash/api/content/{c}` list for `listSeoOverrides` | verification S6, content-model S4 |
| 103 | Served page shows a publish within one poll | verification S3 (publish and cache refresh), seo-surfaces S4 |
| 104 | `GET /menus/{name}`, `PUT /menus/{name}/items/{id}` with a bearer | verification S6, seo-surfaces S4 |
| 105 | `GET /settings`, `POST /settings` | verification S6, seo-surfaces S4 |
| 106 | `GET /media/{id}`, `PUT /media/{id}` `{alt}` | verification S6, media S1 |
| 107 | `EMDASH_TOKEN` scope `admin` passes every route above | editor-access S6 |

## UNPROVEN summary
- 69: deployed lock, proven locally only.
- 74: deployed read, own code proven locally.
- 83: operator checkpoint with a halt.
- 89: response shape is code only. Delivery is proven (A,C).
