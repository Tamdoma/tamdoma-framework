// Verifies required schema.org properties on named routes of a built site.
// Reads the type lists and incomplete_entity required properties from
// test-audit-technical-seo's schema-value-rules.yaml (read-only), walks the
// JSON-LD of every named route's built HTML, merges same-page nodes sharing an
// @id, and exits non-zero naming route, type and missing property for each
// business-typed node lacking a required property (empty counts as missing).
// Routes not named are not checked. A named route with no built file or an
// unparseable JSON-LD block are findings. Routes accept source-derived
// spellings and explicit public paths alike: the input percent-decodes, the
// record base strips when the input carries it, and every matching file
// (both x.html and x/index.html where they coexist) is checked, so the join
// needs no URL-policy fields and works for every build-record writer era.
// Finding lines report the route exactly as the operator named it.
//
// usage: bun verify-schema-required.ts <dist> <route>...

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { parse } from "node-html-parser";
import { propertyListKey, readRules } from "../../test-audit-technical-seo/scripts/extract-schema-values";

const requireJs = createRequire(import.meta.url);

type HtmlNode = { querySelectorAll: (selector: string) => unknown[] };
type JsonLdObject = Record<string, unknown>;

const walker = requireJs("../../_shared/libraries/meta-slice/jsonld-walker.js") as {
  jsonLdNodes: (root: HtmlNode) => Array<{ text: string }>;
  parseJsonLd: (node: { text: string }, route: string) => unknown;
  arrayFromType: (value: unknown) => string[];
  collectObjects: (value: unknown, objects: JsonLdObject[]) => JsonLdObject[];
};

const isEmptyValue = (value: unknown): boolean => {
  if (typeof value === "string") return value === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object" && value !== null) return Object.keys(value).length === 0;
  return false;
};

interface EntityGroup {
  types: string[];
  // property name -> non-empty value present in at least one merged node
  present: Map<string, true>;
}

// Same-page nodes sharing an @id merge into one group: a reference stub such
// as worksFor {"@type":"MedicalClinic","@id":...} joins the full node that sits
// elsewhere on the page under the same @id, so its identity-only shape never
// fires. Nodes without an @id are their own group.
const groupEntities = (objects: JsonLdObject[]): EntityGroup[] => {
  const byId = new Map<string, EntityGroup>();
  const groups: EntityGroup[] = [];
  for (const object of objects) {
    const id = typeof object["@id"] === "string" ? (object["@id"] as string) : null;
    let group: EntityGroup | undefined;
    if (id !== null) {
      group = byId.get(id);
      if (group === undefined) {
        group = { types: [], present: new Map() };
        byId.set(id, group);
        groups.push(group);
      }
    } else {
      group = { types: [], present: new Map() };
      groups.push(group);
    }
    for (const type of walker.arrayFromType(object["@type"])) {
      if (!group.types.includes(type)) group.types.push(type);
    }
    for (const [name, value] of Object.entries(object)) {
      if (name === "@type" || name === "@id" || name === "@context") continue;
      if (!isEmptyValue(value)) group.present.set(name, true);
    }
  }
  return groups;
};

// A named route resolves to the first existing built file in shape order.
// Every stem maps to both file shapes because the build format picks one
// per page and public/ copies can place the other beside it: preferring one
// shape can read the wrong file, so every existing candidate is checked and
// a violation in any of them fails the route. The stem is percent-decoded
// (raw inputs decode to themselves; malformed sequences stay raw) because
// explicit targets may name the public URL path while filenames stay raw.
// The build record's base, present in every writer era, strips exactly when
// the input carries it: files never move into base-named directories, so a
// base-prefixed public path and its source-derived spelling resolve to the
// same files, while a genuinely missing deep route cannot be confused with
// an unrelated same-named page. An absent or unreadable record only means
// no stripping, never a failure.
const candidateFiles = (stem: string): string[] => {
  if (stem === "") return ["index.html"];
  return [`${stem}.html`, `${stem}/index.html`];
};

