/**
 * overlay-bindings.ts -- shared overlay mount-binding analysis for the
 * source layout's ActionBar/ContactPopup overlays. write-profile carries a
 * mounted overlay's import, mount element and binding closure into the
 * generated layout; the convert-fit gate runs the same analysis to refuse a
 * mount whose closure reaches an import under src/data.
 *
 * The walk is purely lexical: mount `{...}` expressions seed the needed
 * names, frontmatter statements the names bind to are collected, and every
 * identifier those statements read but do not bind is queued until the
 * closure stabilizes. Type-only positions (type annotations, `as T`, type
 * arguments, `import type` clauses and `type` named specifiers) are never
 * binding needs, so a mount typed `const office: Office = {...}` carries
 * without chasing the interface.
 */

import path from "node:path";
import ts from "typescript";
import { isUnderDir } from "./convert-shared";

/** Overlay components the generated pattern mounts; each keeps its source
 *  mount only when the source layout imported and mounted it. */
export const OVERLAY_NAMES = ["ActionBar", "ContactPopup"] as const;

/** Names the generated pattern frontmatter already binds, including its
 *  imported locals: overlay mount expressions may reference them without
 *  hoisting a source statement. */
const PATTERN_FRONTMATTER_BOUND = new Set<string>([
  "seo", "siteName", "nav", "footerNav", "chrome", "favicon", "lang",
  "JSON_LD_BY_ROUTE", "jsonLdBlocks", "ANALYTICS_HEAD", "ANALYTICS_BODY",
  "ANALYTICS_BANNER", "SOCIAL_IMAGE_ORIGIN", "socialBase", "socialImage",
  "Header", "MobileNav", "Footer", "ActionBar", "ContactPopup", "Fragment",
  "SeoMeta", "NavigationSpec", "SiteChrome",
]);

/** Ambient identifiers available without any binding. */
const AMBIENT_NAMES = new Set<string>([
  "Astro", "URL", "Date", "process", "console", "JSON", "Math", "String",
  "Number", "Boolean", "Array", "Object", "Promise", "encodeURIComponent",
  "Map", "Set", "RegExp", "Error", "Symbol", "Intl", "structuredClone",
  "BigInt", "NaN", "Infinity", "undefined", "import",
]);

/** Split an .astro source on its first two `---` fence lines. */
function splitAstroFrontmatter(source: string): { frontmatter: string; body: string } {
  const fences = [...source.matchAll(/^---[ \t]*$/gm)];
  const open = fences[0];
  const close = fences[1];
  if (open === undefined || close === undefined || open.index === undefined || close.index === undefined) {
    return { frontmatter: "", body: source };
  }
  return {
    frontmatter: source.slice(open.index + open[0].length, close.index),
    body: source.slice(close.index + close[0].length),
  };
}

/** Every local name a frontmatter statement binds. Type-only imports and
 *  type-only named specifiers bind no runtime name. */
function statementBoundNames(stmt: ts.Statement, out: Set<string>): void {
  if (ts.isImportDeclaration(stmt)) {
    const clause = stmt.importClause;
    if (clause === undefined || clause.isTypeOnly) return;
    if (clause.name !== undefined) out.add(clause.name.text);
    const bindings = clause.namedBindings;
    if (bindings === undefined) return;
    if (ts.isNamespaceImport(bindings)) {
      out.add(bindings.name.text);
      return;
    }
    for (const spec of bindings.elements) {
      if (!spec.isTypeOnly) out.add(spec.name.text);
    }
    return;
  }
  if (ts.isVariableStatement(stmt)) {
    for (const decl of stmt.declarationList.declarations) bindingNameIdentifiers(decl.name, out);
    return;
  }
  if ((ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt) || ts.isInterfaceDeclaration(stmt)
    || ts.isTypeAliasDeclaration(stmt) || ts.isEnumDeclaration(stmt)) && stmt.name !== undefined) {
    out.add(stmt.name.text);
  }
}

/** Every name a binding pattern binds, destructured paths included. */
function bindingNameIdentifiers(name: ts.BindingName, out: Set<string>): void {
  if (ts.isIdentifier(name)) {
    out.add(name.text);
    return;
  }
  for (const el of name.elements) {
    if (ts.isBindingElement(el)) bindingNameIdentifiers(el.name, out);
  }
}

