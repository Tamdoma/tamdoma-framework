// Reads the live version of the disposable container and prints the facts the
// done-criteria assert on, as JSON:
//   bun live-assert.ts <container-path> <lead-label> <phone-label> <old-label-or-empty>
// Exits 1 when any criterion fact fails. Facts printed either way.
import { createGoogleClient, type JsonObject } from "/home/ivan/.akrogon/worktrees/framework/native-ads-tags/.claude/skills/_shared/libraries/google-api";

const GTM_API = "https://tagmanager.googleapis.com/tagmanager/v2";
const SIGNATURE = "Created by arch-create-analytics-config";

const entries = (value: unknown): JsonObject[] => (Array.isArray(value) ? (value as JsonObject[]) : []);
const parameterValue = (resource: JsonObject, key: string): string => {
  const entry = entries(resource.parameter).find((parameter) => parameter.key === key);
  return typeof entry?.value === "string" ? entry.value : "";
};

const [containerPath, leadLabel, phoneLabel, oldLabel] = process.argv.slice(2);
if (!containerPath || !leadLabel || !phoneLabel) {
  console.error("usage: bun live-assert.ts <container-path> <lead-label> <phone-label> [old-label]");
  process.exit(1);
}

const main = async (): Promise<void> => {
  const client = await createGoogleClient();
  const live = await client.request("GET", `${GTM_API}/${containerPath}/versions:live`, undefined, [404]);
  const tags = entries(live.json.tag);
  const signed = (tag: JsonObject): boolean => tag.notes === SIGNATURE;

  const destAw = tags.filter((tag) => tag.type === "dest_aw");
  const signedDestAw = destAw.filter((tag) => signed(tag) && parameterValue(tag, "destinationId") === "AW-000000000");
  const linkers = tags.filter((tag) => tag.type === "gclidw");
  const awcts = tags.filter((tag) => tag.type === "awct");
  const labels = [leadLabel, phoneLabel];
  const perLabel = Object.fromEntries(
    labels.map((label) => {
      const matches = awcts.filter(
        (tag) => signed(tag) && parameterValue(tag, "conversionLabel") === label && parameterValue(tag, "conversionId") === "000000000",
      );
      return [label, matches.length];
    }),
  );
  const oldMatches = oldLabel ? awcts.filter((tag) => parameterValue(tag, "conversionLabel") === oldLabel).length : 0;

  const facts = {
    live_version: live.json.containerVersionId ?? null,
    total_tags: tags.length,
    dest_aw: {
      total: destAw.length,
      signed_for_placeholder: signedDestAw.length,
      unsigned: destAw.filter((tag) => !signed(tag)).map((tag) => tag.name),
      destination_ids: destAw.map((tag) => parameterValue(tag, "destinationId")),
    },
    gclidw: { total: linkers.length, signed: linkers.filter(signed).length },
    awct: {
      total: awcts.length,
      per_label: perLabel,
      old_label_remaining: oldMatches,
      firing_options: awcts.map((tag) => tag.tagFiringOption ?? null),
    },
    gaawe_triggers_match: awcts.map((tag) => ({
      label: parameterValue(tag, "conversionLabel"),
      trigger_ids: tag.firingTriggerId,
    })),
  };

  const failures: string[] = [];
  if (destAw.length !== 1) failures.push(`dest_aw total ${destAw.length} (want 1)`);
  if (signedDestAw.length !== 1) failures.push("no signed dest_aw for AW-000000000");
  if (linkers.filter(signed).length !== 1) failures.push(`signed gclidw ${linkers.filter(signed).length} (want 1)`);
  for (const label of labels) {
    if (perLabel[label] !== 1) failures.push(`signed awct for ${label}: ${perLabel[label]} (want 1)`);
  }
  if (oldLabel && oldMatches !== 0) failures.push(`${oldMatches} awct still carry the old label ${oldLabel}`);

  console.log(JSON.stringify({ facts, failures }, null, 2));
  if (failures.length > 0) process.exit(1);
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
