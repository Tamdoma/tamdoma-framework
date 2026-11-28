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
// usage: bun verify-schema-required.ts <dist> <target>...
// targets: source page files (src/pages/x.astro) or public URL paths (/x/, /x)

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

// A named input resolves to the one page it names, and the two input forms
// keep their provenance. Inputs starting src/pages/ and ending in a page
// extension are source form: the stem drops the extension and a trailing
// /index, then resolves through Astro's emission rule — file emits every
// page flat, directory nested, preserve mirrors the source shape — so a
// source path never depends on the base or on colliding public spellings.
// Every other input is a public path: it percent-decodes (raw inputs decode
// to themselves; malformed sequences stay raw) and the record base strips
// exactly when the input is the base or carries it as a prefix, with no
// literal fallback, so based routes resolve independently and the base
// itself strips to the root homepage. Where both file shapes coexist, the
// build format discriminates the page the input names: flat wins under
// format file, nested under directory or preserve, and a legacy record
// without format selects the flat kit shape. Non-colliding single files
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

const SOURCE_PATTERN = /^src\/pages\/(.+)\.(astro|md|html)$/;
const PAGE_EXTENSIONS = ["astro", "md", "html"];

// The shape of the source file that emitted a stem: 'flat' for a
// page-shaped file, 'nested' for an index-shaped one. Under format
// preserve the emission mirrors this shape.
const shapeOfSource = (source: string): "flat" | "nested" | null => {
  const match = /^src\/pages\/(.+)\.(astro|md|html)$/.exec(source);
  if (match === null) return null;
  return match[1] === "index" || match[1].endsWith("/index") ? "nested" : "flat";
};

const literalSourceShape = (distRoot: string, stem: string): "flat" | "nested" | null => {
  const srcPages = path.join(distRoot, "..", "src", "pages");
  const flatEvidence = PAGE_EXTENSIONS.some((extension) =>
    fs.existsSync(path.join(srcPages, `${stem}.${extension}`)),
  );
  const nestedEvidence = PAGE_EXTENSIONS.some((extension) =>
    fs.existsSync(path.join(srcPages, stem, `index.${extension}`)),
  );
  if (flatEvidence && !nestedEvidence) return "flat";
  if (nestedEvidence && !flatEvidence) return "nested";
  return null;
};

// Dynamic templates live in src/pages even when the project lacks the
// page-map integration, and the template file itself carries the shape
// evidence. Matching and ordering replicate Astro's own grammar and
// priority (core/routing/parts.js, pattern.js, priority.js): segments mix
// literal and parameter text, a rest segment may consume zero segments,
// and overlapping patterns resolve winner-takes-all by the comparator —
// static beats dynamic beats spread — so the winning template's shape is
// the evidence, never a union of every structurally matching template.
const listFilesRecursive = (rootPath: string): string[] => {
  try {
    return fs.readdirSync(rootPath, { withFileTypes: true }).flatMap((entry) => {
      const absolute = path.join(rootPath, entry.name);
      if (entry.isDirectory()) return listFilesRecursive(absolute);
      return entry.isFile() ? [absolute] : [];
    });
  } catch {
    return [];
  }
};

interface RoutePart {
  content: string;
  dynamic: boolean;
  spread: boolean;
}

const ROUTE_DYNAMIC_SPLIT = /\[(.+?\(.+?\)|.+?)\]/;
const ROUTE_SPREAD = /^\.{3}.+$/;

