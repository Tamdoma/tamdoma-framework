/**
 * Label expectation derivation for acceptance-labels (pure except file reads).
 *
 * Derives working-language expectations from the converted project instead of
 * hardcoded strings: language via build-seed detectLang, catalog via
 * loadLabelCatalog, collections/fields/options/block labels from
 * seed\/seed.json (fallback .emdash\/seed.json), block slugs filtered by
 * src\/emdash\/block-registry.ts when present. Field, block and kind labels
 * resolve through the catalog chain (conversion writes seed labels from the
 * catalog, so the catalog is the one truth); collection labels stay seed-first
 * because conversion derives them from route families. Block label lookup is
 * membership-driven, never slug-guessed: after the catalog chain misses on
 * the full slug, a slug in a non-offer collection's blocks
 * validation.allowedTypes is ungrouped (conversion fell back to humanizing
 * the block type, so the derivation humanizes the full slug); a slug in an
 * offer collection's (group \"Offers\") allowedTypes strips that
 * collection's longest matching slug prefix and reruns the catalog chain on
 * the base, humanizing the base when the chain misses again. A slug no
 * collection carries membership for (synthetic seeds without validation)
 * falls back to stripping the longest matching offer prefix, else the full
 * slug. Select options derive from the catalog kind-standard\/kind-landing
 * keys exactly as conversion writes them, then every top-level string kind
 * value of src\/data\/pages\/*.json in sorted-filename order, deduped and
 * skipping the two defaults: composition-maps is an independent conversion
 * input (--composition-maps) whose path the derivation cannot know, while
 * page data is project-fixed and offer data is structurally excluded under
 * src\/offers\/. Recorded limitations: append order follows data filenames,
 * not the producer's composition-filename order — exact whenever a project
 * has at most one custom kind — and kinds of template-driven pages are
 * scanned though the producer does not append them. Missing seed or
 * pages\/kind fails fast; missing optional fields (content\/blocks\/cta_text)
 * are skipped for smaller schemas.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { readRegistryKeys } from "../../../dev-build-astro/scripts/verify-emdash-seed";
import { humanizeLabel, loadLabelCatalog, normalizeLang, type LabelCatalog } from "./labels";

export interface ExpectedLabels {
  blockLabels: string[];
  fieldLabels: string[];
  collections: string[];
  selectOptions: string[];
  kindLabel: string;
  lang: string;
}

interface SeedField {
  slug: string;
  label?: unknown;
  validation?: { options?: unknown; allowedTypes?: unknown };
}

interface SeedCollection {
  slug: string;
  label?: unknown;
  group?: unknown;
  fields?: SeedField[];
}

interface SeedBlockType {
  slug: string;
  label?: unknown;
}

interface SeedDoc {
  collections?: SeedCollection[];
  blockTypes?: SeedBlockType[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asSeedDoc(raw: unknown): SeedDoc {
  if (!isRecord(raw)) return {};
  const collections: SeedCollection[] = [];
  if (Array.isArray(raw["collections"])) {
    for (const entry of raw["collections"] as unknown[]) {
      if (!isRecord(entry) || typeof entry["slug"] !== "string") continue;
      const fields: SeedField[] = [];
      if (Array.isArray(entry["fields"])) {
        for (const field of entry["fields"] as unknown[]) {
          if (!isRecord(field) || typeof field["slug"] !== "string") continue;
          const validation: { options?: unknown; allowedTypes?: unknown } | undefined = isRecord(field["validation"])
            ? {
                options: (field["validation"] as Record<string, unknown>)["options"],
                allowedTypes: (field["validation"] as Record<string, unknown>)["allowedTypes"],
              }
            : undefined;
          fields.push({ slug: field["slug"] as string, label: field["label"], ...(validation === undefined ? {} : { validation }) });
        }
      }
      collections.push({ slug: entry["slug"] as string, label: entry["label"], group: entry["group"], fields });
    }
  }
  const blockTypes: SeedBlockType[] = [];
  if (Array.isArray(raw["blockTypes"])) {
    for (const entry of raw["blockTypes"] as unknown[]) {
      if (!isRecord(entry) || typeof entry["slug"] !== "string") continue;
      blockTypes.push({ slug: entry["slug"] as string, label: entry["label"] });
    }
  }
  return { collections, blockTypes };
}

/**
 * Working language, copied from build-seed.ts detectLang (BaseLayout lang=,
 * then dist-static\/dist html lang, else en). Follow conversion, do not guess.
 */
