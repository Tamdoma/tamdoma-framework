// ad hoc: extract this run's created resource ids from the mutated deploy.yaml -> .temp/created-ids.json
import { load } from "js-yaml";
import { readFileSync, writeFileSync } from "node:fs";
const cfg = load(readFileSync(process.argv[2] as string, "utf8")) as any;
writeFileSync(process.argv[3] as string, JSON.stringify({
  production_trigger: cfg.builds?.production_trigger_uuid,
  preview_trigger: cfg.builds?.preview_trigger_uuid,
  connection: cfg.builds?.repo_connection_uuid,
  d1: cfg.worker?.emdash?.resources?.d1_database_id,
  kv: cfg.worker?.emdash?.resources?.session_kv_id,
}, null, 2));
console.log("created ids recorded");
