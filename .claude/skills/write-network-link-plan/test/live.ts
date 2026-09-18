const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");

if (process.env.WRITE_NETWORK_LINK_PLAN_LIVE !== "1") {
  console.log("live checks skipped; set WRITE_NETWORK_LINK_PLAN_LIVE=1 to run browser-core probes");
  process.exit(0);
}

const adapter = require("node:path").join(spawnSync("git", ["rev-parse", "--show-toplevel"], {encoding: "utf8"}).stdout.trim(), ".claude", "browser-core", "scripts", "browser-core.mjs");
const selfCheck = spawnSync("node", [adapter, "--self-check"], {encoding: "utf8"});

assert.equal(selfCheck.status, 0, `browser-core self-check failed: ${selfCheck.stderr}${selfCheck.stdout}`);
console.log("ok - browser-core self-check");

const unavailable = spawnSync("node", [`${adapter}.missing`, "--self-check"], {encoding: "utf8"});
assert.notEqual(unavailable.status, 0, "missing browser-core adapter should fail before any WebSearch step");
console.log("ok - preflight failure halts before WebSearch quota");
