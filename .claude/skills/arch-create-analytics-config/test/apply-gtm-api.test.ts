/**
 * apply-gtm-api Test
 *
 * Runs scripts/apply-gtm-api.ts runApply against an in-memory Tag Manager and
 * GA4 Admin fake that stores what it is sent (so content, order and resume
 * bugs show), using the verified clarity-disabled-pass import fixture, and
 * the shared google-api client against a fake fetch (token refresh, scopes,
 * pacing, rate-limit and network retry, raised error context).
 */

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterAll, expect, test } from "bun:test";
import { createGoogleClient, GoogleApiHalt, type GoogleClient, type GoogleClientDeps, type JsonObject, type JsonScalar } from "../../_shared/libraries/google-api";
import { appendApiLog, builtInApiType, contentDiff, type GoogleAds, readGoogleAds, runApply, scopeGoogleAdsByBlueprint, runSummary, SIGNATURE, toApiResource } from "../scripts/apply-gtm-api";
import { APPLY_SCOPES, missingScopes } from "../scripts/google-targets";

const fixture = path.resolve(__dirname, "..", "scripts", "fixtures", "gtm-import", "clarity-disabled-pass");
const tempParent = fs.mkdtempSync(path.join(os.tmpdir(), "apply-gtm-api-"));
afterAll(() => fs.rmSync(tempParent, { recursive: true, force: true }));

const CONTAINER = "accounts/11/containers/22";
const PROPERTY = "properties/333";
type Kind = "variable" | "trigger" | "tag";
const KINDS: Kind[] = ["variable", "trigger", "tag"];
const ID_KEY: Record<Kind, string> = { variable: "variableId", trigger: "triggerId", tag: "tagId" };
const COLLECTION: Record<Kind, string> = { variable: "variables", trigger: "triggers", tag: "tags" };

type Call = { method: string; url: string; body?: JsonObject };
type Version = JsonObject & { containerVersionId: string };
type FakeOptions = {
  base?: Partial<Record<Kind, JsonObject[]>>;
  compilerError?: boolean;
  publishFails?: boolean;
  dropOnCreate?: string;
  dropFieldOnCreate?: { name: string; key: string };
  // An unpublished version saved after the base (live) version.
  draft?: Partial<Record<Kind, JsonObject[]>>;
  // Store this resource without the parameter of this key.
  dropParameterOnCreate?: { name: string; key: string };
  // Store this tag's event-setting rows with their values swapped.
  swapRowsOnCreate?: string;
  syncConflict?: boolean;
  // Add an un-noted destination tag for the ID when the first event tag is created.
  addDestinationOnEvent?: boolean;
  // Store like Tag Manager may: reversed parameter order, an added default
  // parameter, notSet consent left out.
  storeLikeGoogle?: boolean;
  // Google Ads customer IDs the GA4 property is linked to.
  adsLinks?: string[];
};

const likeGoogle = (body: JsonObject): JsonObject => {
  const { consentSettings, ...rest } = body;
  const consent = consentSettings !== null && typeof consentSettings === "object" && !Array.isArray(consentSettings) && consentSettings.consentStatus === "notSet" ? {} : consentSettings === undefined ? {} : { consentSettings };
  const parameter = Array.isArray(body.parameter) ? { parameter: [{ type: "boolean", key: "sendEcommerceData", value: "false" }, ...[...body.parameter].reverse()] } : {};
  return { ...rest, ...consent, ...parameter };
};

const swapRowValues = (parameter: JsonValue | undefined): JsonValue => (parameter as JsonObject[]).map((entry) => {
  if (entry.key !== "eventSettingsTable") return entry;
  const rows = entry.list as JsonObject[];
  const values = rows.map((row) => (row.map as JsonObject[]).find((cell) => cell.key === "parameterValue")?.value ?? null).reverse();
  return { ...entry, list: rows.map((row, index) => ({ ...row, map: (row.map as JsonObject[]).map((cell) => (cell.key === "parameterValue" ? { ...cell, value: values[index] } : cell)) })) };
});

const deliverable = (reorder = false): string => {
  const dir = fs.mkdtempSync(path.join(tempParent, "run-"));
  fs.copyFileSync(path.join(fixture, "gtm-desired-state.json"), path.join(dir, "gtm-desired-state.json"));
  const importFile = JSON.parse(fs.readFileSync(path.join(fixture, "gtm-container-import.json"), "utf8"));
  if (reorder) importFile.containerVersion.tag.reverse();
  fs.writeFileSync(path.join(dir, "gtm-container-import.json"), JSON.stringify(importFile));
  const desired = JSON.parse(fs.readFileSync(path.join(dir, "gtm-desired-state.json"), "utf8")) as JsonObject;
  fs.writeFileSync(path.join(dir, "gtm-desired-state.json"), JSON.stringify({ ...desired, conversions: ["generate_lead"] }));
  fs.writeFileSync(path.join(dir, "analytics-apply-branch.json"), JSON.stringify({
    decision: "apply-elected",
    existing_targets: { gtm_container_public_id: "GTM-TEST123", ga4_property_id: "333", ga4_measurement_id: "G-TEST123456" },
  }));
  fs.writeFileSync(path.join(dir, "analytics-config.yaml"), "container:\n  type: gtm\n");
  return dir;
};

// Minimal Tag Manager: workspaces start from the latest version, versions are
// snapshots of the workspace, publish moves `live`.
const fakeGoogle = (options: FakeOptions = {}) => {
  const calls: Call[] = [];
  const keyEvents: string[] = [];
  const versions: Version[] = [];
  let live: string | null = null;
  let nextId = 100;
  let publishFails = options.publishFails === true;
  const snapshot = (resources: Record<Kind, JsonObject[]>, builtIn: string[], description: string): Version => {
    const version: Version = {
      containerVersionId: String(versions.length + 1),
      path: `${CONTAINER}/versions/${versions.length + 1}`,
      description,
      variable: resources.variable, trigger: resources.trigger, tag: resources.tag,
      builtInVariable: builtIn.map((type) => ({ type })),
    };
    versions.push(version);
    return version;
  };
  if (options.base !== undefined) {
    snapshot({ variable: options.base.variable ?? [], trigger: options.base.trigger ?? [], tag: options.base.tag ?? [] }, [], "client version");
    live = "1";
  }
  if (options.draft !== undefined) snapshot({ variable: options.draft.variable ?? [], trigger: options.draft.trigger ?? [], tag: options.draft.tag ?? [] }, [], "client draft");
  type Workspace = { name: string; path: string; resources: Record<Kind, JsonObject[]>; builtIn: string[] };
  const workspaces: Workspace[] = [];
  const latest = (): Version | undefined => versions[versions.length - 1];
  const newWorkspace = (name: string): Workspace => {
    const from = latest();
    const copy = (kind: Kind): JsonObject[] => ((from?.[kind] as JsonObject[] | undefined) ?? []).map((entry) => ({ ...entry }));
    const ws: Workspace = { name, path: `${CONTAINER}/workspaces/${nextId++}`, resources: { variable: copy("variable"), trigger: copy("trigger"), tag: copy("tag") }, builtIn: ((from?.builtInVariable as JsonObject[] | undefined) ?? []).map((entry) => String(entry.type)) };
    for (const kind of KINDS) for (const entry of ws.resources[kind]) entry.path = `${ws.path}/${COLLECTION[kind]}/${entry[ID_KEY[kind]]}`;
    workspaces.push(ws);
    return ws;
  };
  newWorkspace("Default Workspace");

  const client: GoogleClient = {
    scopes: [...APPLY_SCOPES],
    request: async (method, url, body, accepted = []) => {
      calls.push({ method, url, ...(body === undefined ? {} : { body }) });
      const u = new URL(url);
      const p = decodeURIComponent(u.pathname).replace("/tagmanager/v2/", "").replace("/v1beta/", "");
      const ok = (json: JsonObject) => ({ status: 200, json });
      const missing = () => {
        if (!accepted.includes(404)) throw new GoogleApiHalt("GOOGLE_API_ERROR", method, url, 404, "not found");
        return { status: 404, json: {} };
      };
      if (p === "accounts/containers:lookup") return ok({ path: CONTAINER, containerId: "22", publicId: "GTM-TEST123" });
      if (p === `${PROPERTY}/dataStreams`) return ok({ dataStreams: [{ name: `${PROPERTY}/dataStreams/444`, webStreamData: { measurementId: "G-TEST123456" } }] });
      if (p === `${PROPERTY}/googleAdsLinks`) return ok({ googleAdsLinks: (options.adsLinks ?? []).map((customerId, index) => ({ name: `${PROPERTY}/googleAdsLinks/${index + 1}`, customerId })) });
      if (p === `${PROPERTY}/keyEvents` && method === "GET") return ok({ keyEvents: keyEvents.map((eventName) => ({ eventName })) });
      if (p === `${PROPERTY}/keyEvents`) { keyEvents.push(String(body?.eventName)); return ok({}); }
      if (p === `${CONTAINER}/versions:live`) return live === null ? missing() : ok(versions[Number(live) - 1]);
      if (p === `${CONTAINER}/version_headers:latest`) {
        const head = latest();
        return head === undefined ? missing() : ok({ containerVersionId: head.containerVersionId });
      }
      const versionMatch = p.match(/^accounts\/11\/containers\/22\/versions\/(\d+)(:publish)?$/);
      if (versionMatch !== null) {
        if (versionMatch[2] === undefined) return ok(versions[Number(versionMatch[1]) - 1]);
        if (publishFails) throw new GoogleApiHalt("GOOGLE_API_ERROR", method, url, 403, "publish denied");
        live = versionMatch[1];
        return ok({ containerVersion: versions[Number(live) - 1] });
      }
      if (p === `${CONTAINER}/workspaces` && method === "GET") return ok({ workspace: workspaces.map((ws) => ({ name: ws.name, path: ws.path })) });
      if (p === `${CONTAINER}/workspaces`) { const ws = newWorkspace(String(body?.name)); return ok({ name: ws.name, path: ws.path }); }
      const ws = workspaces.find((entry) => p === entry.path || p.startsWith(`${entry.path}/`) || p.startsWith(`${entry.path}:`));
      if (ws === undefined) throw new Error(`unexpected ${method} ${url}`);
      if (p === `${ws.path}:sync`) return ok({ syncStatus: { mergeConflict: options.syncConflict === true }, mergeConflict: options.syncConflict === true ? [{ entityInWorkspace: {} }] : [] });
      if (p === `${ws.path}/built_in_variables` && method === "GET") return ok({ builtInVariable: ws.builtIn.map((type) => ({ type })) });
      if (p === `${ws.path}/built_in_variables`) { ws.builtIn.push(...u.searchParams.getAll("type")); return ok({}); }
      if (p === `${ws.path}:create_version`) {
        if (options.compilerError === true) return ok({ compilerError: true });
        const version = snapshot(ws.resources, ws.builtIn, String(body?.notes));
        workspaces.splice(workspaces.indexOf(ws), 1);
        return ok({ containerVersion: version });
      }
      for (const kind of KINDS) {
        const base = `${ws.path}/${COLLECTION[kind]}`;
        if (p === base && method === "GET") return ok({ [kind]: ws.resources[kind] });
        if (p === base) {
          const id = String(nextId++);
          const sent = body ?? {};
          const stored: JsonObject = { ...(options.storeLikeGoogle === true ? likeGoogle(sent) : sent), [ID_KEY[kind]]: id, path: `${base}/${id}` };
          if (options.dropFieldOnCreate?.name === body?.name) delete stored[options.dropFieldOnCreate.key];
          if (options.dropParameterOnCreate?.name === body?.name) stored.parameter = (stored.parameter as JsonObject[]).filter((entry) => entry.key !== options.dropParameterOnCreate?.key);
          if (options.swapRowsOnCreate === body?.name) stored.parameter = swapRowValues(stored.parameter);
          if (options.dropOnCreate !== body?.name) ws.resources[kind].push(stored);
          if (options.addDestinationOnEvent === true && body?.type === "gaawe" && !ws.resources.tag.some((entry) => entry.name === "Google Analytics G-TEST123456")) {
            const destinationId = String(nextId++);
            ws.resources.tag.push({ name: "Google Analytics G-TEST123456", type: "dest_ga", tagId: destinationId, path: `${base}/${destinationId}`, parameter: [{ type: "template", key: "destinationId", value: "G-TEST123456" }] });
          }
          return ok(stored);
        }
        if (p.startsWith(`${base}/`) && method === "DELETE") {
          ws.resources[kind] = ws.resources[kind].filter((entry) => entry.path !== p);
          return ok({});
        }
      }
      throw new Error(`unexpected ${method} ${url}`);
    },
  };
  return {
    client,
    calls,
    live: () => live,
    liveVersion: (): Version | null => (live === null ? null : versions[Number(live) - 1]),
    allowPublish: () => { publishFails = false; },
    clearKeyEvents: () => { keyEvents.length = 0; },
  };
};

