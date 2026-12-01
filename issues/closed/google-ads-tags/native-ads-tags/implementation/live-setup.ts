// Creates the granted test targets and journals each ID before the next write.
import { appendFileSync } from "node:fs";
import { createGoogleClient, type JsonValue } from "/home/ivan/.akrogon/worktrees/framework/native-ads-tags/.claude/skills/_shared/libraries/google-api";
import { GA4_ADMIN_API, GTM_API } from "/home/ivan/.akrogon/worktrees/framework/native-ads-tags/.claude/skills/arch-create-analytics-config/scripts/google-targets";
import { assertUnused, cleanupFixtures, GA4_ACCOUNT, GTM_ACCOUNT, MARKER } from "./live-cleanup.ts";

const report = new URL("./report.md", import.meta.url);
const text = (value: JsonValue | undefined): string => typeof value === "string" ? value : "";

const client = await createGoogleClient();
for (const scope of ["tagmanager.delete.containers", "analytics.edit"]) {
  if (!client.scopes.includes(`https://www.googleapis.com/auth/${scope}`)) {
    throw new Error(`Missing granted cleanup scope: ${scope}`);
  }
}
await assertUnused(client);
appendFileSync(report, `\n### B fixture journal, ${new Date().toISOString()}\n\n`);

const fixtures: { containerPath?: string; propertyName?: string } = {};
try {
  const { json: container } = await client.request("POST", `${GTM_API}/${GTM_ACCOUNT}/containers`, {
    name: MARKER,
    usageContext: ["WEB"],
  });
  const containerPath = text(container.path);
  if (!containerPath) throw new Error("GTM create response lacks a container path");
  fixtures.containerPath = containerPath;
  appendFileSync(report, `- GTM container \`${containerPath}\` (public ID \`${text(container.publicId)}\`).\n`);

  const { json: property } = await client.request("POST", `${GA4_ADMIN_API}/properties`, {
    parent: GA4_ACCOUNT,
    displayName: MARKER,
    timeZone: "America/New_York",
    currencyCode: "USD",
  });
  const propertyName = text(property.name);
  if (!propertyName) throw new Error("GA4 create response lacks a property name");
  fixtures.propertyName = propertyName;
  appendFileSync(report, `- GA4 property \`${propertyName}\`.\n`);

  const { json: stream } = await client.request("POST", `${GA4_ADMIN_API}/${propertyName}/dataStreams`, {
    type: "WEB_DATA_STREAM",
    displayName: `${MARKER} web`,
    webStreamData: { defaultUri: "https://example.invalid" },
  });
  const streamName = text(stream.name);
  const webData = stream.webStreamData;
  const measurementId = webData && typeof webData === "object" && !Array.isArray(webData) ? text(webData.measurementId) : "";
  appendFileSync(report, `- GA4 web stream \`${streamName}\` (measurement ID \`${measurementId}\`).\n`);
  const publicId = text(container.publicId);
  if (!publicId || !streamName || !measurementId) throw new Error("Fixture create response lacks public IDs");
  console.log(JSON.stringify({
    created: {
      container_path: containerPath,
      container_public_id: publicId,
      property_name: propertyName,
      property_id: propertyName.replace("properties/", ""),
      stream_name: streamName,
      measurement_id: measurementId,
    },
  }));
} catch (setupFailure) {
  const [cleanup] = await Promise.allSettled([cleanupFixtures(client, fixtures)]);
  if (cleanup.status === "rejected") {
    throw new AggregateError([setupFailure, cleanup.reason], `Fixture setup and cleanup failed: ${String(setupFailure)}; ${String(cleanup.reason)}`);
  }
  throw setupFailure;
}
