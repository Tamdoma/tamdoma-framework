import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { copyFixture, freePort } from "./helpers/index";
import { renderLocalWranglerConfig } from "../../dev-build-astro/kit/emdash/local-dev";
import { sendClientInvite, verifyClientAcceptance } from "../scripts/verify-client-acceptance";
const { CLAIM_START_PATH, claimSetup } = await import("../scripts/setup-claim.playwright");
const { launchTestBrowser } = await import("../../_shared/libraries/browser-owner/index.mjs");
import { ceremonyCreate, ceremonyGet, openAdminSession } from "../scripts/admin-session";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const FILL_LOCAL = path.join(HERE, "..", "scripts", "fill-local.ts");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U7 Acceptance Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u7-accept.invalid";

let scratchRoot = "";
let projectDir = "";

function run(script: string, args: string[]): { exitCode: number | null; out: string } {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + String.fromCharCode(10) + proc.stderr.toString() };
}

async function pollOrigin(origin: string): Promise<void> {
  const deadline = Date.now() + 180000;
  for (;;) {
    try {
      await fetch(origin + "/");
      return;
    } catch {
      // not up yet
    }
    if (Date.now() > deadline) throw new Error("test server never answered at " + origin);
    await new Promise((r) => setTimeout(r, 2000));
  }
}

async function pollPageContains(pageUrl: string, marker: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let lastStatus = 0;
  for (;;) {
    try {
      const res = await fetch(pageUrl);
      lastStatus = res.status;
      const html = await res.text();
      if (res.status === 200 && html.includes(marker)) return;
    } catch {
      lastStatus = 0;
    }
    if (Date.now() > deadline) throw new Error("served page never showed marker, last status " + String(lastStatus));
    await new Promise((r) => setTimeout(r, 1000));
  }
}

async function startLocalhostEmDash(projectPath: string, port: number, localId: string): Promise<{ origin: string; stop: () => Promise<void> }> {
  const siteOrigin = "http://localhost:" + String(port);
  const emdashDir = path.join(projectPath, ".emdash");
  const configPath = path.join(emdashDir, "wrangler.local.jsonc");
  await mkdir(emdashDir, { recursive: true });
  const cfg = renderLocalWranglerConfig({ localId: localId, port: port });
  cfg.vars.EMDASH_SITE_URL = siteOrigin;
  await Bun.write(configPath, JSON.stringify(cfg, null, 2) + String.fromCharCode(10));
  Bun.spawn(["bunx", "astro", "dev", "--host", "127.0.0.1", "--port", String(port)], {
    cwd: projectPath,
    env: { ...process.env, EMDASH_LOCAL_WRANGLER_CONFIG: configPath, SITE: siteOrigin, EMDASH_SITE_URL: siteOrigin },
    stdout: "inherit",
    stderr: "inherit",
  });
  return {
    origin: siteOrigin,
    stop: async () => {
      const stopped = Bun.spawnSync(["bunx", "astro", "dev", "stop"], { cwd: projectPath });
      if (!stopped.success) throw new Error("astro dev stop exited " + String(stopped.exitCode));
      await rm(configPath, { force: true });
    },
  };
}

async function pageFetchJson(page: any, method: string, url: string, body?: unknown): Promise<{ status: number; json: unknown; text: string }> {
  const bodyJson: string | null = body === undefined ? null : JSON.stringify(body);
  return await page.evaluate(async (args: { method: string; url: string; bodyJson: string | null }) => {
    const init: RequestInit = {
      method: args.method,
      headers: { "Content-Type": "application/json", "X-EmDash-Request": "1" },
    };
    if (args.bodyJson !== null) init.body = args.bodyJson;
    const res: Response = await fetch(args.url, init);
    const text: string = await res.text();
    let json: unknown = null;
    if (text !== "") {
      try {
        json = JSON.parse(text) as unknown;
      } catch {
        json = null;
      }
    }
    return { status: res.status, json: json, text: text };
  }, { method: method, url: url, bodyJson: bodyJson });
}

