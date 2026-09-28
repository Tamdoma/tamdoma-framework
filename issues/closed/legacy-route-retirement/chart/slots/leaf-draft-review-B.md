# Disagreements

Paths below are relative to the framework root. No other slot's review was read.

## F1 · Criterion 4 requires repairing a broken shutdown contract outside the owned surfaces

Stage 1 defaults to `dev-cf-pages-deploy/scripts/run-per-site.ts` (`admin-satellite-network-decommission/scripts/teardown-core.ts:262`). Its handoff supplies `mode: link-removal-only`, `public_path` and `deploy_log_path` (`:601`). The real deploy entry instead requires `deploy_mode: satellite`, `site_root`, `network_config_path` and `ledger_path` (`dev-cf-pages-deploy/scripts/deploy-core.ts:78`). It rejects the shutdown handoff before reaching the 0.3.0 preflight branch. Retaining that branch does not make shutdown work.

The existing test explicitly expects the default entry to fail (`admin-satellite-network-decommission/test/run-fixtures.ts:226`). The mock performs link removal itself (`test/fixtures/peer-skill-mocks/deployer-mock.ts:29`). Production cannot inherit that behavior by preserving the mock. The handoff also targets only `public/index.html`, not the deployed `07-build/dist` route tree. This must be settled before claiming the old networks remain decommissionable.

Replace the design's criterion-4 interpretation with:

> Decommission preservation includes repairing the existing shutdown-to-deploy contract. Stage 1 must remove the recorded client links from the actual frozen site's deployed artifact tree and redeploy through a supported shutdown operation. It must verify the original deployment baseline before mutation and record the resulting shutdown artifact separately. Do not rewrite historical audit hashes to make changed bytes pass normal build freshness checks. The operation must not admit ordinary legacy rebuilds or content updates. Own `admin-satellite-network-decommission/scripts/teardown-core.ts`, its contracts and tests, and the required `dev-cf-pages-deploy` entry, handoff and deploy-core changes. If this repair is split into a prerequisite leaf, deletion depends on its passing shutdown proof.

## F2 · The keep-set and fixture boundary are not defined enough to implement criterion 4

The current fixture ledger is 0.4.0 (`admin-satellite-network-decommission/test/fixtures/teardown-fixture/ledger.json:2`). The fixture runner replaces deploy, domain retirement, Pages archive, Worker deletion and browser verification (`test/run-fixtures.ts:136–141`). Stage 2 needs those separate connectors, not a deployer alone (`scripts/teardown-core.ts:826–830`). The production deploy path resolves a Cloudflare account even for a dry run (`dev-cf-pages-deploy/scripts/deploy-core.ts:147–179`). Therefore the existing fixture cannot prove credential-free execution through the real deploy entry, and “fixture deployer” could let the implementer bypass the very keep-set being tested.

Replace criterion 4 with:

> Retain 0.3.0 ledger parsing and atomic writes, the shutdown command wrappers, `admin-satellite-network-decommission` contracts, snapshot and cooldown logic, link-removal verification, domain retirement, Pages archive and Worker deletion adapters, and the shared status-report dependencies invoked by those commands. Retain only the legacy deployment-baseline reader needed by the repaired shutdown operation. Preserve the recorded link plan, purchase/deploy receipts and archived artifacts as inputs. Stage 2 must check the immutable stage-1 snapshot and finish domain and hosting retirement after the recorded cooldown.
>
> Add an explicit 0.3.0 fixture. Exercise the real stage-1 handoff parser, link-removal code, baseline validation and receipt writing, then stage 2. Replace only external deployment, registrar, hosting and browser effects with local fixture adapters. Do not replace the whole production deploy entry with the existing link-removing mock. Assert that links disappear from every recorded affected route, unrelated content remains, cooldown is enforced and the ledger reaches archived. Save the output under the OS temp directory. This is an offline contract proof, not proof of production authentication or activation. Keep production authentication unchanged and do not mock an authentication success.

Add those decommission surfaces, fixture adapters and `test:satellite-network-decommission` coverage to explicit test ownership. The credential-free fixture seam must be part of the design. It does not exist at the required boundary today.

## F3 · Removing the listed paths and prose still leaves legacy write routes

`write-satellite-content/SKILL.md:22`, `:79`, `:117` and `:131` expose the legacy per-site weave and feasibility routes. This skill is absent from the owned surfaces. `admin-satellite-republish/scripts/republish.ts:3` remains another mutation entry and is also absent. The design owns only the cadence skill text, but `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:919–921` still applies a 0.3.0 drip patch. These contradict the frozen-network decision even if the search strings disappear.

Add this owned-surface text:

> Remove the legacy per-site and dry-run-feasibility routes from `write-satellite-content`, including their route contracts and exclusive callers. Preserve shared helpers used by v2 prep, finalize, verify and batch workers. Own `admin-satellite-republish` and the cadence execution scripts. Refuse ordinary republish, content generation and cadence mutation on a 0.3.0 ledger. Preserve v2 behavior. Frozen 0.3.0 mutations are available only through the shutdown operation chosen in QC-C1. Test direct script entry as well as skill dispatch.

## F4 · Criterion 3 substitutes string absence for the promised behavior

The search misses the executable paths in F3. It also forbids legitimate negative-test references and unrelated shared-tool references unless they happen to be in the shutdown keep-set. Criterion 5 requires testing rejection of the removed blueprint, so those negative fixtures need not erase its identity. The operator retired an offered workflow. A test proving refusal does not offer it.

Replace criterion 3 with:

> Search `.claude/` for the retired skill, blueprint, phase names and legacy route selectors. Classify every remaining match in the implementation report. Allow only the shutdown dependency closure, negative tests proving rejection, and caller-audited references belonging to another live route. No user-facing instruction or executable path may offer a legacy satellite build, resume, rebuild or update. Verify that directly invoking the former entrypoints is refused, not just that their documentation was deleted.
