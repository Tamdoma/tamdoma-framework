// Shared chrome-copy contract (chrome-copy design): the single module the frozen
// renderer, verify and audit consume for nav labels, menu, not-found and footer
// strings. Bundle-closed: stdlib plus type-only vocabulary imports only.

import type { PageKind, SiteType } from "../../../workspaces/seo/satellite-network/lib/satellite-vocabulary";

export interface ChromeNotFound {
  heading: string;
  body: string;
  return_link: string;
}

export interface ChromeJson {
  _schema_version: "1.0.0";
  site_id: string;
  nav_labels: Record<string, string>;
  menu_label: string;
  not_found: ChromeNotFound;
  footer_line: string;
  strapline?: string;
}

export class ChromeCopyHalt extends Error {
  readonly code: string;
  readonly siteId: string;
  readonly route: string;
  readonly field: string;

  constructor(code: string, siteId: string, route: string, field: string, message: string) {
    super(`${code}: ${siteId} ${route} ${field}: ${message}`);
    this.name = "ChromeCopyHalt";
    this.code = code;
    this.siteId = siteId;
    this.route = route;
    this.field = field;
  }
}

export const MAX_LABEL_LENGTH = 22;

export const SECTION_KINDS: Record<SiteType, readonly PageKind[]> = {
  partner_business: ["service"],
  review_or_comparison: ["topn_list"],
  info_or_blog: ["topic_hub"],
  local_qa: ["topic_cluster", "geo_cluster"],
};

const isSectionPage = (
  page: { url_path: string; page_kind: string; parent_url_path: string | null; noindex?: boolean },
  siteType: SiteType,
): boolean =>
  (SECTION_KINDS[siteType] as readonly string[]).includes(page.page_kind)
  && page.parent_url_path === "/"
  && !page.noindex;

const isAboutPage = (
  page: { url_path: string; page_kind: string; parent_url_path: string | null; noindex?: boolean },
): boolean =>
  page.page_kind === "about"
  && page.parent_url_path === "/"
  && !page.noindex;

export function sectionRoots(
  pages: { url_path: string; page_kind: string; parent_url_path: string | null; noindex?: boolean }[],
  siteType: SiteType,
): { route: string; kind: string }[] {
  const sections = pages
    .filter((page) => isSectionPage(page, siteType))
    .map((page) => ({ route: page.url_path, kind: page.page_kind }));
  const about = pages
    .filter(isAboutPage)
    .map((page) => ({ route: page.url_path, kind: page.page_kind }));
  return [...sections, ...about];
}

const CHROME_PUNCTUATION = /[\p{P}\p{S}]+/gu;
const CHROME_SPACING = /\s+/g;

export function normalizeChromeString(s: string): string {
  return s.toLowerCase().replace(CHROME_PUNCTUATION, " ").replace(CHROME_SPACING, " ").trim();
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const CHROME_ROOT = "-";

const requireNonBlankString = (value: Record<string, unknown>, field: string, siteId: string, route: string): string => {
  const entry = value[field];
  if (typeof entry !== "string") {
    throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, route, field,
      entry === undefined ? "missing" : `expected string, got ${typeof entry}`);
  }
  if (entry.trim().length === 0) {
    throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, route, field, "blank");
  }
  return entry;
};

const requireLabel = (value: string, field: string, siteId: string, route: string): string => {
  if (value.trim().length > MAX_LABEL_LENGTH) {
    throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, route, field,
      `label over ${MAX_LABEL_LENGTH} chars: ${value.trim().length}`);
  }
  return value;
};

export function parseChromeJson(value: unknown, siteId: string, rootRoutes?: string[]): ChromeJson {
  if (!isRecord(value)) {
    throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, CHROME_ROOT, "root", "expected object");
  }
  if (value._schema_version !== "1.0.0") {
    throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, CHROME_ROOT, "_schema_version",
      `expected 1.0.0, got ${JSON.stringify(value._schema_version)}`);
  }
  const site_id = requireNonBlankString(value, "site_id", siteId, CHROME_ROOT);

  const navLabels = value.nav_labels;
  if (!isRecord(navLabels)) {
    throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, CHROME_ROOT, "nav_labels",
      navLabels === undefined ? "missing" : `expected object, got ${Array.isArray(navLabels) ? "array" : typeof navLabels}`);
  }
  if (rootRoutes !== undefined) {
    const roots = new Set(rootRoutes);
    for (const route of rootRoutes) {
      if (!(route in navLabels)) {
        throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, route, `nav_labels:${route}`, "missing label for section root");
      }
    }
    for (const route of Object.keys(navLabels)) {
      if (!roots.has(route)) {
        throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, route, `nav_labels:${route}`, "label for non-root route");
      }
    }
  }
  const nav_labels: Record<string, string> = Object.fromEntries(
    Object.entries(navLabels).map(([route, label]) => [
      route,
      requireLabel(requireNonBlankString(navLabels, route, siteId, route), `nav_labels:${route}`, siteId, route),
    ]),
  );

  const menu_label = requireLabel(requireNonBlankString(value, "menu_label", siteId, CHROME_ROOT), "menu_label", siteId, CHROME_ROOT);

  const notFound = value.not_found;
  if (!isRecord(notFound)) {
    throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, CHROME_ROOT, "not_found",
      notFound === undefined ? "missing" : `expected object, got ${Array.isArray(notFound) ? "array" : typeof notFound}`);
  }
  const not_found: ChromeNotFound = {
    heading: requireNonBlankString(notFound, "heading", siteId, CHROME_ROOT),
    body: requireNonBlankString(notFound, "body", siteId, CHROME_ROOT),
    return_link: requireNonBlankString(notFound, "return_link", siteId, CHROME_ROOT),
  };

  const footer_line = requireNonBlankString(value, "footer_line", siteId, CHROME_ROOT);

  const chrome: ChromeJson = { _schema_version: "1.0.0", site_id, nav_labels, menu_label, not_found, footer_line };
  const strapline = value.strapline;
  if (strapline !== undefined) {
    if (typeof strapline !== "string" || strapline.trim().length === 0) {
      throw new ChromeCopyHalt("CHROME_COPY_INVALID", siteId, CHROME_ROOT, "strapline",
        typeof strapline === "string" ? "blank" : `expected string, got ${typeof strapline}`);
    }
    chrome.strapline = strapline;
  }
  return chrome;
}

export function chromeStrings(c: ChromeJson): { field: string; value: string }[] {
  const strings = [
    ...Object.entries(c.nav_labels).map(([route, value]) => ({ field: `nav_labels:${route}`, value })),
    { field: "menu_label", value: c.menu_label },
    { field: "not_found.heading", value: c.not_found.heading },
    { field: "not_found.body", value: c.not_found.body },
    { field: "not_found.return_link", value: c.not_found.return_link },
    { field: "footer_line", value: c.footer_line },
  ];
  return c.strapline === undefined ? strings : [...strings, { field: "strapline", value: c.strapline }];
}
