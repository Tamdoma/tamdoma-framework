/**
 * admin-session.ts -- reusable admin passkey session for gated launch checks.
 *
 * openAdminSession restores EMDASH_ADMIN_PASSKEY into a fresh CDP virtual
 * authenticator at saved signCount plus 1000, signs in through the real
 * passkey options/get/verify calls, requires role 50, re-exports the
 * credential and saves the new signCount, then returns the signed-in
 * browser context (caller closes via ctx.browser()).
 *
 * ceremonyCreate/ceremonyGet perform navigator.credentials.create/get in
 * page context with base64url conversions copied from the EmDash admin UI.
 * The client-acceptance test uses them for its real passkey ceremonies.
 *
 * Env file: KEY=value lines, other lines and order preserved. Default path
 * is ./.emdash-client.env under process.cwd() (never <cwd>/.env).
 * Failures throw CodedError LAUNCH_CLAIM_REFUSED naming the step.
 * Nothing here prints tokens or the passkey export.
 */

import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { FRAMEWORK_DEFAULT_SECRET_NAMES } from "../../_shared/libraries/secret-env";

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

interface SavedCredential {
  credentialId: string;
  isResidentCredential: boolean;
  rpId?: string;
  privateKey: string;
  userHandle?: string;
  signCount: number;
  largeBlob?: string;
  backupEligibility?: boolean;
  backupState?: boolean;
  userName?: string;
  userDisplayName?: string;
}

function defaultClientEnvPath(): string {
  return path.resolve(process.cwd(), "./.emdash-client.env");
}

function readEnvValue(envPath: string, key: string): string | null {
  if (!existsSync(envPath)) return null;
  const content: string = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed: string = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    let rest: string = trimmed;
    if (rest.startsWith("export ")) rest = rest.slice("export ".length).trimStart();
    const eq: number = rest.indexOf("=");
    if (eq <= 0) continue;
    const found: string = rest.slice(0, eq).trim();
    if (found !== key) continue;
    let value: string = rest.slice(eq + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return null;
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
      const value: string = updates[found] as string;
      out.push(found + "=" + value);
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

function parseSavedCredential(raw: string): SavedCredential {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey export is not JSON");
  }
  let cred: unknown = parsed;
  if (isRecord(parsed) && Array.isArray(parsed["credentials"])) {
    const arr: unknown[] = parsed["credentials"] as unknown[];
    if (arr.length === 0) throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey export has no credentials");
    cred = arr[0];
  }
  if (!isRecord(cred)) throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey export is not an object");
  const credentialId: unknown = cred["credentialId"];
  const privateKey: unknown = cred["privateKey"];
  const signCount: unknown = cred["signCount"];
  const isResident: unknown = cred["isResidentCredential"];
  if (
    typeof credentialId !== "string" ||
    typeof privateKey !== "string" ||
    typeof signCount !== "number" ||
    typeof isResident !== "boolean"
  ) {
    throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey export is missing required fields");
  }
  return cred as unknown as SavedCredential;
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

async function createVirtualAuthenticator(cdp: CdpSession): Promise<string> {
  await cdp.send("WebAuthn.enable");
  const result = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  return result.authenticatorId;
}

/**
 * Run navigator.credentials.create in page context. Options use the
 * server base64url shapes; the returned credential matches the server
 * registration schema (id, rawId, type, response, authenticatorAttachment).
 */
export async function ceremonyCreate(page: Page, options: unknown): Promise<unknown> {
  return await page.evaluate(async (opts: unknown): Promise<unknown> => {
    const o = opts as {
      challenge: string;
      rp: { name: string; id: string };
      user: { id: string; name: string; displayName: string };
      pubKeyCredParams: Array<{ type: string; alg: number }>;
      timeout?: number;
      attestation?: string;
      authenticatorSelection?: AuthenticatorSelectionCriteria;
      excludeCredentials?: Array<{ type: string; id: string; transports?: string[] }>;
    };
    function b64urlToBuf(s: string): ArrayBuffer {
      const base64: string = s.replace(/-/g, "+").replace(/_/g, "/");
      const padding: string = "=".repeat((4 - (base64.length % 4)) % 4);
      const binary: string = atob(base64 + padding);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes.buffer;
    }
    function bufToB64url(buffer: ArrayBuffer): string {
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i] as number);
      return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_");
    }
    const publicKey: PublicKeyCredentialCreationOptions = {
      challenge: b64urlToBuf(o.challenge),
      rp: o.rp,
      user: { id: b64urlToBuf(o.user.id), name: o.user.name, displayName: o.user.displayName },
      pubKeyCredParams: o.pubKeyCredParams as PublicKeyCredentialParameters[],
      timeout: o.timeout,
      attestation: (o.attestation as AttestationConveyancePreference | undefined) ?? "none",
      authenticatorSelection: o.authenticatorSelection,
      excludeCredentials: o.excludeCredentials?.map((c) => ({
        type: c.type as PublicKeyCredentialType,
        id: b64urlToBuf(c.id),
        transports: c.transports as AuthenticatorTransport[],
      }))
    };
    const cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null;
    if (cred === null) throw new Error("No credential returned from authenticator");
    const resp = cred.response as AuthenticatorAttestationResponse;
    const rawAttachment: unknown = (cred as unknown as Record<string, unknown>)["authenticatorAttachment"];
    const authenticatorAttachment: string | undefined =
      rawAttachment === "platform" || rawAttachment === "cross-platform" ? (rawAttachment as string) : undefined;
    const getTransports: unknown = (resp as unknown as Record<string, unknown>)["getTransports"];
    const transports: string[] | undefined =
      typeof getTransports === "function"
        ? ((resp as unknown as { getTransports: () => string[] }).getTransports())
        : undefined;
    return {
      id: cred.id,
      rawId: bufToB64url(cred.rawId),
      type: "public-key",
      response: {
        clientDataJSON: bufToB64url(resp.clientDataJSON),
        attestationObject: bufToB64url(resp.attestationObject),
        transports,
      },
      authenticatorAttachment,
    };
  }, options);
}

