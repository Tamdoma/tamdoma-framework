# Fork map A, redirect-inventory (autopilot, blind)

Written before reading forks-map-B.md. S = `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`.

## Systems view
- The inventory is the sensor for redirect coverage: every old URL a visitor or search engine can request must get a rule. Its target, "every 200 row is a page", is wrong. A crawl's 200 rows include assets, query variants and client-side routes, so the sensor fails or over-counts (S:200-221).
- Wrong inflows: asset rows (no content-type filter, S:204), query variants collapsed by path (S:128), fragment rows thrown on (S:124), a BOM header hiding the Address column (local parser S:80-100, while `scripts/lib/parse-csv.ts:55-56` in the same skill strips it).
- Wrong sensor read: the inventory runs its own pull, then reads mutable `latest.json` (S:146-154), not the run it started. Pull already returns its run folder as JSON (`integrations/seo-spider/commands/pull.ts:24-41`, printed by `integrations/_runner.ts:206`).
- Coverage blind spot: pages linked only through JavaScript are missed with the default crawl (#267, `/home`, `/monthly-specials`). No crawl proves completeness (B earlier).

## Forks
- F1 Parser: delete the local parseCsv and import `lib/parse-csv.ts` (A, earlier C). One parser, BOM handled once.
- F2 Row filter: keep rows with status 200 and Content Type starting `text/html` or `application/pdf`, as build-page-inventory reads it (`build-page-inventory.ts:62,139`). Print excluded counts by reason in the command's JSON summary, not in the inventory file, so the strict schema (`schemas/existing-url-inventory.schema.json`) and its consumers stay unchanged.
- F3 Fragments (Q1): a server redirect keys on path and never sees a fragment. Recommend: a row with a fragment is excluded with reason `fragment`, listing each URL in the summary. Hashbang routes are reported, not redirected. Stripping and keeping would collide with the bare path (`/store`) and trip the duplicate error.
- F4 Query collisions: after F2, two HTML rows with the same path still fail, and the error lists every colliding URL (S:219 names only the file today).
- F5 Crawl choice (Q2): both are pull's own flags. The inventory forwards `--config <name>` and `--run-id <id>` (as pull's `--skip-crawl <id>`, `pull.ts:10-13`) and reads the folder pull returns (`crawl.path`), never `latest.json`. One path, no second crawl reader.
- F6 Profile approval: pull accepts any config name and checks the digest only for names in `approved_profiles` (`integrations/seo-spider/shared.ts:946-962`). Recommend the inventory refuses a `--config` name not in `approved_profiles`, keeping the seo-crawl-evidence digest lock. Only technical-audit-v1 is approved (`integrations/seo-spider/config.yaml:23-24`).
- F7 Fog, JS rendering: technical-audit-v1 is Java-serialized and carries `mCrawlJavaScript` and render fields, value not read. If it is text-only, a js-rendered approved profile needs the operator to commit the profile file and digest (operator-only, approval of a crawl profile). Until then, a site with JS-only links is a recorded coverage limit.

## Pitfalls
- A schema change for excluded counts ripples into redirect continuity consumers. Keep counts in the summary.
- Stripping fragments silently hides that client routes cannot be redirected.

## Proof
- P1 one real crawl of a public static site with technical-audit-v1 through the SSH Screaming Frog host (`config.yaml:17-19`), then the inventory from that run. Shared with seo-crawl-exports. Needs the operator's crawl host and licence. Held unless already granted.
- The local leaf proves F1-F6 on fixture crawls (`.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`).
