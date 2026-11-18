import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

// built-link-orphans criterion 2: a built fixture with a navigation spec and
// a non-root base passes the real verify-nav-closure.js CLI when the product
// page is linked only by a relative href from a reachable grid page — no
// intent file, no absolute spec hrefs.
const SCRIPT = join(import.meta.dir, "..", "scripts", "verify-nav-closure.js");
const FIXTURE = join(import.meta.dir, "..", "scripts", "fixtures", "nav-closure", "base-relative");

test("nav-closure CLI passes a base-relative anchored product page", () => {
  const result = spawnSync("node", [
    SCRIPT,
    join(FIXTURE, "project"),
    "--composition-maps-path", join(FIXTURE, "composition-maps"),
    "--navigation-closure-intent-path", ".navigation-closure-intent.json",
    "--dist-root", join(FIXTURE, "project", "dist"),
  ], { encoding: "utf8" });
  expect(result.status, result.stderr + result.stdout).toBe(0);
  expect(result.stdout).toContain("nav-closure: ok");
  expect(result.stderr).not.toContain("NAV_CLOSURE_ORPHAN_PAGE");
  expect(result.stderr).not.toContain("NAV_CLOSURE_INTENT_STALE");
});
