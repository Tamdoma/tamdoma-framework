import { afterAll, beforeAll, expect, test } from "bun:test";
import { createHash, generateKeyPairSync, randomBytes } from "node:crypto";
import { freePort } from "./helpers";
import { setupContentFixture, type ContentFixture } from "./helpers/content-fixture";
import { applyContentFix, planContentFixes, type PlannedEmdashFix } from "../scripts/content-update";

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U3 Content Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u3-content.invalid";

const EDITOR_EMAIL: string = "u3-editor@example.com";
const EDITOR_NAME: string = "U3 Editor";

let fixture: ContentFixture;

beforeAll(async () => {
  fixture = await setupContentFixture();
}, 600000);

afterAll(async () => {
  if (fixture !== undefined) await fixture.stop();
});

async function withToken<T>(fn: () => Promise<T>): Promise<T> {
  process.env["EMDASH_TOKEN"] = fixture.token;
  try {
    return await fn();
  } finally {
    delete process.env["EMDASH_TOKEN"];
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function b64url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total: number = 0;
  for (const part of parts) total += part.length;
  const out: Uint8Array = new Uint8Array(total);
  let offset: number = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function cborHead(major: number, value: number): Uint8Array {
  if (value < 24) return new Uint8Array([(major << 5) | value]);
  if (value < 256) return new Uint8Array([(major << 5) | 24, value]);
  if (value < 65536) return new Uint8Array([(major << 5) | 25, (value >> 8) & 0xff, value & 0xff]);
  throw new Error("cborHead: value too large: " + String(value));
}

function cborInt(n: number): Uint8Array {
  if (n >= 0) return cborHead(0, n);
  return cborHead(1, -1 - n);
}

function cborText(s: string): Uint8Array {
  const body: Uint8Array = new TextEncoder().encode(s);
  return concatBytes([cborHead(3, body.length), body]);
}

function cborBytes(body: Uint8Array): Uint8Array {
  return concatBytes([cborHead(2, body.length), body]);
}

function cborMap(entries: Array<[Uint8Array, Uint8Array]>): Uint8Array {
  const parts: Uint8Array[] = [cborHead(5, entries.length)];
  for (const [key, value] of entries) {
    parts.push(key);
    parts.push(value);
  }
  return concatBytes(parts);
}

interface SoftwareCredential {
  id: string;
  rawId: string;
  type: "public-key";
  response: { clientDataJSON: string; attestationObject: string };
}

function buildSoftwareCredential(challenge: string, rpId: string, origin: string): SoftwareCredential {
  const { publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = publicKey.export({ format: "jwk" });
  const x: Uint8Array = new Uint8Array(Buffer.from(jwk.x as string, "base64url"));
  const y: Uint8Array = new Uint8Array(Buffer.from(jwk.y as string, "base64url"));
  if (x.length !== 32 || y.length !== 32) throw new Error("software credential: P-256 coordinates are not 32 bytes");
  const credentialId: Uint8Array = new Uint8Array(randomBytes(32));
  const clientDataJSON: Uint8Array = new TextEncoder().encode(
    JSON.stringify({ type: "webauthn.create", challenge, origin, crossOrigin: false }),
  );
  const rpIdHash: Uint8Array = new Uint8Array(createHash("sha256").update(rpId, "utf8").digest());
  const coseKey: Uint8Array = cborMap([
    [cborInt(1), cborInt(2)],
    [cborInt(3), cborInt(-7)],
    [cborInt(-1), cborInt(1)],
    [cborInt(-2), cborBytes(x)],
    [cborInt(-3), cborBytes(y)],
  ]);
  const authData: Uint8Array = concatBytes([
    rpIdHash,
    new Uint8Array([0x45]),
    new Uint8Array([0x00, 0x00, 0x00, 0x00]),
    new Uint8Array(16),
    new Uint8Array([(credentialId.length >> 8) & 0xff, credentialId.length & 0xff]),
    credentialId,
    coseKey,
  ]);
  const attestationObject: Uint8Array = cborMap([
    [cborText("fmt"), cborText("none")],
    [cborText("attStmt"), cborMap([])],
    [cborText("authData"), cborBytes(authData)],
  ]);
  const id: string = b64url(credentialId);
  return { id, rawId: id, type: "public-key", response: { clientDataJSON: b64url(clientDataJSON), attestationObject: b64url(attestationObject) } };
}

function cookieHeader(res: Response): string {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  const fromList: string[] = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
  const single: string | null = res.headers.get("set-cookie");
  const all: string[] = fromList.length > 0 ? fromList : single === null ? [] : [single];
  return all.map((entry: string): string => String(entry.split(";")[0])).join("; ");
}

async function postJson(path: string, body: Record<string, unknown>, extraHeaders: Record<string, string>): Promise<Response> {
  return fetch(fixture.origin + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-EmDash-Request": "1", ...extraHeaders },
    body: JSON.stringify(body),
  });
}

function asEmdashFix(item: unknown, label: string): PlannedEmdashFix {
  if (!isRecord(item) || item["owner"] !== "emdash" || "status" in item) {
    throw new Error(label + " is not plannable: " + JSON.stringify(item).slice(0, 1000));
  }
  return item as unknown as PlannedEmdashFix;
}

test("editor-held lock returns data and seo items with locked and leaves entry unchanged (AC1 AC2)", async () => {
  const plan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [
        { dataPath: "src/data/pages/home.json", sectionId: "intro", field: "heading", newValue: "U3 Locked Heading" },
        { dataPath: "src/data/pages/home.json", field: "seo.title", newValue: "U3 Locked SEO Title" },
      ],
    }),
  );
  expect(plan.items.length).toBe(2);
  const dataItem: PlannedEmdashFix = asEmdashFix(plan.items[0], "data item");
  const seoItem: PlannedEmdashFix = asEmdashFix(plan.items[1], "seo item");
  expect(dataItem.kind).toBe("data");
  expect(seoItem.kind).toBe("seo");
  expect(dataItem.collection).toBe(seoItem.collection);
  expect(dataItem.entryId).toBe(seoItem.entryId);
  expect(typeof dataItem.blockKey).toBe("string");

  const inviteRes: Response = await postJson("/_emdash/api/auth/invite", { email: EDITOR_EMAIL, role: 40 }, { Authorization: "Bearer " + fixture.token });
  const inviteText: string = await inviteRes.text();
  if (inviteRes.status !== 200) throw new Error("invite status " + String(inviteRes.status) + ": " + inviteText.slice(0, 2000));
  const inviteParsed: unknown = JSON.parse(inviteText) as unknown;
  if (!isRecord(inviteParsed) || !isRecord(inviteParsed["data"]) || typeof inviteParsed["data"]["inviteUrl"] !== "string") {
    throw new Error("invite shape drift, expected data.inviteUrl: " + inviteText.slice(0, 2000));
  }
  const inviteUrl: string = inviteParsed["data"]["inviteUrl"] as string;
  const inviteToken: string | null = new URL(inviteUrl, fixture.origin).searchParams.get("token");
  if (inviteToken === null || inviteToken === "") throw new Error("inviteUrl carries no token: " + inviteUrl.slice(0, 500));

  const acceptRes: Response = await fetch(fixture.origin + "/_emdash/api/auth/invite/accept?token=" + encodeURIComponent(inviteToken));
  if (acceptRes.status !== 200) throw new Error("accept status " + String(acceptRes.status) + ": " + (await acceptRes.text()).slice(0, 1000));

  const optionsRes: Response = await postJson("/_emdash/api/auth/invite/register-options", { token: inviteToken, name: EDITOR_NAME }, {});
  const optionsText: string = await optionsRes.text();
  if (optionsRes.status !== 200) throw new Error("register-options status " + String(optionsRes.status) + ": " + optionsText.slice(0, 2000));
  const optionsParsed: unknown = JSON.parse(optionsText) as unknown;
  if (!isRecord(optionsParsed) || !isRecord(optionsParsed["data"]) || !isRecord(optionsParsed["data"]["options"])) {
    throw new Error("register-options shape drift, expected data.options: " + optionsText.slice(0, 2000));
  }
  const options: Record<string, unknown> = optionsParsed["data"]["options"] as Record<string, unknown>;
  if (typeof options["challenge"] !== "string" || !isRecord(options["rp"]) || typeof options["rp"]["id"] !== "string") {
    throw new Error("register-options shape drift, expected challenge and rp.id: " + optionsText.slice(0, 2000));
  }
  const credential: SoftwareCredential = buildSoftwareCredential(options["challenge"] as string, (options["rp"] as Record<string, unknown>)["id"] as string, fixture.origin);

  const completeRes: Response = await postJson("/_emdash/api/auth/invite/complete", { token: inviteToken, name: EDITOR_NAME, credential }, {});
  const completeText: string = await completeRes.text();
  if (completeRes.status !== 200) throw new Error("complete status " + String(completeRes.status) + ": " + completeText.slice(0, 2000));
  const editorCookie: string = cookieHeader(completeRes);
  expect(editorCookie.length).toBeGreaterThan(0);
  const completeParsed: unknown = JSON.parse(completeText) as unknown;
  if (!isRecord(completeParsed) || !isRecord(completeParsed["data"]) || !isRecord(completeParsed["data"]["user"])) {
    throw new Error("complete shape drift, expected data.user: " + completeText.slice(0, 2000));
  }
  const editorUser: Record<string, unknown> = completeParsed["data"]["user"] as Record<string, unknown>;
  expect(editorUser["email"]).toBe(EDITOR_EMAIL);
  expect(editorUser["role"]).toBe(40);

  const lockPath: string = "/_emdash/api/content/" + encodeURIComponent(dataItem.collection) + "/" + dataItem.entryId + "/lock";
  const lockRes: Response = await postJson(lockPath, {}, { Cookie: editorCookie });
  const lockText: string = await lockRes.text();
  if (lockRes.status !== 200) throw new Error("editor lock status " + String(lockRes.status) + ": " + lockText.slice(0, 2000));
  const lockParsed: unknown = JSON.parse(lockText) as unknown;
  if (!isRecord(lockParsed) || !isRecord(lockParsed["data"])) throw new Error("lock shape drift, expected data: " + lockText.slice(0, 2000));
  const lockData: Record<string, unknown> = lockParsed["data"] as Record<string, unknown>;
  if (lockData["enabled"] !== true) throw new Error("locking disabled on collection " + dataItem.collection + ": " + lockText.slice(0, 1000));
  expect(lockData["heldByCaller"]).toBe(true);
  if (!isRecord(lockData["holder"])) throw new Error("lock shape drift, expected holder: " + lockText.slice(0, 1000));

  const dataResult = await withToken(() => applyContentFix(dataItem, fixture.origin));
  const seoResult = await withToken(() => applyContentFix(seoItem, fixture.origin));
  expect(dataResult.status).toBe("returned_for_review");
  expect(seoResult.status).toBe("returned_for_review");
  if (dataResult.status !== "returned_for_review" || seoResult.status !== "returned_for_review") throw new Error("expected both items returned for review");
  expect(dataResult.reason).toBe("locked");
  expect(seoResult.reason).toBe("locked");
  expect(dataResult.collection).toBe(dataItem.collection);
  expect(dataResult.entryId).toBe(dataItem.entryId);
  expect(seoResult.collection).toBe(seoItem.collection);
  expect(seoResult.entryId).toBe(seoItem.entryId);

  const readRes: Response = await fetch(fixture.origin + "/_emdash/api/content/" + encodeURIComponent(dataItem.collection) + "/" + dataItem.entryId, {
    headers: { Authorization: "Bearer " + fixture.token },
  });
  expect(readRes.status).toBe(200);
  const readParsed = (await readRes.json()) as { data: { item: Record<string, unknown> } };
  const liveData: unknown = readParsed.data.item["data"];
  const liveSeo: unknown = readParsed.data.item["seo"];
  if (!isRecord(liveData) || !Array.isArray(liveData["blocks"])) throw new Error("read-back drift: entry data has no blocks array");
  const liveBlock: unknown = (liveData["blocks"] as unknown[]).find((entry: unknown): boolean => isRecord(entry) && entry["_key"] === dataItem.blockKey);
  if (!isRecord(liveBlock)) throw new Error("read-back drift: block key missing: " + String(dataItem.blockKey));
  expect(liveBlock["heading"]).toBe(dataItem.oldValue);
  expect(isRecord(liveSeo) ? liveSeo["title"] ?? null : null).toBe(seoItem.oldValue);
}, 300000);

