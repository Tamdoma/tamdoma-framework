// Outside merge coverage: test:cf-pages-deploy does not run this file. It
// never calls Cloudflare — it only checks env presence. A real provider
// proof is separate work (its own chart).
import { expect, test } from "bun:test";

const runSmoke = process.env.CF_SMOKE_TEST === "1";

(runSmoke ? test : test.skip)("real Cloudflare smoke requires operator-provided credentials and domain", () => {
  expect(process.env.CF_SMOKE_TEST).toBe("1");
  expect(process.env.CF_TEST_ACCOUNT_ID).toBeTruthy();
  expect(process.env.CF_TEST_API_TOKEN).toBeTruthy();
  expect(process.env.CF_TEST_DOMAIN).toBeTruthy();
});