const posts = (calls: Call[], suffix: string): Call[] => calls.filter((call) => call.method === "POST" && call.url.endsWith(suffix));
const writes = (calls: Call[]): Call[] => calls.filter((call) => call.method !== "GET" && call.url.includes("tagmanager"));

test("publishes the import file and proves the live content matches", async () => {
  const dir = deliverable();
  const { client, calls } = fakeGoogle();
  const outputs = await runApply(client, dir, new Date("2026-11-20T00:00:00Z"), null);

  expect(outputs.run).toBe("built");
  expect(outputs.version).toEqual({ published_version: "1", previous_version: null });
  expect(outputs.readback).toEqual({ live_version: "1", content_differences: [], key_events_missing: [], matched: true });
  expect(outputs.built_in_variables_enabled).toEqual(["pagePath", "pageUrl"]);
  expect(outputs.tags_created.map((tag) => tag.name)).toEqual(["GA4 - Config", "GA4 - generate_lead"]);
  expect(JSON.parse(fs.readFileSync(path.join(dir, "outputs.json"), "utf8")).readback.matched).toBe(true);

  const order = calls.map((call) => `${call.method} ${new URL(call.url).pathname.split("/").pop()}`);
  expect(order.indexOf("POST keyEvents")).toBeLessThan(order.indexOf("POST workspaces"));
  expect(order.indexOf("POST built_in_variables")).toBeLessThan(order.indexOf("POST triggers"));
  expect(order.findIndex((entry) => entry.endsWith(":publish"))).toBeGreaterThan(order.findIndex((entry) => entry.endsWith(":create_version")));

  expect(posts(calls, "/keyEvents")[0].body).toEqual({ eventName: "generate_lead", countingMethod: "ONCE_PER_EVENT" });
  expect(posts(calls, "/triggers")[0].body?.type).toBe("domReady");
  const triggerIds = new Set(outputs.triggers_created.map((trigger) => trigger.id));
  for (const { body } of posts(calls, "/tags")) {
    if (body === undefined) throw new Error("tag create call carried no body");
    expect(body.notes).toBe(SIGNATURE);
    expect((body.firingTriggerId as string[]).every((id) => triggerIds.has(id))).toBe(true);
    expect(JSON.stringify(body)).not.toContain("TEMPLATE");
    expect(body.tagId).toBeUndefined();
  }
});

test("a rerun after a successful publish only reads back", async () => {
  const fake = fakeGoogle();
  await runApply(fake.client, deliverable(), new Date(), null);
  fake.calls.length = 0;
  const outputs = await runApply(fake.client, deliverable(), new Date(), null);
  expect(outputs.run).toBe("readback-only");
  expect(outputs.readback.matched).toBe(true);
  expect(writes(fake.calls)).toEqual([]);
});

test("a failed publish resumes by publishing the version it already built", async () => {
  const fake = fakeGoogle({ publishFails: true });
  await expect(runApply(fake.client, deliverable(), new Date(), null)).rejects.toThrow(/publish denied/);
  expect(fake.live()).toBeNull();
  fake.allowPublish();
  fake.calls.length = 0;
  const outputs = await runApply(fake.client, deliverable(), new Date(), null);
  expect(outputs.run).toBe("published-existing");
  expect(outputs.version.published_version).toBe("1");
  expect(outputs.readback.matched).toBe(true);
  expect(fake.calls.some((call) => call.method === "POST" && call.url.endsWith("/workspaces"))).toBe(false);
});

test("finds a client Google tag that holds the ID in a constant, and ignores a paused one", async () => {
  const constant = { name: "GA4 ID", type: "c", variableId: "8", notes: "", parameter: [{ type: "template", key: "value", value: "G-TEST123456" }] };
  const viaConstant = { name: "Google Tag", type: "googtag", tagId: "7", notes: "", parameter: [{ type: "template", key: "tagId", value: "{{GA4 ID}}" }], firingTriggerId: [] };
  await expect(runApply(fakeGoogle({ base: { variable: [constant], tag: [viaConstant] } }).client, deliverable(), new Date(), null)).rejects.toThrow(/DUPLICATE_GOOGLE_TAG/);
  const outputs = await runApply(fakeGoogle({ base: { variable: [constant], tag: [{ ...viaConstant, paused: true }] } }).client, deliverable(), new Date(), null);
  expect(outputs.readback.matched).toBe(true);
});

test("a stale earlier build is replaced", async () => {
  const config = { name: "GA4 - Config", type: "googtag", tagId: "5", notes: SIGNATURE, parameter: [{ type: "template", key: "tagId", value: "G-OLD" }], firingTriggerId: [] };
  const event = { name: "GA4 - generate_lead", type: "gaawe", tagId: "6", notes: SIGNATURE, parameter: [{ type: "template", key: "measurementIdOverride", value: "G-OLD" }], firingTriggerId: [] };
  const { client, calls } = fakeGoogle({ base: { tag: [config, event] } });
  const outputs = await runApply(client, deliverable(), new Date(), null);
  expect(outputs.run).toBe("built");
  expect(outputs.version.previous_version).toBe("1");
  const deletes = calls.filter((call) => call.method === "DELETE").map((call) => call.url.split("/").pop());
  expect(deletes.sort()).toEqual(["5", "6"]);
  expect(outputs.readback.matched).toBe(true);
  expect(outputs.tags_created.map((tag) => tag.name).sort()).toEqual(["GA4 - Config", "GA4 - generate_lead"]);
});

test("a workspace left by a failed build is synced and reused, never deleted", async () => {
  const fake = fakeGoogle({ compilerError: true });
  await expect(runApply(fake.client, deliverable(), new Date(), null)).rejects.toThrow(/VERSION_COMPILE_FAILED/);
  fake.calls.length = 0;
  await expect(runApply(fake.client, deliverable(), new Date(), null)).rejects.toThrow(/VERSION_COMPILE_FAILED/);
  expect(fake.calls.some((call) => call.url.endsWith(":sync"))).toBe(true);
  expect(fake.calls.some((call) => call.method === "POST" && call.url.endsWith("/workspaces"))).toBe(false);
  expect(fake.calls.some((call) => call.method === "DELETE" && /workspaces\/\d+$/.test(call.url))).toBe(false);
  expect(fake.calls.filter((call) => call.method === "DELETE").length).toBeGreaterThan(0);
  expect(fake.calls.some((call) => call.url.endsWith(":publish"))).toBe(false);
});

test("a sync conflict on the left workspace stops before any change", async () => {
  const left = fakeGoogle({ compilerError: true, syncConflict: true });
  await expect(runApply(left.client, deliverable(), new Date(), null)).rejects.toThrow(/VERSION_COMPILE_FAILED/);
  left.calls.length = 0;
  await expect(runApply(left.client, deliverable(), new Date(), null)).rejects.toThrow(/WORKSPACE_SYNC_FAILED/);
  expect(left.calls.some((call) => call.method === "DELETE" || (call.method === "POST" && /\/(variables|triggers|tags)$/.test(call.url)))).toBe(false);
});

