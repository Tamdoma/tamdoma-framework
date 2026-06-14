#!/usr/bin/env bun

import { existsSync, readFileSync, writeFileSync } from "fs";

const args = process.argv.slice(2);

if (args.join(" ") !== "--version" && process.env.CLOUDFLARE_API_TOKEN) {
  console.error(`token:${process.env.CLOUDFLARE_API_TOKEN}`);
}

if (args.join(" ") === "--version") {
  console.log("wrangler 4.54.0");
} else if (args.join(" ") === "whoami --json") {
  console.log(JSON.stringify({ account_id: process.env.CLOUDFLARE_ACCOUNT_ID }));
} else if (args.join(" ") === "pages project list --json") {
  const count = Number(process.env.WRANGLER_PROJECT_COUNT ?? "0");
  console.log(JSON.stringify(Array.from({ length: count }, (_, index) => ({ name: `existing-${index}` }))));
} else if (args[0] === "pages" && args[1] === "project" && args[2] === "create") {
  console.log(JSON.stringify({ name: args[3] }));
} else if (args[0] === "pages" && args[1] === "deploy") {
  handleDeploy();
} else if (args[0] === "deploy" && args[1] === "--config") {
  handleDeploy();
} else if (args[0] === "pages" && args[1] === "deployment" && args[2] === "list") {
  const id = process.env.WRANGLER_PROMOTION_MISMATCH === "1" ? "dep-other" : "dep-1";
  console.log(JSON.stringify([{ id, environment: "production" }]));
} else {
  console.error(`unexpected wrangler args: ${args.join(" ")}`);
  process.exit(2);
}

function handleDeploy() {
  if (process.env.WRANGLER_DEPLOY_QUOTA === "1") {
    console.error("Cloudflare Pages project limit quota exceeded");
    process.exit(1);
  }
  if (process.env.WRANGLER_DEPLOY_FAIL_ALWAYS === "1") {
    console.error("transient network failure");
    process.exit(1);
  }
  if (process.env.WRANGLER_DEPLOY_FAIL_ONCE === "1") {
    const counterPath = process.env.WRANGLER_SHIM_STATE;
    const count = counterPath && existsSync(counterPath) ? Number(readFileSync(counterPath, "utf8")) : 0;
    if (counterPath) writeFileSync(counterPath, String(count + 1));
    if (count === 0) {
      console.error("transient network failure");
      process.exit(1);
    }
  }
  if (process.env.WRANGLER_DEPLOY_NO_ID === "1") {
    console.log("deployment completed");
    process.exit(0);
  }
  console.log("deployment id: dep-1");
}