test("5xx error carries method path status body with token redacted (AC3)", async () => {
  const plan = await withToken(() =>
    planContentFixes({
      siteUrl: fixture.origin,
      entryMapPath: fixture.entryMapPath,
      fixes: [{ dataPath: "src/data/pages/about.json", field: "seo.title", newValue: "U3 Stub Probe" }],
    }),
  );
  const item: PlannedEmdashFix = asEmdashFix(plan.items[0], "stub item");
  const port: number = await freePort();
  const stub = Bun.serve({
    port,
    hostname: "127.0.0.1",
    fetch: (): Response =>
      new Response(JSON.stringify({ error: { code: "STUB_BOOM", message: "u3 stub failure" } }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }),
  });
  try {
    const stubOrigin: string = "http://127.0.0.1:" + String(port);
    let caught: unknown = null;
    try {
      await withToken(() => applyContentFix(item, stubOrigin));
    } catch (error: unknown) {
      caught = error;
    }
    expect(caught).not.toBeNull();
    const err = caught as { method?: unknown; path?: unknown; status?: unknown; body?: unknown; message?: unknown };
    expect(err.method).toBe("GET");
    expect(String(err.path)).toContain("/compare");
    expect(String(err.path)).toContain(item.entryId);
    expect(err.status).toBe(500);
    expect(String(err.body)).toContain("STUB_BOOM");
    expect(String(err.message)).toContain("GET");
    expect(String(err.message)).toContain("500");
    expect(String(err.message)).not.toContain(fixture.token);
    expect(JSON.stringify(caught)).not.toContain(fixture.token);
  } finally {
    stub.stop();
  }
}, 120000);
