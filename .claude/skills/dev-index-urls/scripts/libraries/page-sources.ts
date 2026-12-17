import { XMLParser, XMLValidator } from "fast-xml-parser";
import { z } from "zod";
import { resolveRepoPathField } from "../../../_shared/libraries/repo-paths";
import { validSidecarFacts, UnresolvedLogFacts, sidecarPathFor } from "../../../../hooks/infrastructure/log-facts";
import { networkArtifactRoot, networkConfigPath, networkLedgerPath } from "../../../../workspaces/seo/satellite-network/lib/network-paths";
import { existsSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { redact } from "../../../_shared/libraries/secret-env";
import { IndexerHalt } from "./indexer-transport";

const LOC_RE = /<loc>([^<]+)<\/loc>/g;

const locsOf = (xml: string): string[] => [...xml.matchAll(LOC_RE)].map((match) => match[1] as string);

const sitemapHalt = (path: string, message: string): IndexerHalt =>
  new IndexerHalt("SITEMAP_ERROR", null, redact(message), { method: "GET", path });

const fetchSitemapXml = async (url: string): Promise<string> => {
  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: "application/xml" } });
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error);
    throw sitemapHalt(url, `sitemap fetch failed for ${url}: ${cause}`);
  }
  if (response.status < 200 || response.status > 299) {
    throw sitemapHalt(url, `sitemap fetch for ${url} answered ${response.status}`);
  }
  try {
    return await response.text();
  } catch (error) {
    const cause = error instanceof Error ? error.message : String(error);
    throw sitemapHalt(url, `sitemap body read failed for ${url}: ${cause}`);
  }
};

const canonicalHostOf = (canonicalDomain: string): string => {
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(canonicalDomain) ? canonicalDomain : `https://${canonicalDomain}`;
  try {
    return new URL(withScheme).hostname.toLowerCase();
  } catch {
    throw sitemapHalt(canonicalDomain, `canonical_domain ${canonicalDomain} is not a host`);
  }
};

const assertGuarded = (urls: string[], host: string, sourceUrl: string): void => {
  for (const url of urls) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      throw sitemapHalt(sourceUrl, `sitemap ${sourceUrl} holds a relative or invalid URL: ${url}`);
    }
    if (!["https:", "http:"].includes(parsed.protocol) || parsed.hostname.toLowerCase() !== host) {
      throw sitemapHalt(sourceUrl, `sitemap ${sourceUrl} holds a URL off the canonical host ${host}: ${url}`);
    }
  }
};

const locations = z.array(z.object({ loc: z.string().trim().min(1) })).min(1);
const sitemap = z.union([
  z.object({ urlset: z.object({ url: locations }) }),
  z.object({ sitemapindex: z.object({ sitemap: locations }) }),
]);

const readSitemap = async (url: string, host: string) => {
  assertGuarded([url], host, url);
  const xml = await fetchSitemapXml(url);
  if (XMLValidator.validate(xml) !== true) throw sitemapHalt(url, "Invalid sitemap XML");
  const parser = new XMLParser({
    parseTagValue: false,
    isArray: (name) => name === "url" || name === "sitemap",
  });
  const result = sitemap.safeParse(parser.parse(xml));
  if (!result.success) throw sitemapHalt(url, "Missing or empty sitemap entries");
  const doc = result.data;
  const index = "sitemapindex" in doc;
  const entries = (index ? doc.sitemapindex.sitemap : doc.urlset.url).map(({ loc }) => loc);
  assertGuarded(entries, host, url);
  return { index, entries };
};

export const fetchSitemapPageUrls = async (canonicalDomain: string, sitemapUrl?: string): Promise<{ urls: string[]; host: string }> => {
  const host = canonicalHostOf(canonicalDomain);
  const root = await readSitemap(sitemapUrl ?? "https://" + host + "/sitemap.xml", host);
  if (!root.index) return { urls: root.entries, host };
  const pages: string[] = [];
  for (const leafUrl of root.entries) {
    const leaf = await readSitemap(leafUrl, host);
    if (leaf.index) throw sitemapHalt(leafUrl, "Expected a page sitemap, found a nested index");
    pages.push(...leaf.entries);
  }
  return { urls: pages, host };
};

type LedgerSite = { site_id: string; current_state: string };
type ConfigSite = { site_id: string };

const readJsonObject = (path: string, label: string): Record<string, unknown> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch {
    throw new IndexerHalt("CSV_STALE", null, `${label} at ${path} cannot be read or parsed`, { method: "GET", path: "/csv" });
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new IndexerHalt("CSV_STALE", null, `${label} at ${path} is not an object`, { method: "GET", path: "/csv" });
  }
  return parsed as Record<string, unknown>;
};

