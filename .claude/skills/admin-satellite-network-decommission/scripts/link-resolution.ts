import { readFile, stat } from "node:fs/promises";
import path from "node:path";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { readonly [key: string]: JsonValue };
type JsonObject = { readonly [key: string]: JsonValue };

export type ShutdownResolvedLink = {
  readonly url: string;
  readonly anchor_text: string;
  readonly position: "footer" | "body";
};

export type ShutdownResolvedRoute = {
  readonly slug: string;
  readonly route_path: string;
  readonly dist_file: string;
  readonly live_url: string;
  readonly client_links: readonly ShutdownResolvedLink[];
};

export type ShutdownResolution =
  | { readonly ok: true; readonly routes: readonly ShutdownResolvedRoute[] }
  | {
      readonly ok: false;
      readonly code: "LINK_PLAN_SCHEMA_UNSUPPORTED" | "LINK_TARGET_UNRESOLVED";
      readonly detail: string;
      readonly context: Record<string, string>;
    };

// Frozen-shape discovery: every link-plan producer and consumer on disk uses the
// write-network-link-plan 0.1.0 page shape. No frozen 0.3.0 plan shape exists in
// the repo, so 0.1.0 is the only accepted version and these are the evidence paths.
const ACCEPTED_LINK_PLAN_SCHEMA_VERSIONS: readonly string[] = ["0.1.0"];
const LINK_PLAN_EVIDENCE_PATHS: readonly string[] = [
  ".claude/skills/write-network-link-plan/link-plan.schema.json",
  ".claude/skills/write-network-link-plan/examples/link-plan.example.partner_business.json",
  ".claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts",
  ".claude/skills/write-satellite-content/scripts/prepare-briefs.ts",
  ".claude/skills/write-satellite-content/test/fixtures/writer-handoff-no-layout-key/link-plan.json",
  ".claude/skills/dev-anonymize-dom/test/run-legacy-scoped-style.ts",
];

interface LinkPlanPageEntry {
  readonly slug: string;
  readonly clientLink: ShutdownResolvedLink;
}

const isRecord = (value: JsonValue | null): value is JsonObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isString = (value: JsonValue | undefined): value is string => typeof value === "string";

const readJsonValue = async (filePath: string): Promise<JsonValue | null> => {
  const raw = await readFile(filePath, "utf8").then((value) => value, () => null);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
};

const failureContext = (extra: Record<string, string>): Record<string, string> => ({
  accepted_versions: ACCEPTED_LINK_PLAN_SCHEMA_VERSIONS.join(","),
  evidence_paths: LINK_PLAN_EVIDENCE_PATHS.join(","),
  ...extra,
});

const unsupported = (detail: string, extra: Record<string, string>): ShutdownResolution => ({
  ok: false,
  code: "LINK_PLAN_SCHEMA_UNSUPPORTED",
  detail,
  context: failureContext(extra),
});

const unresolved = (detail: string, extra: Record<string, string>): ShutdownResolution => ({
  ok: false,
  code: "LINK_TARGET_UNRESOLVED",
  detail,
  context: failureContext(extra),
});

const parseClientLink = (value: JsonValue): ShutdownResolvedLink | null => {
  if (!isRecord(value)) return null;
  if (!isString(value.url) || value.url.length === 0) return null;
  if (!isString(value.anchor_text) || value.anchor_text.length === 0) return null;
  if (value.position !== "footer" && value.position !== "body") return null;
  return { url: value.url, anchor_text: value.anchor_text, position: value.position };
};

const parseLinkPlanPages = (plan: JsonObject): readonly LinkPlanPageEntry[] | null => {
  if (!Array.isArray(plan.pages) || plan.pages.length === 0) return null;
  const pages: LinkPlanPageEntry[] = [];
  for (const entry of plan.pages) {
    if (!isRecord(entry) || !isString(entry.slug) || entry.slug.length === 0) return null;
    const clientLink = parseClientLink(entry.client_link ?? null);
    if (clientLink === null) return null;
    pages.push({ slug: entry.slug, clientLink });
  }
  return pages;
};

const parseSitemapUrlPaths = (sitemap: JsonValue): Map<string, string> | null => {
  if (!isRecord(sitemap) || !Array.isArray(sitemap.pages)) return null;
  const urlPathBySlug = new Map<string, string>();
  for (const entry of sitemap.pages) {
    if (isRecord(entry) && isString(entry.slug) && isString(entry.url_path)) {
      urlPathBySlug.set(entry.slug, entry.url_path);
    }
  }
  return urlPathBySlug;
};

const distFileForRoutePath = (routePath: string): string => {
  const trimmed = routePath.replace(/^\/+|\/+$/g, "");
  return trimmed.length === 0 ? "index.html" : `${trimmed}/index.html`;
};

export const resolveShutdownRoutes = async (siteRoot: string, deployLogPath: string): Promise<ShutdownResolution> => {
  const linkPlanPath = path.join(siteRoot, "04-content", "link-plan.json");
  const linkPlan = await readJsonValue(linkPlanPath);
  if (!isRecord(linkPlan)) {
    return unsupported("link-plan.json is missing or not valid JSON", { link_plan_path: linkPlanPath, found: "unreadable" });
  }
  const versionValue = linkPlan.link_plan_schema_version ?? linkPlan.schema_version;
  const found = isString(versionValue) ? versionValue : "missing";
  if (!ACCEPTED_LINK_PLAN_SCHEMA_VERSIONS.includes(found)) {
    return unsupported("unrecognized link-plan schema version", { found });
  }
  const planPages = parseLinkPlanPages(linkPlan);
  if (planPages === null) {
    return unsupported("link-plan.json does not match the accepted page shape", { found, link_plan_path: linkPlanPath });
  }

  const sitemapPath = path.join(siteRoot, "03-ia", "sitemap.json");
  const urlPathBySlug = parseSitemapUrlPaths(await readJsonValue(sitemapPath));
  if (urlPathBySlug === null) {
    return unresolved("sitemap.json is missing or not valid JSON", { slug: planPages[0].slug, sitemap_path: sitemapPath });
  }

  const receipt = await readJsonValue(deployLogPath);
  const receiptLiveUrl = isRecord(receipt) && isString(receipt.live_url) && receipt.live_url.length > 0 ? receipt.live_url : null;
  if (receiptLiveUrl === null) {
    return unresolved("deploy log is missing or lacks live_url", { slug: planPages[0].slug, deploy_log_path: deployLogPath });
  }
  const liveBase = receiptLiveUrl.replace(/\/+$/, "");

  const distRoot = path.join(siteRoot, "07-build", "dist");
  const routes: ShutdownResolvedRoute[] = [];
  for (const page of planPages) {
    const routePath = urlPathBySlug.get(page.slug);
    if (routePath === undefined) {
      return unresolved("link plan slug has no sitemap entry", { slug: page.slug, sitemap_path: sitemapPath });
    }
    const distFile = distFileForRoutePath(routePath);
    const distPath = path.join(distRoot, distFile);
    const distExists = await stat(distPath).then((value) => value.isFile(), () => false);
    if (!distExists) {
      return unresolved("resolved route file is missing from dist", { slug: page.slug, route_path: routePath, dist_path: distPath });
    }
    routes.push({
      slug: page.slug,
      route_path: routePath,
      dist_file: distFile,
      live_url: `${liveBase}${routePath}`,
      client_links: [page.clientLink],
    });
  }
  return { ok: true, routes };
};