async function pageFetchHtml(page: any, url: string): Promise<string> {
  return await page.evaluate(async (u: string) => {
    const r: Response = await fetch(u);
    return await r.text();
  }, url);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type Editable = { kind: "top"; field: string } | { kind: "block"; blockKey: string; field: string };

function findEditable(data: Record<string, unknown>, html: string): Editable | null {
  const topFields = ["subheadline", "body", "heading", "eyebrow", "title"];
  for (const field of topFields) {
    const v: unknown = data[field];
    if (typeof v === "string" && v.length > 8 && v.length < 500 && html.includes(v)) {
      return { kind: "top", field: field };
    }
  }
  for (const key of Object.keys(data)) {
    if (key === "blocks" || key === "id" || key === "slug") continue;
    const v: unknown = data[key];
    if (typeof v === "string" && v.length > 8 && v.length < 500 && html.includes(v)) {
      return { kind: "top", field: key };
    }
  }
  const blocks: unknown = data["blocks"];
  if (Array.isArray(blocks)) {
    for (const b of blocks) {
      if (!isRecord(b)) continue;
      const blockKey: unknown = b["_key"];
      if (typeof blockKey !== "string" || blockKey === "") continue;
      for (const k of Object.keys(b)) {
        if (k === "_key" || k === "_type") continue;
        const v: unknown = b[k];
        if (typeof v === "string" && v.length > 8 && v.length < 500 && html.includes(v)) {
          return { kind: "block", blockKey: blockKey, field: k };
        }
      }
    }
  }
  return null;
}

function readPasskeyCount(envPath: string): number {
  const content: string = readFileSync(envPath, "utf8");
  const lines: string[] = content.split(String.fromCharCode(10));
  for (const line of lines) {
    const trimmed: string = line.trim();
    if (trimmed.indexOf("EMDASH_ADMIN_PASSKEY=") === 0) {
      const raw: string = trimmed.slice("EMDASH_ADMIN_PASSKEY=".length);
      const parsed: unknown = JSON.parse(raw) as unknown;
      if (isRecord(parsed) && typeof parsed["signCount"] === "number") {
        return parsed["signCount"] as number;
      }
      throw new Error("passkey export has no signCount");
    }
  }
  throw new Error("missing EMDASH_ADMIN_PASSKEY in env file");
}

function readPasskeyCredential(envPath: string): Record<string, unknown> {
  const content: string = readFileSync(envPath, "utf8");
  const lines: string[] = content.split(String.fromCharCode(10));
  for (const line of lines) {
    const trimmed: string = line.trim();
    if (trimmed.indexOf("EMDASH_ADMIN_PASSKEY=") === 0) {
      const raw: string = trimmed.slice("EMDASH_ADMIN_PASSKEY=".length);
      const parsed: unknown = JSON.parse(raw) as unknown;
      if (!isRecord(parsed)) throw new Error("passkey export is not an object");
      return parsed;
    }
  }
  throw new Error("missing EMDASH_ADMIN_PASSKEY in env file");
}

async function attemptRawRestore(siteUrl: string, envPath: string, rawCount: number): Promise<number> {
  const base: string = siteUrl.replace(/[/]+$/, "");
  const hostname: string = new URL(base).hostname;
  const saved: Record<string, unknown> = readPasskeyCredential(envPath);
  const mod = await import("@playwright/test");
  const browser = await launchTestBrowser(mod.chromium, { channel: "chromium", headless: true } as Record<string, unknown>);
  try {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(base + "/", { waitUntil: "load" });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("WebAuthn.enable");
    const added = await cdp.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    });
    const authId: string = added.authenticatorId;
    const restore: Record<string, unknown> = { ...saved, rpId: hostname, signCount: rawCount };
    if (typeof saved["rpId"] === "string") restore["rpId"] = saved["rpId"] as string;
    await cdp.send("WebAuthn.addCredential", { authenticatorId: authId, credential: restore });
    const optsRes = await pageFetchJson(page, "POST", base + "/_emdash/api/auth/passkey/options", {});
    if (optsRes.status !== 200) return optsRes.status;
    const optsData: unknown = optsRes.json;
    if (!isRecord(optsData) || !isRecord(optsData["data"])) return 500;
    const authOptions: unknown = (optsData["data"] as Record<string, unknown>)["options"];
    const assertion: unknown = await ceremonyGet(page, authOptions);
    const verifyRes = await pageFetchJson(page, "POST", base + "/_emdash/api/auth/passkey/verify", { credential: assertion });
    return verifyRes.status;
  } finally {
    await browser.close();
  }
}

