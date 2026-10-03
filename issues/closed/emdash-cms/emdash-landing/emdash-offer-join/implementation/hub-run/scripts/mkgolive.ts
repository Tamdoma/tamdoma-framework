import { writeFileSync } from "node:fs";
const base = ".temp/proj";
writeFileSync("handoffs/baseline-go-live.json", JSON.stringify({
  $schema: "handoff-v1", objective: "baseline go-live",
  inputs: { deploy_action: "go_live", project_root: base, project_config_path: base + "/inputs/deploy.yaml", registry_path: ".temp/registry.yaml", confirm_cutover: true },
  outputs: { log_path: ".temp/logs/baseline-go-live.json" },
}, null, 2));
