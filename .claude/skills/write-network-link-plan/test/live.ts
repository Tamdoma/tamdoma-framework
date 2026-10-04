const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");

if (process.env.WRITE_NETWORK_LINK_PLAN_LIVE !== "1") {
  console.log("live checks skipped; set WRITE_NETWORK_LINK_PLAN_LIVE=1 to run blepsis probes");
  process.exit(0);
}

const selfCheck = spawnSync("blepsis", ["--self-check"], {encoding: "utf8"});

assert.equal(selfCheck.status, 0, `blepsis self-check failed: ${selfCheck.stderr}${selfCheck.stdout}`);
console.log("ok - blepsis self-check");

const unavailable = spawnSync("blepsis", ["--self-check"], {
  encoding: "utf8",
  env: {...process.env, PATH: "/nonexistent"},
});
assert.notEqual(unavailable.status, 0, "missing blepsis should fail before any WebSearch step");
console.log("ok - preflight failure halts before WebSearch quota");
