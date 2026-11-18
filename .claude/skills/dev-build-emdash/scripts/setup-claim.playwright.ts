/**
 * setup-claim.playwright.ts -- real headless setup claim for gated launch.
 *
 * claimSetup runs headless Chromium with headers in extraHTTPHeaders and a
 * CDP virtual authenticator (ctap2, internal, resident key, user verified),
 * in order: GET setup/status (step start), POST setup includeContent false,
 * POST setup/admin, credential create, POST setup/admin/verify (role 50),
 * POST auth/passkey/options + get + POST auth/passkey/verify, GET auth/me
 * (role 50), POST admin/api-tokens name+scopes [admin] (exactly [admin]),
 * CDP WebAuthn.getCredentials export. Trace off, screenshots on. Writes
 * EMDASH_TOKEN and EMDASH_ADMIN_PASSKEY to the client env file, never
 * prints them. Guard failures throw LAUNCH_CLAIM_REFUSED naming the step.
 */

import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { FRAMEWORK_DEFAULT_SECRET_NAMES } from "../../_shared/libraries/secret-env";
import { ceremonyCreate, ceremonyGet } from "./admin-session";

type Page = import("@playwright/test").Page;
type BrowserContext = import("@playwright/test").BrowserContext;
type CdpSession = Awaited<ReturnType<BrowserContext["newCDPSession"]>>;

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function upsertEnvValues(envPath: string, updates: Record<string, string>): Promise<void> {
  const existing: string = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
  const lines: string[] = existing === "" ? [] : existing.split("\n");
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of lines) {
    const trimmed: string = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) {
      out.push(line);
      continue;
    }
    let rest: string = trimmed;
    if (rest.startsWith("export ")) rest = rest.slice("export ".length).trimStart();
    const eq: number = rest.indexOf("=");
    if (eq <= 0) {
      out.push(line);
      continue;
    }
    const found: string = rest.slice(0, eq).trim();
    if (found in updates) {
      out.push(found + "=" + (updates[found] as string));
      seen.add(found);
    } else {
      out.push(line);
    }
  }
  for (const key of Object.keys(updates)) {
    if (!seen.has(key)) out.push(key + "=" + (updates[key] as string));
  }
  await mkdir(path.dirname(envPath), { recursive: true });
  await writeFile(envPath, out.join("\n") + "\n", "utf8");
}

interface PageFetchResult {
  status: number;
  json: unknown;
  text: string;
}

async function pageFetchJson(page: Page, method: string, url: string, body?: unknown): Promise<PageFetchResult> {
  const bodyJson: string | null = body === undefined ? null : JSON.stringify(body);
  return await page.evaluate(
    async (args: { method: string; url: string; bodyJson: string | null }): Promise<PageFetchResult> => {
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
      return { status: res.status, json, text };
    },
    { method, url, bodyJson },
  );
}

function dataOf(envelope: unknown, step: string): Record<string, unknown> {
  if (!isRecord(envelope)) throw new CodedError("LAUNCH_CLAIM_REFUSED", step + ": non-object response");
  if (envelope["success"] !== true) {
    const err: unknown = envelope["error"];
    const code: string = isRecord(err) && typeof err["code"] === "string" ? (err["code"] as string) : "unknown";
    throw new CodedError("LAUNCH_CLAIM_REFUSED", step + ": request failed " + code);
  }
  const data: unknown = envelope["data"];
  if (!isRecord(data)) throw new CodedError("LAUNCH_CLAIM_REFUSED", step + ": missing data object");
  return data;
}

/** First navigation target: the setup wizard serves 200 HTML on empty-DB workers where `/` fails. */
export const CLAIM_START_PATH = "/_emdash/admin/setup";

export interface ClaimSetupOpts {
  clientEnvPath: string;
  adminEmail: string;
  adminName: string;
  evidenceDir: string;
}

export interface ClaimSetupResult {
  token: string;
  adminId: string;
}

/**
 * Claim setup on a fresh site and persist the admin token plus passkey.
 * The setup POST carries title "EmDash Site" with includeContent false;
 * the token is created with name "launch-admin" and scopes ["admin"].
 */