test("Google reordering parameters, adding defaults and leaving out notSet consent still matches", async () => {
  const { client } = fakeGoogle({ storeLikeGoogle: true });
  const outputs = await runApply(client, deliverable(), new Date(), null);
  expect(outputs.readback).toEqual({ live_version: "1", content_differences: [], key_events_missing: [], matched: true });
});

test("stops before any change when a same-named resource is not ours", async () => {
  const { client, calls } = fakeGoogle({ base: { tag: [{ name: "GA4 - Config", type: "html", tagId: "5", notes: "client tag" }] } });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/RESOURCE_NAME_CONFLICT: .*tag "GA4 - Config"/);
  expect(calls.some((call) => call.method === "POST" && /\/(variables|triggers|tags)$/.test(call.url))).toBe(false);
  expect(calls.some((call) => call.method === "DELETE" && /\/(variables|triggers|tags)\//.test(call.url))).toBe(false);
});

test("sends the destination tag with destinationId and event tags with measurementIdOverride", async () => {
  const { client, calls } = fakeGoogle();
  await runApply(client, deliverable(true), new Date(), null);
  const bodies = posts(calls, "/tags").map((call) => call.body);
  const config = bodies.find((body) => body?.name === "GA4 - Config");
  const event = bodies.find((body) => body?.name === "GA4 - generate_lead");
  expect(config?.type).toBe("dest_ga");
  expect(config?.parameter).toEqual([{ type: "template", key: "destinationId", value: "G-TEST123456" }]);
  expect(config?.tagFiringOption).toBeUndefined();
  expect(event?.parameter).toContainEqual({ type: "template", key: "measurementIdOverride", value: "G-TEST123456" });
});

test("an unpublished client version with other resources halts before any change", async () => {
  const { client, calls, live } = fakeGoogle({ base: {}, draft: { tag: [{ name: "Meta Pixel", type: "html", tagId: "7" }] } });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/UNPUBLISHED_VERSION_AHEAD: version 2 is newer than live version 1/);
  expect(calls.filter((call) => call.method !== "GET" && !call.url.includes("keyEvents"))).toEqual([]);
  expect(live()).toBe("1");
});

test("an unpublished client version with the same resources as live is built on", async () => {
  const { client, live } = fakeGoogle({ base: {}, draft: {} });
  await runApply(client, deliverable(), new Date(), null);
  expect(live()).toBe("3");
});

test("an unpublished client version holding a same-name content change halts before any change", async () => {
  const tag = { name: "Meta Pixel", type: "html", tagId: "7", path: "accounts/11/containers/22/tags/7" };
  const { client, calls, live } = fakeGoogle({ base: { tag: [tag] }, draft: { tag: [{ ...tag, paused: true }] } });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/UNPUBLISHED_VERSION_AHEAD: version 2 is newer than live version 1/);
  expect(calls.filter((call) => call.method !== "GET" && !call.url.includes("keyEvents"))).toEqual([]);
  expect(live()).toBe("1");
});

test("an unpublished custom template edit halts before publishing", async () => {
  const tag: JsonObject = { name: "Client tag", type: "cvt_22_7", tagId: "8" };
  const fake = fakeGoogle({ base: { tag: [tag] }, draft: { tag: [tag] } });
  const template: JsonObject = { templateId: "7", name: "Client analytics template", templateData: "live template" };
  const client: GoogleClient = {
    ...fake.client,
    async request(method, url, body, accepted) {
      const response = await fake.client.request(method, url, body, accepted);
      if (method === "GET" && url.endsWith("/versions:live")) {
        return { ...response, json: { ...response.json, customTemplate: [template] } };
      }
      if (method === "GET" && url.endsWith("/versions/2")) {
        return { ...response, json: { ...response.json, customTemplate: [{ ...template, templateData: "draft template" }] } };
      }
      return response;
    },
  };

  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/UNPUBLISHED_VERSION_AHEAD/);
  expect(writes(fake.calls)).toEqual([]);
  expect(fake.live()).toBe("1");
});

test("a false boolean parameter left out on store passes the content check", async () => {
  const { client, live } = fakeGoogle({ dropParameterOnCreate: { name: "dlv - form_name", key: "setDefaultValue" } });
  await runApply(client, deliverable(), new Date(), null);
  expect(live()).not.toBeNull();
});

test("a second active destination tag for the ID added during the creates fails the content check before publish", async () => {
  const { client, calls } = fakeGoogle({ addDestinationOnEvent: true });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/VERSION_CONTENT_MISMATCH: .*2 active config tags for G-TEST123456/);
  expect(calls.some((call) => call.url.endsWith(":publish"))).toBe(false);
});

test("event-setting rows stored with swapped values fail the content check", async () => {
  const { client } = fakeGoogle({ swapRowsOnCreate: "GA4 - generate_lead" });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/VERSION_CONTENT_MISMATCH: .*GA4 - generate_lead/);
});

test("stops before any change when the client already has a Google tag for the ID", async () => {
  const theirs = { name: "Google Tag", type: "googtag", tagId: "7", notes: "", parameter: [{ type: "template", key: "tagId", value: "G-TEST123456" }], firingTriggerId: [] };
  const { client, calls } = fakeGoogle({ base: { tag: [theirs] } });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/DUPLICATE_GOOGLE_TAG: .*tag "Google Tag" \(googtag, Google tag\)/);
  expect(calls.some((call) => call.method === "DELETE" || (call.method === "POST" && /\/(variables|triggers|tags)$/.test(call.url)))).toBe(false);
});

test("stops before any change when the client already has an active destination tag for the ID, and ignores a paused one", async () => {
  const theirs = { name: "Google Analytics G-TEST123456", type: "dest_ga", tagId: "7", notes: "", parameter: [{ type: "template", key: "destinationId", value: "G-TEST123456" }], firingTriggerId: [] };
  const { client, calls } = fakeGoogle({ base: { tag: [theirs] } });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/DUPLICATE_GOOGLE_TAG: .*tag "Google Analytics G-TEST123456" \(dest_ga, GA4 destination tag\)/);
  expect(calls.some((call) => call.method === "DELETE" || (call.method === "POST" && /\/(variables|triggers|tags)$/.test(call.url)))).toBe(false);
  const outputs = await runApply(fakeGoogle({ base: { tag: [{ ...theirs, paused: true }] } }).client, deliverable(), new Date(), null);
  expect(outputs.readback.matched).toBe(true);
});

test("a version that does not store what was sent is not published", async () => {
  const { client, calls } = fakeGoogle({ dropFieldOnCreate: { name: "GA4 - generate_lead", key: "parameter" } });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/VERSION_CONTENT_MISMATCH: .*tag "GA4 - generate_lead" parameter/);
  expect(calls.some((call) => call.url.endsWith(":publish"))).toBe(false);
});

test("a version missing a created resource is not published", async () => {
  const { client, calls } = fakeGoogle({ dropOnCreate: "Dom Ready - Thank You - Contact Form" });
  await expect(runApply(client, deliverable(), new Date(), null)).rejects.toThrow(/VERSION_CONTENT_MISMATCH: .*missing trigger "Dom Ready - Thank You - Contact Form"/);
  expect(calls.some((call) => call.url.endsWith(":publish"))).toBe(false);
});

test("a declined branch is refused", async () => {
  const dir = deliverable();
  fs.writeFileSync(path.join(dir, "analytics-apply-branch.json"), JSON.stringify({
    decision: "declined",
    existing_targets: { gtm_container_public_id: "GTM-TEST123", ga4_property_id: "333", ga4_measurement_id: "G-TEST123456" },
  }));
  await expect(runApply(fakeGoogle().client, dir, new Date(), null)).rejects.toThrow(/BRANCH_NOT_APPLY/);
});

test("import spellings convert to API spellings and trigger refs map strictly", () => {
  expect(builtInApiType("CLICK_ELEMENT")).toBe("clickElement");
  expect(builtInApiType("PAGE_URL")).toBe("pageUrl");
  const tag = toApiResource("tag", {
    name: "t", type: "gaawe", tagId: "3", tagFiringOption: "ONCE_PER_EVENT", firingTriggerId: ["1"], blockingTriggerId: ["2"],
    parameter: [{ type: "TEMPLATE", key: "measurementIdOverride", value: "G-TEST123456" }],
    consentSettings: { consentStatus: "NEEDED", consentType: { type: "LIST", key: "consentType", list: [{ type: "TEMPLATE", value: "analytics_storage" }] } },
  }, new Map([["1", "101"], ["2", "102"]]));
  expect(tag).toEqual({
    name: "t", type: "gaawe", tagFiringOption: "oncePerEvent", firingTriggerId: ["101"], blockingTriggerId: ["102"], notes: SIGNATURE,
    parameter: [{ type: "template", key: "measurementIdOverride", value: "G-TEST123456" }],
    consentSettings: { consentStatus: "needed", consentType: { type: "list", key: "consentType", list: [{ type: "template", value: "analytics_storage" }] } },
  });
  expect(toApiResource("trigger", { name: "c", type: "LINK_CLICK", triggerId: "4" }, new Map())).toEqual({ name: "c", type: "linkClick", notes: SIGNATURE });
  expect(() => toApiResource("tag", { name: "t", type: "html", firingTriggerId: ["9"] }, new Map([["1", "101"]]))).toThrow(/TRIGGER_ID_UNMAPPED/);
  expect(missingScopes(["https://www.googleapis.com/auth/tagmanager.edit.containers"])).toHaveLength(3);
});

// --- each run proves itself: a halt leaves no previous outputs.json ---------

