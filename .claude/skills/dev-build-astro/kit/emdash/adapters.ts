/**
 * Emdash-to-kit contract adapters (content-model 2a, composition-data-v1).
 * Copied into consumer projects at src/emdash/adapters.ts.
 * They rebuild the static src/data shapes the kit components already take:
 * menu -> src/data/shared/navigation.json, site entry -> site-chrome.json,
 * block -> section props, pages entry -> hero props.
 */

import { getSeoMeta, type SeoMeta } from "emdash";
// JSON module types widen strings; the file is written by conversion and
// always matches the contract shape.
import staticBuildJson from "./static-build.json";

/** Menu item as getMenu/getMenuWithCacheHint returns it (resolved URL). */
export interface EmdashMenuItem {
  id: string;
  label: string;
  url: string;
  cssClasses?: string;
  children: EmdashMenuItem[];
}

export interface EmdashMenu {
  id: string;
  name: string;
  label: string;
  items: EmdashMenuItem[];
  locale: string;
  translationGroup: string | null;
}

/** Loader-shaped entry whose data carries the system fields. */
export interface EmdashEntry {
  id: string;
  data: Record<string, unknown>;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface DropdownGroup {
  header: string;
  headerClickable: boolean;
  headerHref?: string;
  items: NavLink[];
}

export interface MegaMenuCategory {
  label: string;
  featured: boolean;
  items: NavLink[];
}

export type NavigationItem =
  | { type: "link"; label: string; href: string }
  | { type: "cta"; label: string; href: string }
  | { type: "dropdown"; label: string; href?: string; groups: DropdownGroup[] }
  | { type: "mega-menu"; label: string; href?: string; categories: MegaMenuCategory[] };

/** The src/data/shared/navigation.json shape typed-header-template consumes. */
export interface NavigationSpec {
  logo?: { src?: string; alt: string; href?: string; text?: string };
  desktop: { items: NavigationItem[] };
}

export interface SiteChrome {
  header?: unknown;
  footer?: unknown;
  logo?: unknown;
  contact?: unknown;
}

export type SectionProps = Record<string, unknown>;

export interface HeroProps {
  eyebrow?: string;
  heading?: string;
  subheadline?: string;
  body?: string;
  ctaText?: string;
  ctaHref?: string;
  [key: string]: unknown;
}

/**
 * Menu cssClasses tokens recording navigation.json rendering intent.
 * EmDash menu items carry no rendering-type field the loader returns, so
 * conversion writes these classes on seed items and getMenu hands them back
 * as cssClasses. NavPanels still wins when both are present.
 */
export const NAV_CTA_CLASS = "nav-cta";
export const NAV_MEGA_MENU_CLASS = "nav-mega-menu";
export const NAV_MEGA_FEATURED_CLASS = "nav-mega-featured";

const hasClass = (item: EmdashMenuItem, name: string): boolean =>
  (item.cssClasses ?? "").split(/\s+/).includes(name);

/**
 * Recorded rendering intent per menu item ID. The conversion records which
 * navigation.json item type an item came from ("cta", "dropdown" or
 * "mega-menu") through the cssClasses tokens above; dropdown groups and
 * mega-menu categories are derived from the item's children, and panel
 * content components (the comp-dropdown and comp-mega-menu family) render
 * them as before. An entry keyed by the runtime item id overrides classes.
 */
export type NavPanels = Record<string, { type: "cta" | "dropdown" | "mega-menu" }>;

const toNavLink = (item: EmdashMenuItem): NavLink => ({ label: item.label, href: item.url });

const toDropdownGroup = (item: EmdashMenuItem): DropdownGroup => ({
  header: item.label,
  headerClickable: item.url !== "#",
  ...(item.url === "#" ? {} : { headerHref: item.url }),
  items: item.children.map(toNavLink),
});

const toMegaMenuCategory = (item: EmdashMenuItem): MegaMenuCategory => ({
  label: item.label,
  featured: hasClass(item, NAV_MEGA_FEATURED_CLASS),
  items: item.children.map(toNavLink),
});

const itemIntent = (item: EmdashMenuItem, panels: NavPanels): "cta" | "dropdown" | "mega-menu" | "link" => {
  const panel = panels[item.id];
  if (panel !== undefined) return panel.type;
  if (hasClass(item, NAV_CTA_CLASS)) return "cta";
  if (hasClass(item, NAV_MEGA_MENU_CLASS)) return "mega-menu";
  return item.children.length > 0 ? "dropdown" : "link";
};

const toNavigationItem = (item: EmdashMenuItem, panels: NavPanels): NavigationItem => {
  const intent = itemIntent(item, panels);
  if (intent === "cta") return { type: "cta", label: item.label, href: item.url };
  const href = item.url === "#" ? {} : { href: item.url };
  if (intent === "mega-menu") {
    return {
      type: "mega-menu",
      label: item.label,
      ...href,
      categories: item.children.map(toMegaMenuCategory),
    };
  }
  if (intent === "dropdown") {
    return {
      type: "dropdown",
      label: item.label,
      ...href,
      groups: item.children.map(toDropdownGroup),
    };
  }
  return { type: "link", label: item.label, href: item.url };
};

/** Rebuilds the src/data/shared/navigation.json shape from a resolved menu. */
export function menuToNavigation(menu: EmdashMenu, panels: NavPanels): NavigationSpec {
  return { desktop: { items: menu.items.map((item) => toNavigationItem(item, panels)) } };
}

/** The site entry's data fields, limited to the four site-chrome keys. */
export function siteEntryToChrome(entry: EmdashEntry): SiteChrome {
  const chrome: SiteChrome = {};
  for (const key of ["header", "footer", "logo", "contact"] as const) {
    const value = entry.data[key];
    if (value !== undefined) chrome[key] = value;
  }
  return chrome;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * EmDash field slugs are snake_case while composition-data-v1 section props
 * are camelCase; output keys translate ("cta_text" -> "ctaText").
 */
const toCamelCase = (key: string): string =>
  key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/** camelCase prop name to snake_case field slug ("ctaText" -> "cta_text"). */
const toFieldSlug = (key: string): string =>
  key.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());

/** Internal media file route the /_image delivery URL wraps. */
const MEDIA_FILE_ROUTE_PREFIX = "/_emdash/api/media/file/";

const staticBuild = staticBuildJson as {
  trailing_slash: "never" | "always";
  title_form: "suffixed" | "bare";
};

type KitSeoContent = Parameters<typeof getSeoMeta>[0];

/**
 * getSeoMeta carrying the static build's title and noindex policies. The
 * site title suffix applies only when the static build's titles carried
 * it (title_form "suffixed"); a "bare" static build drops it. An entry
 * whose seo fold is noindexed answers robots "noindex" with no canonical
 * at all, even when a canonical was written on the entry (the layout
 * renders canonical only when seo.canonical is set).
 */
export function kitSeoMeta(
  content: KitSeoContent,
  options: Parameters<typeof getSeoMeta>[1],
): SeoMeta {
  const seo = getSeoMeta(content, {
    ...options,
    siteTitle: staticBuild.title_form === "suffixed" ? options?.siteTitle : undefined,
  });
  const fold = content.seo ?? content.data.seo;
  if (fold?.noIndex === true) return { ...seo, canonical: null, robots: "noindex" };
  return seo;
}

/** The /_image delivery URL for an internal media file route. */
const imageDeliverySrc = (fileRoute: string): string =>
  `/_image?href=${encodeURIComponent(fileRoute)}&w=1920&f=webp&q=80`;

const withAlt = (value: unknown, alt: unknown): unknown => {
  if (value === null || value === undefined) return value;
  if (isRecord(value)) {
    // Saved local media carries meta.storageKey; the /_image route delivers it
    // from the public file route. A src is added only in that case -- bare
    // { id } records stay untouched so unresolved values render the same
    // placeholder the loader would.
    const meta = isRecord(value.meta) ? value.meta : {};
    const storageKey = typeof meta.storageKey === "string" ? meta.storageKey : "";
    const src =
      typeof value.src !== "string" && storageKey !== ""
        ? imageDeliverySrc(`${MEDIA_FILE_ROUTE_PREFIX}${encodeURIComponent(storageKey)}`)
        : undefined;
    return { ...value, alt, ...(src === undefined ? null : { src }) };
  }
  if (typeof value === "string") {
    // Stored string images may already be the file route; deliver those through
    // /_image too. Everything else (already transformed, absolute) passes through.
    return { src: value.startsWith(MEDIA_FILE_ROUTE_PREFIX) ? imageDeliverySrc(value) : value, alt };
  }
  return { alt };
};

/**
 * Folds one stored object (block or repeater row): _type/_key are dropped,
 * every "<field>_alt" sibling folds into <field> as image alt (a stored
 * object gains alt; a bare string becomes { src, alt }; null/undefined pass
 * through), array values recurse per row so repeater sub-fields fold and
 * translate too, and each output key translates to camelCase.
 */
const foldFields = (source: Record<string, unknown>): SectionProps => {
  const props: SectionProps = {};
  for (const [key, value] of Object.entries(source)) {
    if (key === "_type" || key === "_key" || key.endsWith("_alt")) continue;
    if (Array.isArray(value)) {
      props[toCamelCase(key)] = value.map((item) => (isRecord(item) ? foldFields(item) : item));
      continue;
    }
    const alt = source[`${key}_alt`];
    props[toCamelCase(key)] = alt !== undefined ? withAlt(value, alt) : value;
  }
  return props;
};

/**
 * Unpacks a child-listing block's flat `groups` rows back into the static
 * `groups[{heading, items[]}]` shape, by order: a non-empty heading starts
 * a group (adjacent equal headings stay separate groups), a blank or
 * missing heading continues the current one, and the start marker is
 * stripped from child rows. A first row with no heading is an invalid
 * listing and throws instead of rendering a partial list.
 */
const unpackChildListingGroups = (type: string, rows: unknown[]): Array<Record<string, unknown>> => {
  const groups: Array<Record<string, unknown>> = [];
  for (const row of rows) {
    if (!isRecord(row)) {
      throw new Error(`invalid child_listing listing in block "${type}": groups row is not an object`);
    }
    const { heading, ...item } = row;
    if (typeof heading === "string" && heading.trim().length > 0) {
      groups.push({ heading, items: [item] });
      continue;
    }
    const current = groups[groups.length - 1];
    if (current === undefined) {
      throw new Error(`invalid child_listing listing in block "${type}": first groups row has no heading`);
    }
    (current["items"] as Array<Record<string, unknown>>).push(item);
  }
  return groups;
};

/**
 * One block's props for its registry component (see foldFields). For a
 * child-listing block type — bare `child_listing`, or exactly
 * `<offerCollectionSlug>_child_listing` when an offer route passes its
 * collection slug — `groups` rows unpack into nested groups. Every other
 * block keeps its folded props unchanged, groups repeater included.
 */
export function blockToSectionProps(block: Record<string, unknown>, offerCollectionSlug?: string): SectionProps {
  const type = typeof block["_type"] === "string" ? block["_type"] : "";
  const props = foldFields(block);
  const childListing =
    type === "child_listing" || (offerCollectionSlug !== undefined && type === `${offerCollectionSlug}_child_listing`);
  if (!childListing || !Array.isArray(props["groups"])) return props;
  props["groups"] = unpackChildListingGroups(type, props["groups"] as unknown[]);
  return props;
}

const HERO_FIELDS = [
  "eyebrow",
  "heading",
  "subheadline",
  "body",
  "ctaText",
  "ctaHref",
] as const;

/** Both spellings a fixed hero field may carry in entry data. */
const HERO_FIELD_KEYS = new Set<string>(
  HERO_FIELDS.flatMap((field) => [field, toFieldSlug(field)]),
);

/**
 * The fixed hero fields off a pages entry, read under either spelling
 * (snake_case field slug or camelCase prop name). Other *_suffixed image
 * fields on the entry data pass through with their _alt sibling folded in
 * and the key translated to camelCase.
 */
export function heroFromEntry(entry: EmdashEntry): HeroProps {
  const hero: HeroProps = {};
  for (const field of HERO_FIELDS) {
    const value = entry.data[field] ?? entry.data[toFieldSlug(field)];
    if (value !== undefined) hero[field] = value as string;
  }
  for (const [key, value] of Object.entries(entry.data)) {
    if (key.endsWith("_alt")) continue;
    const alt = entry.data[`${key}_alt`];
    if (alt === undefined || HERO_FIELD_KEYS.has(key)) continue;
    hero[toCamelCase(key)] = withAlt(value, alt);
  }
  return hero;
}
