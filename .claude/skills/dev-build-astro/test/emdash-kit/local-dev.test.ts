import { expect, test } from "bun:test";
import { renderLocalWranglerConfig } from "../../kit/emdash/local-dev";

const config = renderLocalWranglerConfig({ localId: "e2e-kit-1", port: 4377 });

test("worker main, compatibility date and flags are fixed", () => {
  expect(config.main).toBe("../src/worker.ts");
  expect(config.compatibility_date).toBe("2026-09-01");
  expect(config.compatibility_flags).toEqual(["nodejs_compat"]);
});

test("deployed binding names are kept with local-only IDs", () => {
  expect(config.d1_databases).toEqual([
    { binding: "DB", database_name: "e2e-kit-1", database_id: "e2e-kit-1" },
  ]);
  expect(config.kv_namespaces).toEqual([{ binding: "SESSION", id: "e2e-kit-1" }]);
  expect(config.r2_buckets).toEqual([{ binding: "MEDIA", bucket_name: "e2e-kit-1-media" }]);
  expect(config.images).toEqual({ binding: "IMAGES" });
  expect(config.send_email).toEqual([{ name: "EMAIL" }]);
});

test("EMDASH_SITE_URL is the local origin", () => {
  expect(config.vars).toEqual({ EMDASH_SITE_URL: "http://127.0.0.1:4377" });
});

test("no deployed identity leaks in", () => {
  const json = JSON.stringify(config);
  expect(json).not.toContain("fixture-e2e.example.com");
});
