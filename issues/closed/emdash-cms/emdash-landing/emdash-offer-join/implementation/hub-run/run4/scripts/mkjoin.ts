// ad hoc: writes the join prep and bring-up handoffs. Arg: <tag> (names the log files)
import { load } from "js-yaml";
import { readFileSync, writeFileSync } from "node:fs";
const tag = process.argv[2] as string;
const cfg = load(readFileSync("proj/inputs/deploy.yaml", "utf8")) as any;
const base = ".temp/proj";
const specWs = ".temp/spec/workspaces/emdash-offer-join-u7";
const logs = `${specWs}/logs/development/dev-cf-workers-deploy`;
const prep = {
  $schema: "handoff-v1", objective: "join prep autumn-promo",
  inputs: {
    deploy_action: "prep", project_root: base, project_config_path: `${specWs}/infrastructure/deploy.yaml`, workspace: "emdash-offer-join-u7",
    account_label: cfg.account_label, repo_owner: cfg.repo.owner, repo_name: cfg.repo.name, repo_id: cfg.repo.id,
    worker_name: cfg.worker.name, production_branch: "main", compatibility_date: cfg.worker.compatibility_date,
    build_command: cfg.worker.build_command, output_dir: cfg.worker.output_dir, repo_subdirectory: "/",
    workers_dev_url: cfg.worker.workers_dev_url, zone_id: cfg.worker.zone_id, custom_domains: cfg.worker.custom_domains,
    canonical_host: cfg.worker.canonical_host, offer_slug: "autumn-promo",
  },
  outputs: { log_path: `${logs}/prep-handoff-${tag}.log` },
};
const bring = {
  $schema: "handoff-v1", objective: "join bring-up autumn-promo",
  inputs: { deploy_action: "bring_up", project_root: base, project_config_path: `${specWs}/infrastructure/deploy.yaml`, registry_path: ".temp/spec/shared/infrastructure/deploy-accounts.yaml", offer_slug: "autumn-promo", join_stage: "draft" },
  outputs: { log_path: `${logs}/bring-up-handoff-${tag}.log` },
};
writeFileSync(`handoffs/join-prep-${tag}.json`, JSON.stringify(prep, null, 2));
writeFileSync(`handoffs/join-bring-up-${tag}.json`, JSON.stringify(bring, null, 2));