/** Names bound anywhere inside a subtree: declarations and parameters. */
function subtreeBoundNames(node: ts.Node, out: Set<string>): void {
  const visit = (n: ts.Node): void => {
    if (ts.isVariableDeclaration(n) || ts.isParameter(n)) {
      bindingNameIdentifiers(n.name, out);
    } else if (ts.isImportDeclaration(n)) {
      statementBoundNames(n, out);
    } else if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n) || ts.isInterfaceDeclaration(n)
      || ts.isTypeAliasDeclaration(n) || ts.isEnumDeclaration(n) || ts.isModuleDeclaration(n)) && n.name !== undefined) {
      out.add(n.name.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
}

/** An identifier is a use unless its parent puts it in a non-value
 *  position: property name, object key, label, binding name, or the name
 *  slot of any declaration node. */
function isNonUsePosition(id: ts.Identifier): boolean {
  const p = id.parent;
  if (p === undefined) return false;
  if (ts.isShorthandPropertyAssignment(p)) return false;
  if (ts.isPropertyAccessExpression(p)) return p.name === id;
  if (ts.isQualifiedName(p)) return p.right === id;
  if (ts.isBreakOrContinueStatement(p) || ts.isLabeledStatement(p)) return p.label === id;
  if (ts.isBindingElement(p) || ts.isImportSpecifier(p)) return true;
  if (ts.isExportSpecifier(p)) return p.name === id;
  return (p as { name?: ts.Node }).name === id;
}

/** Identifiers a subtree reads but does not itself bind. Type-node
 *  subtrees never contribute: an annotation, `as T`, type argument or
 *  type-alias body is not a runtime need. */
function freeIdentifiers(node: ts.Node): Set<string> {
  const bound = new Set<string>();
  subtreeBoundNames(node, bound);
  const free = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (ts.isTypeNode(n)) return;
    if (ts.isIdentifier(n) && !bound.has(n.text) && !isNonUsePosition(n)) free.add(n.text);
    ts.forEachChild(n, visit);
  };
  visit(node);
  return free;
}

/** Index just past the tag's closing `>` for the tag opening at `start`,
 *  skipping `>` inside quoted attributes and `{...}` expressions; -1 when
 *  the tag never terminates. */
function tagEndIndex(text: string, start: number): number {
  let quote: string | null = null;
  let depth = 0;
  for (let i = start + 1; i < text.length; i++) {
    const c = text.charAt(i);
    if (quote !== null) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === "{") { depth++; continue; }
    if (c === "}") { depth--; continue; }
    if (c === ">" && depth === 0) return i + 1;
  }
  return -1;
}

/** Contents of every top-level `{...}` in text[start, end). Quoted spans
 *  are skipped when skipQuotes (inside a tag) or inside any expression. */
function braceExpressions(text: string, start: number, end: number, skipQuotes: boolean): string[] {
  const out: string[] = [];
  let depth = 0;
  let exprStart = -1;
  let quote: string | null = null;
  for (let i = start; i < end; i++) {
    const c = text.charAt(i);
    if (quote !== null) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if ((skipQuotes || depth > 0) && (c === '"' || c === "'" || c === "`")) { quote = c; continue; }
    if (c === "{") {
      if (depth === 0) exprStart = i;
      depth++;
      continue;
    }
    if (c === "}") {
      depth--;
      if (depth === 0 && exprStart !== -1) {
        out.push(text.slice(exprStart + 1, i));
        exprStart = -1;
      }
    }
  }
  return out;
}

/** The first `<local .../>` (or paired `<local>...</local>`) element in a
 *  layout body, plus the `{...}` expression texts it carries. */
function findMountElement(body: string, local: string): { text: string; expressions: string[] } | null {
  const open = new RegExp("<" + local + "\\b").exec(body);
  if (open === null) return null;
  const openEnd = tagEndIndex(body, open.index);
  if (openEnd === -1) return null;
  const selfClosed = body.charAt(openEnd - 2) === "/";
  let end = openEnd;
  if (!selfClosed) {
    const closeRe = new RegExp("</" + local + "\\s*>", "g");
    closeRe.lastIndex = openEnd;
    const close = closeRe.exec(body);
    if (close === null) return null;
    end = close.index + close[0].length;
  }
  const text = body.slice(open.index, end);
  const expressions = braceExpressions(text, 0, openEnd - open.index, true);
  if (!selfClosed) expressions.push(...braceExpressions(text, openEnd - open.index, text.length, false));
  return { text, expressions };
}

export interface OverlayCarry {
  kind: "carry";
  /** Verbatim source import statement for the overlay component. */
  importLine: string;
  /** Verbatim mount element, props kept. */
  mountText: string;
  /** Frontmatter statements the mount's binding closure needs, source order. */
  hoistedStatements: ts.Statement[];
}

export interface OverlayDrop {
  kind: "drop";
  /** Logged drop reason; null means the source never imported the overlay. */
  reason: string | null;
}

export type OverlayAnalysis = OverlayCarry | OverlayDrop;

export interface LayoutOverlayScan {
  /** Source frontmatter text between the fences. */
  frontmatter: string;
  /** Parsed frontmatter; verbatim statement text slices through it. */
  file: ts.SourceFile;
  /** Per-overlay analysis in OVERLAY_NAMES order. */
  overlays: OverlayAnalysis[];
}

