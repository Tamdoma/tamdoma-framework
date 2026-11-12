import path from "node:path";
import {
  assertUniqueSources,
  buildFanIn,
  collectAstroRoutes,
  type ExistingUrlInventory,
  type MappingDecisions,
  normalizeRedirectPath,
  normalizeTarget,
  parseCliArgs,
  parseDocument,
  readSchemaValidated,
  type RedirectEntry,
  type RedirectMap,
  requiredArg,
  RULE_EMITTING,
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

export const materializeMappingDecisions = (authoringPath: string, canonicalPath: string): MappingDecisions => {
  const reasonless = (((parseDocument(authoringPath) as Partial<MappingDecisions>).decisions) ?? [])
    .filter((entry) => RULE_EMITTING.has(entry.disposition) && !(typeof entry.reason === "string" && entry.reason.length > 0))
    .map((entry) => entry.source);
  if (reasonless.length > 0) {
    throw new Error(`Rule-emitting decisions require a reason: ${JSON.stringify({ filePath: authoringPath, sources: reasonless })}`);
  }
  const authoring = readSchemaValidated<MappingDecisions>(authoringPath, decisionsSchema);
  const normalized: MappingDecisions = {
    version: authoring.version,
    decisions: authoring.decisions.map(normalizeTarget).sort((left, right) => left.source.localeCompare(right.source)),
  };
  assertUniqueSources(normalized.decisions, authoringPath);
  const canonical = validateValue<MappingDecisions>(normalized, decisionsSchema);
  writeJsonAtomic(canonicalPath, canonical);
  return canonical;
};

export const buildProposedMap = (inputs: ProposalInputs): RedirectMap => {
  if (path.extname(inputs.decisionsPath).toLowerCase() !== ".json") {
    throw new Error(`Proposal decisions must use the canonical JSON artifact: ${JSON.stringify({ decisionsPath: inputs.decisionsPath })}`);
  }
  const inventory = readSchemaValidated<ExistingUrlInventory>(inputs.inventoryPath, inventorySchema);
  const decisions = readSchemaValidated<MappingDecisions>(inputs.decisionsPath, decisionsSchema);
  const routes = collectAstroRoutes(inputs.pagesRoot);
  assertUniqueSources(decisions.decisions, inputs.decisionsPath);
  const decisionBySource = new Map(decisions.decisions.map((entry) => [entry.source, entry]));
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
  const decisionsPath = requiredArg(args, "decisions-json");
  materializeMappingDecisions(requiredArg(args, "decisions-authoring"), decisionsPath);
  const proposal = buildProposedMap({
    inventoryPath: requiredArg(args, "inventory"),
    decisionsPath,
    pagesRoot: requiredArg(args, "pages-root"),
  });
  writeJsonAtomic(outputPath, proposal);
  console.log(JSON.stringify({ outputPath, entries: proposal.entries.length, unresolved: proposal.entries.filter((entry) => entry.disposition === "unresolved").length, ...buildFanIn(proposal.entries) }));
}
