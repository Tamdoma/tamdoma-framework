# Brief: prep-registry-check

## What
Prep checks the deploy account registry before it writes anything, and registry errors leave typed evidence:
- `runPrep` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` reads `deploy-accounts.yaml` at the path derived from `project_config_path` (the same derivation join prep uses), validates it with the registry schema bring-up uses, finds the entry for `account_label`, and checks that the host of `workers_dev_url` is `<worker.name>.<workers_dev_subdomain>.workers.dev`. Any failure halts `INVALID_CONFIG` before the first file write. Prep never rewrites the URL and never writes the registry.
- A registry file that is missing, is not valid YAML or fails its schema halts typed `INVALID_CONFIG` (with the registry path, plus the validation errors for a schema failure) at every action that reads it, so the error file is written and replaces an older one. (A,C)
- A successful run of any deploy action removes a `workers-deploy-error.json` left beside its log by an earlier halt.

## Why
Tamdoma/tamdoma-framework#177: a registry entry missing `workers_dev_subdomain` passed prep and the operator's deployment-prep checkpoint, then crashed bring-up with an untyped schema error and no error file. The only error file in the log folder was a stale one from an earlier prep halt, which misled diagnosis.

## Done-criteria
1. Prep for a project whose registry file is missing, is not valid YAML, has an account without `workers_dev_subdomain`, or has no entry for the handoff's `account_label`, halts `INVALID_CONFIG` naming the registry path, writes the typed error file, and leaves deploy.yaml, `wrangler.jsonc` and `public/_headers` as they were. Shown failing on the base revision first. (A,C)
2. Prep with a `workers_dev_url` whose host differs from `<worker.name>.<workers_dev_subdomain>.workers.dev` halts `INVALID_CONFIG` naming both hosts, with deploy.yaml and the registry unchanged. Prep with the matching host succeeds as before.
3. Bring-up with a registry that fails its schema halts `INVALID_CONFIG` before any Cloudflare call, and its typed error file replaces an older error file in the same log folder. Shown failing on the base revision first.
4. After a halted prep left `workers-deploy-error.json` beside its log, a successful prep in the same folder removes it. Shown failing on the base revision first.