function detectWorkingLang(projectDir: string): string {
  const layoutPath: string = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  if (existsSync(layoutPath)) {
    const layout: string = readFileSync(layoutPath, "utf8");
    const def: RegExpExecArray | null = /lang\s*=\s*["']([A-Za-z-]+)["']/.exec(layout);
    if (def !== null && def[1] !== undefined) return (def[1] as string).split(/[-_]/)[0] as string;
    const tag: RegExpExecArray | null = /<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/.exec(layout);
    if (tag !== null && tag[1] !== undefined) return (tag[1] as string).split(/[-_]/)[0] as string;
  }
  for (const dir of [path.join(projectDir, "dist-static"), path.join(projectDir, "dist")]) {
    if (!existsSync(dir)) continue;
    const walk = (d: string): string | null => {
      for (const entry of readdirSync(d, { withFileTypes: true })) {
        const full: string = path.join(d, entry.name);
        if (entry.isDirectory()) {
          const hit: string | null = walk(full);
          if (hit !== null) return hit;
        } else if (entry.isFile() && entry.name.endsWith(".html")) {
          const found: RegExpExecArray | null = /<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/.exec(readFileSync(full, "utf8"));
          if (found !== null && found[1] !== undefined) return (found[1] as string).split(/[-_]/)[0] as string;
        }
      }
      return null;
    };
    const hit: string | null = walk(dir);
    if (hit !== null) return hit;
  }
  return "en";
}

function readSeedDoc(projectDir: string): SeedDoc {
  const candidates: string[] = [path.join(projectDir, "seed", "seed.json"), path.join(projectDir, ".emdash", "seed.json")];
  for (const candidate of candidates) {
    if (!existsSync(candidate)) continue;
    const raw: unknown = JSON.parse(readFileSync(candidate, "utf8")) as unknown;
    return asSeedDoc(raw);
  }
  throw new Error("LABEL_EXPECTATIONS_NO_SEED: no seed\/seed.json or .emdash\/seed.json in " + JSON.stringify(projectDir));
}

function readRegistrySlugs(projectDir: string): Set<string> | null {
  const registryPath: string = path.join(projectDir, "src", "emdash", "block-registry.ts");
  if (!existsSync(registryPath)) return null;
  return readRegistryKeys(registryPath);
}

function labelOrCatalog(catalog: LabelCatalog, slug: string, seedLabel: unknown): string {
  if (typeof seedLabel === "string" && seedLabel.length > 0) return seedLabel;
  return catalogLabel(catalog, slug);
}

function catalogLookup(catalog: LabelCatalog, slug: string): string | null {
  const hyphen: string = slug.replace(/_/g, "-");
  const camel: string = slug.replace(/_([a-z])/g, (_match: string, c: string): string => c.toUpperCase());
  return catalog[slug] ?? catalog[hyphen] ?? catalog[camel] ?? null;
}

function catalogLabel(catalog: LabelCatalog, slug: string): string {
  return catalogLookup(catalog, slug) ?? humanizeLabel(slug);
}

/**
 * Project-data kind scan replacing the producer's composition scan:
 * composition-maps is an independent conversion input (--composition-maps)
 * whose path the derivation cannot know, so the independent in-project
 * source for project-defined kinds is src\/data\/pages\/*.json — offer data
 * lives under src\/offers\/ and is excluded structurally. Top-level string
 * kind values append in sorted-filename order, deduped against the options
 * already present (which holds the two catalog defaults, so values equal to
 * either default never duplicate). Non-string kinds stay skipped and an
 * absent data dir contributes nothing.
 */
function appendDataKindOptions(projectDir: string, baseOptions: string[]): string[] {
  const dataDir: string = path.join(projectDir, "src", "data", "pages");
  if (!existsSync(dataDir)) return baseOptions;
  const options: string[] = [...baseOptions];
  const files: string[] = readdirSync(dataDir).filter((f: string): boolean => f.endsWith(".json")).sort();
  for (const file of files) {
    const doc: unknown = JSON.parse(readFileSync(path.join(dataDir, file), "utf8"));
    if (!isRecord(doc)) continue;
    const kind: unknown = doc["kind"];
    if (typeof kind !== "string") continue;
    if (!options.includes(kind)) options.push(kind);
  }
  return options;
}

export function deriveExpectedLabels(projectRoot: string): ExpectedLabels {
  const projectDir: string = path.resolve(projectRoot);
  const lang: string = normalizeLang(detectWorkingLang(projectDir));
  const catalog: LabelCatalog = loadLabelCatalog(lang);
  const seed: SeedDoc = readSeedDoc(projectDir);
  const collections: SeedCollection[] = seed.collections ?? [];
  if (collections.length === 0) {
    throw new Error("LABEL_EXPECTATIONS_NO_COLLECTIONS: seed lists no collections in " + JSON.stringify(projectDir));
  }
  const collectionLabels: string[] = collections.map((c: SeedCollection): string => labelOrCatalog(catalog, c.slug, c.label));

  const registry: Set<string> | null = readRegistrySlugs(projectDir);
  let blocks: SeedBlockType[] = seed.blockTypes ?? [];
  if (registry !== null) {
    const filtered: SeedBlockType[] = blocks.filter((b: SeedBlockType): boolean => registry.has(b.slug));
    if (blocks.length > 0 && filtered.length === 0) {
      throw new Error("LABEL_EXPECTATIONS_REGISTRY_MISMATCH: seed block types have no registry renderer in " + JSON.stringify(projectDir));
    }
    blocks = filtered;
  }
  // Block ownership is provenance the seed itself carries: every
  // collection's blocks field lists its allowedTypes — non-offer collections
  // the ungrouped slugs, offer collections only their prefixed slugs. The
  // catalog chain runs on the full slug first; on a miss the membership
  // decides: ungrouped membership means conversion humanized the block type,
  // offer membership strips the owning collection's longest matching prefix
  // and chains the base. Only when no collection carries membership for the
  // slug at all (synthetic seeds without validation) does the strip-on-prefix
  // guess apply.
  const offerSlugs: string[] = collections
    .filter((c: SeedCollection): boolean => c.group === "Offers")
    .map((c: SeedCollection): string => c.slug)
    .sort((a: string, b: string): number => b.length - a.length);
  const ungroupedMembership: Set<string> = new Set<string>();
  const offerMembership: Array<{ slug: string; allowedTypes: string[] }> = [];
  for (const collection of collections) {
    for (const field of collection.fields ?? []) {
      if (field.slug !== "blocks") continue;
      const allowedRaw: unknown = field.validation?.allowedTypes;
      if (!Array.isArray(allowedRaw)) continue;
      const slugs: string[] = (allowedRaw as unknown[]).filter((v: unknown): v is string => typeof v === "string");
      if (collection.group === "Offers") {
        offerMembership.push({ slug: collection.slug, allowedTypes: slugs });
      } else {
        for (const allowed of slugs) ungroupedMembership.add(allowed);
      }
    }
  }
  offerMembership.sort((a: { slug: string }, b: { slug: string }): number => b.slug.length - a.slug.length);
  const chainOnBase = (base: string): string => catalogLookup(catalog, base) ?? humanizeLabel(base);
  const blockLabel = (slug: string): string => {
    const direct: string | null = catalogLookup(catalog, slug);
    if (direct !== null) return direct;
    if (ungroupedMembership.has(slug)) return humanizeLabel(slug);
    const owner: { slug: string; allowedTypes: string[] } | undefined = offerMembership.find(
      (m: { slug: string; allowedTypes: string[] }): boolean => m.allowedTypes.includes(slug),
    );
    if (owner !== undefined) {
      const prefix: string = owner.slug + "_";
      if (slug.startsWith(prefix) && slug.length > prefix.length) {
        return chainOnBase(slug.slice(prefix.length));
      }
      return humanizeLabel(slug);
    }
    for (const offerSlug of offerSlugs) {
      const prefix: string = offerSlug + "_";
      if (slug.startsWith(prefix) && slug.length > prefix.length) {
        const remainder: string = slug.slice(prefix.length);
        return catalogLookup(catalog, remainder) ?? humanizeLabel(remainder);
      }
    }
    return humanizeLabel(slug);
  };
  const blockLabels: string[] = blocks.map((b: SeedBlockType): string => blockLabel(b.slug));

  const pages: SeedCollection | undefined = collections.find((c: SeedCollection): boolean => c.slug === "pages");
  if (pages === undefined) {
    throw new Error("LABEL_EXPECTATIONS_NO_PAGES: seed has no pages collection in " + JSON.stringify(projectDir));
  }
  const fields: SeedField[] = pages.fields ?? [];
  const bySlug = new Map<string, SeedField>();
  for (const field of fields) bySlug.set(field.slug, field);

  const fieldSlugs: string[] = ["title", "kind", "content", "blocks", "cta_text"];
  const fieldLabels: string[] = [];
  for (const slug of fieldSlugs) {
    const field: SeedField | undefined = bySlug.get(slug);
    if (field === undefined) {
      if (slug === "title" || slug === "kind") {
        throw new Error("LABEL_EXPECTATIONS_NO_FIELD: pages seed missing required field " + JSON.stringify(slug));
      }
      continue;
    }
    fieldLabels.push(catalogLabel(catalog, slug));
  }

  const kindField: SeedField | undefined = bySlug.get("kind") as SeedField | undefined;
  const optionsRaw: unknown = (kindField as SeedField).validation?.options;
  if (!Array.isArray(optionsRaw)) {
    throw new Error("LABEL_EXPECTATIONS_NO_OPTIONS: pages kind field has no validation.options array");
  }
  if (optionsRaw.length === 0) {
    throw new Error("LABEL_EXPECTATIONS_NO_OPTIONS: pages kind field lists zero options");
  }
  // Conversion writes the two catalog values first and appends custom kind
  // strings after them; echoing the seed validation would make a wrong seed
  // satisfy the checker, so the derivation repeats the catalog lookups and
  // independently scans the project-fixed page data for custom kinds.
  const selectOptions: string[] = appendDataKindOptions(projectDir, [
    catalog["kind-standard"] ?? humanizeLabel("kind-standard"),
    catalog["kind-landing"] ?? humanizeLabel("kind-landing"),
  ]);
  const kindLabel: string = catalogLabel(catalog, "kind");

  return { blockLabels, fieldLabels, collections: collectionLabels, selectOptions, kindLabel, lang };
}
