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
