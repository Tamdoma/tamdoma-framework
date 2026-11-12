import path from "node:path";
import { buildFanIn, parseCliArgs, requiredArg, type RedirectMap, validateValue, writeJsonAtomic } from "./redirect-contract";
import { buildProposedMap, materializeMappingDecisions } from "./propose-map";

const approvedSchema = path.resolve(import.meta.dir, "../schemas/approved-redirect-map.schema.json");

export interface ReviewDecisionList {
  unresolved: string[];
  excluded: Array<{ source: string; reason: string; confirmed: true }>;
}

export const buildReviewDecisionList = (proposal: RedirectMap): ReviewDecisionList => ({
  unresolved: proposal.entries
    .filter((entry) => entry.disposition === "unresolved")
    .map((entry) => entry.source),
  excluded: proposal.entries
    .filter((entry) => entry.disposition === "excluded")
    .map((entry) => ({ source: entry.source, reason: entry.reason as string, confirmed: entry.confirmed as true })),
});

export const freezeRedirectMap = (proposal: RedirectMap, approvedPath: string): RedirectMap => {
  const review = buildReviewDecisionList(proposal);
  if (review.unresolved.length > 0) {
    throw new Error(`Redirect map still has unresolved URLs: ${JSON.stringify({ count: review.unresolved.length, ...review, ...buildFanIn(proposal.entries) })}`);
  }
  const approved = validateValue<RedirectMap>(proposal, approvedSchema);
  writeJsonAtomic(approvedPath, approved);
  return approved;
};

if (import.meta.main) {
  const args = parseCliArgs(Bun.argv.slice(2));
  const decisionsPath = requiredArg(args, "decisions-json");
  materializeMappingDecisions(requiredArg(args, "decisions-authoring"), decisionsPath);
  const proposalPath = requiredArg(args, "proposal-output");
  const proposal = buildProposedMap({
    inventoryPath: requiredArg(args, "inventory"),
    decisionsPath,
    pagesRoot: requiredArg(args, "pages-root"),
  });
  const { slash_twins: slashTwins, ...proposalJson } = proposal;
  writeJsonAtomic(proposalPath, proposalJson);
  const approvedPath = requiredArg(args, "approved-output");
  const approved = freezeRedirectMap(proposalJson, approvedPath);
  console.log(JSON.stringify({ approvedPath, entries: approved.entries.length, decision_review: buildReviewDecisionList(approved), slash_twins: slashTwins, ...buildFanIn(proposalJson.entries) }));
}
