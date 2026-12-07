import { expect, test } from "bun:test";
import {
  assertImportPlanExecutable,
  assertImportReceiptVerified,
  parseEmdashHeaders,
  runSiteImport,
} from "../scripts/import";

// TARGET_NOT_EMPTY guard and import-token hygiene (data loss and secrets,
// cut-heavy-emdash only-catcher replacements): the import must refuse a
// nonempty target before touching it, and its errors must never carry the
// token. Wrong outcome: a silent wipe of live client content or a token
// landing in a receipt or error. Input: a port-0 mock EmDash answering one
// nonempty redirect list.

const IMPORT_TOKEN = "tok-import-secret-987654321";

function mockEmDashRedirectTarget(items: unknown[]): { url: string; writes: () => number; stop: () => void } {
  let writes = 0;
  const server = Bun.serve({
    port: 0,
    async fetch(req: Request): Promise<Response> {
      if ((req.method ?? "GET") !== "GET") writes += 1;
      const url = new URL(req.url);
      if (url.pathname === "/_emdash/api/redirects") return Response.json({ data: { items } });
      return Response.json({ data: {} });
    },
  });
  return { url: "http://127.0.0.1:" + String(server.port), writes: () => writes, stop: () => void server.stop(true) };
}

test("import refuses a nonempty target with TARGET_NOT_EMPTY before any write", async () => {
  const target = mockEmDashRedirectTarget([{ id: "r1" }]);
  try {
    let code = "";
    try {
      await runSiteImport({ projectRoot: process.cwd(), siteUrl: target.url, packagePath: "/nonexistent-guard-probe.emdash", token: IMPORT_TOKEN });
    } catch (error: unknown) {
      code = error instanceof Error && "code" in error ? String((error as { code: unknown }).code) : "";
    }
    expect(code).toBe("TARGET_NOT_EMPTY");
    expect(target.writes()).toBe(0);
  } finally {
    target.stop();
  }
});

test("import errors never carry the token the call was given", async () => {
  // The error-construction boundary: a refusal and a guard fetch failure
  // must not pick the token out of the request side into the message an
  // evidence file or console can persist. The mock answers a plain 401.
  const unauthorized = Bun.serve({
    port: 0,
    fetch(): Response {
      return new Response("unauthorized", { status: 401 });
    },
  });
  try {
    const url = "http://127.0.0.1:" + String(unauthorized.port);
    let message = "";
    try {
      await runSiteImport({ projectRoot: process.cwd(), siteUrl: url, packagePath: "/nonexistent.emdash", token: IMPORT_TOKEN });
    } catch (error: unknown) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).not.toBe("");
    expect(message).not.toContain(IMPORT_TOKEN);
    const guarded = mockEmDashRedirectTarget([{ id: "r1" }]);
    try {
      let guardMessage = "";
      try {
        await runSiteImport({ projectRoot: process.cwd(), siteUrl: guarded.url, packagePath: "/nonexistent.emdash", token: IMPORT_TOKEN });
      } catch (error: unknown) {
        guardMessage = error instanceof Error ? error.message : String(error);
      }
      expect(guardMessage).toContain("TARGET_NOT_EMPTY");
      expect(guardMessage).not.toContain(IMPORT_TOKEN);
    } finally {
      guarded.stop();
    }
  } finally {
    unauthorized.stop(true);
  }
});

test("IMPORT_NOT_VERIFIED and IMPORT_BLOCKED validators plus header parsing", () => {
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "verified" }, receiptDigestValid: false })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "failed", receipt: { verification: "verified" }, receiptDigestValid: true })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "mismatch" }, receiptDigestValid: true })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "verified" }, receiptDigestValid: true })).not.toThrow();
  expect(() => assertImportPlanExecutable({ blockers: [{ code: "target_not_empty" }] })).toThrow("IMPORT_BLOCKED");
  expect(() => assertImportPlanExecutable({ blockers: [] })).not.toThrow();
  expect(parseEmdashHeaders(undefined)).toEqual({});
  expect(parseEmdashHeaders("CF-Access-Client-Id: abc\nCF-Access-Client-Secret: def\n")).toEqual({
    "CF-Access-Client-Id": "abc",
    "CF-Access-Client-Secret": "def",
  });
});
