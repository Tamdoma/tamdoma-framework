/**
 * offer-registry.ts -- block renderer registry entries for an offer, shared by
 * build-seed (first offer, whole registry) and add-offer (later offers, entries
 * added to the existing src/emdash/block-registry.ts).
 */

import { existsSync } from "node:fs";
import path from "node:path";
import { toSchemaSlug } from "../../../dev-build-astro/kit/emdash/schema-slug";
import type { BlockMapRow } from "./block-mapping";
import { CodedError, sectionRole, type CompositionSection } from "./offer-content";

const REGISTRY_CLOSE = "} satisfies Record<string, Component>;";

export function toCompImportName(component: string): string {
  return component.split(/[-_]/).map((part: string): string => part.slice(0, 1).toUpperCase() + part.slice(1)).join("");
}

export interface OfferRegistryInput {
  offerSlug: string;
  sections: readonly CompositionSection[];
  rows: ReadonlyMap<string, BlockMapRow>;
  /** Composition file label used in error messages, e.g. "custom/spring-sale.json". */
  file: string;
}

/** Registry key -> component for each non-hero section: `<schema slug>_<block type>`. The hero key is not an offer key. */
export function offerRegistryEntries(input: OfferRegistryInput): Map<string, string> {
  const entries = new Map<string, string>();
  for (const section of input.sections) {
    const role = sectionRole(section, input.file);
    if (role === "hero") continue;
    const row = input.rows.get(role);
    if (row === undefined) throw new CodedError("ROLE_UNMAPPED", input.file + " role " + JSON.stringify(role) + " has no block map row");
    if (row.blockType === null) continue;
    const key = toSchemaSlug(input.offerSlug) + "_" + toSchemaSlug(row.blockType);
    if (typeof section.component !== "string" || section.component.length === 0) {
      throw new CodedError("BLOCK_RENDERER_MISSING", "block type '" + key + "' has no composition component mapping");
    }
    if (!entries.has(key)) entries.set(key, section.component);
  }
  return entries;
}

/** Throws BLOCK_RENDERER_MISSING for the first entry whose component file is not in src/components. */
export function assertComponentFiles(projectDir: string, entries: ReadonlyMap<string, string>): void {
  for (const [key, comp] of entries) {
    if (!existsSync(path.join(projectDir, "src", "components", comp + ".astro"))) {
      throw new CodedError("BLOCK_RENDERER_MISSING", "block type '" + key + "' maps to missing component file src/components/" + comp + ".astro");
    }
  }
}

/**
 * Registry source with the entries whose key is not in `existingKeys` added: the
 * component import when the file does not import it yet, then the key lines before
 * the closing brace. Everything else stays byte for byte.
 */
export function addRegistryEntries(source: string, entries: ReadonlyMap<string, string>, existingKeys: ReadonlySet<string>): string {
  const fresh = [...entries].filter(([key]) => !existingKeys.has(key)).sort(([a], [b]) => (a < b ? -1 : 1));
  if (fresh.length === 0) return source;
  if (!source.includes(REGISTRY_CLOSE)) {
    throw new CodedError("REGISTRY_ANCHOR_MISSING", "block-registry.ts has no '" + REGISTRY_CLOSE + "' line to add the offer entries before");
  }
  const importLine = (comp: string): RegExp => new RegExp("^import (\\w+) from '\\.\\./components/" + comp + "\\.astro';$", "m");
  const names = new Map<string, string>();
  const newImports: string[] = [];
  for (const comp of new Set(fresh.map(([, component]) => component))) {
    const existing = importLine(comp).exec(source);
    names.set(comp, existing?.[1] ?? toCompImportName(comp));
    if (existing === null) newImports.push("import " + toCompImportName(comp) + " from '../components/" + comp + ".astro';");
  }
  const withImports =
    newImports.length === 0
      ? source
      : source.replace(/^import .+;$(?![\s\S]*^import .+;$)/m, (last: string) => last + "\n" + newImports.join("\n"));
  const keyLines = fresh.map(([key, comp]) => "  " + key + ": " + (names.get(comp) as string) + ",\n").join("");
  return withImports.replace(REGISTRY_CLOSE, () => keyLines + REGISTRY_CLOSE);
}
