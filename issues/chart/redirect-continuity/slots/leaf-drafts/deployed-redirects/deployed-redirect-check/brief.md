# Brief: deployed-redirect-check

## What

- One verdict function owned by `test-verify` (`.claude/skills/test-verify/scripts/`) judges observed hops for an approved redirect map on a canonical host:
  - `redirect` and `merged` rows, each source form the emitted-forms rule gives: exactly one 301 whose Location, resolved against the request URL, is `https://<canonical host><target>`, and that target answers 200 with no redirect;
  - `external` rows: one 301 with the exact Location; the outside page's answer is recorded, not judged;
  - `live-route` rows: 200 with no redirect;
  - `excluded` rows: requested and their status recorded, never failing;
  - host forms: `http://<canonical host>/` and, for each other declared host (go-live: the non-canonical `config.worker.custom_domains`; standalone: each `--host`), `https://<host>/`; plus the same forms of one sample row, the first `redirect` or `merged` row with a same-site target by sorted source (none when the map has no such row): every hop 301 or 308, ending at `https://<canonical host>/` (root) or `https://<canonical host><target>` (sample) answering 200, hop count recorded. (A,B,C,D)
  - a URL that could not be observed (connection error, timeout, unresolvable host, more than 5 hops) fails as "not observed", named apart from a wrong answer. (C,D)
  The verdict lists every failing URL with its observed hops.
- A standalone command `test-verify/scripts/verify-deployed-redirects.ts --approved-map <path> --canonical-host <host> [--host <name>]... [--inventory <path>]` requests those URLs with plain `fetch` (`redirect: "manual"`, hop by hop, at most 5 hops), prints the verdict JSON and exits non-zero on any failure. It is named in the extension text; no skill route is added. (A,C)
- Go-live in `dev-cf-workers-deploy` (`runGoLive` in `deploy-core.ts`), when its handoff carries `approved_redirect_map_path`, after custom-domain readiness passes, requests the same URLs through `createRouteProbe` extended to return every hop and to honor each hop's scheme, host and port, pinned to the verified address the readiness collection returns; calls the same verdict; records it in the go-live evidence; and on failure halts with a new code whose context carries the full verdict. Every go-live result states `old_url_check: run | not requested | skipped (dry run)`; without the input its requests are unchanged. (A,B,C,D)
- `.claude/extensions/redirect-continuity/extension.yaml` contributes `approved_redirect_map_path` and `existing_url_inventory_path` to phase `deployment-go-live`; the extension manifest check accepts a contribution whose target phase exists in at least one attaching blueprint, since `technical-seo-fix` attaches the extension and has no go-live. `extension.md` names the standalone command as the check for `technical-seo-fix`, for reruns and after a go-live halt, and with the go-live result names the operator step: submit the old URLs from the inventory path to Search Console as a temporary sitemap.

Observable outcome: a launch whose old URLs answer a temporary hop, a second hop or a 404 does not complete, and the failing URLs are named.

## Why

Report #601: every redirect check reads files before deploy (`verify-redirect-continuity.ts` makes no request), and go-live keeps only each route's final status, so the platform's real answers (a 307 slash hop, host hops, a rule the live site ignores) reach production unseen. #601 also asks for the recrawl step after launch.

Blocked by exact-final-urls: this leaf consumes its emitted-forms rule (test-verify's own copy, which forms each row emits) and its exact final URLs in frozen maps; without them, maps frozen today answer a 307 slash hop and fail this check after cutover.

## Done-criteria

1. Given recorded hops, the verdict passes a `redirect` row answering one 301 to the exact target that answers 200, and fails, naming the URL and its hops: a 302 or 307 hop, a Location to the non-exact slash form, a second hop, and a target answering 404.
2. The verdict passes an `external` row with one 301 and the exact Location whatever the outside page answers, passes a `live-route` row answering 200 directly, fails a `live-route` row answering 307, and records an `excluded` row's 200 or 404 without failing.
3. The verdict passes host forms that reach the canonical https URL through 301 or 308 hops ending at 200 and records their hop count; it fails one with a 302 hop or one ending on another host; a map with only `external` and `live-route` rows samples the root only; an unobservable URL fails as "not observed". (B,C,D)
4. The standalone command, run as a subprocess against local HTTP and TLS listeners serving those answers, prints the same verdicts and exits non-zero when any URL fails, zero when none does. (B)
5. The extended route probe, against local HTTP and TLS listeners, records each hop's status and Location across an `http://` to `https://` hop and a host change, and the readiness verdict over its final statuses is unchanged. (B)
6. Go-live with `approved_redirect_map_path` in its handoff and a probe returning a failing hop halts after readiness with a code whose context lists every failing URL; with a passing probe it completes, its evidence holds the verdict, and its result names the inventory path and the Search Console temporary-sitemap step; without the input its result states `old_url_check: not requested` and its route requests are unchanged; in a dry run it states `skipped (dry run)` and makes no old-URL request. (B,C,D)
7. The go-live handoff and evidence schemas accept the two new inputs and the verdict; the extension manifest contributes both inputs to `deployment-go-live` at the paths its review and inventory phases write; the extension manifest check passes for `redirect-continuity` with `technical-seo-fix` attached and still fails a contribution whose target phase exists in no attaching blueprint. (B,C)
