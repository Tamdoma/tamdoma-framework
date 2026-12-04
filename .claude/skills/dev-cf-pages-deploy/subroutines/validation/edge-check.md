---
name: edge-check
parent_skill: dev-cf-pages-deploy
inputs:
  required:
  - key: deploy_mode
    type: enum
    values:
    - satellite
    - pitch
    description: Deployment lane to execute. Required; no default.
  optional:
  - key: target_path
    type: path
    description: Required when pitch_deploy_mode is subfolder; absolute URL path such as /audit/.
  - key: pitch_ledger_path
    type: path
    description: Optional pitch deployment ledger path.
  - key: cf_workers_compatibility_date
    type: string
    description: Optional Workers compatibility date override for pitch mode.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network root used for 09-network/deploy-index.json.
  - key: dry_run
    type: boolean
    description: Emit shaped deploy evidence without external mutations or ledger advancement.
  - key: skip_liveness_check
    type: boolean
    description: Stop after domain attachment with LIVENESS_SKIPPED for later follow-up.
  variants:
  - when:
      deploy_mode: satellite
    required:
    - key: site_id
      type: string
      description: Per-site ledger id, for example site-1.
    - key: site_root
      type: path
      path_class: workspace-artifact-root
      description: Root for seo/satellite-network/<network_id>/<site_id>.
    - key: network_config_path
      type: path
      description: Satellite network configuration JSON.
    - key: ledger_path
      type: path
      description: Network ledger JSON.
  - when:
      deploy_mode: pitch
    required:
    - key: pitch_id
      type: string
      description: Stable pitch id.
    - key: pitch_root
      type: path
      path_class: workspace-artifact-root
      description: Root folder containing the assembled pitch artifact.
    - key: pitch_deploy_mode
      type: enum
      values:
      - subfolder
      - subdomain
      description: Pitch hosting shape selected during setup.
    - key: target_project_name
      type: string
      description: Cloudflare Worker name for the pitch deploy.
    - key: hosting_account_label
      type: string
      description: Operator-facing hosting account label selected for the pitch deploy.
    - key: cf_account_id_env
      type: string
      description: Environment variable containing the Cloudflare account id.
    - key: cf_api_token_env
      type: string
      description: Environment variable containing the Cloudflare API token.
    - key: target_host
      type: string
      description: Domain or subdomain host that will serve the pitch.
---

# Edge check

After liveness, probe the two edge URLs whose redirects form the serving
contract: `http://<domain>/` and `https://www.<domain>/` must each answer
`301` or `308` redirecting exactly to the apex root `https://<domain>/`.
The exactness matters: a `302`, a redirect to another host, and a redirect
to a deep apex URL such as `/home` are all failing answers, because only
the apex root proves the zone's edge rules landed. The check runs beside
the final validation and is recorded in the deploy log as `edge_check`;
a failing edge never halts the deploy — every probe outcome is data, the
check never throws for a request outcome, and the reply line names the
failing edge instead of the operator reading `live` as a healthy edge.

The two probes run side by side. The http probe reuses the apex addresses
liveness settled — the apex is never resolved again — and requests pinned
to each address in turn, failing over inside the probe. The www probe
resolves `www.<domain>` in exactly one capped DNS-over-HTTPS round (the
same Cloudflare and Google resolvers as liveness, never the settle loop)
and requests pinned to the resolved addresses; an unresolved round
attempts no request. Each probe runs under one shared
`infrastructure.liveness_check_timeout_seconds` (default 30) timeout
signal across its DoH round and its address requests, and unread probe
bodies are cancelled so the sockets never pile up.

The skip rule runs before any network work: `skip_liveness_check` records
`{ skipped: true, reason: "operator requested liveness follow-up" }` (the
liveness reason verbatim, taking precedence), then `dry_run` records
`{ skipped: true, reason: "dry-run" }`. A skipped check makes no DNS query
and is never a fake pass.

Each probe is one of three record shapes. A response records
`{ url, pass, status_code, location }` with the raw Location header or
null. An unresolved www round records `{ url, pass: false, unresolved }`
naming every resolver's answer. A round whose every pinned request throws
records `{ url, pass: false, error }` with the last error's text; an empty
address list records the same shape with the "no settled address answered"
text the URL smoke uses.

`edgeFailureSummary` owns the reply-line rendering: it returns null for a
skipped or all-passing check, and otherwise joins the failing probes in
probe order with `; ` — `http <status_code>` / `www <status_code>` plus
` to <location>` when a Location header is present, `http unresolved` /
`www unresolved`, or `http error` / `www error`. Full detail stays in the
deploy log; the line is the pointer.
