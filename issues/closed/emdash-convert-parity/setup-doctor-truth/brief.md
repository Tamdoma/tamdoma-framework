# Brief: setup-doctor-truth

## What

In `dev-cf-workers-setup`: `listZones` pages through Cloudflare `GET /zones` for the account until `result_info.total_pages`, failing on a missing or unusable page count or a failed later page. The GitHub App installation probes and their `github_app_installation` readiness item are deleted. Every declared filesystem path in a setup handoff is resolved once at the setup boundary with the existing repo-path resolver, and guarded smoke runs its deploy runner by repo-root path with the repo root as working directory.

## Why

#443: the doctor's `zone_discovery` read only the first 20 zones and missed the site's zone in a 172-zone account (the Tamdoma account shows the same: 20 of 22). `github_app_installation` reported `pass` after its probe returned HTTP 403; that probe always returns 403 for a gh CLI login, because only GitHub App tokens can list installations, so it can never verify anything. The runners read `/.spec/...` handoff paths as filesystem-root paths, so they had to be run on scratch copies.

## Done-criteria

1. The doctor on an account whose zones span three pages of 50, with the target zone only on the last page, reports `zone_discovery` naming every zone, after requests for pages 1, 2 and 3 carrying `account.id`, `page` and `per_page=50`.
2. An account with exactly 50 zones (`total_pages` 1) takes one request; an account with no zones keeps today's blocked `zone_discovery` item.
3. A failing later page, a page without `result_info`, and a page whose `result_info.total_pages` is not a positive integer each stop discovery through the existing `PROVIDER_ACCESS_FAILED` setup halt, mapped from `CfTransportError`. The failure identifies the zone-list operation and requested page and retains the received `result_info` or provider body. No partial zone list is returned and no `zone_discovery` pass item is written. (A,B)
4. The doctor makes no `user/installations` request and emits no `github_app_installation` item for any gh outcome; the `cloudflare-github-app` doc anchor item remains.
5. `run-setup.ts` started from a repository subdirectory with a handoff whose path fields are written `/.spec/...` reads the registry and writes the log, readiness, env template, guidance and generated prep and bring-up handoffs at the repository's `.spec` paths (under the resolver's test spec-root binding), and writes nothing under the filesystem root; a genuine absolute path such as `/tmp/...` is used as given.
6. `guarded_smoke` given a `/.spec/...` deploy handoff reads it (a `go_live` handoff reaches `GO_LIVE_REFUSED`), and a prep or bring-up handoff starts the deploy runner by its repository-root script path with the repository root as working directory.
