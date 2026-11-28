// Verifies required schema.org properties on named routes of a built site.
// Reads the type lists and incomplete_entity required properties from
// test-audit-technical-seo's schema-value-rules.yaml (read-only), walks the
// JSON-LD of every named route's built HTML, merges same-page nodes sharing an
// @id, and exits non-zero naming route, type and missing property for each
// business-typed node lacking a required property (empty counts as missing).
// Routes not named are not checked. A named route with no built file or an
// unparseable JSON-LD block are findings. Routes resolve to their built files
// by shape ('/x/' tries x/index.html then x.html, '/x' the reverse order):
// the file layout never carries the base prefix or the slash policy, so the
// join is independent of the build record and its writer version. Finding
// lines report the route exactly as the operator named it.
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
// Astro's file layout is a function of the source pages alone: the base
// prefix only lives in URLs and the format/trailing_slash policy only picks
// which of the two shapes a page takes, so the join needs neither the build
// record nor its policy. Slashed inputs prefer the index shape (what a
// directory-format build emits for them), unslashed inputs the flat shape;
// the other shape is the fallback both ways.
const resolveRouteFile = (distRoot: string, route: string): string | undefined => {
  const clean = path.posix.normalize(route);
  if (clean.split("/").includes("..")) return undefined;
  const rel = clean.replace(/^\/+/, "");
  const candidates: string[] =
    rel === ""
      ? ["index.html"]
      : clean.endsWith("/")
        ? [`${rel}index.html`, `${rel.slice(0, -1)}.html`]
        : [`${rel}.html`, `${rel}/index.html`];
  for (const candidate of candidates) {
    const absolute = path.join(distRoot, candidate);
    if (fs.existsSync(absolute)) return absolute;
  }
  return undefined;
};

const verifyRouteSchemaRequired = (distRoot: string, routes: string[]): string[] => {
  const findings: string[] = [];
  const rules = readRules();

  if (!fs.existsSync(distRoot)) {
    return [`DIST_DIR_MISSING:${distRoot}`];
  }

  for (const route of [...new Set(routes)]) {
    const htmlFile = resolveRouteFile(distRoot, route);
    if (htmlFile === undefined) {
      findings.push(`SCHEMA_REQUIRED_ROUTE_MISSING:${route}`);
      continue;
    }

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

    const seen = new Set<string>();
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