function analyzeOverlay(name: string, body: string, frontmatter: string, file: ts.SourceFile, srcBindings: Map<string, ts.Statement>): OverlayAnalysis {
  const isOverlayImport = (stmt: ts.Statement): stmt is ts.ImportDeclaration =>
    ts.isImportDeclaration(stmt)
    && stmt.importClause !== undefined
    && !stmt.importClause.isTypeOnly
    && (ts.isStringLiteral(stmt.moduleSpecifier) || ts.isNoSubstitutionTemplateLiteral(stmt.moduleSpecifier))
    && (stmt.moduleSpecifier.text.endsWith("/" + name + ".astro") || stmt.moduleSpecifier.text.endsWith("/" + name));
  const srcImport = file.statements.find(isOverlayImport);
  if (srcImport === undefined) return { kind: "drop", reason: null };
  const clause = srcImport.importClause as ts.ImportClause;
  const local = clause.name?.text
    ?? (clause.namedBindings !== undefined && ts.isNamedImports(clause.namedBindings)
      ? clause.namedBindings.elements[0]?.name.text : undefined)
    ?? (clause.namedBindings !== undefined && ts.isNamespaceImport(clause.namedBindings)
      ? clause.namedBindings.name.text : undefined);
  if (local === undefined) return { kind: "drop", reason: "source import binds no mount local" };
  const mount = findMountElement(body, local);
  if (mount === null) return { kind: "drop", reason: "no <" + local + " ... /> mount in source body" };
  const missing: string[] = [];
  const picked = new Set<ts.Statement>();
  const seen = new Set<string>();
  const queue: string[] = [];
  for (const expr of mount.expressions) {
    const exprFile = ts.createSourceFile("mount-expression.ts", "const __x = (\n" + expr + "\n);", ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    for (const id of freeIdentifiers(exprFile)) {
      if (!PATTERN_FRONTMATTER_BOUND.has(id) && !AMBIENT_NAMES.has(id) && !seen.has(id)) {
        seen.add(id);
        queue.push(id);
      }
    }
  }
  while (queue.length > 0) {
    const id = queue.pop() as string;
    const stmt = srcBindings.get(id);
    if (stmt === undefined) {
      missing.push(id);
      continue;
    }
    if (stmt === srcImport || picked.has(stmt)) continue;
    picked.add(stmt);
    for (const dep of freeIdentifiers(stmt)) {
      if (!PATTERN_FRONTMATTER_BOUND.has(dep) && !AMBIENT_NAMES.has(dep) && !seen.has(dep)) {
        seen.add(dep);
        queue.push(dep);
      }
    }
  }
  if (missing.length > 0) {
    return { kind: "drop", reason: "unbound identifier" + (missing.length > 1 ? "s" : "") + ": " + missing.join(", ") };
  }
  return {
    kind: "carry",
    importLine: frontmatter.slice(srcImport.getStart(file), srcImport.getEnd()),
    mountText: mount.text,
    hoistedStatements: [...picked].sort((a, b) => a.pos - b.pos),
  };
}

/** Parse a layout source and analyze each pattern overlay's mount-binding
 *  closure. Both the writer (emission) and the fit gate (refusal) consume
 *  this single walk. */
export function scanLayoutOverlays(layoutSource: string): LayoutOverlayScan {
  const { frontmatter, body } = splitAstroFrontmatter(layoutSource);
  const file = ts.createSourceFile("source-layout-frontmatter.ts", frontmatter, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const srcBindings = new Map<string, ts.Statement>();
  for (const stmt of file.statements) {
    const names = new Set<string>();
    statementBoundNames(stmt, names);
    for (const bound of names) {
      if (!srcBindings.has(bound)) srcBindings.set(bound, stmt);
    }
  }
  const overlays = OVERLAY_NAMES.map((name) => analyzeOverlay(name, body, frontmatter, file, srcBindings));
  return { frontmatter, file, overlays };
}

/** First hoisted import specifier that lands under src/data when resolved
 *  from the layouts directory the imports live in; null when the closure
 *  carries no src/data import. */
export function overlayDataImportSpecifier(analysis: OverlayAnalysis, projectDir: string): string | null {
  if (analysis.kind !== "carry") return null;
  const layoutsDir = path.join(projectDir, "src", "layouts");
  const dataDir = path.join(projectDir, "src", "data");
  for (const stmt of analysis.hoistedStatements) {
    if (!ts.isImportDeclaration(stmt)) continue;
    const specifier = stmt.moduleSpecifier;
    if (!ts.isStringLiteral(specifier) && !ts.isNoSubstitutionTemplateLiteral(specifier)) continue;
    if (isUnderDir(path.resolve(layoutsDir, specifier.text), dataDir)) return specifier.text;
  }
  return null;
}
