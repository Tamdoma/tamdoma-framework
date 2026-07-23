import path from "node:path";
import {
  assertUniqueSources,
  collectAstroRoutes,
  type ExistingUrlInventory,
  type MappingDecisions,
  normalizeRedirectPath,
  normalizeTarget,
  parseCliArgs,
  readSchemaValidated,
  type RedirectEntry,
  type RedirectMap,
  requiredArg,
  validateValue,
  writeJsonAtomic,
} from "./redirect-contract";

const skillRoot = path.resolve(import.meta.dir, "..");
const inventorySchema = path.resolve(skillRoot, "../test-audit-technical-seo/schemas/existing-url-inventory.schema.json");
const decisionsSchema = path.join(skillRoot, "schemas/mapping-decisions.schema.json");
const proposalSchema = path.join(skillRoot, "schemas/proposed-redirect-map.schema.json");

export interface ProposalInputs {
  inventoryPath: string;
  decisionsPath: string;
  pagesRoot: string;
}

export const buildProposedMap = (inputs: ProposalInputs): RedirectMap => {
  const inventory = readSchemaValidated<ExistingUrlInventory>(inputs.inventoryPath, inventorySchema);
  const decisions = readSchemaValidated<MappingDecisions>(inputs.decisionsPath, decisionsSchema);
  const routes = collectAstroRoutes(inputs.pagesRoot);
  const normalizedDecisions = decisions.decisions.map(normalizeTarget);
  assertUniqueSources(normalizedDecisions, inputs.decisionsPath);
  const decisionBySource = new Map(normalizedDecisions.map((entry) => [entry.source, entry]));
  const normalizedInventory = inventory.entries.map((entry) => normalizeRedirectPath(entry.source));
  const inventoryEntries: RedirectEntry[] = normalizedInventory.map((source) => {
    const decision = decisionBySource.get(source);
    if (decision) return decision;
    if (routes.routes.has(source) || routes.routes.has(source.replace(/\/$/, ""))) {
      return { source, disposition: "live-route" };
    }
    return { source, disposition: "unresolved" };
  });
  assertUniqueSources(inventoryEntries, inputs.inventoryPath);
  const proposal: RedirectMap = {
    version: "1.0.0",
    origin: inventory.origin,
    route_patterns: routes.patterns,
    entries: inventoryEntries.sort((left, right) => left.source.localeCompare(right.source)),
  };
  return validateValue<RedirectMap>(proposal, proposalSchema);
};

if (import.meta.main) {
  const args = parseCliArgs(Bun.argv.slice(2));
  const outputPath = requiredArg(args, "output");
  const proposal = buildProposedMap({
    inventoryPath: requiredArg(args, "inventory"),
    decisionsPath: requiredArg(args, "decisions"),
    pagesRoot: requiredArg(args, "pages-root"),
  });
  writeJsonAtomic(outputPath, proposal);
  console.log(JSON.stringify({ outputPath, entries: proposal.entries.length, unresolved: proposal.entries.filter((entry) => entry.disposition === "unresolved").length }));
}
