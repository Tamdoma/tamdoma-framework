import { afterEach, expect, test } from "bun:test";
import { checkLiveness } from "../../../subroutines/validation/liveness";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("liveness requires text/html title", async () => {
  globalThis.fetch = (async () =>
    new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } })) as unknown as typeof fetch;
  const result = await checkLiveness({
    domain: "site-1.example.test",
    skipLiveness: false,
    dryRun: false,
    config: { infrastructure: { cf_hosting_pool: [], liveness_check_timeout_seconds: 1 } },
  } as unknown as Parameters<typeof checkLiveness>[0]);
  expect(result.skipped).toBe(false);
  if (!result.skipped) expect(result.title).toBe("ok");
});

test("liveness rejects non-html response", async () => {
  globalThis.fetch = (async () =>
    new Response("{}", { status: 200, headers: { "content-type": "application/json" } })) as unknown as typeof fetch;
  await expect(checkLiveness({
    domain: "site-1.example.test",
    skipLiveness: false,
    dryRun: false,
    config: { infrastructure: { cf_hosting_pool: [], liveness_check_timeout_seconds: 1 } },
  } as unknown as Parameters<typeof checkLiveness>[0])).rejects.toThrow("LIVENESS_HTTP_ERROR");
});
