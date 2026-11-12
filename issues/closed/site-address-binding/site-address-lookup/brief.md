# Brief: site-address-lookup

## What

One function answers "what is this site's current address". It returns the name recorded in the ledger (`sites[].domain.name`) when one is recorded, and otherwise the config name through `effectiveSiteDomain` with its override rule. It lives next to `effectiveSiteDomain`, in `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` or a module that file re-exports.

The planner uses it wherever it takes a site's address for the plan files (`effectiveSite` in `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, which feeds the base URL of the schema file).

Observable outcome: after `satellite-ledger-cli.ts write-site-domain` changes a planned site's name, the next plan run on a network with no update cycle writes the new host into that site's schema file.

Not in this leaf: the renderer's use of the function (leaf `renderer-address-binding`), and the preview and the replan route (leaf `predeploy-replan-route`).

## Why

Report Tamdoma/tamdoma-framework#592. A site's address is looked up three ways. The planner reads the config. The renderer reads the ledger first, then the config without the override rule. The operator changes the address only in the ledger. So the plan files keep an address the site no longer uses, and the built page carried old hosts in its structured data.

## Done-criteria

1. With nothing changed, a plan run on a planned, never-deployed test network with no update cycle leaves every plan file byte-identical. This arm runs first.
2. After `write-site-domain` gives one site of that network a new name, a plan run writes the new host into the site-owned URLs of that site's `02-schema/schema.json`, the old host appears nowhere in that file, and every other site's plan files keep their bytes.
3. A site whose ledger holds a name that is recorded but is not a valid domain name stops the plan run with an error that names the site and the value, before any plan file is written. The config name is never used in its place.
4. A site with no name recorded in the ledger gets the config name under the existing override rule, as today.
5. An update run (a ledger with an open cycle) where the config name and the ledger name differ still stops with `PLAN_UPDATE_INPUT_REFUSED`, as today.
6. The config file bytes, the recorded `config_hash` and `00-network/persona-seeds.json` are the same before and after each of these runs.
