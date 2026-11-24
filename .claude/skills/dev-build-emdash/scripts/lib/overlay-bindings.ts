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
 * closure stabilizes. Runtime needs never chase type-position names, but
 * the statements a carry emits keep their type annotations verbatim, so a
 * second pass resolves the type names those emitted texts reference: a
 * type name bound by an import specifier hoists as a reduced
 * `import { type X } from ...` clause (the generated frontmatter already
 * binds names like Footer, so the full clause cannot be copied), a type
 * name bound by a local declaration hoists the declaration, and an
 * unresolvable type name drops the overlay like an unbound value.
 * src/data detection scans the emitted text with importSpecifiers, so a
 * `await import('../data/...')` expression is refused like a declaration.
 */

import path from "node:path";
import ts from "typescript";
import { importSpecifiers, isUnderDir } from "./convert-shared";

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

/** Ambient identifiers available without any binding, including the
 *  standard type-level globals (utility types, DOM and browser types) so
 *  builtin type names never spuriously fail resolution. */
const AMBIENT_NAMES = new Set<string>([
  "Astro", "URL", "URLSearchParams", "Date", "process", "console", "JSON",
  "Math", "String", "Number", "Boolean", "Array", "Object", "Promise",
  "encodeURIComponent", "Map", "Set", "RegExp", "Error", "Symbol", "Intl",
  "structuredClone", "BigInt", "NaN", "Infinity", "undefined", "import",
  "Partial", "Required", "Readonly", "Pick", "Omit", "Exclude", "Extract",
  "NonNullable", "Parameters", "ConstructorParameters", "ReturnType",
  "InstanceType", "ThisParameterType", "OmitThisParameter", "ThisType",
  "Awaited", "Record", "ReadonlyArray", "ReadonlyMap", "ReadonlySet",
  "WeakMap", "WeakSet", "WeakRef", "PromiseLike", "ArrayLike", "Iterable",
  "Iterator", "IterableIterator", "AsyncIterable", "AsyncIterator",
  "AsyncIterableIterator", "Generator", "AsyncGenerator",
  "AsyncGeneratorIterator", "Uppercase", "Lowercase", "Capitalize",
  "Uncapitalize", "PropertyKey", "TemplateStringsArray", "Function",
  "CallableFunction", "NewableFunction", "ImportMeta", "ArrayBuffer",
  "SharedArrayBuffer", "DataView", "Int8Array", "Uint8Array",
  "Uint8ClampedArray", "Int16Array", "Uint16Array", "Int32Array",
  "Uint32Array", "Float32Array", "Float64Array", "BigInt64Array",
  "BigUint64Array", "NodeJS", "Element", "Node", "NodeList", "Document",
  "Window", "HTMLElement", "HTMLDivElement", "HTMLAnchorElement",
  "HTMLButtonElement", "HTMLInputElement", "HTMLTextAreaElement",
  "HTMLSelectElement", "HTMLFormElement", "HTMLImageElement",
  "HTMLScriptElement", "HTMLTemplateElement", "SVGElement", "Event",
  "EventTarget", "CustomEvent", "KeyboardEvent", "MouseEvent",
  "TouchEvent", "SubmitEvent", "IntersectionObserver", "MutationObserver",
  "ResizeObserver", "Request", "Response", "Headers", "FormData", "Blob",
  "File", "FileReader", "Storage", "Location", "History", "Navigator",
  "CSSStyleDeclaration", "AbortSignal", "AbortController", "fetch",
  "localStorage", "sessionStorage", "document", "window", "navigator",
  "location", "history", "requestAnimationFrame", "setTimeout",
  "setInterval", "clearTimeout", "clearInterval", "queueMicrotask", "atob",
  "btoa", "crypto", "TextEncoder", "TextDecoder", "ReadableStream",
  "WritableStream", "TransformStream",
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

/** Every local name a frontmatter statement binds, split by space: a
 *  `type`-only specifier or clause binds only in type space, a plain import
 *  specifier binds both, a class or enum binds both, and a value
 *  declaration binds only in value space. */
function statementBoundNames(stmt: ts.Statement, values: Set<string>, types: Set<string>): void {
  const add = (name: string | undefined, typeOnly: boolean): void => {
    if (name === undefined) return;
    types.add(name);
    if (!typeOnly) values.add(name);
  };
  if (ts.isImportDeclaration(stmt)) {
    const clause = stmt.importClause;
    if (clause === undefined) return;
    add(clause.name?.text, clause.isTypeOnly);
    const bindings = clause.namedBindings;
    if (bindings === undefined) return;
    if (ts.isNamespaceImport(bindings)) {
      add(bindings.name.text, clause.isTypeOnly);
      return;
    }
    for (const spec of bindings.elements) {
      add(spec.name.text, clause.isTypeOnly || spec.isTypeOnly);
    }
    return;
  }
  if (ts.isVariableStatement(stmt)) {
    for (const decl of stmt.declarationList.declarations) bindingNameIdentifiers(decl.name, values);
    return;
  }
  if ((ts.isFunctionDeclaration(stmt)) && stmt.name !== undefined) {
    values.add(stmt.name.text);
    return;
  }
  if ((ts.isClassDeclaration(stmt) || ts.isEnumDeclaration(stmt) || ts.isModuleDeclaration(stmt)) && stmt.name !== undefined) {
    add(stmt.name.text, false);
    return;
  }
  if ((ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt)) && stmt.name !== undefined) {
    types.add(stmt.name.text);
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

/** Names bound anywhere inside a subtree: declarations, parameters and
 *  specifiers, without distinguishing value space from type space. */
function subtreeBoundNames(node: ts.Node, out: Set<string>): void {
  const visit = (n: ts.Node): void => {
    if (ts.isVariableDeclaration(n) || ts.isParameter(n)) {
      bindingNameIdentifiers(n.name, out);
    } else if (ts.isImportDeclaration(n)) {
      statementBoundNames(n, out, out);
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

/** True when the identifier (or the qualified name it leads) is the
 *  `exprName` of a `typeof x` type query: a value-space reference inside a
 *  type subtree. */
function isTypeQueryOperand(id: ts.Identifier): boolean {
  let node: ts.Node = id;
  let parent: ts.Node | undefined = node.parent;
  while (parent !== undefined && ts.isQualifiedName(parent) && parent.left === node) {
    node = parent;
    parent = parent.parent;
  }
  return parent !== undefined && ts.isTypeQueryNode(parent) && parent.exprName === node;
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

/** Names a subtree references through its type positions — the mirror of
 *  freeIdentifiers for the emitted statement's annotations, `as` casts,
 *  type arguments and alias bodies. Type parameters (including `infer`)
 *  bind locally; `import('m').T` qualifiers name module members and are
 *  never local needs; `typeof x` operands are value references returned in
 *  `values` because they resolve against value bindings. */
function typeSubtreeUses(root: ts.Node): { types: Set<string>; values: Set<string> } {
  const bound = new Set<string>();
  subtreeBoundNames(root, bound);
  const types = new Set<string>();
  const values = new Set<string>();
  const visitType = (n: ts.Node): void => {
    if (ts.isTypeParameterDeclaration(n)) bound.add(n.name.text);
    if (ts.isImportTypeNode(n)) {
      for (const arg of n.typeArguments ?? []) visitType(arg);
      return;
    }
    if (ts.isIdentifier(n) && !bound.has(n.text) && !isNonUsePosition(n)) {
      (isTypeQueryOperand(n) ? values : types).add(n.text);
    }
    ts.forEachChild(n, visitType);
  };
  const visit = (n: ts.Node): void => {
    if (ts.isTypeParameterDeclaration(n)) bound.add(n.name.text);
    if (ts.isTypeNode(n)) {
      visitType(n);
      return;
    }
    ts.forEachChild(n, visit);
  };
  visit(root);
  return { types, values };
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

/** One statement's contribution to the generated frontmatter: the verbatim
 *  source slice for a hoisted statement, or a reduced type clause carrying
 *  only the needed type specifiers of an import. */
export interface HoistedStatement {
  /** Source statement position; ordering and cross-overlay dedupe key. */
  pos: number;
  /** Emitted text. */
  text: string;
  /** Emitted into the frontmatter's import block when true. */
  isImport: boolean;
  /** True for a reduced type clause: a verbatim hoist of the same
   *  statement by another overlay supersedes it. */
  reduced: boolean;
}

export interface OverlayCarry {
  kind: "carry";
  /** Verbatim source import statement for the overlay component. */
  importLine: string;
  /** Verbatim mount element, props kept. */
  mountText: string;
  /** Frontmatter statements and reduced type clauses the mount's binding
   *  closure needs, source order. */
  hoistedStatements: HoistedStatement[];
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

/** The `import { type ... }`/`import type ...` clause carrying only the
 *  needed type-bound names of an import declaration. The emitted layout
 *  already binds names like Footer, so copying the whole clause would
 *  duplicate a binding; the reduced clause never carries a value name. */
function reducedTypeClause(stmt: ts.ImportDeclaration, names: Set<string>, file: ts.SourceFile): string {
  const spec = stmt.moduleSpecifier.getText(file);
  const clause = stmt.importClause;
  const lines: string[] = [];
  if (clause === undefined) return lines.join("\n");
  if (clause.name !== undefined && names.has(clause.name.text)) {
    lines.push("import type " + clause.name.text + " from " + spec + ";");
  }
  const bindings = clause.namedBindings;
  if (bindings !== undefined && ts.isNamespaceImport(bindings) && names.has(bindings.name.text)) {
    lines.push("import type * as " + bindings.name.text + " from " + spec + ";");
  }
  if (bindings !== undefined && ts.isNamedImports(bindings)) {
    const specs = bindings.elements
      .filter((el) => names.has(el.name.text))
      .map((el) => "type " + (el.propertyName === undefined ? el.name.text : el.propertyName.text + " as " + el.name.text));
    if (specs.length > 0) lines.push("import { " + specs.join(", ") + " } from " + spec + ";");
  }
  return lines.join("\n");
}

function analyzeOverlay(
  name: string,
  body: string,
  frontmatter: string,
  file: ts.SourceFile,
  srcValueBindings: Map<string, ts.Statement>,
  srcTypeBindings: Map<string, ts.Statement>,
): OverlayAnalysis {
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
  const typeClauses = new Map<ts.ImportDeclaration, Set<string>>();
  const seen = new Set<string>();
  const queue: Array<{ name: string; type: boolean }> = [];
  const push = (id: string, type: boolean): void => {
    if (PATTERN_FRONTMATTER_BOUND.has(id) || AMBIENT_NAMES.has(id)) return;
    const key = (type ? "t\n" : "v\n") + id;
    if (seen.has(key)) return;
    seen.add(key);
    queue.push({ name: id, type });
  };
  const enqueueDeps = (node: ts.Node): void => {
    for (const dep of freeIdentifiers(node)) push(dep, false);
    const uses = typeSubtreeUses(node);
    for (const dep of uses.types) push(dep, true);
    for (const dep of uses.values) push(dep, false);
  };
  for (const expr of mount.expressions) {
    const exprFile = ts.createSourceFile("mount-expression.ts", "const __x = (\n" + expr + "\n);", ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    enqueueDeps(exprFile);
  }
  while (queue.length > 0) {
    const need = queue.pop() as { name: string; type: boolean };
    const stmt = (need.type ? srcTypeBindings : srcValueBindings).get(need.name);
    if (stmt === undefined) {
      missing.push(need.name);
      continue;
    }
    if (stmt === srcImport || picked.has(stmt)) continue;
    if (need.type && ts.isImportDeclaration(stmt)) {
      // Only the type specifier is needed: emit a reduced clause, never the
      // source import whose value names the generated layout already binds.
      const names = typeClauses.get(stmt) ?? new Set<string>();
      names.add(need.name);
      typeClauses.set(stmt, names);
      continue;
    }
    picked.add(stmt);
    if (ts.isImportDeclaration(stmt)) typeClauses.delete(stmt);
    enqueueDeps(stmt);
  }
  if (missing.length > 0) {
    return { kind: "drop", reason: "unbound identifier" + (missing.length > 1 ? "s" : "") + ": " + missing.join(", ") };
  }
  const hoistedStatements: HoistedStatement[] = [];
  for (const stmt of picked) {
    hoistedStatements.push({
      pos: stmt.pos,
      text: frontmatter.slice(stmt.getStart(file), stmt.getEnd()),
      isImport: ts.isImportDeclaration(stmt),
      reduced: false,
    });
  }
  for (const [stmt, names] of typeClauses) {
    if (picked.has(stmt)) continue;
    hoistedStatements.push({
      pos: stmt.pos,
      text: reducedTypeClause(stmt, names, file),
      isImport: true,
      reduced: true,
    });
  }
  hoistedStatements.sort((a, b) => a.pos - b.pos);
  return {
    kind: "carry",
    importLine: frontmatter.slice(srcImport.getStart(file), srcImport.getEnd()),
    mountText: mount.text,
    hoistedStatements,
  };
}

/** Parse a layout source and analyze each pattern overlay's mount-binding
 *  closure. Both the writer (emission) and the fit gate (refusal) consume
 *  this single walk. */
export function scanLayoutOverlays(layoutSource: string): LayoutOverlayScan {
  const { frontmatter, body } = splitAstroFrontmatter(layoutSource);
  const file = ts.createSourceFile("source-layout-frontmatter.ts", frontmatter, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const srcValueBindings = new Map<string, ts.Statement>();
  const srcTypeBindings = new Map<string, ts.Statement>();
  for (const stmt of file.statements) {
    const values = new Set<string>();
    const types = new Set<string>();
    statementBoundNames(stmt, values, types);
    for (const name of values) {
      if (!srcValueBindings.has(name)) srcValueBindings.set(name, stmt);
    }
    for (const name of types) {
      if (!srcTypeBindings.has(name)) srcTypeBindings.set(name, stmt);
    }
  }
  const overlays = OVERLAY_NAMES.map((name) => analyzeOverlay(name, body, frontmatter, file, srcValueBindings, srcTypeBindings));
  return { frontmatter, file, overlays };
}

/** First emitted import specifier that lands under src/data when resolved
 *  from the layouts directory the imports live in. Scanning the emitted
 *  text catches declaration imports and `import('...')` expressions alike;
 *  null when the carry emits no src/data specifier. */
export function overlayDataImportSpecifier(analysis: OverlayAnalysis, projectDir: string): string | null {
  if (analysis.kind !== "carry") return null;
  const layoutsDir = path.join(projectDir, "src", "layouts");
  const dataDir = path.join(projectDir, "src", "data");
  const emitted = [analysis.importLine, analysis.mountText, ...analysis.hoistedStatements.map((h) => h.text)];
  for (const text of emitted) {
    for (const specifier of importSpecifiers(text)) {
      if (isUnderDir(path.resolve(layoutsDir, specifier), dataDir)) return specifier;
    }
  }
  return null;
}
