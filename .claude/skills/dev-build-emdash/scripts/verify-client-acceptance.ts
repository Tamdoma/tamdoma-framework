#!/usr/bin/env bun
// verify-client-acceptance.ts - client Editor invite sender plus verifier.
//
// sendClientInvite posts auth invite role 40 with admin bearer from
// secret-env EMDASH_TOKEN. Real shapes on emdash 1.0.1: invite returns
// success plus message plus inviteUrl only when no email provider is set.
// There is no userId until the invite is accepted, so the returned userId
// is empty until acceptance, or the existing id on re-invite lookup.
// Never prints the token or inviteUrl.
//
// verifyClientAcceptance checks role 40 and two or more credentials from
// admin users id (else ROLE_NOT_40 or CREDENTIALS_BELOW_TWO), a revision
// with that user authorId across pages revisions (else NO_REVISION_BY_USER),
// and the served pageUrl containing expectedText (else PAGE_MISSING_EDIT).
// Returns ok plus findings. Only a missing EMDASH_TOKEN throws.
// Other fetch failures become USER_FETCH_FAILED or REVISION_LIST_FAILED or
// PAGE_FETCH_FAILED findings. Details are redacted.

import { redact, resolveSecret } from "../../_shared/libraries/secret-env";

export class CodedError extends Error {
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

function siteBase(siteUrl: string): string {
  return siteUrl.replace(/[/]+$/, "");
}

export interface SendClientInviteResult {
  userId: string;
  inviteUrl: string | null;
}

export async function sendClientInvite(email: string, siteUrl: string): Promise<SendClientInviteResult> {
  const token: string = resolveSecret("EMDASH_TOKEN");
  const base: string = siteBase(siteUrl);
  let res: Response;
  try {
    res = await fetch(base + "/_emdash/api/auth/invite", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        "X-EmDash-Request": "1",
      },
      body: JSON.stringify({ email: email, role: 40 }),
    });
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    throw new CodedError("CLIENT_INVITE_FAILED", "invite fetch failed: " + redact(message).slice(0, 500));
  }
  const text: string = await res.text();
  if (!res.ok) {
    let code = "CLIENT_INVITE_FAILED";
    try {
      const parsed: unknown = JSON.parse(text) as unknown;
      if (isRecord(parsed) && isRecord(parsed["error"]) && typeof parsed["error"]["code"] === "string") {
        code = parsed["error"]["code"] as string;
      }
    } catch {
      // keep default code
    }
    throw new CodedError(code, "invite status " + String(res.status) + ": " + redact(text).slice(0, 500));
  }
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new CodedError("CLIENT_INVITE_FAILED", "invite returned non-JSON");
  }
  if (!isRecord(parsed) || !isRecord(parsed["data"])) {
    throw new CodedError("CLIENT_INVITE_FAILED", "invite envelope has no data object");
  }
  const data: Record<string, unknown> = parsed["data"] as Record<string, unknown>;
  const inviteUrl: string | null = typeof data["inviteUrl"] === "string" ? (data["inviteUrl"] as string) : null;
  let userId = "";
  try {
    const listRes: Response = await fetch(base + "/_emdash/api/admin/users?search=" + encodeURIComponent(email) + "&limit=5", {
      headers: { Authorization: "Bearer " + token },
    });
    if (listRes.ok) {
      const listText: string = await listRes.text();
      const listParsed: unknown = JSON.parse(listText) as unknown;
      const items: unknown = isRecord(listParsed) && isRecord(listParsed["data"]) ? listParsed["data"]["items"] : null;
      if (Array.isArray(items)) {
        for (const item of items) {
          if (isRecord(item) && item["email"] === email && typeof item["id"] === "string") {
            userId = item["id"] as string;
            break;
          }
        }
      }
    }
  } catch {
    // user does not exist until acceptance, keep empty
  }
  return { userId: userId, inviteUrl: inviteUrl };
}

export interface VerifyClientAcceptanceInput {
  siteUrl: string;
  userId: string;
  expectedText: string;
  pageUrl: string;
}

export interface ClientAcceptanceFinding {
  code: string;
  detail: string;
}

export interface VerifyClientAcceptanceResult {
  ok: boolean;
  findings: ClientAcceptanceFinding[];
}

