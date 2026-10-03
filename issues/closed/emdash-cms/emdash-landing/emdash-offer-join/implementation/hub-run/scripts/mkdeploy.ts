import { cf, HOST, PREFIX, zoneId } from "./cf";
import { dump } from "js-yaml";
const zid = await zoneId();
const cfg = {
  _schema_version: "4.0.0",
  account_label: "tamdoma-primary",
  repo: { owner: "Tamdoma", name: PREFIX, id: process.argv[2] ?? "0" },
  worker: {
    name: PREFIX, production_branch: "main", compatibility_date: "2026-09-01", build_command: "bun run build", output_dir: "dist", repo_subdirectory: ".",
    artifact_authority: { mode: "canonical_build_closure" },
    workers_dev_url: "https://" + PREFIX + ".withered-silence-050f.workers.dev",
    zone_id: zid, custom_domains: [HOST], canonical_host: HOST, workers_dev_post_go_live: "keep_enabled",
  },
  builds: {},
  go_live: { durability_model: "api_preserved" },
};
console.log(dump(cfg));