async function patchSeedSupports(project: string): Promise<void> { const rels = ["seed/seed.json", ".emdash/seed.json"]; for (const rel of rels) { const abs = path.join(project, rel); const raw = readFileSync(abs, "utf8"); const seedJson = JSON.parse(raw); const cols: unknown = seedJson.collections; if (!Array.isArray(cols)) continue; for (const c of cols) { const rec: unknown = c; if (!isRecord(rec)) continue; const s: unknown = rec["supports"]; if (Array.isArray(s) && s.includes("seo")) { if (!s.includes("drafts")) s.push("drafts"); if (!s.includes("revisions")) s.push("revisions"); } } await Bun.write(abs, JSON.stringify(seedJson, null, 2) + String.fromCharCode(10)); } } beforeAll(async () => {
  const wallStart = Date.now();
  projectDir = await copyFixture("fixture", os.tmpdir());
  scratchRoot = path.dirname(projectDir);
  const profile = run(WRITE_PROFILE, [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
  ]);
  expect(profile.exitCode).toBe(0);
  const seed = run(BUILD_SEED, [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    "--redirect-map", path.join(projectDir, "inputs", "approved-redirect-map.json"),
  ]);
  expect(seed.exitCode).toBe(0);
  await patchSeedSupports(projectDir);
  const fill = run(FILL_LOCAL, ["--project", projectDir]);
  expect(fill.exitCode).toBe(0);
  console.log("acceptance setup wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);

afterAll(async () => {
  if (scratchRoot !== "") await rm(scratchRoot, { recursive: true, force: true });
});

test("claim starts on the setup page (live empty-DB workers fail goto on /)", () => {
  expect(CLAIM_START_PATH).toBe("/_emdash/admin/setup");
});
test("client acceptance on scratch local EmDash", async () => {
  const wallStart = Date.now();
  const port = await freePort();
  const server = await startLocalhostEmDash(projectDir, port, "emdash-src");
  expect(server.origin).toStartWith("http://localhost:");
  let browser: any = null;
  const oldToken = process.env["EMDASH_TOKEN"];
  try {
    await pollOrigin(server.origin);
    const bypassRes = await fetch(server.origin + "/_emdash/api/setup/dev-bypass?token=1&content=0");
    expect(bypassRes.status).toBe(200);
    const bypassJson = (await bypassRes.json()) as { data: { token: string } };
    const adminToken: string = bypassJson.data.token;
    process.env["EMDASH_TOKEN"] = adminToken;

    const editorEmail = "client-u7-" + String(Date.now() % 1000000) + "@acceptance.invalid";
    const invite = await sendClientInvite(editorEmail, server.origin);
    if (invite.inviteUrl === null) {
      const emailRes = await fetch(server.origin + "/_emdash/api/settings/email", {
        headers: { Authorization: "Bearer " + adminToken },
      });
      const emailText = await emailRes.text();
      throw new Error("MISMATCH: invite returned no inviteUrl, email provider configured. Evidence: " + emailText.slice(0, 1000));
    }
    const inviteToken: string | null = new URL(invite.inviteUrl).searchParams.get("token");
    if (inviteToken === null) throw new Error("inviteUrl has no token param");

    const mod = await import("@playwright/test");
    browser = await launchTestBrowser(mod.chromium, { channel: "chromium", headless: true } as Record<string, unknown>);
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(server.origin + "/", { waitUntil: "load" });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("WebAuthn.enable");
    const created = await cdp.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    });
    const firstAuthId: string = created.authenticatorId;

    const regOptsRes = await pageFetchJson(page, "POST", server.origin + "/_emdash/api/auth/invite/register-options", { token: inviteToken });
    expect(regOptsRes.status).toBe(200);
    const regOptsJson = regOptsRes.json as { data: { options: unknown } };
    const regCred: unknown = await ceremonyCreate(page, regOptsJson.data.options);
    const completeRes = await pageFetchJson(page, "POST", server.origin + "/_emdash/api/auth/invite/complete", { token: inviteToken, credential: regCred });
    expect(completeRes.status).toBe(200);
    const completeJson = completeRes.json as { data: { user: { id: string; role: number } } };
    const editorId: string = completeJson.data.user.id;
    expect(completeJson.data.user.role).toBe(40);

    const settingsProbe = await pageFetchJson(page, "POST", server.origin + "/_emdash/api/settings", { title: "should-not-write-u7" });
    expect(settingsProbe.status).toBe(403);
    const tokenProbe = await pageFetchJson(page, "POST", server.origin + "/_emdash/api/admin/api-tokens", { name: "editor-probe-u7", scopes: ["admin"] });
    expect(tokenProbe.status).toBe(403);

    const anonRes = await fetch(server.origin + "/");
    expect(anonRes.status).toBe(200);
    const anonHtml: string = await anonRes.text();
    const signedHtml: string = await pageFetchHtml(page, server.origin + "/");
    expect(signedHtml).toBe(anonHtml);

    const homeGet = await pageFetchJson(page, "GET", server.origin + "/_emdash/api/content/pages/home");
    expect(homeGet.status).toBe(200);
    const homeJson = homeGet.json as { data: { item: { id: string; data: Record<string, unknown> }; _rev: string } };
    const homeId: string = homeJson.data.item.id;
    const homeRev: string = homeJson.data._rev;
    const homeData: Record<string, unknown> = homeJson.data.item.data;
    const editable: Editable | null = findEditable(homeData, anonHtml);
    if (editable === null) throw new Error("no editable field found in home data");
    const marker = "ACCEPT-U7-" + String(Date.now() % 1000000);
    const newData = JSON.parse(JSON.stringify(homeData)) as Record<string, unknown>;
    if (editable.kind === "top") {
      newData[editable.field] = marker;
    } else {
      const blocks = newData["blocks"] as unknown[];
      for (const b of blocks) {
        if (isRecord(b) && b["_key"] === editable.blockKey) {
          (b as Record<string, unknown>)[editable.field] = marker;
        }
      }
    }
    const putRes = await pageFetchJson(page, "PUT", server.origin + "/_emdash/api/content/pages/" + homeId, { data: newData, _rev: homeRev });
    expect(putRes.status).toBe(200);
    const putJson = putRes.json as { data: { _rev: string } };
    const pubRes = await pageFetchJson(page, "POST", server.origin + "/_emdash/api/content/pages/" + homeId + "/publish", { _rev: putJson.data._rev });
    expect(pubRes.status).toBe(200);

    const pageUrl = server.origin + "/";
    await pollPageContains(pageUrl, marker, 15000);

    const revListRes = await fetch(server.origin + "/_emdash/api/content/pages/" + homeId + "/revisions?limit=50", {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(revListRes.status).toBe(200);
    const revListJson = (await revListRes.json()) as { data: { items: Array<{ authorId: string | null }> } };
    expect(revListJson.data.items.some((r) => r.authorId === editorId)).toBe(true);

    const beforeSecond = await verifyClientAcceptance({ siteUrl: server.origin, userId: editorId, expectedText: marker, pageUrl: pageUrl });
    expect(beforeSecond.ok).toBe(false);
    expect(beforeSecond.findings.some((f) => f.code === "CREDENTIALS_BELOW_TWO")).toBe(true);

    await cdp.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId: firstAuthId });
    await cdp.send("WebAuthn.addVirtualAuthenticator", {
      options: {
        protocol: "ctap2",
        transport: "internal",
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    });
    const reg2OptsRes = await pageFetchJson(page, "POST", server.origin + "/_emdash/api/auth/passkey/register/options", {});
    expect(reg2OptsRes.status).toBe(200);
    const reg2Json = reg2OptsRes.json as { data: { options: unknown } };
    const reg2Cred: unknown = await ceremonyCreate(page, reg2Json.data.options);
    const reg2VerifyRes = await pageFetchJson(page, "POST", server.origin + "/_emdash/api/auth/passkey/register/verify", { credential: reg2Cred });
    expect(reg2VerifyRes.status).toBe(200);

    const userDetailRes = await fetch(server.origin + "/_emdash/api/admin/users/" + editorId, {
      headers: { Authorization: "Bearer " + adminToken },
    });
    expect(userDetailRes.status).toBe(200);
    const userDetailJson = (await userDetailRes.json()) as { data: { item: { credentials: unknown[] } } };
    expect(userDetailJson.data.item.credentials.length).toBeGreaterThanOrEqual(2);

    const afterSecond = await verifyClientAcceptance({ siteUrl: server.origin, userId: editorId, expectedText: marker, pageUrl: pageUrl });
    expect(afterSecond.ok).toBe(true);
    expect(afterSecond.findings).toEqual([]);

    const disableRes = await fetch(server.origin + "/_emdash/api/admin/users/" + editorId + "/disable", {
      method: "POST",
      headers: { Authorization: "Bearer " + adminToken, "Content-Type": "application/json", "X-EmDash-Request": "1" },
    });
    expect(disableRes.status).toBe(200);
    const disabledProbe = await pageFetchJson(page, "GET", server.origin + "/_emdash/api/auth/me");
    expect(disabledProbe.status).toBe(403);
    const disabledJson: unknown = disabledProbe.json;
    let disabledCode = "";
    if (isRecord(disabledJson) && isRecord(disabledJson["error"]) && typeof disabledJson["error"]["code"] === "string") {
      disabledCode = disabledJson["error"]["code"] as string;
    }
    expect(disabledCode).toBe("ACCOUNT_DISABLED");
  } finally {
    if (oldToken === undefined) delete process.env["EMDASH_TOKEN"];
    else process.env["EMDASH_TOKEN"] = oldToken;
    if (browser !== null) await browser.close();
    await server.stop();
  }
  console.log("client acceptance wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);

test("openAdminSession two-session signCount proof", async () => {
  const wallStart = Date.now();
  const port = await freePort();
  const localId = "emdash-accept-admin-" + String(Date.now() % 1000000);
  const server = await startLocalhostEmDash(projectDir, port, localId);
  let tmpRoot = "";
  try {
    await pollOrigin(server.origin);
    tmpRoot = await mkdtemp(path.join(os.tmpdir(), "accept-admin-"));
    const evidenceDir = path.join(tmpRoot, "evidence");
    const clientEnvPath = path.join(tmpRoot, "client.env");
    await claimSetup(server.origin, {}, {
      clientEnvPath: clientEnvPath,
      adminEmail: "admin-u7@acceptance.invalid",
      adminName: "Accept Admin",
      evidenceDir: evidenceDir,
    });
    const saved0 = readPasskeyCount(clientEnvPath);

    const ctx1 = await openAdminSession(server.origin, { clientEnvPath: clientEnvPath });
    try {
      const page1 = await ctx1.newPage();
      await page1.goto(server.origin + "/", { waitUntil: "load" });
      const me1 = await pageFetchJson(page1, "GET", server.origin + "/_emdash/api/auth/me");
      expect(me1.status).toBe(200);
      const me1Json = me1.json as { data: { role: number } };
      expect(me1Json.data.role).toBe(50);
      await page1.close();
    } finally {
      const b1: any = ctx1.browser();
      if (b1 !== null && b1 !== undefined) await b1.close();
    }
    const saved1 = readPasskeyCount(clientEnvPath);
    expect(saved1).toBeGreaterThan(saved0);

    const ctx2 = await openAdminSession(server.origin, { clientEnvPath: clientEnvPath });
    try {
      const page2 = await ctx2.newPage();
      await page2.goto(server.origin + "/", { waitUntil: "load" });
      const me2 = await pageFetchJson(page2, "GET", server.origin + "/_emdash/api/auth/me");
      expect(me2.status).toBe(200);
      const me2Json = me2.json as { data: { role: number } };
      expect(me2Json.data.role).toBe(50);
      await page2.close();
    } finally {
      const b2: any = ctx2.browser();
      if (b2 !== null && b2 !== undefined) await b2.close();
    }
    const saved2 = readPasskeyCount(clientEnvPath);
    expect(saved2).toBeGreaterThan(saved1);

    const rawStatus = await attemptRawRestore(server.origin, clientEnvPath, saved1);
    expect(rawStatus).toBe(401);
  } finally {
    if (tmpRoot !== "") await rm(tmpRoot, { recursive: true, force: true });
    await server.stop();
  }
  console.log("admin session wall seconds: " + String(Math.round((Date.now() - wallStart) / 1000)));
}, 600000);
