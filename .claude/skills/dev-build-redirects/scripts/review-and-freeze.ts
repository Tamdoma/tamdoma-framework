import path from "node:path";
import { parseCliArgs, requiredArg, type RedirectMap, validateValue, writeJsonAtomic } from "./redirect-contract";
import { buildProposedMap } from "./propose-map";

const approvedSchema = path.resolve(import.meta.dir, "../schemas/approved-redirect-map.schema.json");

export const freezeRedirectMap = (proposal: RedirectMap, approvedPath: string): RedirectMap => {
  const unresolved = proposal.entries.filter((entry) => entry.disposition === "unresolved");
  if (unresolved.length > 0) {
    throw new Error(`Redirect map still has unresolved URLs: ${JSON.stringify({ count: unresolved.length, sources: unresolved.map((entry) => entry.source) })}`);
  }
  const approved = validateValue<RedirectMap>(proposal, approvedSchema);
  writeJsonAtomic(approvedPath, approved);
  return approved;
};

if (import.meta.main) {
  const args = parseCliArgs(Bun.argv.slice(2));
  const proposalPath = requiredArg(args, "proposal-output");
  const proposal = buildProposedMap({
    inventoryPath: requiredArg(args, "inventory"),
    decisionsPath: requiredArg(args, "decisions"),
    pagesRoot: requiredArg(args, "pages-root"),
  });
  writeJsonAtomic(proposalPath, proposal);
  const approvedPath = requiredArg(args, "approved-output");
  const approved = freezeRedirectMap(proposal, approvedPath);
  console.log(JSON.stringify({ approvedPath, entries: approved.entries.length }));
}
