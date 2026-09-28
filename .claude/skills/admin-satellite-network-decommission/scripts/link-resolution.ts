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

// Frozen-shape discovery: producers and consumers on disk carry two link-plan
// shapes. The write-network-link-plan 0.1.0 page shape links every planned page.
// The arch-plan-satellite-network 0.2.0 shape carries site_placement: a footer
// site links every planned page, a home site only its home page, a rank site only
// rank_topn_slug. Any other version is unsupported; these are the evidence paths.
const ACCEPTED_LINK_PLAN_SCHEMA_VERSIONS: readonly string[] = ["0.1.0", "0.2.0"];
const LINK_PLAN_EVIDENCE_PATHS: readonly string[] = [
  ".claude/skills/write-network-link-plan/link-plan.schema.json",
  ".claude/skills/write-network-link-plan/examples/link-plan.example.partner_business.json",
  ".claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json",
  ".claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts",
  ".claude/skills/arch-plan-satellite-network/scripts/network-plan.ts",
  ".claude/skills/write-satellite-content/scripts/prepare-briefs.ts",
  ".claude/skills/write-satellite-content/test/fixtures/writer-handoff-no-layout-key/link-plan.json",
];

interface LinkPlanPageEntry {
  readonly slug: string;
  readonly clientLink: ShutdownResolvedLink;
}

interface LinkPlan020Page {
  readonly slug: string;
  readonly pageKind: string;
  readonly clientLink: ShutdownResolvedLink | null;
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

const parseLinkPlanPages020 = (plan: JsonObject): readonly LinkPlan020Page[] | null => {
  if (!Array.isArray(plan.pages) || plan.pages.length === 0) return null;
  const pages: LinkPlan020Page[] = [];
  for (const entry of plan.pages) {
    if (!isRecord(entry) || !isString(entry.slug) || entry.slug.length === 0 || !isString(entry.page_kind) || entry.page_kind.length === 0) return null;
    const clientLink = entry.client_link === undefined ? null : parseClientLink(entry.client_link);
    if (entry.client_link !== undefined && clientLink === null) return null;
    pages.push({ slug: entry.slug, pageKind: entry.page_kind, clientLink });
  }
  return pages;
};

// 0.2.0 route set: footer plans every page, home plans the home-kind page,
// rank plans rank_topn_slug. Footer appended pages carry no client_link yet
// render the site footer link, so they resolve with the link from a linked
// plan page; only a footer plan with no linked page at all is off-shape. A
// home or rank route with no client link rejects as off-shape, matching the
// 0.1.0 rule. A planned route that does not exist among the plan's pages is
// an unresolved target, not a shape failure.
const linkedSlugs020 = (plan: JsonObject, pages: readonly LinkPlan020Page[]): readonly string[] | null => {
  const placement = plan.site_placement;
  if (placement === "footer") return pages.map((page) => page.slug);
  if (placement === "home") {
    const home = pages.find((page) => page.pageKind === "home");
    return home === undefined ? [] : [home.slug];
  }
  if (placement === "rank") {
    return isString(plan.rank_topn_slug) && plan.rank_topn_slug.length > 0 ? [plan.rank_topn_slug] : null;
  }
  return null;
};

type LinkPlan020Parse =
  | { readonly status: "ok"; readonly entries: readonly LinkPlanPageEntry[] }
  | { readonly status: "shape" }
  | { readonly status: "unresolved"; readonly slug: string | null };

const parseLinkPlan020 = (plan: JsonObject): LinkPlan020Parse => {
  const pages = parseLinkPlanPages020(plan);
  if (pages === null) return { status: "shape" };
  const slugs = linkedSlugs020(plan, pages);
  if (slugs === null) return { status: "shape" };
  if (slugs.length === 0) return { status: "unresolved", slug: null };
  const footerLink = plan.site_placement === "footer" ? pages.find((page) => page.clientLink !== null)?.clientLink ?? null : null;
  const entries: LinkPlanPageEntry[] = [];
  for (const slug of slugs) {
    const page = pages.find((candidate) => candidate.slug === slug);
    if (page === undefined) return { status: "unresolved", slug };
    const clientLink = page.clientLink ?? footerLink;
    if (clientLink === null) return { status: "shape" };
    entries.push({ slug: page.slug, clientLink });
  }
  return { status: "ok", entries };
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
  const sitemapPathForContext = path.join(siteRoot, "03-ia", "sitemap.json");
  let planPages: readonly LinkPlanPageEntry[];
  if (found === "0.2.0") {
    const parsed = parseLinkPlan020(linkPlan);
    if (parsed.status === "shape") {
      return unsupported("link-plan.json does not match the accepted page shape", { found, link_plan_path: linkPlanPath });
    }
    if (parsed.status === "unresolved") {
      return unresolved("link plan resolves to a page the plan does not list", {
        slug: parsed.slug ?? "none",
        link_plan_path: linkPlanPath,
        sitemap_path: sitemapPathForContext,
      });
    }
    planPages = parsed.entries;
  } else {
    const parsed = parseLinkPlanPages(linkPlan);
    if (parsed === null) {
      return unsupported("link-plan.json does not match the accepted page shape", { found, link_plan_path: linkPlanPath });
    }
    planPages = parsed;
  }

  const sitemapPath = sitemapPathForContext;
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
