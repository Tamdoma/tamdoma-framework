---
parent_skill: dev-cf-domain-purchase
inputs:
  required:
  - key: network_config_path
    type: path
    description: Satellite-network config with infra.cf_hosting_pool and domain settings.
  - key: ledger_path
    type: path
    description: Network ledger path.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network artifact root seo/satellite-network/<network_id> containing
      the site folders.
  optional:
  - key: mode
    type: enum
    values:
    - per-network
    - per-site
    - rollback
    - dry-run-availability
    - account-status-report
    description: Top-level mode when local planning is delegated.
  - key: site_id
    type: string
    description: Single site id to scope the check.
---

# Dry-Run Availability

An early, non-billing check. Run the manual check entry over the handoff:

```bash
bun --env-file=<framework>/.env --env-file=.env --env-file=.env.local .claude/skills/dev-cf-domain-purchase/scripts/check-domains.ts <handoff.json>
```

The env files supply the per-account `CF_<acct8>_API_TOKEN` Registrar tokens; a later file wins over an earlier one and a missing file is skipped.

The script reads `inputs.network_config_path`, `inputs.ledger_path`, `inputs.network_root`, and the optional `inputs.site_id` to scope one site; `outputs.log_path` is optional and writes log facts when present.

For every site on the ledger's purchase surface without a live `08-domain/purchase_log.json`, the check reads the account's Registrar token, POSTs `result.domains[]` domain-checks against the site's assigned account in batches of 20 new-mode names, and evaluates `assertPlannedDomainRegistrable` — the same registrable step the purchase command runs, so a name that would halt at buy time surfaces here first. It prints each verified name with its recorded price and every problem line.

- Verified names print as `<name> <price> <currency>`; problems name the site or domain, the reason, and the next step. A missing token names its env var, account label and served sites; a rejected or unverifiable name notes that no supported rename exists for an existing ledger and names the Off route.
- No approval, no caps, no registration POST, no lock, and no file writes: the check is read-only and sets exit code 1 when any problem is reported.
