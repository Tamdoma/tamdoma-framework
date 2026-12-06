import { expect, test } from "bun:test";
import placeholderWorker from "../kit/placeholder-worker/index";

const PLACEHOLDER_ROUTES = [
  "/",
  "/_emdash/admin/setup",
  "/_emdash/api/setup/status",
  "/_emdash/api/setup",
  "/_emdash/api/setup/admin",
];

test("placeholder worker answers inert on every route", async () => {
  const worker = placeholderWorker as { fetch: (request: Request) => Response | Promise<Response> };
  for (const route of PLACEHOLDER_ROUTES) {
    const response: Response = await worker.fetch(new Request("https://placeholder.invalid" + route, { method: route.includes("api/setup") && route !== "/_emdash/api/setup/status" ? "POST" : "GET" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-launch-placeholder")).toBe("emdash-launch-placeholder");
    const body: string = await response.text();
    expect(body).not.toContain("setup");
  }
});