/**
 * Run navigator.credentials.get in page context. Options use the server
 * base64url shapes; the returned credential matches the server
 * authentication schema.
 */
export async function ceremonyGet(page: Page, options: unknown): Promise<unknown> {
  return await page.evaluate(async (opts: unknown): Promise<unknown> => {
    const o = opts as {
      challenge: string;
      rpId?: string;
      timeout?: number;
      userVerification?: string;
      allowCredentials?: Array<{ type: string; id: string; transports?: string[] }>;
    };
    function b64urlToBuf(s: string): ArrayBuffer {
      const base64: string = s.replace(/-/g, "+").replace(/_/g, "/");
      const padding: string = "=".repeat((4 - (base64.length % 4)) % 4);
      const binary: string = atob(base64 + padding);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes.buffer;
    }
    function bufToB64url(buffer: ArrayBuffer): string {
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i] as number);
      return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_");
    }
    const publicKey: PublicKeyCredentialRequestOptions = {
      challenge: b64urlToBuf(o.challenge),
      rpId: o.rpId,
      timeout: o.timeout,
      userVerification: o.userVerification as UserVerificationRequirement | undefined,
      allowCredentials: o.allowCredentials?.map((c) => ({
        type: c.type as PublicKeyCredentialType,
        id: b64urlToBuf(c.id),
        transports: c.transports as AuthenticatorTransport[],
      })),
    };
    const cred = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential | null;
    if (cred === null) throw new Error("No credential returned from authenticator");
    const resp = cred.response as AuthenticatorAssertionResponse;
    const rawAttachment: unknown = (cred as unknown as Record<string, unknown>)["authenticatorAttachment"];
    const authenticatorAttachment: string | undefined =
      rawAttachment === "platform" || rawAttachment === "cross-platform" ? (rawAttachment as string) : undefined;
    return {
      id: cred.id,
      rawId: bufToB64url(cred.rawId),
      type: "public-key",
      response: {
        clientDataJSON: bufToB64url(resp.clientDataJSON),
        authenticatorData: bufToB64url(resp.authenticatorData),
        signature: bufToB64url(resp.signature),
        userHandle: resp.userHandle ? bufToB64url(resp.userHandle) : undefined,
      },
      authenticatorAttachment,
    };
  }, options);
}

