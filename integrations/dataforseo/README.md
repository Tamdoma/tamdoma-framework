# DataForSEO integration

One checked, cost-recorded way to call DataForSEO API v3 (`api.dataforseo.com/v3`) for search results, page content and business data.

## Credentials

HTTP Basic auth from two env names in `.env` (see the root `.env.example` DataForSEO block): `DATAFORSEO_LOGIN` (API login) and `DATAFORSEO_PASSWORD` (API password, not the sign-in password). `config.yaml` declares both under `profiles.local.credentials`; the runner enforces the password, commands read the login from the resolved profile.

## Commands

- `doctor` — reports `money.balance` and `money.limits.day.total` from free `appendix/user_data`; runs credential-tolerant and reports each missing env name as a finding.
- `serp --input <tasks.json> --out <dir> --max-cost <usd>` — `serp/google/organic/live/advanced`, one POST per task.
- `content-parsing --input <tasks.json> --out <dir> --max-cost <usd>` — `on_page/content_parsing/live`.
- `business-info --input <tasks.json> --out <dir> --max-cost <usd>` — `business_data/google/my_business_info/live`.
- `keyword-ideas --input <tasks.json> --out <dir> --max-cost <usd>` — `keywords_data/google_ads/keywords_for_keywords/live`; each task holds up to 20 seed `keywords`, `location_code` or canonical `location_name`, and `language_code`; each idea in the saved answer carries its `search_volume`.
- `search-volume --input <tasks.json> --out <dir> --max-cost <usd>` — `keywords_data/google_ads/search_volume/live`; exact phrases in `keywords`, same location fields; `search_volume` stays null where Google has no data.
- `maps --input <tasks.json> --out <dir> --max-cost <usd>` — `serp/google/maps/live/advanced`, one POST per task; each task holds one `keyword` question with `location_name` or `location_code`, and `depth`.
- `locations --country <country> --out <dir> [--list serp|ads]` — free `serp/google/locations/<country>` list saved to `locations-<country>.json` (the US list is ~10 MB, never printed). `--list ads` (default `serp`) saves the free `keywords_data/google_ads/locations/<country>` list to `locations-ads-<country>.json` instead.

Paid commands refuse unknown task fields and duplicate tasks before any call (keyword-ideas and search-volume also refuse a task with no location, and keyword-ideas more than 20 seeds; `location_coordinate` is not accepted, since the endpoints answer coordinates with country-level data), require an existing `--out` directory and a `--max-cost` cap, reuse an existing answer file whose name is the task fingerprint at $0, write each raw answer the moment it arrives plus an atomic manifest per invocation, retry network errors / HTTP 5xx / task 5xxxx up to 3 times, stop the batch on account-wide codes (401, 402, 40100, 40200, 40203, 40210) or when every settled task failed the same way, and exit non-zero naming failed tasks. The login and the Authorization header never reach files, manifests, errors or printed output.

## Run

```text
bun run integration dataforseo doctor
bun run integration dataforseo serp --input list.json --out <existing dir> --max-cost 1
bun run integration dataforseo locations --country us --out <existing dir>
bun run integration dataforseo locations --country us --out <existing dir> --list ads
```
