// Verifies required schema.org properties on named routes of a built site.
// Reads the type lists and incomplete_entity required properties from
// test-audit-technical-seo's schema-value-rules.yaml (read-only), walks the
// JSON-LD of every named route's built HTML, merges same-page nodes sharing an
// @id, and exits non-zero naming route, type and missing property for each
// business-typed node lacking a required property (empty counts as missing).
// Routes not named are not checked. A named route with no built file or an
// unparseable JSON-LD block are findings. Routes accept source-derived
// spellings and explicit public paths alike: the input percent-decodes, the
// record base strips when the input is or carries it, and where flat and
// nested files coexist the build format picks the page the input names.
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

// A named route resolves to the one page it names. The input percent-
// decodes (raw inputs decode to themselves; malformed sequences stay raw)
// because explicit targets may name the public URL path while filenames
// stay raw. The record base strips exactly when the input is the base or
// carries it as a prefix: inputs are read as public paths, so there is no
// literal fallback and based routes resolve independently. The base itself
// strips to the root homepage. Where both file shapes coexist, the build
// format discriminates: source pages emit flat under format file and nested
// under format directory, so the other shape can only be a public/ copy
// the input never names; a legacy record without format selects the flat
// file, the kit shape those projects build with. Non-colliding single files
// resolve in either shape.
const readRecordPolicy = (distRoot: string): { base: string | null; format: string | null } => {
  try {
    const record = JSON.parse(fs.readFileSync(path.join(distRoot, ".build-origin.json"), "utf8")) as {
      base?: unknown;
      format?: unknown;
    };
    const rawBase = typeof record.base === "string" ? record.base.replace(/^\/+/, "").replace(/\/+$/, "") : "";
    return {
      base: rawBase === "" ? null : `/${rawBase}`,
      format: typeof record.format === "string" && record.format !== "" ? record.format : null,
    };
  } catch {
    return { base: null, format: null };
  }
};

const resolveRouteFiles = (distRoot: string, route: string, policy: { base: string | null; format: string | null }): string[] => {
  let decoded = route;
  try {
    decoded = decodeURIComponent(route);
  } catch {
    // malformed percent sequences stay raw; the filesystem lookup decides
  }
  const clean = path.posix.normalize(decoded);
  if (clean.split("/").includes("..")) return [];
  let stem = clean.replace(/^\/+/, "").replace(/\/+$/, "");
  if (policy.base !== null) {
    if (clean === policy.base || clean === `${policy.base}/`) {
      stem = "";
    } else if (clean.startsWith(`${policy.base}/`)) {
      stem = clean.slice(policy.base.length + 1).replace(/\/+$/, "");
    }
  }
  if (stem === "") {
    const index = path.join(distRoot, "index.html");
    return fs.existsSync(index) ? [index] : [];
  }
  const flat = path.join(distRoot, `${stem}.html`);
  const nested = path.join(distRoot, stem, "index.html");
  const flatExists = fs.existsSync(flat);
  const nestedExists = fs.existsSync(nested);
  if (flatExists && nestedExists) {
    return [policy.format === "directory" ? nested : flat];
  }
  if (flatExists) return [flat];
  if (nestedExists) return [nested];
  return [];
};

const verifyRouteSchemaRequired = (distRoot: string, routes: string[]): string[] => {
  const findings: string[] = [];
  const rules = readRules();

  if (!fs.existsSync(distRoot)) {
    return [`DIST_DIR_MISSING:${distRoot}`];
  }

  const policy = readRecordPolicy(distRoot);
  for (const route of [...new Set(routes)]) {
    const htmlFiles = resolveRouteFiles(distRoot, route, policy);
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