const applyGate = (dir: string): { status: number | null; output: string } => {
  const result = Bun.spawnSync(["node", path.resolve(__dirname, "..", "scripts", "verify-analytics-apply.js"), "--deliverable-dir", dir]);
  return { status: result.exitCode, output: `${result.stdout.toString()}${result.stderr.toString()}` };
};

const successfulDir = async (): Promise<string> => {
  const dir = deliverable();
  await runApply(fakeGoogle().client, dir, new Date(), null);
  const gate = applyGate(dir);
  expect(gate.status, `apply gate on a successful run: ${gate.output}`).toBe(0);
  return dir;
};

test("a rerun halted on an unreadable branch file leaves no outputs.json", async () => {
  const dir = await successfulDir();
  fs.writeFileSync(path.join(dir, "analytics-apply-branch.json"), "{not json");
  await expect(runApply(fakeGoogle().client, dir, new Date(), null)).rejects.toThrow();
  expect(fs.existsSync(path.join(dir, "outputs.json"))).toBe(false);
  expect(applyGate(dir).status).toBe(1);
});

test("a rerun halted on a declined branch leaves no outputs.json", async () => {
  const dir = await successfulDir();
  fs.writeFileSync(path.join(dir, "analytics-apply-branch.json"), JSON.stringify({
    decision: "declined",
    existing_targets: { gtm_container_public_id: "GTM-TEST123", ga4_property_id: "333", ga4_measurement_id: "G-TEST123456" },
  }));
  await expect(runApply(fakeGoogle().client, dir, new Date(), null)).rejects.toThrow(/BRANCH_NOT_APPLY/);
  expect(fs.existsSync(path.join(dir, "outputs.json"))).toBe(false);
  // The test rewrote the deliverable's decision to declined before the
  // rerun (a recorded preflight decline); the halt cleared outputs.json
  // and threw. The gate then evaluates the dir under its declined
  // contract (config + verifying import) and correctly exits 0 on the
  // current state — never on the stale apply outputs, which are gone.
  expect(applyGate(dir).status).toBe(0);
});

test("a rerun halted on a measurement ID the property has no stream for leaves no outputs.json", async () => {
  const dir = await successfulDir();
  fs.writeFileSync(path.join(dir, "analytics-apply-branch.json"), JSON.stringify({
    decision: "apply-elected",
    existing_targets: { gtm_container_public_id: "GTM-TEST123", ga4_property_id: "333", ga4_measurement_id: "G-NOSTREAM" },
  }));
  await expect(runApply(fakeGoogle().client, dir, new Date(), null)).rejects.toThrow(/STREAM_NOT_FOUND/);
  expect(fs.existsSync(path.join(dir, "outputs.json"))).toBe(false);
  expect(applyGate(dir).status).toBe(1);
});

test("a rerun halted before readback leaves no outputs.json", async () => {
  const dir = await successfulDir();
  await expect(runApply(fakeGoogle({ compilerError: true }).client, dir, new Date(), null)).rejects.toThrow(/VERSION_COMPILE_FAILED/);
  expect(fs.existsSync(path.join(dir, "outputs.json"))).toBe(false);
  expect(applyGate(dir).status).toBe(1);
});

test("the CLI removes the previous outputs.json before the credential step", async () => {
  const dir = await successfulDir();
  fs.writeFileSync(path.join(dir, "google-analytics.yaml"), 'gtm:\n  container_public_id: "GTM-TEST123"\n');
  const result = Bun.spawnSync([process.execPath, path.resolve(__dirname, "..", "scripts", "apply-gtm-api.ts"), "--deliverable-dir", dir, "--integrations-path", path.join(dir, "google-analytics.yaml")], {
    env: { ...process.env, GOOGLE_OAUTH_CLIENT_ID: "", GOOGLE_OAUTH_CLIENT_SECRET: "", GOOGLE_OAUTH_REFRESH_TOKEN: "" },
  });
  expect(result.exitCode).not.toBe(0);
  expect(fs.existsSync(path.join(dir, "outputs.json"))).toBe(false);
  expect(applyGate(dir).status).toBe(1);
});

test("the run summary for a readback-only run names the run kind and never a published version", async () => {
  const fake = fakeGoogle();
  await runApply(fake.client, deliverable(), new Date(), null);
  const outputs = await runApply(fake.client, deliverable(), new Date(), null);
  expect(outputs.run).toBe("readback-only");
  const summary = runSummary(outputs);
  expect(summary).toContain("readback-only");
  expect(summary).not.toMatch(/publish/i);
});

test("the run summary for a built run names the version it published", async () => {
  const outputs = await runApply(fakeGoogle().client, deliverable(), new Date(), null);
  expect(outputs.run).toBe("built");
  const summary = runSummary(outputs);
  expect(summary).toContain(`version ${outputs.version.published_version}`);
  expect(summary).toMatch(/publish/i);
});

test("the api log writes the run summary instead of a published version line", async () => {
  const fake = fakeGoogle();
  const dir = deliverable();
  await runApply(fake.client, dir, new Date(), null);
  const outputs = await runApply(fake.client, dir, new Date(), null);
  expect(outputs.run).toBe("readback-only");
  appendApiLog(dir, outputs);
  const log = fs.readFileSync(path.join(dir, "api-log.md"), "utf8");
  expect(log).toContain("readback-only");
  expect(log).not.toMatch(/publish/i);
});

test("the api log header is rewritten to apply mode with the API enabled", async () => {
  const dir = deliverable();
  fs.writeFileSync(path.join(dir, "api-log.md"), "# API Call Log\n\nGenerated: 2026-11-30\nProject: p\nMode: plan\nAPI Mode: disabled\n\n---\n");
  appendApiLog(dir, await runApply(fakeGoogle().client, dir, new Date(), null));
  const log = fs.readFileSync(path.join(dir, "api-log.md"), "utf8");
  expect(log).toContain("\nMode: apply\nAPI Mode: enabled\n");
  expect(log).not.toMatch(/Mode: plan|API Mode: disabled/);
  expect(log).toContain("## Apply elected");

  const fresh = deliverable();
  appendApiLog(fresh, await runApply(fakeGoogle().client, fresh, new Date(), null));
  expect(fs.readFileSync(path.join(fresh, "api-log.md"), "utf8")).toStartWith("# API Log\n\nMode: apply\nAPI Mode: enabled\n");
});

test("ga4_import records the GA4 Google Ads link for the customer ID", async () => {
  const { client, calls } = fakeGoogle({ adsLinks: ["9876543210", "1234567890"] });
  const dir = deliverable();
  const outputs = await runApply(client, dir, new Date(), { method: "ga4_import", customer_id: "123-456-7890", source: "operator" });
  expect(outputs.google_ads).toEqual({ method: "ga4_import", customer_id: "1234567890", link: `${PROPERTY}/googleAdsLinks/2` });
  expect(JSON.parse(fs.readFileSync(path.join(dir, "outputs.json"), "utf8")).google_ads.customer_id).toBe("1234567890");
  expect(calls.filter((call) => call.url.includes("googleAdsLinks")).every((call) => call.method === "GET")).toBe(true);
});

test("ga4_import without a Google Ads link for the customer ID halts before any change", async () => {
  const { client, calls } = fakeGoogle({ adsLinks: ["9876543210"] });
  const dir = deliverable();
  await expect(runApply(client, dir, new Date(), { method: "ga4_import", customer_id: "1234567890", source: "operator" })).rejects.toThrow(/ADS_LINK_MISSING: properties\/333 has no Google Ads link for customer 1234567890/);
  expect(calls.filter((call) => call.method !== "GET")).toEqual([]);
  expect(fs.existsSync(path.join(dir, "outputs.json"))).toBe(false);
});

test("method none records its source and reads no Google Ads links; no record records null", async () => {
  const none = fakeGoogle();
  const outputs = await runApply(none.client, deliverable(), new Date(), { method: "none", source: "operator: no Google Ads" });
  expect(outputs.google_ads).toEqual({ method: "none", source: "operator: no Google Ads" });
  expect(none.calls.some((call) => call.url.includes("googleAdsLinks"))).toBe(false);
  expect((await runApply(fakeGoogle().client, deliverable(), new Date(), null)).google_ads).toBeNull();
});

test("the google_ads record parses from the integrations file", () => {
  const dir = fs.mkdtempSync(path.join(tempParent, "integrations-"));
  const file = path.join(dir, "google-analytics.yaml");
  fs.writeFileSync(file, 'gtm:\n  container_public_id: "GTM-TEST123"\ngoogle_ads:\n  method: ga4_import\n  customer_id: "123-456-7890"\n  source: "operator"\n');
  expect(readGoogleAds(file)).toEqual({ method: "ga4_import", customer_id: "123-456-7890", source: "operator" });
  fs.writeFileSync(file, 'gtm:\n  container_public_id: "GTM-TEST123"\n');
  expect(readGoogleAds(file)).toBeNull();
  fs.writeFileSync(file, "google_ads:\n  method: none\n");
  expect(() => readGoogleAds(file)).toThrow(/source/);
  fs.writeFileSync(file, "google_ads:\n  method: ga4_import\n  customer_id: \"12345\"\n  source: operator\n");
  expect(() => readGoogleAds(file)).toThrow(/customer_id/);
});

test("the readback-only summary does not claim zero writes after restoring a GA4 key event", async () => {
  const fake = fakeGoogle();
  const dir = deliverable();
  await runApply(fake.client, dir, new Date(), null);
  fake.clearKeyEvents();
  fake.calls.length = 0;

  const outputs = await runApply(fake.client, dir, new Date(), null);
  expect(outputs.run).toBe("readback-only");
  expect(posts(fake.calls, "/keyEvents").map((call) => call.body?.eventName)).toEqual(["generate_lead"]);

  appendApiLog(dir, outputs);
  expect(fs.readFileSync(path.join(dir, "api-log.md"), "utf8")).not.toContain("no writes");
});

// --- native_tags: the import file the planning step must emit ------------------