const sitesOf = (value: unknown, label: string, path: string): Record<string, unknown>[] => {
  if (!Array.isArray(value) || !value.every((entry) => entry !== null && typeof entry === "object" && !Array.isArray(entry))) {
    throw new IndexerHalt("CSV_STALE", null, `${label} at ${path} holds no sites array`, { method: "GET", path: "/csv" });
  }
  return value as Record<string, unknown>[];
};

const clientNameOf = (config: Record<string, unknown>): string | undefined => {
  const client = config.client;
  if (client === null || typeof client !== "object" || Array.isArray(client)) return undefined;
  const name = (client as Record<string, unknown>).name;
  return typeof name === "string" ? name : undefined;
};

// The same derivation writeIndexableUrlsCsv uses at deploy: live or
// handed-off sites in config order, each on-disk sitemap's <loc> values, no
// deduplication. The quote accepts the CSV only when it matches exactly,
// so a dry run's leftover or an incomplete deploy never quotes stale pages.
const expectedCsvUrls = (networkId: string, networkRoot: string): { urls: string[]; clientName: string | undefined } => {
  const ledgerPath = networkLedgerPath(networkId);
  const configPath = networkConfigPath(networkId);
  const ledger = readJsonObject(ledgerPath, "ledger");
  const config = readJsonObject(configPath, "config");
  if (config.network_id !== networkId || ledger.network_id !== networkId) {
    throw new IndexerHalt("CSV_STALE", null, "Deploy binding differs from the ledger or config", { method: "GET", path: "/csv" });
  }
  const ledgerSites = sitesOf(ledger.sites, "ledger", ledgerPath) as unknown as LedgerSite[];
  const configSites = sitesOf(config.sites, "config", configPath) as unknown as ConfigSite[];
  const urls: string[] = [];
  for (const configSite of configSites) {
    const site = ledgerSites.find((entry) => entry.site_id === configSite.site_id);
    if (site === undefined || (site.current_state !== "live" && site.current_state !== "handed_off")) continue;
    const sitemapPath = join(networkRoot, configSite.site_id, "07-build/dist/sitemap.xml");
    let xml: string;
    try {
      xml = readFileSync(sitemapPath, "utf8");
    } catch {
      throw new IndexerHalt("CSV_STALE", null, `sitemap for live site ${configSite.site_id} is unreadable at ${sitemapPath}`, { method: "GET", path: "/csv" });
    }
    urls.push(...locsOf(xml));
  }
  return { urls, clientName: clientNameOf(config) };
};

export const readCsvUrls = (networkId: string, deployLogPath: string, recordPath: string): { urls: string[]; clientName: string | undefined } => {
  const networkRoot = networkArtifactRoot(networkId);
  const csvPath = join(networkRoot, "indexable-urls.csv");
  const logPath = resolveRepoPathField(deployLogPath);
  const stale = new IndexerHalt("CSV_STALE", null, "No matching live DONE deploy for " + csvPath, { method: "GET", path: "/csv" });
  if (recordPath !== join(networkRoot, "indexing-record.json")) throw stale;
  let content: string;
  try {
    content = readFileSync(csvPath, "utf8");
  } catch {
    throw new IndexerHalt("CSV_MISSING", null, `indexable urls csv missing at ${csvPath}`, { method: "GET", path: "/csv" });
  }
  const lines = content.split("\n").map((line) => line.replace(/\r$/, "")).filter((line) => line.length > 0);
  if (lines.length === 0) throw new IndexerHalt("CSV_MISSING", null, `indexable urls csv empty at ${csvPath}`, { method: "GET", path: "/csv" });
  try {
    const facts = validSidecarFacts(logPath, null);
    if (facts?.skill !== "dev-cf-pages-deploy" || facts.outcome !== "DONE" || !existsSync(logPath)
      || statSync(logPath).mtimeMs < statSync(csvPath).mtimeMs
      || statSync(sidecarPathFor(logPath)).mtimeMs < statSync(logPath).mtimeMs
      || !readFileSync(logPath, "utf8").split("\n").includes("INDEXABLE_URLS: " + csvPath)) throw stale;
  } catch (error) {
    if (error instanceof UnresolvedLogFacts) throw stale;
    throw error;
  }
  const expected = expectedCsvUrls(networkId, networkRoot);
  const matches = lines.length === expected.urls.length && lines.every((line, index) => line === expected.urls[index]);
  if (!matches) {
    throw new IndexerHalt("CSV_STALE", null, `indexable urls csv at ${csvPath} does not match the bound network's latest live deploy derivation`, { method: "GET", path: "/csv" });
  }
  return { urls: lines, clientName: expected.clientName };
};
