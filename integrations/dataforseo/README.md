# DataForSEO integration

One checked, cost-recorded way to call DataForSEO API v3 (`api.dataforseo.com/v3`) for search results, page content and business data.

## Credentials

HTTP Basic auth from two env names in `.env` (see the root `.env.example` DataForSEO block): `DATAFORSEO_LOGIN` (API login) and `DATAFORSEO_PASSWORD` (API password, not the sign-in password). `config.yaml` declares both under `profiles.local.credentials`; the runner enforces the password, commands read the login from the resolved profile.

## Commands

- `doctor` — reports `money.balance` and `money.limits.day.total` from free `appendix/user_data`; runs credential-tolerant and reports each missing env name as a finding.
- `serp --input <tasks.json> --out <dir> --max-cost <usd>` — `serp/google/organic/live/advanced`, one POST per task.
- `content-parsing --input <tasks.json> --out <dir> --max-cost <usd>` — `on_page/content_parsing/live`.
- `business-info --input <tasks.json> --out <dir> --max-cost <usd>` — `business_data/google/my_business_info/live`.
- `locations --country <country> --out <dir>` — free `serp/google/locations/<country>` list saved to a file (the US list is ~10 MB, never printed).

Paid commands refuse unknown task fields and duplicate tasks before any call, require an existing `--out` directory and a `--max-cost` cap, reuse an existing answer file whose name is the task fingerprint at $0, write each raw answer the moment it arrives plus an atomic manifest per invocation, retry network errors / HTTP 5xx / task 5xxxx up to 3 times, stop the batch on account-wide codes (401, 402, 40100, 40200, 40203, 40210) or when every settled task failed the same way, and exit non-zero naming failed tasks. The login and the Authorization header never reach files, manifests, errors or printed output.

## Run

```text
bun run integration dataforseo doctor
bun run integration dataforseo serp --input list.json --out <existing dir> --max-cost 1
bun run integration dataforseo locations --country us --out <existing dir>
```