const NATIVE_RECORD = {
  method: "native_tags",
  conversion_id: "AW-000000000",
  labels: { generate_lead: "abc123", phone_call: "def456" },
  source: "operator ivan 2026-11-30",
} as const;

// The desired state serialized for a project with form_submission and
// phone_click goals and a native_tags record: a LINK_CLICK phone trigger, its
// gaawe phone_call tag, and the three Ads tags exactly as the kit templates
// emit them (probe shapes: AW- stripped from conversionId, parameter: [] on
// the linker). All references must resolve inside the import file.
const nativeImportInjections = (labels: { generate_lead: string; phone_call: string } = NATIVE_RECORD.labels) => {
  const phoneTrigger = {
    name: "Link Click - Phone",
    type: "LINK_CLICK",
    filter: [
      {
        type: "CSS_SELECTOR",
        parameter: [
          { type: "TEMPLATE", key: "arg0", value: "{{Click Element}}" },
          { type: "TEMPLATE", key: "arg1", value: "a[href^=\"tel:\"]" },
        ],
      },
    ],
    waitForTags: { type: "BOOLEAN", value: "false" },
    checkValidation: { type: "BOOLEAN", value: "false" },
    triggerId: "13",
  };
  const phoneTag = {
    name: "GA4 - phone_call",
    type: "gaawe",
    parameter: [
      { type: "TEMPLATE", key: "measurementIdOverride", value: "G-TEST123456" },
      { type: "TEMPLATE", key: "eventName", value: "phone_call" },
    ],
    firingTriggerId: ["13"],
    tagFiringOption: "ONCE_PER_EVENT",
    tagId: "20",
  };
  const adsConfig = {
    name: "Google Ads - Config",
    type: "dest_aw",
    parameter: [{ type: "TEMPLATE", key: "destinationId", value: "AW-000000000" }],
    firingTriggerId: ["2"],
    tagId: "21",
  };
  const adsLead = {
    name: "Google Ads - generate_lead",
    type: "awct",
    parameter: [
      { type: "TEMPLATE", key: "conversionId", value: "000000000" },
      { type: "TEMPLATE", key: "conversionLabel", value: labels.generate_lead },
    ],
    firingTriggerId: ["1"],
    tagFiringOption: "ONCE_PER_EVENT",
    tagId: "22",
  };
  const adsPhone = {
    name: "Google Ads - phone_call",
    type: "awct",
    parameter: [
      { type: "TEMPLATE", key: "conversionId", value: "000000000" },
      { type: "TEMPLATE", key: "conversionLabel", value: labels.phone_call },
    ],
    firingTriggerId: ["13"],
    tagFiringOption: "ONCE_PER_EVENT",
    tagId: "23",
  };
  const adsLinker = {
    name: "Google Ads - Conversion Linker",
    type: "gclidw",
    parameter: [],
    firingTriggerId: ["2"],
    tagId: "24",
  };
  return {
    triggers: [phoneTrigger],
    tags: [phoneTag, adsConfig, adsLead, adsPhone, adsLinker],
    builtInVariables: [{ type: "CLICK_ELEMENT", name: "Click Element" }],
  };
};

// Rebuilds the import file as the serializer would write it for the native
// shape: the fixture resources plus the injections. Every call, the relabel
// rerun included, rebuilds from the pristine fixture the way the serializer
// regenerates the file — stale resources never carry over.
const writeNativeImport = (dir: string, labels: { generate_lead: string; phone_call: string } = NATIVE_RECORD.labels): void => {
  fs.copyFileSync(path.join(fixture, "gtm-container-import.json"), path.join(dir, "gtm-container-import.json"));
  const importFile = JSON.parse(fs.readFileSync(path.join(dir, "gtm-container-import.json"), "utf8"));
  const injections = nativeImportInjections(labels);
  importFile.containerVersion.tag.push(...injections.tags);
  importFile.containerVersion.trigger.push(...injections.triggers);
  importFile.containerVersion.builtInVariable.push(...injections.builtInVariables);
  fs.writeFileSync(path.join(dir, "gtm-container-import.json"), JSON.stringify(importFile));
  const desired = JSON.parse(fs.readFileSync(path.join(dir, "gtm-desired-state.json"), "utf8")) as JsonObject;
  fs.writeFileSync(path.join(dir, "gtm-desired-state.json"), JSON.stringify({ ...desired, conversions: ["generate_lead", "phone_call"] }));
};

const nativeDeliverable = (labels: { generate_lead: string; phone_call: string } = NATIVE_RECORD.labels): string => {
  const dir = deliverable();
  writeNativeImport(dir, labels);
  return dir;
};

const NATIVE_BASE = {
  adsConfigTag: {
    name: "Google Ads AW-000000000", type: "dest_aw", tagId: "70", notes: "client made", parameter: [{ type: "template", key: "destinationId", value: "AW-000000000" }], firingTriggerId: [],
  },
  leadAwct: {
    name: "Client awct", type: "awct", tagId: "71", notes: "client made", parameter: [
      { type: "template", key: "conversionId", value: "000000000" },
      { type: "template", key: "conversionLabel", value: "abc123" },
    ], firingTriggerId: [],
  },
};

test("native_tags applies the Ads tags, records the native output and reads no Ads links", async () => {
  const fake = fakeGoogle();
  const dir = nativeDeliverable();
  const outputs = await runApply(fake.client, dir, new Date(), NATIVE_RECORD as never);

  expect(outputs.run).toBe("built");
  expect(outputs.readback).toEqual({ live_version: "1", content_differences: [], key_events_missing: [], matched: true });
  expect(outputs.google_ads).toEqual({ method: "native_tags", conversion_id: "AW-000000000", labels: { generate_lead: "abc123", phone_call: "def456" } });
  expect(fake.calls.some((call) => call.url.includes("googleAdsLinks"))).toBe(false);
  const names = outputs.tags_created.map((tag) => tag.name);
  for (const wanted of ["Google Ads - Config", "Google Ads - Conversion Linker", "Google Ads - generate_lead", "Google Ads - phone_call"]) {
    expect(names).toContain(wanted);
  }

  const tagPosts = posts(fake.calls, "/tags").map((call) => call.body);
  const config = tagPosts.find((body) => body?.type === "dest_aw");
  const linker = tagPosts.find((body) => body?.type === "gclidw");
  const lead = tagPosts.find((body) => body?.type === "awct" && (body.parameter as JsonObject[]).some((parameter) => parameter.key === "conversionLabel" && parameter.value === "abc123"));
  const phone = tagPosts.find((body) => body?.type === "awct" && (body.parameter as JsonObject[]).some((parameter) => parameter.key === "conversionLabel" && parameter.value === "def456"));
  expect(config?.parameter).toEqual([{ type: "template", key: "destinationId", value: "AW-000000000" }]);
  expect(linker?.parameter).toEqual([]);
  for (const awct of [lead, phone]) {
    const parameters = (awct?.parameter ?? []) as JsonObject[];
    expect(parameters).toHaveLength(2);
    expect(parameters.find((parameter) => parameter.key === "conversionId")?.value).toBe("000000000");
  }
  // Each awct fires on the trigger of the gaawe tag whose event equals its label key.
  const gaLead = tagPosts.find((body) => body?.type === "gaawe" && (body.parameter as JsonObject[]).some((parameter) => parameter.key === "eventName" && parameter.value === "generate_lead"));
  const gaPhone = tagPosts.find((body) => body?.type === "gaawe" && (body.parameter as JsonObject[]).some((parameter) => parameter.key === "eventName" && parameter.value === "phone_call"));
  expect(lead?.firingTriggerId).toEqual(gaLead?.firingTriggerId);
  expect(phone?.firingTriggerId).toEqual(gaPhone?.firingTriggerId);
  expect(lead?.firingTriggerId).not.toEqual(config?.firingTriggerId);

  // Config tags are posted before every non-config tag (the probe-proved order).
  const types = tagPosts.map((body) => String(body?.type));
  const configTypes = new Set(["dest_ga", "dest_aw"]);
  const lastConfig = types.map((type, index) => (configTypes.has(type) ? index : -1)).reduce((highest, index) => Math.max(highest, index), -1);
  const firstOther = types.findIndex((type) => !configTypes.has(type));
  expect(lastConfig).toBeGreaterThanOrEqual(0);
  expect(firstOther).toBeGreaterThan(lastConfig);

  // The rerun converges without duplicating or orphaning an Ads tag.
  fake.calls.length = 0;
  const second = await runApply(fake.client, dir, new Date(), NATIVE_RECORD as never);
  expect(second.run).toBe("readback-only");
  expect(second.readback.matched).toBe(true);
  expect(writes(fake.calls)).toEqual([]);
  expect(second.tags_created.filter((tag) => tag.name === "Google Ads - Config")).toHaveLength(1);
  expect(second.tags_created.filter((tag) => tag.name === "Google Ads - generate_lead")).toHaveLength(1);
});

test("a relabeled record rebuilds the awct and leaves no tag with the old label", async () => {
  const fake = fakeGoogle();
  const dir = nativeDeliverable();
  await runApply(fake.client, dir, new Date(), NATIVE_RECORD as never);

  const relabeled = { ...NATIVE_RECORD, labels: { generate_lead: "xyz789", phone_call: "def456" } } as const;
  writeNativeImport(dir, relabeled.labels);
  const outputs = await runApply(fake.client, dir, new Date(), relabeled as never);
  expect(outputs.run).toBe("built");
  expect(outputs.version.previous_version).toBe("1");
  expect(outputs.readback.matched).toBe(true);

  const liveTags = ((fake.liveVersion()?.tag ?? []) as JsonObject[]);
  const awctLabels = liveTags.filter((tag) => tag.type === "awct").flatMap((tag) => (tag.parameter as JsonObject[]).filter((parameter) => parameter.key === "conversionLabel").map((parameter) => String(parameter.value)));
  expect(awctLabels).toContain("xyz789");
  expect(awctLabels).not.toContain("abc123");
  expect(liveTags.filter((tag) => tag.type === "dest_aw")).toHaveLength(1);
  expect(liveTags.filter((tag) => tag.type === "gclidw")).toHaveLength(1);
  expect(outputs.tags_created.filter((tag) => tag.name === "Google Ads - Config")).toHaveLength(1);
});

