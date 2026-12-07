import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

test("successful import CLI keeps token and header values out of its receipt and output", async () => {
  const project: string = await mkdtemp(join(tmpdir(), "import-secret-proof-"));
  const headerSecret: string = "header-import-secret-123456789";
  const headers: string = "X-Probe-Secret: " + headerSecret;
  const target: Bun.Server<undefined> = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request: Request): Response {
      if (request.headers.get("Authorization") !== "Bearer " + IMPORT_TOKEN || request.headers.get("X-Probe-Secret") !== headerSecret) {
        return new Response("unauthorized", { status: 401 });
      }
      const url: URL = new URL(request.url);
      switch (url.pathname) {
        case "/_emdash/api/redirects":
          return Response.json({ data: { items: [] } });
        case "/_emdash/api/admin/users":
          return Response.json({ data: { items: [{ id: "admin-id", role: 50 }] } });
        case "/_emdash/api/content/pages/home-id":
          return Response.json({ data: { item: { id: "home-id" } } });
        case "/_emdash/api/content/site/site-id":
          return Response.json({ data: { item: { id: "site-id" } } });
        default:
          return new Response("not found", { status: 404 });
      }
    },
  });
  try {
    const packagePath: string = join(project, "probe.emdash");
    const preloadPath: string = join(project, "emdash-child.ts");
    const evidenceDir: string = join(project, "evidence");
    await mkdir(join(project, "src", "emdash"), { recursive: true });
    await writeFile(join(project, "src", "emdash", "entry-ids.json"), JSON.stringify({ home: "home-id", site: "site-id", offers: {} }));
    await writeFile(packagePath, "small package placeholder");
    const analyze: string = JSON.stringify({ planDigest: "plan-digest", plan: { principals: [{ id: "source-author" }], blockers: [], transformations: [], decisions: { principalMappings: { "source-author": "admin-id" } } } });
    const confirm: string = JSON.stringify({ operationId: "probe-import", state: "complete", receiptDigestValid: true, receipt: { verification: "verified" } });
    const preload: string = `import { strict as assert } from "node:assert";
const spawnSync: typeof Bun.spawnSync = Bun.spawnSync;
Bun.spawnSync = ((argv: string[], options: { env: { EMDASH_TOKEN: string; EMDASH_HEADERS: string } }): ReturnType<typeof Bun.spawnSync> => {
  assert.deepEqual(argv.slice(0, 5), [process.execPath, "x", "emdash", "site", "import"]);
  assert.equal(options.env.EMDASH_TOKEN, ${JSON.stringify(IMPORT_TOKEN)});
  assert.equal(options.env.EMDASH_HEADERS, ${JSON.stringify(headers)});
  const output: string = argv.includes("--confirm") ? ${JSON.stringify(confirm)} : ${JSON.stringify(analyze)};
  return spawnSync([process.execPath, "-e", "process.stdout.write(" + JSON.stringify(output) + ")"]);
}) as typeof Bun.spawnSync;
`;
    await writeFile(preloadPath, preload);
    const child: Bun.Subprocess<"ignore", "pipe", "pipe"> = Bun.spawn([
      process.execPath, "--preload", preloadPath, join(import.meta.dir, "..", "scripts", "import.ts"),
      "--project", project, "--url", "http://127.0.0.1:" + String(target.port),
      "--package", packagePath, "--evidence-dir", evidenceDir,
    ], { cwd: project, stdin: "ignore", stdout: "pipe", stderr: "pipe", env: { ...process.env, EMDASH_TOKEN: IMPORT_TOKEN, EMDASH_HEADERS: headers } });
    const [stdout, stderr]: [string, string] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()]);
    expect(await child.exited, stdout + stderr).toBe(0);
    const receipt: string = await readFile(join(evidenceDir, "import-receipt.json"), "utf8");
    const parsed: { verification: string; receiptDigestValid: boolean; firstAnalyzeArgv: string[]; confirmArgv: string[] } = JSON.parse(receipt);
    expect(parsed.verification).toBe("verified");
    expect(parsed.receiptDigestValid).toBe(true);
    expect(parsed.firstAnalyzeArgv).toContain("--analyze");
    expect(parsed.confirmArgv).toContain("--confirm");
    expect(stdout + stderr).not.toContain(IMPORT_TOKEN);
    expect(stdout + stderr).not.toContain(headerSecret);
    expect(receipt).not.toContain(IMPORT_TOKEN);
    expect(receipt).not.toContain(headerSecret);
  } finally {
    target.stop(true);
    await rm(project, { recursive: true, force: true });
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
