import { load } from "js-yaml";
import { readFileSync, writeFileSync } from "node:fs";
const cfg = load(readFileSync("proj/inputs/deploy.yaml", "utf8")) as any;
const base = ".temp/proj";
const prep = {
  $schema: "handoff-v1", objective: "static baseline prep",
  inputs: {
    deploy_action: "prep", project_root: base, project_config_path: base + "/inputs/deploy.yaml", workspace: "emdash-offer-join-u7",
    account_label: cfg.account_label, repo_owner: cfg.repo.owner, repo_name: cfg.repo.name, repo_id: cfg.repo.id,
    worker_name: cfg.worker.name, production_branch: "main", compatibility_date: cfg.worker.compatibility_date,
    build_command: cfg.worker.build_command, output_dir: cfg.worker.output_dir, repo_subdirectory: "/",
    workers_dev_url: cfg.worker.workers_dev_url, zone_id: cfg.worker.zone_id, custom_domains: cfg.worker.custom_domains,
    canonical_host: cfg.worker.canonical_host, analytics_config_path: base + "/inputs/analytics-config.yaml",
  },
  outputs: { log_path: ".temp/logs/static-workers-prep.json" },
};
const bring = {
  $schema: "handoff-v1", objective: "static baseline bring-up",
  inputs: { deploy_action: "bring_up", project_root: base, project_config_path: base + "/inputs/deploy.yaml", registry_path: ".temp/registry.yaml" },
  outputs: { log_path: ".temp/logs/static-workers-bring-up.json" },
};
writeFileSync("handoffs/static-prep.json", JSON.stringify(prep, null, 2));
writeFileSync("handoffs/static-bring-up.json", JSON.stringify(bring, null, 2));