/**
 * Restore the saved admin passkey and return a signed-in browser context.
 * The saved signCount plus 1000 starts above any server-held counter; the
 * fresh export after sign-in is saved back to the env file.
 */
export async function openAdminSession(
  siteUrl: string,
  opts?: { clientEnvPath?: string },
): Promise<BrowserContext> {
  const envPath: string = opts?.clientEnvPath ?? defaultClientEnvPath();
  const savedRaw: string | null = readEnvValue(envPath, FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey);
  if (savedRaw === null || savedRaw === "") {
    throw new CodedError("LAUNCH_CLAIM_REFUSED", `openAdminSession: missing ${FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey}`);
  }
  const saved: SavedCredential = parseSavedCredential(savedRaw);
  const base: string = siteUrl.replace(/\/+$/, "");
  const hostname: string = new URL(base).hostname;

  const { chromium } = await import("@playwright/test");
  const { launchTestBrowser } = await import("../../_shared/libraries/browser-owner/index.mjs");
  const browser: import("@playwright/test").Browser = await launchTestBrowser(chromium, { channel: "chromium", headless: true } as Record<string, unknown>);
  try {
    const ctx: BrowserContext = await browser.newContext();
    const page: Page = await ctx.newPage();
    await page.goto(base + "/", { waitUntil: "load" });
    const cdp: CdpSession = await ctx.newCDPSession(page);
    const authenticatorId: string = await createVirtualAuthenticator(cdp);
    const restore = {
      ...saved,
      rpId: saved.rpId ?? hostname,
      signCount: saved.signCount + 1000,
    };
    await cdp.send("WebAuthn.addCredential", { authenticatorId, credential: restore });

    const optionsRes: PageFetchResult = await pageFetchJson(page, "POST", base + "/_emdash/api/auth/passkey/options", {});
    if (optionsRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey-options status " + String(optionsRes.status));
    }
    const optionsData: Record<string, unknown> = dataOf(optionsRes.json, "openAdminSession: passkey-options");
    const authOptions: unknown = optionsData["options"];
    if (authOptions === undefined) throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey-options missing options");

    let assertion: unknown;
    try {
      assertion = await ceremonyGet(page, authOptions);
    } catch (error: unknown) {
      const message: string = error instanceof Error ? error.message : String(error);
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: credential-get failed: " + message);
    }

    const verifyRes: PageFetchResult = await pageFetchJson(page, "POST", base + "/_emdash/api/auth/passkey/verify", {
      credential: assertion,
    });
    if (verifyRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey-verify status " + String(verifyRes.status));
    }
    const verifyData: Record<string, unknown> = dataOf(verifyRes.json, "openAdminSession: passkey-verify");
    const verifyUser: unknown = verifyData["user"];
    if (!isRecord(verifyUser) || verifyUser["role"] !== 50) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey-verify role is not 50");
    }

    const meRes: PageFetchResult = await pageFetchJson(page, "GET", base + "/_emdash/api/auth/me");
    if (meRes.status !== 200) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: auth-me status " + String(meRes.status));
    }
    const meData: Record<string, unknown> = dataOf(meRes.json, "openAdminSession: auth-me");
    if (meData["role"] !== 50) throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: auth-me role is not 50");

    const exported = await cdp.send("WebAuthn.getCredentials", { authenticatorId });
    if (exported.credentials.length === 0) {
      throw new CodedError("LAUNCH_CLAIM_REFUSED", "openAdminSession: passkey-export found no credentials");
    }
    const fresh = exported.credentials[0] as SavedCredential;
    await upsertEnvValues(envPath, { [FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey]: JSON.stringify(fresh) });
    return ctx;
  } catch (error: unknown) {
    await browser.close();
    throw error;
  }
}