export async function claimSetup(
  siteUrl: string,
  headers: Record<string, string>,
  opts: ClaimSetupOpts,
): Promise<ClaimSetupResult> {
  const base: string = siteUrl.replace(/\/+$/, "");
  await mkdir(opts.evidenceDir, { recursive: true });

  const { chromium } = await import("@playwright/test");
  const { launchTestBrowser } = await import("../../_shared/libraries/browser-owner/index.mjs");
  const browser: import("@playwright/test").Browser = await launchTestBrowser(chromium, { channel: "chromium", headless: true } as Record<string, unknown>);
  try {
    const ctx: BrowserContext = await browser.newContext({ extraHTTPHeaders: headers });
    const page: Page = await ctx.newPage();
    await page.goto(base + CLAIM_START_PATH, { waitUntil: "load" });
    const cdp: CdpSession = await ctx.newCDPSession(page);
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
    const authenticatorId: string = created.authenticatorId;

    const statusRes: PageFetchResult = await pageFetchJson(page, "GET", base + "/_emdash/api/setup/status");
    if (statusRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup-status: status " + String(statusRes.status));
    }
    const statusData: Record<string, unknown> = dataOf(statusRes.json, "setup-status");
    if (statusData["step"] !== "start") {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup-status: expected step start");
    }
    await page.screenshot({ path: path.join(opts.evidenceDir, "setup-claim-01-status.png") });

    const setupBody: Record<string, unknown> = { title: "EmDash Site", includeContent: false };
    let seedComplete = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      const setupRes: PageFetchResult = await pageFetchJson(page, "POST", base + "/_emdash/api/setup", setupBody);
      if (setupRes.status !== 200) {
        throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup: status " + String(setupRes.status));
      }
      const setupData: Record<string, unknown> = dataOf(setupRes.json, "setup");
      if (setupData["seedComplete"] === true) {
        seedComplete = true;
        break;
      }
    }
    if (!seedComplete) throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup: seed did not complete");
    await page.screenshot({ path: path.join(opts.evidenceDir, "setup-claim-02-setup.png") });

    const adminRes: PageFetchResult = await pageFetchJson(page, "POST", base + "/_emdash/api/setup/admin", {
      email: opts.adminEmail,
      name: opts.adminName,
    });
    if (adminRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup-admin: status " + String(adminRes.status));
    }
    const adminData: Record<string, unknown> = dataOf(adminRes.json, "setup-admin");
    const regOptions: unknown = adminData["options"];
    if (regOptions === undefined) throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup-admin: missing options");

    let registration: unknown;
    try {
      registration = await ceremonyCreate(page, regOptions);
    } catch (error: unknown) {
      const message: string = error instanceof Error ? error.message : String(error);
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup-admin-credential: create failed: " + message);
    }

    const adminVerifyRes: PageFetchResult = await pageFetchJson(page, "POST", base + "/_emdash/api/setup/admin/verify", {
      credential: registration,
    });
    if (adminVerifyRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup-admin-verify: status " + String(adminVerifyRes.status));
    }
    const adminVerifyData: Record<string, unknown> = dataOf(adminVerifyRes.json, "setup-admin-verify");
    const createdUser: unknown = adminVerifyData["user"];
    if (!isRecord(createdUser) || createdUser["role"] !== 50 || typeof createdUser["id"] !== "string") {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "setup-admin-verify: role is not 50");
    }
    const adminId: string = createdUser["id"] as string;
    await page.screenshot({ path: path.join(opts.evidenceDir, "setup-claim-03-admin.png") });

    const passOptionsRes: PageFetchResult = await pageFetchJson(page, "POST", base + "/_emdash/api/auth/passkey/options", {});
    if (passOptionsRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "passkey-options: status " + String(passOptionsRes.status));
    }
    const passOptionsData: Record<string, unknown> = dataOf(passOptionsRes.json, "passkey-options");
    const authOptions: unknown = passOptionsData["options"];
    if (authOptions === undefined) throw new CodedError("LAUNCH_CLAIM_REFUSED", "passkey-options: missing options");

    let assertion: unknown;
    try {
      assertion = await ceremonyGet(page, authOptions);
    } catch (error: unknown) {
      const message: string = error instanceof Error ? error.message : String(error);
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "passkey-credential: get failed: " + message);
    }

    const passVerifyRes: PageFetchResult = await pageFetchJson(page, "POST", base + "/_emdash/api/auth/passkey/verify", {
      credential: assertion,
    });
    if (passVerifyRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "passkey-verify: status " + String(passVerifyRes.status));
    }
    const passVerifyData: Record<string, unknown> = dataOf(passVerifyRes.json, "passkey-verify");
    const signedUser: unknown = passVerifyData["user"];
    if (!isRecord(signedUser) || signedUser["role"] !== 50) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "passkey-verify: role is not 50");
    }

    const meRes: PageFetchResult = await pageFetchJson(page, "GET", base + "/_emdash/api/auth/me");
    if (meRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "auth-me: status " + String(meRes.status));
    }
    const meData: Record<string, unknown> = dataOf(meRes.json, "auth-me");
    if (meData["role"] !== 50) throw new CodedError("LAUNCH_CLAIM_REFUSED", "auth-me: role is not 50");
    await page.screenshot({ path: path.join(opts.evidenceDir, "setup-claim-04-signed-in.png") });

    const tokenRes: PageFetchResult = await pageFetchJson(page, "POST", base + "/_emdash/api/admin/api-tokens", {
      name: "launch-admin",
      scopes: ["admin"],
    });
    if (tokenRes.status !== 201) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "api-tokens: status " + String(tokenRes.status));
    }
    const tokenData: Record<string, unknown> = dataOf(tokenRes.json, "api-tokens");
    const token: unknown = tokenData["token"];
    const info: unknown = tokenData["info"];
    if (typeof token !== "string" || token === "") {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "api-tokens: missing token");
    }
    if (!isRecord(info) || !Array.isArray(info["scopes"])) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "api-tokens: missing scopes");
    }
    const scopes: unknown[] = info["scopes"] as unknown[];
    if (scopes.length !== 1 || scopes[0] !== "admin") {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "api-tokens: scopes are not exactly [admin]");
    }

    const exported = await cdp.send("WebAuthn.getCredentials", { authenticatorId });
    if (exported.credentials.length === 0) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "passkey-export: found no credentials");
    }
    const savedCredential: unknown = exported.credentials[0];
    await page.screenshot({ path: path.join(opts.evidenceDir, "setup-claim-05-token.png") });

    await upsertEnvValues(opts.clientEnvPath, {
      EMDASH_TOKEN: token,
      [FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey]: JSON.stringify(savedCredential),
    });
    return { token, adminId };
  } finally {
    await browser.close();
  }
}