// Q4: the import file's Ads tags must agree with the record before any write.
const nativeMutated = (mutate: (containerVersion: { tag: JsonObject[]; trigger: JsonObject[]; builtInVariable: JsonObject[] }) => void): string => {
  const dir = deliverable();
  const importFile = JSON.parse(fs.readFileSync(path.join(dir, "gtm-container-import.json"), "utf8"));
  const injections = nativeImportInjections();
  importFile.containerVersion.tag.push(...injections.tags);
  importFile.containerVersion.trigger.push(...injections.triggers);
  importFile.containerVersion.builtInVariable.push(...injections.builtInVariables);
  mutate(importFile.containerVersion);
  fs.writeFileSync(path.join(dir, "gtm-container-import.json"), JSON.stringify(importFile));
  const desired = JSON.parse(fs.readFileSync(path.join(dir, "gtm-desired-state.json"), "utf8")) as JsonObject;
  fs.writeFileSync(path.join(dir, "gtm-desired-state.json"), JSON.stringify({ ...desired, conversions: ["generate_lead", "phone_call"] }));
  return dir;
};

const mismatchCases: Array<[string, (containerVersion: { tag: JsonObject[]; trigger: JsonObject[]; builtInVariable: JsonObject[] }) => void]> = [
  ["the dest_aw config tag is missing", (cv) => { cv.tag = cv.tag.filter((tag) => tag.type !== "dest_aw"); }],
  ["the conversion linker is missing", (cv) => { cv.tag = cv.tag.filter((tag) => tag.type !== "gclidw"); }],
  ["the dest_aw carries the digits without the AW- prefix", (cv) => { cv.tag.find((tag) => tag.type === "dest_aw").parameter[0].value = "000000000"; }],
  ["an awct for the generate_lead label is missing", (cv) => { cv.tag = cv.tag.filter((tag) => !(tag.type === "awct" && tag.parameter.some((parameter) => parameter.key === "conversionLabel" && parameter.value === "abc123"))); }],
  ["an awct conversionId still carries the AW- prefix", (cv) => { cv.tag.filter((tag) => tag.type === "awct").forEach((tag) => { tag.parameter.find((parameter) => parameter.key === "conversionId").value = "AW-000000000"; }); }],
  ["an awct carries a parameter key beyond conversionId and conversionLabel", (cv) => { cv.tag.filter((tag) => tag.type === "awct")[0].parameter.push({ type: "TEMPLATE", key: "value", value: "1" }); }],
  ["an awct fires on a trigger that is not its event's gaawe trigger", (cv) => { cv.tag.filter((tag) => tag.type === "awct")[0].firingTriggerId = ["2"]; }],
];

for (const [title, mutate] of mismatchCases) {
  test(`native_tags halts before any write when ${title}`, async () => {
    const fake = fakeGoogle();
    await expect(runApply(fake.client, nativeMutated(mutate), new Date(), NATIVE_RECORD as never)).rejects.toThrow(/ADS_IMPORT_MISMATCH/);
    expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
  });
}

test("native_tags halts before any write on duplicate Ads tags in the import file", async () => {
  const fake = fakeGoogle();
  const dir = nativeMutated((cv) => {
    cv.tag.push({ ...cv.tag.find((tag) => tag.type === "dest_aw"), tagId: "30" });
    cv.tag.push({ ...cv.tag.find((tag) => tag.type === "gclidw"), tagId: "31" });
  });
  await expect(runApply(fake.client, dir, new Date(), NATIVE_RECORD as never)).rejects.toThrow(/ADS_IMPORT_MISMATCH/);
  expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
});

const nonNativeRecords: readonly GoogleAds[] = [
  { method: "ga4_import", customer_id: "123-456-7890", source: "operator" },
  { method: "none", source: "operator" },
];
const nativeAdsTypes: readonly string[] = ["dest_aw", "awct", "gclidw"];

for (const record of nonNativeRecords) {
  for (const tagType of nativeAdsTypes) {
    test(`${record.method} halts before any write when the import still contains ${tagType}`, async () => {
      const fake = fakeGoogle({ adsLinks: ["1234567890"] });
      const dir = nativeMutated((containerVersion) => {
        const staleTag = containerVersion.tag.find((tag) => tag.type === tagType);
        expect(staleTag).toBeDefined();
        containerVersion.tag = containerVersion.tag.filter(
          (tag) => tag === staleTag || !nativeAdsTypes.includes(String(tag.type)),
        );
      });

      await expect(runApply(fake.client, dir, new Date(), record)).rejects.toMatchObject({ code: "ADS_IMPORT_MISMATCH" });
      expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
    });
  }
}

// Q5 and the duplicate rule: foreign active Ads resources for the record's ID halt.
test("native_tags halts before any write on a foreign active dest_aw for the record's AW ID", async () => {
  const fake = fakeGoogle({ base: { tag: [NATIVE_BASE.adsConfigTag] } });
  await expect(runApply(fake.client, nativeDeliverable(), new Date(), NATIVE_RECORD as never)).rejects.toThrow(/DUPLICATE_GOOGLE_TAG: .*AW-000000000/);
  expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
});

test("native_tags halts before any write on a foreign googtag carrying the record's AW ID", async () => {
  const foreign = { ...NATIVE_BASE.adsConfigTag, type: "googtag", parameter: [{ type: "template", key: "tagId", value: "AW-000000000" }] };
  const fake = fakeGoogle({ base: { tag: [foreign] } });
  await expect(runApply(fake.client, nativeDeliverable(), new Date(), NATIVE_RECORD as never)).rejects.toThrow(/DUPLICATE_GOOGLE_TAG: .*AW-000000000/);
  expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
});

test("native_tags halts before any write on a foreign active awct for the record's ID and label", async () => {
  const fake = fakeGoogle({ base: { tag: [NATIVE_BASE.leadAwct] } });
  await expect(runApply(fake.client, nativeDeliverable(), new Date(), NATIVE_RECORD as never)).rejects.toThrow(/DUPLICATE_GOOGLE_TAG/);
  expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
});

test("native_tags halts on a foreign awct whose constant variable resolves to the record's conversion ID", async () => {
  const constant = { name: "Ads ID", type: "c", variableId: "72", notes: "client made", parameter: [{ type: "template", key: "value", value: "000000000" }] };
  const viaConstant = { ...NATIVE_BASE.leadAwct, parameter: [{ type: "template", key: "conversionId", value: "{{Ads ID}}" }, { type: "template", key: "conversionLabel", value: "def456" }] };
  const fake = fakeGoogle({ base: { variable: [constant], tag: [viaConstant] } });
  await expect(runApply(fake.client, nativeDeliverable(), new Date(), NATIVE_RECORD as never)).rejects.toThrow(/DUPLICATE_GOOGLE_TAG/);
  expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
});

test("native_tags ignores foreign Ads resources that cannot double-count", async () => {
  const nonConstant = { name: "Ads lookup", type: "smm", variableId: "73", notes: "client made" };
  const foreignTags: JsonObject[] = [
    { ...NATIVE_BASE.adsConfigTag, paused: true },
    { ...NATIVE_BASE.adsConfigTag, name: "Other AW config", tagId: "74", parameter: [{ type: "template", key: "destinationId", value: "AW-111111111" }] },
    { ...NATIVE_BASE.leadAwct, name: "Other label awct", tagId: "75", parameter: [{ type: "template", key: "conversionId", value: "000000000" }, { type: "template", key: "conversionLabel", value: "other999" }] },
    { ...NATIVE_BASE.leadAwct, name: "Other conversion awct", tagId: "76", parameter: [{ type: "template", key: "conversionId", value: "111111111" }, { type: "template", key: "conversionLabel", value: "abc123" }] },
    { ...NATIVE_BASE.leadAwct, name: "Paused label awct", tagId: "77", paused: true },
    { ...NATIVE_BASE.leadAwct, name: "Nonconstant awct", tagId: "78", parameter: [{ type: "template", key: "conversionId", value: "{{Ads lookup}}" }, { type: "template", key: "conversionLabel", value: "abc123" }] },
    { name: "Client linker", type: "gclidw", tagId: "79", notes: "client made", parameter: [], firingTriggerId: [] },
  ];
  const fake = fakeGoogle({ base: { variable: [nonConstant], tag: foreignTags } });
  const outputs = await runApply(fake.client, nativeDeliverable(), new Date(), NATIVE_RECORD as never);
  expect(outputs.readback.matched).toBe(true);
});

// contentDiff's AW count: exactly one active config tag may carry the AW ID.
const countFixture = (tags: JsonObject[]): string[] =>
  contentDiff({ shapes: [], builtIns: [], measurementId: "G-TEST123456", awConfigId: "AW-000000000" } as never, { tag: tags });

