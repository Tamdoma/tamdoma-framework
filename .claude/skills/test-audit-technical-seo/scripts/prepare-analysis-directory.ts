import { ensureDirExists, rootSpecPath } from "../../../hooks/infrastructure/paths";

export const resolveAnalysisDirectory = (siteSlug: string): string =>
  rootSpecPath("workspaces", "seo", "deliverables", "seo", "technical-seo-audit", siteSlug);

const parseSiteSlug = (argv: string[]): string => {
  const siteSlug = argv[0] === "--site-slug" && argv.length === 2 ? argv[1] : undefined;
  if (siteSlug === undefined) throw new Error(`Invalid CLI arguments: ${JSON.stringify({ argv })}`);
  if (siteSlug.trim() === "" || /[\\/]/.test(siteSlug)) {
    throw new Error(`Invalid site slug: ${JSON.stringify({ received: siteSlug })}`);
  }
  return siteSlug;
};

if (import.meta.main) {
  const siteSlug = parseSiteSlug(Bun.argv.slice(2));
  const directory = resolveAnalysisDirectory(siteSlug);
  ensureDirExists(directory);
  console.log(JSON.stringify({ directory }));
}
