# Design: prep-registry-check

## Binding decisions, verbatim
Source chart: issues/chart/workers-deploy-run (CHART.md, INTAKE.md source #177). Each binding that applies to this leaf follows verbatim.

Exclusions for this leaf: the #176 half of the settled line below (doc alignment and the `output_dir` halt detail) belongs to leaf prep-docs. Zone and custom-domain rules (prep-carryover Q1, Q4) belong to leaf no-zone-yet. The `public/_headers` prep block belongs to leaf headers-single-writer.

### Fork: prep-carryover (issues/chart/workers-deploy-run/forks/prep-carryover.md), Findings line settled without a round
- Settled, no round (B,C): #176 is doc alignment under the locked repo-clone meaning (CHART.md Off route), plus the `INVALID_CONFIG` detail at `deploy-core.ts:345` naming the expected repo-root form (C). #177 is implementation under systemic-structure 4a: prep reads the registry at the derived path `specRootForConfig(project_config_path)/shared/infrastructure/deploy-accounts.yaml` (`deploy-core.ts:1360-1361`), checks the `workers_dev_url` host against `<worker>.<workers_dev_subdomain>.workers.dev` (`:1064`) and halts `INVALID_CONFIG` on mismatch, never overwriting the URL or writing the registry (C); registry schema failures become typed `INVALID_CONFIG` like `readProjectConfig` (`:694-705`) so `writeFailure` replaces the old error file; a successful run clears a stale `workers-deploy-error.json` (B,C).

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 4 only
4. 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it. Binding: values created inside the route are checked only once they exist; diagnostic and note writes are not real changes. Foreclosed: 4b check all at step 1.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call, account or credential. Every proof is a real invocation of the deploy runners in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, on its existing temporary fixtures with the fake Cloudflare client. No new machinery.
- #177 is a proven bug: criteria 1, 3 and 4 are each shown failing on the base revision before the fix.
- The host check (criterion 2) is new behaviour: one deliberate break (skipping the host comparison) turns its mismatch case red.
- A test that writes a registry fixture reads the real registry schema through the runner. It keeps no copied list of required registry fields.

## Leaf architecture
Owned surfaces, all in `.claude/skills/dev-cf-workers-deploy/`:
- `scripts/deploy-core.ts` `readRegistry`: the whole read is typed. A missing file (`ENOENT`) and a YAML syntax error (`YAMLException`, as `parseProjectConfigYaml` at `deploy-core.ts:285-297` handles it) halt `INVALID_CONFIG` with context `registry_path`, and a schema failure validates with `validateForHalt` and halts `INVALID_CONFIG` (`validation/preflight`, context `registry_path` and `validation_errors`), instead of the raw throw from `readYaml` (`deploy-core.ts:253-257`), which reads and parses before it validates. Other read errors propagate unchanged. (A,C) This one change makes every reader typed: join context, review deploy, bring-up and go-live. The same shape already exists in `scripts/run-access-gate.ts` `readRegistry` and in `readProjectConfig`. Open for the plan: whether the two `readRegistry` copies become one shared function or stay two; either way both halt the same code with the same context keys.
- `runPrep`: after the join dispatch and before the first file write, read the registry at `joinRegistryPath(project_config_path)`, find the entry whose `label` equals `account_label` (halt `INVALID_CONFIG` "account_label not found in deploy registry", as `resolveAccount` does), and compare the `workers_dev_url` host with `<worker.name>.<workers_dev_subdomain>.workers.dev` (the form `expectedCustomDomainTarget` builds). A mismatch halts `INVALID_CONFIG` with context `workers_dev_url`, `expected_host` and `registry_path`. On the base revision the first write in the standalone path is the `public/_headers` copy, so the check sits before that block.
- Prep does not call `resolveAccount`, because that function also reads the account's credential variables and prep makes no Cloudflare call. Bring-up still resolves credentials before its first Cloudflare change.
- `writeDone`: every action's success path calls it, so it removes `workers-deploy-error.json` beside the log (no error when absent). One place covers prep, join, review deploy, review off, bring-up and go-live.

Consumers of the changed state:
- `writeFailure` writes the error file only for a `DeployHalt`. The typed registry halt reaches it through each runner's existing catch. Reusable as is.
- Join prep (`joinContextFor`) already reads the registry at the same derived path, so it gains the typed registry halts with no other change. The host check is standalone prep only: it sits after the join dispatch, which returns `runJoinPrep`, and the hub's host truth is its recorded config's `workers_dev_url`, not the join handoff's. (A,C)
- EmDash prep goes through the same `runPrep` path after the join dispatch, so the check covers it with no extra branch.
- Bring-up, review deploy and go-live read `inputs.registry_path` from their handoffs, while prep derives the path. The blueprint and skill docs point both at `.spec/shared/infrastructure/deploy-accounts.yaml`. Open for the plan: confirm that the dispatch docs (`subroutines/phases/bring-up.md`, `subroutines/prep/resolve-deploy-target.md`) describe the same file. A difference is recorded in the plan, not changed here.
- The registry file itself is owned by dev-cf-workers-setup and written at deployment-intake. This leaf never writes it.