test("contentDiff demands exactly one active config tag for the AW ID", () => {
  const own = NATIVE_BASE.adsConfigTag;
  expect(countFixture([{ name: "GA4 - Config", type: "dest_ga", parameter: [{ type: "template", key: "destinationId", value: "G-TEST123456" }] }, own])).toEqual([]);
  expect(countFixture([{ name: "GA4 - Config", type: "dest_ga", parameter: [{ type: "template", key: "destinationId", value: "G-TEST123456" }] }])).toEqual(["0 active config tags for AW-000000000 (want 1)"]);
  expect(countFixture([
    { name: "GA4 - Config", type: "dest_ga", parameter: [{ type: "template", key: "destinationId", value: "G-TEST123456" }] },
    own,
    { ...own, name: "Google Ads AW-000000000 auto", tagId: "80" },
  ])).toEqual(["2 active config tags for AW-000000000 (want 1)"]);
  expect(countFixture([
    { name: "GA4 - Config", type: "dest_ga", parameter: [{ type: "template", key: "destinationId", value: "G-TEST123456" }] },
    own,
    { ...own, name: "Paused AW config", tagId: "81", paused: true },
    { ...own, name: "Other AW config", tagId: "82", parameter: [{ type: "template", key: "destinationId", value: "AW-111111111" }] },
  ])).toEqual([]);
  // The measurement-ID count is unchanged: two active config tags for G-TEST123456 still count.
  const lines = countFixture([
    { name: "GA4 - Config", type: "dest_ga", parameter: [{ type: "template", key: "destinationId", value: "G-TEST123456" }] },
    { name: "Google Tag", type: "googtag", parameter: [{ type: "template", key: "tagId", value: "G-TEST123456" }] },
    own,
  ]);
  expect(lines).toEqual(["2 active config tags for G-TEST123456 (want 1)"]);
});

test("the google_ads record parses the native_tags variant and refuses malformed ones", () => {
  const dir = fs.mkdtempSync(path.join(tempParent, "integrations-native-"));
  const file = path.join(dir, "google-analytics.yaml");
  fs.writeFileSync(file, 'google_ads:\n  method: native_tags\n  conversion_id: "AW-000000000"\n  labels:\n    generate_lead: abc123\n    phone_call: def456\n  source: "operator ivan 2026-11-30"\n');
  expect(readGoogleAds(file)).toEqual({ method: "native_tags", conversion_id: "AW-000000000", labels: { generate_lead: "abc123", phone_call: "def456" }, source: "operator ivan 2026-11-30" });
  fs.writeFileSync(file, 'google_ads:\n  method: native_tags\n  conversion_id: "000000000"\n  labels:\n    generate_lead: abc123\n    phone_call: def456\n  source: operator\n');
  expect(() => readGoogleAds(file)).toThrow(/conversion_id/);
  fs.writeFileSync(file, 'google_ads:\n  method: native_tags\n  conversion_id: "AW-000000000"\n  labels:\n    generate_lead: abc123\n  source: operator\n');
  expect(() => readGoogleAds(file)).toThrow(/phone_call|generate_lead/);
  fs.writeFileSync(file, 'google_ads:\n  method: native_tags\n  conversion_id: "AW-000000000"\n  labels:\n    generate_lead: " "\n    phone_call: def456\n  source: operator\n');
  expect(() => readGoogleAds(file)).toThrow();
  fs.writeFileSync(file, 'google_ads:\n  method: native_tags\n  conversion_id: "AW-000000000"\n  labels:\n    generate_lead: abc123\n    phone_call: def456\n');
  expect(() => readGoogleAds(file)).toThrow(/source/);
});

// Switching away from native_tags retires the skill-signed Ads tags: the
// rebuilt import holds none, the rerun rebuilds instead of matching the stale
// live version, and unsigned foreign resources are never touched.
test("switching the record to none rebuilds and retires the signed Ads tags", async () => {
  const fake = fakeGoogle();
  const dir = nativeDeliverable();
  await runApply(fake.client, dir, new Date(), NATIVE_RECORD as never);

  fs.copyFileSync(path.join(fixture, "gtm-container-import.json"), path.join(dir, "gtm-container-import.json"));
  const outputs = await runApply(fake.client, dir, new Date(), { method: "none", source: "operator: switched off" } as never);
  expect(outputs.run).toBe("built");
  expect(outputs.readback.matched).toBe(true);
  const liveTags = (fake.liveVersion()?.tag ?? []) as JsonObject[];
  for (const type of ["dest_aw", "awct", "gclidw"]) {
    expect(liveTags.some((tag) => tag.type === type), `live version must hold no ${type} after switching to none`).toBe(false);
  }
});

test("switching the record to ga4_import rebuilds and retires the signed Ads tags", async () => {
  const fake = fakeGoogle({ adsLinks: ["1234567890"] });
  const dir = nativeDeliverable();
  await runApply(fake.client, dir, new Date(), NATIVE_RECORD as never);

  fs.copyFileSync(path.join(fixture, "gtm-container-import.json"), path.join(dir, "gtm-container-import.json"));
  const outputs = await runApply(fake.client, dir, new Date(), { method: "ga4_import", customer_id: "123-456-7890", source: "operator" } as never);
  expect(outputs.run).toBe("built");
  expect(outputs.readback.matched).toBe(true);
  const liveTags = (fake.liveVersion()?.tag ?? []) as JsonObject[];
  for (const type of ["dest_aw", "awct", "gclidw"]) {
    expect(liveTags.some((tag) => tag.type === type), `live version must hold no ${type} after switching to ga4_import`).toBe(false);
  }
});

test("switching away from native_tags never deletes an unsigned foreign Ads tag", async () => {
  // A client edit adds an unsigned foreign awct after the native publish;
  // switching off retires only the signed resources.
  const clean = fakeGoogle();
  const dir2 = nativeDeliverable();
  await runApply(clean.client, dir2, new Date(), NATIVE_RECORD as never);
  clean.liveVersion()?.tag.push({ ...NATIVE_BASE.leadAwct, tagId: "90" });
  fs.copyFileSync(path.join(fixture, "gtm-container-import.json"), path.join(dir2, "gtm-container-import.json"));
  const outputs = await runApply(clean.client, dir2, new Date(), { method: "none", source: "operator: switched off" } as never);
  expect(outputs.run).toBe("built");
  const liveTags = (clean.liveVersion()?.tag ?? []) as JsonObject[];
  expect(liveTags.some((tag) => tag.tagId === "90" || tag.name === "Client awct"), "the unsigned foreign awct must survive the retirement rebuild").toBe(true);
  expect(liveTags.some((tag) => tag.type === "awct" && String(tag.notes) === SIGNATURE), "no signed awct may survive the retirement rebuild").toBe(false);
});

test("native_tags halts before any write on a foreign awct whose constant variable resolves to the record's label", async () => {
  const constant = { name: "Ads Label", type: "c", variableId: "73", notes: "client made", parameter: [{ type: "template", key: "value", value: "abc123" }] };
  const viaConstant = { ...NATIVE_BASE.leadAwct, parameter: [{ type: "template", key: "conversionId", value: "000000000" }, { type: "template", key: "conversionLabel", value: "{{Ads Label}}" }] };
  const fake = fakeGoogle({ base: { variable: [constant], tag: [viaConstant] } });
  await expect(runApply(fake.client, nativeDeliverable(), new Date(), NATIVE_RECORD as never)).rejects.toThrow(/DUPLICATE_GOOGLE_TAG/);
  expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
});

test("the native record rejects a whitespace-only source and an extra label key", () => {
  const dir = fs.mkdtempSync(path.join(tempParent, "integrations-native-extra-"));
  const file = path.join(dir, "google-analytics.yaml");
  fs.writeFileSync(file, 'google_ads:\n  method: native_tags\n  conversion_id: "AW-000000000"\n  labels:\n    generate_lead: abc123\n    phone_call: def456\n  source: "   "\n');
  expect(() => readGoogleAds(file)).toThrow(/source/);
  fs.writeFileSync(file, 'google_ads:\n  method: native_tags\n  conversion_id: "AW-000000000"\n  labels:\n    generate_lead: abc123\n    phone_call: def456\n    email_click: eee999\n  source: operator\n');
  expect(() => readGoogleAds(file)).toThrow();
});

test("a ga4_import or none record still accepts a quoted whitespace-only source, as before the native repair", () => {
  // Legacy admission: the native-only whitespace rejection must not widen to
  // the pre-existing methods (review-B F9).
  const dir = fs.mkdtempSync(path.join(tempParent, "integrations-legacy-source-"));
  const file = path.join(dir, "google-analytics.yaml");
  fs.writeFileSync(file, 'google_ads:\n  method: ga4_import\n  customer_id: "123-456-7890"\n  source: "   "\n');
  expect((readGoogleAds(file) as { source: string }).source).toBe("   ");
  fs.writeFileSync(file, 'google_ads:\n  method: none\n  source: "  "\n');
  expect((readGoogleAds(file) as { source: string }).source).toBe("  ");
});

test("the CLI applies the same blueprint scope as the import builder", async () => {
  // Website execution: the native record is out of scope, so the stale Ads
  // tags in the import file raise no ADS_IMPORT_MISMATCH — the run dies at
  // credentials instead. Landing execution keeps the record and halts.
  const dir = fs.mkdtempSync(path.join(tempParent, "deliverable-cli-scope-"));
  fs.copyFileSync(path.join(fixture, "gtm-container-import.json"), path.join(dir, "gtm-container-import.json"));
  fs.writeFileSync(path.join(dir, "gtm-desired-state.json"), fs.readFileSync(path.join(fixture, "gtm-desired-state.json"), "utf8"));
  const integrations = path.join(dir, "google-analytics.yaml");
  fs.writeFileSync(integrations, 'google_ads:\n  method: native_tags\n  conversion_id: "AW-000000000"\n  labels:\n    generate_lead: abc123\n    phone_call: def456\n  source: operator\n');
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GOOGLE_OAUTH")));
  const run = (blueprint: string | null) => Bun.spawnSync({
    cmd: ["bun", ".claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts", "--deliverable-dir", dir, "--integrations-path", integrations, ...(blueprint === null ? [] : ["--blueprint", blueprint])],
    cwd: process.cwd(),
    env,
    stdout: "pipe",
    stderr: "pipe"
  });
  const website = run("website/blueprints/local-business-website.md");
  const websiteErr = website.stderr.toString() + website.stdout.toString();
  expect(websiteErr, "website execution must not halt ADS_IMPORT_MISMATCH: the native record is out of scope").not.toMatch(/ADS_IMPORT_MISMATCH/);
  const landing = run("landing-pages/blueprints/advertising-landing-page.md");
  const landingErr = landing.stderr.toString() + landing.stdout.toString();
  expect(landingErr, "landing execution keeps the record and rejects the stale Ads import").toMatch(/ADS_IMPORT_MISMATCH/);
  const none = run(null);
  expect((none.stderr.toString() + none.stdout.toString()), "no blueprint means no scope match: native is ignored as absent").not.toMatch(/ADS_IMPORT_MISMATCH/);
});

