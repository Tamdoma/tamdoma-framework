# Brief: no-zone-yet

## What
A workers.dev-only project can be prepared with no Cloudflare zone and no custom domain yet, and go-live refuses until both exist:
- `zone_id` may be `null` ("no zone yet") in the prep handoff, in deploy.yaml and in the deploy types. The key stays required in both schemas.
- Prep maps the two known placeholder forms, `""` and values starting `UNSET_`, to `null` and records the replaced value in its evidence. No other value is changed.
- `custom_domains` may be empty in deploy.yaml.
- Go-live first checks both, before any DNS read, in dry run, unconfirmed and confirmed mode alike. A missing zone or an empty domain list halts `INVALID_CONFIG` naming the field.
- The blueprint deploy.yaml seed, the quickref example and the prep input descriptions show `null` for a project with no zone yet.

## Why
Tamdoma/tamdoma-framework#251: the deploy contracts require `zone_id` as a non-null string even though only go-live uses it, so every workers.dev-first deploy invents a placeholder that is saved as if it were a real zone id and can reach go-live DNS calls. The persisted config also requires at least one custom domain, which forces an invented domain the same way.

## Done-criteria
1. A prep handoff with `zone_id: null` and `custom_domains: []` is admitted and prep succeeds, and deploy.yaml then holds `zone_id: null` and `custom_domains: []`. Shown failing on the base revision first.
2. A prep handoff with `zone_id: ""` or `zone_id: "UNSET_ZONE"` is admitted, deploy.yaml then holds `zone_id: null`, and the prep evidence names the replaced value. A real zone id string is saved unchanged. Shown failing on the base revision first.
3. Go-live for a deploy.yaml with `zone_id: null`, or with a saved `UNSET_` value, halts `INVALID_CONFIG` naming `worker.zone_id`, and with `custom_domains: []` halts naming `worker.custom_domains`. Both halts happen in dry run, unconfirmed and confirmed runs, before any DNS read or DNS change.
4. The local-business-website blueprint deploy.yaml seed, the dev-cf-workers-deploy quickref example and the `zone_id` input descriptions show that `null` means no zone yet.