const getParts = (segment: string): RoutePart[] => {
  const result: RoutePart[] = [];
  for (const [index, str] of segment.split(ROUTE_DYNAMIC_SPLIT).entries()) {
    if (!str) continue;
    const dynamic = index % 2 === 1;
    const content = dynamic ? (/([^(]+)$/.exec(str)?.[1] ?? "") : str;
    if (content === "") continue;
    result.push({ content, dynamic, spread: dynamic && ROUTE_SPREAD.test(content) });
  }
  return result;
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getPattern = (segments: RoutePart[][]): RegExp => {
  const pathname = segments
    .map((segment) => {
      if (segment.length === 1 && segment[0].spread) return "(?:\\/(.*?))?";
      return `\\/${segment
        .map((part) => {
          if (part.spread) return "(.*?)";
          if (part.dynamic) return "([^/]+?)";
          // pattern.js normalizes literal content (Unicode NFC) and keeps
          // literal brackets unencoded; the stem side is already decoded,
          // matching match-request.js decoding the pathname before matching.
          return escapeRegExp(part.content.normalize().replace(/\?/g, "%3F").replace(/#/g, "%23").replace(/%5B/gi, "[").replace(/%5D/gi, "]"));
        })
        .join("")}`;
    })
    .join("");
  return new RegExp(`^${pathname}/?$`);
};

// Astro's routeComparator ordering, faithful to priority.js: static
// segments outrank dynamic, fully-dynamic outrank mixed, spread is lowest;
// longer patterns outrank shorter except when the longer ends in rest.
const compareRoutes = (left: RoutePart[][], right: RoutePart[][]): number => {
  const commonLength = Math.min(left.length, right.length);
  for (let index = 0; index < commonLength; index += 1) {
    const a = left[index];
    const b = right[index];
    const aStatic = a.every((part) => !part.dynamic && !part.spread);
    const bStatic = b.every((part) => !part.dynamic && !part.spread);
    if (aStatic && bStatic) {
      const aContent = a.map((part) => part.content).join("");
      const bContent = b.map((part) => part.content).join("");
      if (aContent !== bContent) return aContent.localeCompare(bContent);
    }
    if (aStatic !== bStatic) return aStatic ? -1 : 1;
    const aAllDynamic = a.every((part) => part.dynamic);
    const bAllDynamic = b.every((part) => part.dynamic);
    if (aAllDynamic !== bAllDynamic) return aAllDynamic ? 1 : -1;
    const aSpread = a.some((part) => part.spread);
    const bSpread = b.some((part) => part.spread);
    if (aSpread !== bSpread) return aSpread ? 1 : -1;
  }
  if (left.length !== right.length) {
    const aEndsRest = left[left.length - 1]?.some((part) => part.spread) ?? false;
    const bEndsRest = right[right.length - 1]?.some((part) => part.spread) ?? false;
    if (aEndsRest !== bEndsRest && Math.abs(left.length - right.length) === 1) {
      if (left.length > right.length && aEndsRest) return 1;
      if (right.length > left.length && bEndsRest) return -1;
    }
    return left.length > right.length ? -1 : 1;
  }
  return 0;
};

const dynamicTemplateShapes = (distRoot: string, stem: string): Set<"flat" | "nested"> => {
  const srcPages = path.join(distRoot, "..", "src", "pages");
  const candidates: Array<{ segments: RoutePart[][]; inner: string }> = [];
  for (const absolute of listFilesRecursive(srcPages)) {
    const relative = path.relative(srcPages, absolute).split(path.sep).join("/");
    if (!relative.includes("[")) continue;
    const match = /^(.+)\.(astro|md|html)$/.exec(relative);
    if (match === null) continue;
    const inner = match[1];
    const routeInner = inner.endsWith("/index") ? inner.slice(0, -"/index".length) : inner;
    const segments = routeInner.split("/").filter((piece) => piece !== "").map(getParts);
    if (!getPattern(segments).test(`/${stem}`)) continue;
    candidates.push({ segments, inner });
  }
  if (candidates.length === 0) return new Set();
  candidates.sort((left, right) => compareRoutes(left.segments, right.segments));
  const winner = candidates[0];
  const shape = winner.inner === "index" || winner.inner.endsWith("/index") ? "nested" : "flat";
  return new Set([shape as "flat" | "nested"]);
};

// The page map at the project root binds each concrete route to its
// src/pages template, including dynamic templates no literal stem can
// name. Entries follow the trailing-slash policy, so matching slash-
// normalizes both sides. A malformed or absent map only means no binding,
// never a failure.
const pageMapSourceFor = (distRoot: string, stem: string): "flat" | "nested" | null => {
  try {
    const entries = JSON.parse(fs.readFileSync(path.join(distRoot, "..", ".page-map.json"), "utf8")) as Array<{
      route?: unknown;
      sources?: unknown;
    }>;
    if (!Array.isArray(entries)) return null;
    const key = `/${stem}`.replace(/\/+$/, "") || "/";
    for (const entry of entries) {
      if (typeof entry.route !== "string" || !Array.isArray(entry.sources)) continue;
      const entryKey = entry.route.replace(/\/+$/, "") || "/";
      if (entryKey !== key) continue;
      for (const source of entry.sources) {
        const shape = typeof source === "string" ? shapeOfSource(source) : null;
        if (shape !== null) return shape;
      }
    }
    return null;
  } catch {
    return null;
  }
};

const resolveSourceFiles = (distRoot: string, sourceInner: string, format: string | null): string[] => {
  // Emission verified against Astro 7.3.3: file emits every page flat,
  // directory every page nested, preserve mirrors the source shape. The
  // bare filename index is the root homepage in every format, not a nested
  // index route; the /index suffix strip applies only to a real directory.
  if (sourceInner === "index") {
    const home = path.join(distRoot, "index.html");
    return fs.existsSync(home) ? [home] : [];
  }
  const sourceStem = sourceInner.replace(/\/index$/, "");
  const emittedNested =
    format === "directory" || (format === "preserve" && sourceInner.endsWith("/index"));
  const direct = emittedNested
    ? path.join(distRoot, sourceStem, "index.html")
    : path.join(distRoot, `${sourceStem}.html`);
  if (fs.existsSync(direct)) return [direct];
  const alternate = emittedNested
    ? path.join(distRoot, `${sourceStem}.html`)
    : path.join(distRoot, sourceStem, "index.html");
  return fs.existsSync(alternate) ? [alternate] : [];
};

const resolveRouteFiles = (distRoot: string, route: string, policy: { base: string | null; format: string | null }): string[] => {
  const sourceMatch = SOURCE_PATTERN.exec(route);
  if (sourceMatch !== null) {
    return resolveSourceFiles(distRoot, sourceMatch[1], policy.format);
  }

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
    // file and directory emit uniformly, so the format alone discriminates.
    // preserve mirrors the source shape and both layouts emit the same
    // canonical URL, so only evidence can tell which coexisting file is the
    // emission. The page map binding comes first: it records the concrete
    // route and its template even when the template is dynamic and no
    // literal source file exists for the stem. The sibling src/pages tree
    // covers static pages without bindings. With neither, both files are
    // copy-only and every coexisting file is checked, the fail-closed
    // answer to an undecidable serving question.
    if (policy.format === "file") return [flat];
    if (policy.format === "directory") return [nested];
    // Route-specific evidence is authoritative: a static page or a bound
    // route takes precedence over any dynamic template in Astro itself, so
    // template guessing applies only when nothing proves the route. A
    // single consistent shape selects the file; conflict or absence checks
    // every coexisting file.
    const shapes = new Set<string>();
    for (const shape of [pageMapSourceFor(distRoot, stem), literalSourceShape(distRoot, stem)]) {
      if (shape !== null) shapes.add(shape);
    }
    if (shapes.size === 0) {
      for (const shape of dynamicTemplateShapes(distRoot, stem)) shapes.add(shape);
    }
    if (shapes.size === 1) return [shapes.has("flat") ? flat : nested];
    return [flat, nested];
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