test("scopeGoogleAdsByBlueprint ignores native outside the advertising landing blueprint and keeps every other record", () => {
  const native = { method: "native_tags", conversion_id: "AW-000000000", labels: { generate_lead: "abc123", phone_call: "def456" }, source: "operator" } as never;
  expect(scopeGoogleAdsByBlueprint(native, "website/blueprints/local-business-website.md")).toBeNull();
  expect(scopeGoogleAdsByBlueprint(native, null)).toBeNull();
  expect(scopeGoogleAdsByBlueprint(native, "landing-pages/blueprints/advertising-landing-page.md")).toBe(native);
  expect(scopeGoogleAdsByBlueprint(native, "advertising-landing-page")).toBe(native);
  const legacy = { method: "none", source: "operator" } as never;
  expect(scopeGoogleAdsByBlueprint(legacy, "website/blueprints/local-business-website.md")).toBe(legacy);
  expect(scopeGoogleAdsByBlueprint(null, "website/blueprints/local-business-website.md")).toBeNull();
});

test("runApply with a null effective record halts on Ads tags in the import before any write", async () => {
  // Website execution scopes the shared native record out (review-B F10): the
  // effective record is null, and the Ads tags in the import file must halt
  // exactly as they do for ga4_import/none — never publish.
  const fake = fakeGoogle();
  await expect(runApply(fake.client, nativeDeliverable(), new Date(), null as never)).rejects.toThrow(/ADS_IMPORT_MISMATCH/);
  expect(fake.calls.every((call) => call.method === "GET")).toBe(true);
});

test("the CLI halts a stale native import when the record is scoped out, before reaching Google", () => {
  const dir = nativeDeliverable();
  const integrations = path.join(dir, "google-analytics.yaml");
  fs.writeFileSync(integrations, 'google_ads:\n  method: native_tags\n  conversion_id: "AW-000000000"\n  labels:\n    generate_lead: abc123\n    phone_call: def456\n  source: operator\n');
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GOOGLE_OAUTH")));
  const run = (blueprint: string | null) => Bun.spawnSync({
    cmd: ["bun", ".claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts", "--deliverable-dir", dir, "--integrations-path", integrations, ...(blueprint === null ? [] : ["--blueprint", blueprint])],
    cwd: process.cwd(),
    env,
    stdout: "pipe",
    stderr: "pipe"
  });
  for (const [name, blueprint] of [["website", "website/blueprints/local-business-website.md"], ["no blueprint", null]] as const) {
    const outcome = run(blueprint);
    const text = outcome.stderr.toString() + outcome.stdout.toString();
    expect(text, `${name} execution must reject the Ads tags in the import when native is out of scope`).toMatch(/ADS_IMPORT_MISMATCH/);
    expect(outcome.exitCode).toBe(1);
  }
});

// --- shared google-api client -------------------------------------------------

const withEnv = async (run: () => Promise<void>): Promise<void> => {
  const saved = { id: process.env.GOOGLE_OAUTH_CLIENT_ID, secret: process.env.GOOGLE_OAUTH_CLIENT_SECRET, refresh: process.env.GOOGLE_OAUTH_REFRESH_TOKEN };
  process.env.GOOGLE_OAUTH_CLIENT_ID = "client-id-x";
  process.env.GOOGLE_OAUTH_CLIENT_SECRET = "client-secret-x";
  process.env.GOOGLE_OAUTH_REFRESH_TOKEN = "refresh-token-x";
  try {
    await run();
  } finally {
    for (const [name, value] of [["GOOGLE_OAUTH_CLIENT_ID", saved.id], ["GOOGLE_OAUTH_CLIENT_SECRET", saved.secret], ["GOOGLE_OAUTH_REFRESH_TOKEN", saved.refresh]] as const) {
      if (value === undefined) delete process.env[name]; else process.env[name] = value;
    }
  }
};

const fakeDeps = (responses: Array<[number, string]>): { deps: GoogleClientDeps; sleeps: number[]; warnings: Array<Record<string, JsonScalar>>; urls: string[] } => {
  const sleeps: number[] = [];
  const warnings: Array<Record<string, JsonScalar>> = [];
  const urls: string[] = [];
  const queue = [[200, JSON.stringify({ access_token: "access-x", scope: "https://www.googleapis.com/auth/tagmanager.publish https://www.googleapis.com/auth/analytics.edit" })] as [number, string], ...responses];
  return {
    sleeps, warnings, urls,
    deps: {
      fetch: async (url) => { urls.push(url); const [status, body] = queue.shift() ?? [500, "exhausted"]; return new Response(body, { status }); },
      sleep: async (ms) => { sleeps.push(ms); },
      warn: (_event, fields) => { warnings.push(fields); },
    },
  };
};

const GTM_URL = "https://tagmanager.googleapis.com/tagmanager/v2/accounts";

test("retries a Tag Manager 403 rate limit with a warning, then succeeds", async () => {
  await withEnv(async () => {
    const rate = JSON.stringify({ error: { code: 403, errors: [{ reason: "rateLimitExceeded" }] } });
    const { deps, sleeps, warnings } = fakeDeps([[403, rate], [200, "{\"ok\":true}"]]);
    const client = await createGoogleClient(deps);
    expect((await client.request("GET", GTM_URL)).json).toEqual({ ok: true });
    expect(warnings).toHaveLength(1);
    expect(sleeps).toContain(30_000);
  });
});

test("a permission 403 raises at once with method, URL, status and body", async () => {
  await withEnv(async () => {
    const denied = JSON.stringify({ error: { code: 403, errors: [{ reason: "forbidden" }] } });
    const { deps, warnings } = fakeDeps([[403, denied]]);
    const client = await createGoogleClient(deps);
    const error = await client.request("GET", GTM_URL).catch((caught: GoogleApiHalt) => caught);
    expect(error).toBeInstanceOf(GoogleApiHalt);
    expect((error as GoogleApiHalt).status).toBe(403);
    expect((error as GoogleApiHalt).message).toContain(`GET ${GTM_URL}`);
    expect((error as GoogleApiHalt).message).toContain("forbidden");
    expect(warnings).toHaveLength(0);
  });
});

test("gives up after three retries and raises the last error", async () => {
  await withEnv(async () => {
    const { deps, warnings } = fakeDeps([[429, "slow"], [429, "slow"], [429, "slow"], [429, "still slow"]]);
    const client = await createGoogleClient(deps);
    await expect(client.request("GET", GTM_URL)).rejects.toThrow(/status=429 body=still slow/);
    expect(warnings).toHaveLength(3);
  });
});

test("spaces Tag Manager calls 4.2 seconds apart", async () => {
  await withEnv(async () => {
    const { deps, sleeps } = fakeDeps([[200, "{}"], [200, "{}"]]);
    const client = await createGoogleClient(deps);
    await client.request("GET", GTM_URL);
    await client.request("GET", GTM_URL);
    expect(sleeps.some((ms) => ms > 4_000 && ms <= 4_200)).toBe(true);
  });
});

test("concurrent Tag Manager calls queue instead of firing together", async () => {
  await withEnv(async () => {
    const { deps, sleeps } = fakeDeps([[200, "{}"], [200, "{}"], [200, "{}"]]);
    const client = await createGoogleClient(deps);
    await Promise.all([client.request("GET", GTM_URL), client.request("GET", GTM_URL), client.request("GET", GTM_URL)]);
    expect(sleeps.some((ms) => ms > 8_000 && ms <= 8_400)).toBe(true);
  });
});

test("a failed token refresh raises with the redacted body", async () => {
  await withEnv(async () => {
    const { deps } = fakeDeps([]);
    const failing: GoogleClientDeps = { ...deps, fetch: async () => new Response("{\"error\":\"invalid_grant\",\"echo\":\"refresh-token-x\"}", { status: 400 }) };
    const error = await createGoogleClient(failing).catch((caught: GoogleApiHalt) => caught);
    expect((error as GoogleApiHalt).code).toBe("OAUTH_REFRESH_FAILED");
    expect((error as GoogleApiHalt).message).toContain("invalid_grant");
    expect((error as GoogleApiHalt).message).not.toContain("refresh-token-x");
  });
});

test("exposes the granted scopes and redacts the access token", async () => {
  await withEnv(async () => {
    const { deps } = fakeDeps([[403, "{\"error\":\"forbidden\",\"echo\":\"access-x\"}"]]);
    const client = await createGoogleClient(deps);
    expect(client.scopes).toEqual(["https://www.googleapis.com/auth/tagmanager.publish", "https://www.googleapis.com/auth/analytics.edit"]);
    const error = await client.request("GET", GTM_URL).catch((caught: GoogleApiHalt) => caught);
    expect((error as GoogleApiHalt).message).not.toContain("access-x");
  });
});

test("retries a connection failure, then raises status 0 with the reason", async () => {
  await withEnv(async () => {
    const { deps, warnings } = fakeDeps([]);
    let calls = 0;
    const flaky: GoogleClientDeps = { ...deps, fetch: async (url, init) => {
      calls += 1;
      if (calls === 1) return deps.fetch(url, init);
      throw new TypeError("socket hang up");
    } };
    const client = await createGoogleClient(flaky);
    await expect(client.request("GET", GTM_URL)).rejects.toThrow(/status=0 body=socket hang up/);
    expect(warnings).toHaveLength(3);
  });
});
