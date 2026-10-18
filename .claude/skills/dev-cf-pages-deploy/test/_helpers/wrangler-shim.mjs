#!/usr/bin/env bun
// Stateless wrangler fake for the per-site/pitch/shutdown fixtures: every
// production argv replays a wrangler-4.54.0 recording through
// ./wrangler-replay.ts. World-dependent argv take their case from
// WRANGLER_REPLAY_CASE (default p1-deploy-first); the WRANGLER_DEPLOY_*
// envs derive faults from the recorded deploy answer (fail-always,
// fail-once with WRANGLER_SHIM_STATE counter, quota, no-id). An argv with
// no production caller fails recording-missing. The only hand-written
// answer kept is the `token:<token>` stderr line that proves redaction.

import { answerWrangler } from "./wrangler-replay.ts";

const args = process.argv.slice(2);

const select = (argv) =>
  process.env.WRANGLER_REPLAY_CASE ??
  (argv[0] === "deploy" && argv[1] === "--config" ? "p1-deploy-first" : undefined);

const finish = (answer) => {
  let stderr = answer.result.stderr;
  if (args.join(" ") !== "--version" && process.env.CLOUDFLARE_API_TOKEN) {
    stderr = `token:${process.env.CLOUDFLARE_API_TOKEN}\n` + stderr;
  }
  process.stdout.write(answer.result.stdout);
  process.stderr.write(stderr);
  process.exit(answer.result.exit_code);
};

try {
  finish(answerWrangler(args, { env: process.env, select }));
} catch (error) {
  let stderr = String(error.message) + "\n";
  if (args.join(" ") !== "--version" && process.env.CLOUDFLARE_API_TOKEN) {
    stderr = `token:${process.env.CLOUDFLARE_API_TOKEN}\n` + stderr;
  }
  process.stderr.write(stderr);
  process.exit(3);
}
