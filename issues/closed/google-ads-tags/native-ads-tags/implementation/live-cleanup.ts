// Deletes the recorded disposable fixtures and verifies authenticated absence.
import { createGoogleClient, type GoogleClient, type JsonObject } from "/home/ivan/.akrogon/worktrees/framework/native-ads-tags/.claude/skills/_shared/libraries/google-api";
import { GA4_ADMIN_API, GTM_API, objects } from "/home/ivan/.akrogon/worktrees/framework/native-ads-tags/.claude/skills/arch-create-analytics-config/scripts/google-targets";

export const GTM_ACCOUNT = "accounts/6383100460";
export const GA4_ACCOUNT = "accounts/299277416";
export const MARKER = "tamdoma-test-948";

type Fixtures = { containerPath?: string; propertyName?: string };

async function list(client: GoogleClient, url: URL, field: string): Promise<JsonObject[]> {
  const entries: JsonObject[] = [];
  do {
    const { json } = await client.request("GET", url.href);
    entries.push(...objects(json[field]));
    const next = json.nextPageToken;
    if (typeof next !== "string" || next === "") return entries;
    url.searchParams.set("pageToken", next);
  } while (true);
}

export async function assertUnused(client: GoogleClient): Promise<void> {
  const containers = await list(client, new URL(`${GTM_API}/${GTM_ACCOUNT}/containers`), "container");
  const summaries = await list(client, new URL(`${GA4_ADMIN_API}/accountSummaries?pageSize=200`), "accountSummaries");
  const account = summaries.find((summary) => summary.account === GA4_ACCOUNT);
  if (!account) throw new Error(`GA4 account ${GA4_ACCOUNT} was absent from the authenticated summaries`);
  const leftovers = [
    ...containers.filter((container) => container.name === MARKER).map((container) => container.path),
    ...objects(account.propertySummaries).filter((property) => property.displayName === MARKER).map((property) => property.property),
  ];
  if (leftovers.length > 0) throw new Error(`Fixture marker ${MARKER} is still listed: ${leftovers.join(", ")}`);
}

async function removeContainer(client: GoogleClient, containerPath: string): Promise<JsonObject> {
  const url = `${GTM_API}/${containerPath}`;
  const current = await client.request("GET", url, undefined, [404]);
  if (current.status !== 404) {
    if (current.json.name !== MARKER || !containerPath.startsWith(`${GTM_ACCOUNT}/containers/`)) {
      throw new Error(`Refusing cleanup of container ${containerPath} outside the fixture grant`);
    }
    await client.request("DELETE", url, undefined, [404]);
  }
  const gone = await client.request("GET", url, undefined, [404]);
  if (gone.status !== 404) throw new Error(`Container ${containerPath} GET returned ${gone.status}; expected 404`);
  return { path: containerPath, get_status: gone.status };
}

async function removeProperty(client: GoogleClient, propertyName: string): Promise<JsonObject> {
  const url = `${GA4_ADMIN_API}/${propertyName}`;
  const current = await client.request("GET", url);
  if (current.json.displayName !== MARKER || current.json.parent !== GA4_ACCOUNT) {
    throw new Error(`Refusing cleanup of property ${propertyName} outside the fixture grant`);
  }
  if (typeof current.json.deleteTime !== "string") await client.request("DELETE", url);
  const gone = await client.request("GET", url);
  if (typeof gone.json.deleteTime !== "string") throw new Error(`Property ${propertyName} GET lacks deleteTime`);
  return { path: propertyName, delete_time: gone.json.deleteTime, expire_time: gone.json.expireTime ?? null };
}

export async function cleanupFixtures(client: GoogleClient, fixtures: Fixtures): Promise<void> {
  const tasks: Promise<JsonObject>[] = [];
  if (fixtures.containerPath) tasks.push(removeContainer(client, fixtures.containerPath));
  if (fixtures.propertyName) tasks.push(removeProperty(client, fixtures.propertyName));

  const results = await Promise.allSettled(tasks);
  const errors = results.flatMap((result) => result.status === "rejected" ? [result.reason] : []);
  const [discovery] = await Promise.allSettled([assertUnused(client)]);
  if (discovery.status === "rejected") errors.push(discovery.reason);
  const absence = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
  console.log(JSON.stringify({ absence, marker_absent_from_account_lists: discovery.status === "fulfilled" }));
  if (errors.length > 0) throw new AggregateError(errors, `Fixture cleanup failed: ${errors.map(String).join("; ")}`);
}

if (import.meta.main) {
  const [containerPath, propertyName] = process.argv.slice(2);
  if (!containerPath || !propertyName) throw new Error("usage: bun live-cleanup.ts <container-path> <property-name>");
  await cleanupFixtures(await createGoogleClient(), { containerPath, propertyName });
}