const readBase = (distRoot: string): string | null => {
  try {
    const record = JSON.parse(fs.readFileSync(path.join(distRoot, ".build-origin.json"), "utf8")) as { base?: unknown };
    if (typeof record.base !== "string" || record.base === "/" || record.base === "") return null;
    return `/${record.base.replace(/^\/+/, "").replace(/\/+$/, "")}/`;
  } catch {
    return null;
  }
};

const resolveRouteFiles = (distRoot: string, route: string, base: string | null): string[] => {
  let decoded = route;
  try {
    decoded = decodeURIComponent(route);
  } catch {
    // malformed percent sequences stay raw; the filesystem lookup decides
  }
  const clean = path.posix.normalize(decoded);
  if (clean.split("/").includes("..")) return [];
  const stem = clean.replace(/^\/+/, "").replace(/\/+$/, "");
  const stems: string[] = [stem];
  if (base !== null && clean.startsWith(base)) {
    const stripped = clean.slice(base.length - 1).replace(/^\/+/, "").replace(/\/+$/, "");
    if (stripped !== stem) stems.push(stripped);
  }
  const files = new Set<string>();
  for (const candidateStem of stems) {
    for (const candidate of candidateFiles(candidateStem)) {
      const absolute = path.join(distRoot, candidate);
      if (fs.existsSync(absolute)) files.add(absolute);
    }
  }
  return [...files].sort();
};

const verifyRouteSchemaRequired = (distRoot: string, routes: string[]): string[] => {
  const findings: string[] = [];
  const rules = readRules();

  if (!fs.existsSync(distRoot)) {
    return [`DIST_DIR_MISSING:${distRoot}`];
  }

  const base = readBase(distRoot);
  for (const route of [...new Set(routes)]) {
    const htmlFiles = resolveRouteFiles(distRoot, route, base);
    if (htmlFiles.length === 0) {
      findings.push(`SCHEMA_REQUIRED_ROUTE_MISSING:${route}`);
      continue;
    }

    const seen = new Set<string>();
    for (const htmlFile of htmlFiles) {
      const root = parse(fs.readFileSync(htmlFile, "utf8")) as unknown as HtmlNode;
      const objects: JsonLdObject[] = [];
      for (const node of walker.jsonLdNodes(root)) {
        const parsed = walker.parseJsonLd(node, route);
        if (typeof parsed === "object" && parsed !== null && "finding" in parsed) {
          findings.push((parsed as { finding: string }).finding);
          continue;
        }
        walker.collectObjects(parsed, objects);
      }

      for (const group of groupEntities(objects)) {
        const listKey = propertyListKey(group.types, rules);
        if (listKey === null) continue;
        const list = rules.incomplete_entity[listKey];
        if (typeof list !== "object" || list === null) continue;
        const reportType =
          group.types.find((type) => rules.business_types[listKey === "LocalBusiness" ? "local_business" : "organization"].includes(type)) ?? listKey;
        for (const property of list.required ?? []) {
          const line = `SCHEMA_INCOMPLETE_ENTITY:${route}:${reportType}.${property}`;
          if (!group.present.has(property) && !seen.has(line)) {
            seen.add(line);
            findings.push(line);
          }
        }
      }
    }
  }
  return findings;
};

if (import.meta.main) {
  const [dist, ...routes] = process.argv.slice(2);
  if (dist === undefined || routes.length === 0) {
    console.error("usage: bun verify-schema-required.ts <dist> <route>...");
    process.exit(2);
  }
  const findings = verifyRouteSchemaRequired(path.resolve(dist), routes);
  for (const finding of findings) console.error(finding);
  console.log(
    findings.length > 0
      ? `schema-required: ${findings.length} findings`
      : "schema-required: ok",
  );
  process.exit(findings.length > 0 ? 1 : 0);
}