export async function verifyClientAcceptance(input: VerifyClientAcceptanceInput): Promise<VerifyClientAcceptanceResult> {
  const findings: ClientAcceptanceFinding[] = [];
  const fail = (code: string, detail: string): void => {
    findings.push({ code: code, detail: redact(detail).slice(0, 800) });
  };
  const token: string = resolveSecret("EMDASH_TOKEN");
  const base: string = siteBase(input.siteUrl);

  let role: unknown = null;
  let credentialCount = -1;
  try {
    const res: Response = await fetch(base + "/_emdash/api/admin/users/" + input.userId, {
      headers: { Authorization: "Bearer " + token },
    });
    const text: string = await res.text();
    if (!res.ok) {
      fail("USER_FETCH_FAILED", "users id status " + String(res.status));
      return { ok: false, findings: findings };
    }
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      fail("USER_FETCH_FAILED", "users id returned non-JSON");
      return { ok: false, findings: findings };
    }
    const item: unknown = isRecord(parsed) && isRecord(parsed["data"]) ? parsed["data"]["item"] : null;
    if (!isRecord(item)) {
      fail("USER_FETCH_FAILED", "users id has no item");
      return { ok: false, findings: findings };
    }
    role = item["role"];
    const creds: unknown = item["credentials"];
    credentialCount = Array.isArray(creds) ? creds.length : 0;
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    fail("USER_FETCH_FAILED", "users id fetch failed: " + message);
    return { ok: false, findings: findings };
  }
  if (role !== 40) {
    fail("ROLE_NOT_40", "role is " + JSON.stringify(role) + ", want 40");
  }
  if (credentialCount < 2) {
    fail("CREDENTIALS_BELOW_TWO", "found " + String(credentialCount) + " credentials, need 2 or more");
  }

  let foundRevision = false;
  let revisionError: string | null = null;
  try {
    const listRes: Response = await fetch(base + "/_emdash/api/content/pages?limit=100", {
      headers: { Authorization: "Bearer " + token },
    });
    const listText: string = await listRes.text();
    if (!listRes.ok) {
      revisionError = "pages list status " + String(listRes.status);
    } else {
      let listParsed: unknown = null;
      try {
        listParsed = JSON.parse(listText) as unknown;
      } catch {
        revisionError = "pages list returned non-JSON";
      }
      const items: unknown = revisionError === null && isRecord(listParsed) && isRecord(listParsed["data"]) ? listParsed["data"]["items"] : null;
      if (revisionError === null && !Array.isArray(items)) {
        revisionError = "pages list has no items";
      }
      if (revisionError === null && Array.isArray(items)) {
        for (const entry of items) {
          if (!isRecord(entry) || typeof entry["id"] !== "string") continue;
          const id: string = entry["id"] as string;
          let revRes: Response;
          try {
            revRes = await fetch(base + "/_emdash/api/content/pages/" + id + "/revisions?limit=50", {
              headers: { Authorization: "Bearer " + token },
            });
          } catch {
            continue;
          }
          if (!revRes.ok) continue;
          const revText: string = await revRes.text();
          let revParsed: unknown = null;
          try {
            revParsed = JSON.parse(revText) as unknown;
          } catch {
            continue;
          }
          const revItems: unknown = isRecord(revParsed) && isRecord(revParsed["data"]) ? revParsed["data"]["items"] : null;
          if (!Array.isArray(revItems)) continue;
          for (const rev of revItems) {
            if (isRecord(rev) && rev["authorId"] === input.userId) {
              foundRevision = true;
              break;
            }
          }
          if (foundRevision) break;
        }
      }
    }
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    revisionError = "revisions fetch failed: " + message;
  }
  if (revisionError !== null) {
    fail("REVISION_LIST_FAILED", revisionError);
  } else if (!foundRevision) {
    fail("NO_REVISION_BY_USER", "no pages revision with this authorId");
  }

  try {
    const pageRes: Response = await fetch(input.pageUrl);
    const html: string = await pageRes.text();
    if (!pageRes.ok) {
      fail("PAGE_FETCH_FAILED", "page status " + String(pageRes.status));
    } else if (!html.includes(input.expectedText)) {
      fail("PAGE_MISSING_EDIT", "served page does not contain expected text");
    }
  } catch (error: unknown) {
    const message: string = error instanceof Error ? error.message : String(error);
    fail("PAGE_FETCH_FAILED", "page fetch failed: " + message);
  }

  return { ok: findings.length === 0, findings: findings };
}

// ---------------------------------------------------------------------------
// CLI (R1): send the client invite, then verify acceptance when --user-id
// is given (with --expected-text and --page-url). Appended without touching
// module logic above. Token comes from EMDASH_TOKEN with --client-env as
// the file fallback; never prints the token or invite URL.
// ---------------------------------------------------------------------------

import { existsSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export interface ClientAcceptanceCliArgs {
  siteUrl: string;
  email: string;
  evidenceDir: string;
  userId: string | null;
  expectedText: string | null;
  pageUrl: string | null;
  clientEnv: string | null;
}

export function parseArgs(argv: string[]): ClientAcceptanceCliArgs {
  const args: ClientAcceptanceCliArgs = { siteUrl: "", email: "", evidenceDir: "", userId: null, expectedText: null, pageUrl: null, clientEnv: null };
  for (let i = 0; i < argv.length; i++) {
    const flag: string = argv[i] as string;
    const next: string | undefined = argv[i + 1] as string | undefined;
    const take = (): string => {
      if (next === undefined || next.startsWith("--")) throw new CodedError("USAGE", "missing value for " + flag);
      i++;
      return next;
    };
    if (flag === "--site-url") args.siteUrl = take();
    else if (flag === "--email") args.email = take();
    else if (flag === "--evidence-dir") args.evidenceDir = take();
    else if (flag === "--user-id") args.userId = take();
    else if (flag === "--expected-text") args.expectedText = take();
    else if (flag === "--page-url") args.pageUrl = take();
    else if (flag === "--client-env") args.clientEnv = take();
    else if (flag.startsWith("--site-url=")) args.siteUrl = flag.slice("--site-url=".length);
    else if (flag.startsWith("--email=")) args.email = flag.slice("--email=".length);
    else if (flag.startsWith("--evidence-dir=")) args.evidenceDir = flag.slice("--evidence-dir=".length);
    else if (flag.startsWith("--user-id=")) args.userId = flag.slice("--user-id=".length);
    else if (flag.startsWith("--expected-text=")) args.expectedText = flag.slice("--expected-text=".length);
    else if (flag.startsWith("--page-url=")) args.pageUrl = flag.slice("--page-url=".length);
    else if (flag.startsWith("--client-env=")) args.clientEnv = flag.slice("--client-env=".length);
    else throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
  }
  if (args.siteUrl === "" || args.email === "" || args.evidenceDir === "") {
    throw new CodedError("USAGE", "required: --site-url <url> --email <address> --evidence-dir <dir>");
  }
  if (args.userId !== null && (args.expectedText === null || args.expectedText === "" || args.pageUrl === null || args.pageUrl === "")) {
    throw new CodedError("USAGE", "--user-id needs --expected-text <text> and --page-url <url>");
  }
  return args;
}

const readCliEnvValue = (envPath: string, key: string): string | null => {
  const abs: string = path.resolve(envPath);
  if (!existsSync(abs)) return null;
  const content: string = readFileSync(abs, "utf8");
  for (const line of content.split("\n")) {
    const trimmed: string = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    let rest: string = trimmed;
    if (rest.startsWith("export ")) rest = rest.slice("export ".length).trimStart();
    const eq: number = rest.indexOf("=");
    if (eq <= 0) continue;
    if (rest.slice(0, eq).trim() !== key) continue;
    let value: string = rest.slice(eq + 1).trim();
    if (value.length >= 2 && ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return null;
};

export async function cliMain(argv: string[]): Promise<void> {
  const args: ClientAcceptanceCliArgs = parseArgs(argv);
  let tokenSetHere = false;
  if ((process.env["EMDASH_TOKEN"] ?? "") === "" && args.clientEnv !== null) {
    const fromFile: string | null = readCliEnvValue(args.clientEnv, "EMDASH_TOKEN");
    if (fromFile !== null && fromFile !== "") {
      process.env["EMDASH_TOKEN"] = fromFile;
      tokenSetHere = true;
    }
  }
  try {
    if ((process.env["EMDASH_TOKEN"] ?? "") === "") {
      throw new CodedError("USAGE", "EMDASH_TOKEN is required in env or --client-env <path>");
    }
    const invite: SendClientInviteResult = await sendClientInvite(args.email, args.siteUrl);
    let verification: VerifyClientAcceptanceResult | null = null;
    if (args.userId !== null) {
      verification = await verifyClientAcceptance({
        siteUrl: args.siteUrl,
        userId: args.userId,
        expectedText: args.expectedText as string,
        pageUrl: args.pageUrl as string,
      });
    }
    const dir: string = path.resolve(args.evidenceDir);
    await mkdir(dir, { recursive: true });
    const outPath: string = path.join(dir, "client-acceptance.json");
    await writeFile(
      outPath,
      JSON.stringify(
        {
          at: new Date().toISOString(),
          siteUrl: args.siteUrl,
          email: args.email,
          invite: { userId: invite.userId, hasInviteUrl: invite.inviteUrl !== null },
          verification,
        },
        null,
        2,
      ) + "\n",
    );
    if (verification !== null && !verification.ok) {
      const first = verification.findings[0] as ClientAcceptanceFinding;
      throw new CodedError(first.code, first.detail);
    }
    console.log("client-acceptance: ok user=" + invite.userId + " verified=" + (verification === null ? "skipped" : String(verification.ok)));
  } finally {
    if (tokenSetHere) delete process.env["EMDASH_TOKEN"];
  }
}

if (import.meta.main) {
  try {
    await cliMain(process.argv.slice(2));
  } catch (error: unknown) {
    if (error instanceof CodedError) {
      console.error(error.message);
      process.exit(error.code === "USAGE" ? 2 : 1);
    }
    console.error("CLIENT_INVITE_FAILED: " + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  }
}

