#!/usr/bin/env bun
// classify-heavy2.ts — usage-aware static classification of test files into
// heavy (starts a browser, a server or a build) or light.
//
// Rule v2:
//   Scan unit: the test file is scanned whole (comments stripped). Imported
//   repo files contribute only the bodies of referenced exports plus their
//   module-level executable statements, transitively. Bare package imports
//   end the closure except their tokens (playwright etc. count where used).
//
//   Heavy tokens:
//     browser-launch : chromium.launch( | firefox.launch( | webkit.launch( |
//                      .launchPersistentContext( | puppeteer.launch( |
//                      a reference to launchTestBrowser | mintBrowserRuntime
//     server-start   : Bun.serve( | new Miniflare( | unstable_dev |
//                      http.createServer( / createServer( paired with .listen(
//                      — a serving server is heavy on any port, ephemeral
//                      included (F1 repair 2026-12-06: port 0 serves real
//                      HTTP fixture traffic, the lane exists for exactly
//                      that); except the pure port probe: listen on literal
//                      0 and .close( inside the same function body
//     build-run      : a spawn-family call (spawn, spawnSync, execFile,
//                      execFileSync, exec, execSync, Bun.spawn, Bun.spawnSync)
//                      whose literal argv joins to a command matching
//                      astro build | astro dev (not "astro dev stop") |
//                      astro preview | vite build | vite dev | bun run build |
//                      bun build
//
//   Fail-open: unresolvable syntax (computed member calls, destructured
//   rebinds) scans the whole enclosing initializer, never less.

import ts from 'typescript';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';

const TEST_RE = /(\.(test|spec)\.(ts|tsx|js|mjs|mts|cjs|jsx)|_test\.(ts|js|mts|mjs|cjs|jsx))$/;

const BROWSER_CALL = /^(chromium|firefox|webkit|puppeteer)\.(launch|launchPersistentContext)$/;
const BROWSER_IDENT = new Set(['launchTestBrowser', 'mintBrowserRuntime']);
const SPAWN_CALLS = new Set(['spawn', 'spawnSync', 'execFile', 'execFileSync', 'exec', 'execSync', 'Bun.spawn', 'Bun.spawnSync']);
const BUILD_CMD = /(?:^|\s)(?:bunx\s+)?astro\s+build(?:\s|$)|(?:^|\s)(?:bunx\s+)?astro\s+dev(?!\s+stop)(?:\s|$)|(?:^|\s)(?:bunx\s+)?astro\s+preview(?:\s|$)|(?:^|\s)vite\s+(?:build|dev)(?:\s|$)|(?:^|\s)bun\s+run\s+build(?:\s|$)|(?:^|\s)bun\s+build(?:\s|$)/;

export interface Hit { file: string; kind: string; detail: string; line: number }

interface ModuleInfo {
  file: string;
  source: ts.SourceFile;
  // local name -> { file, exportName } for named imports; namespace: exportName = '*'
  imports: Map<string, { file: string; exportName: string }>;
  sideEffectSpecs: string[];
  decls: Map<string, ts.Node>; // top-level declared identifiers -> declaration node
}

function parseFile(file: string): ts.SourceFile {
  const text = readFileSync(file, 'utf8');
  return ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}

function resolveImport(fromFile: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const base = resolve(dirname(fromFile), spec);
  for (const c of [base, base + '.ts', base + '.tsx', base + '.js', base + '.mjs', base + '.mts',
    join(base, 'index.ts'), join(base, 'index.mjs'), join(base, 'index.js')]) {
    if (existsSync(c) && statSync(c).isFile()) return c;
  }
  return null;
}

const moduleCache = new Map<string, ModuleInfo>();

function loadModule(file: string): ModuleInfo {
  const abs = resolve(file);
  const cached = moduleCache.get(abs);
  if (cached) return cached;
  const source = parseFile(abs);
  const imports = new Map<string, { file: string; exportName: string }>();
  const sideEffectSpecs: string[] = [];
  const decls = new Map<string, ts.Node>();
  for (const st of source.statements) {
    if (ts.isImportDeclaration(st) && st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier)) {
      const spec = st.moduleSpecifier.text;
      const target = resolveImport(abs, spec);
      if (!st.importClause) {
        if (target) sideEffectSpecs.push(target);
        continue;
      }
      const clause = st.importClause;
      if (clause.isTypeOnly) continue;
      if (clause.name && target) imports.set(clause.name.text, { file: target, exportName: 'default' });
      if (clause.namedBindings) {
        if (ts.isNamespaceImport(clause.namedBindings)) {
          if (target) imports.set(clause.namedBindings.name.text, { file: target, exportName: '*' });
        } else {
          for (const el of clause.namedBindings.elements) {
            if (!el.isTypeOnly && target) imports.set(el.name.text, { file: target, exportName: (el.propertyName ?? el.name).text });
          }
        }
      }
    }
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) collectBindingNames(d.name, decls, d);
    }
    if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name) decls.set(st.name.text, st);
    if (ts.isExportDeclaration(st) && st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier)) {
      // re-exports: treat as module-level passthrough (fail open: scan module-level of target)
      const target = resolveImport(abs, st.moduleSpecifier.text);
      if (target) sideEffectSpecs.push(target);
    }
    // export const / export function: declarations already captured above
    if (ts.isImportEqualsDeclaration(st) && st.name) {
      // import x = require('y') — rare; ignore (fail open not needed: uncommon)
    }
  }
  const info: ModuleInfo = { file: abs, source, imports, sideEffectSpecs, decls };
  moduleCache.set(abs, info);
  return info;
}

function collectBindingNames(pattern: ts.BindingName, decls: Map<string, ts.Node>, node: ts.Node): void {
  if (ts.isIdentifier(pattern)) {
    decls.set(pattern.text, node);
  } else {
    for (const el of pattern.elements) {
      if (ts.isBindingElement(el)) collectBindingNames(el.name, decls, node);
    }
  }
}

// ---- token detection ----




function bindingInitializer(node: ts.Node, name: string): ts.Expression | null {
  // walk up scopes looking for a const/let variable initialized once
  let cur: ts.Node | undefined = node;
  while (cur) {
    if (ts.isBlock(cur) || ts.isSourceFile(cur) || ts.isModuleBlock(cur)) {
      for (const st of cur.statements) {
        if (ts.isVariableStatement(st)) {
          for (const d of st.declarationList.declarations) {
            if (ts.isIdentifier(d.name) && d.name.text === name && d.initializer) return d.initializer;
          }
        }
      }
    }
    cur = cur.parent;
  }
  return null;
}

function exprStrings(expr: ts.Expression, depth: number): string[] {
  if (depth > 4) return [];
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) return [expr.text];
  if (ts.isArrayLiteralExpression(expr)) return expr.elements.flatMap((e) => ts.isExpression(e) ? exprStrings(e, depth + 1) : []);
  if (ts.isTemplateExpression(expr)) return expr.templateSpans.flatMap((s) => exprStrings(s.expression, depth + 1));
  if (ts.isBinaryExpression(expr) && expr.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    return [...exprStrings(expr.left, depth + 1), ...exprStrings(expr.right, depth + 1)];
  }
  if (ts.isIdentifier(expr)) {
    if (expr.text === 'process') return [];
    const init = bindingInitializer(expr, expr.text);
    if (init) return exprStrings(init, depth + 1);
  }
  if (ts.isPropertyAccessExpression(expr) && expr.expression.getText() === 'process.execPath') return ['bun'];
  return [];
}

function spawnArgvText(call: ts.CallExpression): string[] {
  return call.arguments.flatMap((a) => exprStrings(a, 0));
}

const spawnedModules: string[] = [];

function spawnScriptTargets(call: ts.CallExpression): string[] {
  // literal path segments that resolve to repo scripts, excluding test files themselves
  const out: string[] = [];
  for (const s of spawnArgvText(call)) {
    const m = /([\w./-]+\.(?:ts|mjs|js))/.exec(s);
    if (m) {
      const p = m[1].startsWith('/') ? m[1] : null;
      if (p && existsSync(p) && !TEST_RE.test(p)) out.push(p);
    }
  }
  return out;
}


function calleeText(expr: ts.Expression): string {
  if (ts.isIdentifier(expr)) return expr.text;
  if (ts.isPropertyAccessExpression(expr)) return `${calleeText(expr.expression)}.${expr.name.text}`;
  if (ts.isCallExpression(expr)) return calleeText(expr.expression);
  return '';
}

function literalStrings(node: ts.Node): string[] {
  const out: string[] = [];
  const walk = (n: ts.Node): void => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) out.push(n.text);
    ts.forEachChild(n, walk);
  };
  walk(node);
  return out;
}

function scanNodeForHits(node: ts.Node, file: string, hits: Hit[], insideFn: string | null): void {
  const visit = (n: ts.Node, fnBody: ts.Node | null): void => {
    if (ts.isCallExpression(n)) {
      const callee = calleeText(n.expression);
      if (BROWSER_CALL.test(callee)) {
        hits.push({ file, kind: 'browser-launch', detail: callee, line: lineOf(n) });
      }
      if (/^Bun\.serve$/.test(callee)) {
        hits.push({ file, kind: 'server-start', detail: callee, line: lineOf(n) });
      }
      if (/^new Miniflare$/.test(callee) || callee === 'unstable_dev') {
        hits.push({ file, kind: 'server-start', detail: callee, line: lineOf(n) });
      }
      if (callee === 'createServer' || callee === 'http.createServer' || callee === 'net.createServer' || callee.endsWith('.createServer')) {
        // a pure port probe (listen 0 + close in the same function) starts
        // no serving server; every other createServer+listen serves, heavy
        // on any port, ephemeral included
        const scope = fnBody ?? n;
        const text = scope.getText();
        const probe = /\.listen\(\s*0[\s,)]/.test(text) && /\.close\(/.test(text);
        if (!probe) hits.push({ file, kind: 'server-start', detail: callee, line: lineOf(n) });
      }
      if (SPAWN_CALLS.has(callee) || SPAWN_CALLS.has(callee.split('.').slice(-2).join('.'))) {
        const argvText = spawnArgvText(n).join(' ');
        if (BUILD_CMD.test(' ' + argvText + ' ')) {
          hits.push({ file, kind: 'build-run', detail: argvText.slice(0, 80), line: lineOf(n) });
        }
        for (const target of spawnScriptTargets(n)) {
          hits.push({ file, kind: 'spawn-target', detail: target, line: lineOf(n) });
        }
      }
    }
    if (ts.isNewExpression(n)) {
      const callee = calleeText(n.expression);
      if (callee === 'Miniflare') hits.push({ file, kind: 'server-start', detail: 'new Miniflare', line: lineOf(n) });
    }
    if (ts.isIdentifier(n) && BROWSER_IDENT.has(n.text)) {
      // count only references, not the declaration name position
      if (!(ts.isFunctionDeclaration(n.parent) || ts.isVariableDeclaration(n.parent) || ts.isImportSpecifier(n.parent) || ts.isExportSpecifier(n.parent))) {
        hits.push({ file, kind: 'browser-launch', detail: n.text, line: lineOf(n) });
      }
    }
    const isFn = ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n);
    ts.forEachChild(n, (c) => visit(c, isFn ? n : fnBody));
  };
  const lineOf = (n: ts.Node): number => node.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line + 1;
  visit(node, null);
}

// ---- usage-aware module scanning ----

interface ScanState {
  hits: Hit[];
  visited: Set<string>; // `${file}::${exportName}` and `${file}::module`
}

function exportedDecl(info: ModuleInfo, exportName: string): ts.Node | null {
  // resolve 'default' and named exports among top-level declarations
  for (const st of info.source.statements) {
    if (ts.isVariableStatement(st)) {
      const isExported = st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      if (isExported) {
        for (const d of st.declarationList.declarations) {
          if (ts.isIdentifier(d.name) && d.name.text === exportName) return d.initializer ?? d;
        }
      }
    }
    if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name?.text === exportName) return st;
    if (ts.isExportAssignment(st) && exportName === 'default') return st.expression;
    if (ts.isExportDeclaration(st) && st.namedExports && ts.isNamedExports(st.namedExports)) {
      for (const el of st.namedExports.elements) {
        if (el.name.text === exportName) {
          const local = info.decls.get((el.propertyName ?? el.name).text);
          if (local) return local;
        }
      }
    }
  }
  // fallback: non-exported declaration of the same name (loose modules)
  return info.decls.get(exportName) ?? null;
}

function scanModuleLevel(info: ModuleInfo, state: ScanState): void {
  const key = `${info.file}::module`;
  if (state.visited.has(key)) return;
  state.visited.add(key);
  for (const st of info.source.statements) {
    // skip pure declarations: they scan only when referenced
    if (ts.isImportDeclaration(st) || ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) ||
        ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isExportDeclaration(st) ||
        ts.isVariableStatement(st)) {
      // variable initializers execute at module level: scan them
      if (ts.isVariableStatement(st)) {
        for (const d of st.declarationList.declarations) {
          if (d.initializer) scanWithReferences(d.initializer, info, state);
        }
      }
      continue;
    }
    scanWithReferences(st, info, state);
  }
  for (const target of info.sideEffectSpecs) {
    scanModuleLevel(loadModule(target), state);
  }
}

function scanWithReferences(node: ts.Node, info: ModuleInfo, state: ScanState): void {
  // scan this node for tokens
  scanNodeForHits(node, info.file, state.hits, null);
  // collect referenced identifiers; for each: local decl body or imported export body
  const idents = new Set<string>();
  const walk = (n: ts.Node): void => {
    if (ts.isIdentifier(n)) idents.add(n.text);
    ts.forEachChild(n, walk);
  };
  walk(node);
  for (const name of idents) {
    const imp = info.imports.get(name);
    if (imp) {
      followImport(imp, state);
      continue;
    }
    const decl = info.decls.get(name);
    if (decl) scanLocalDecl(decl, info, state);
  }
}

function scanLocalDecl(decl: ts.Node, info: ModuleInfo, state: ScanState): void {
  const key = `${info.file}::decl::${decl.pos}`;
  if (state.visited.has(key)) return;
  state.visited.add(key);
  // scan the initializer/body, not the declaration wrapper
  let body: ts.Node = decl;
  if (ts.isVariableDeclaration(decl) && decl.initializer) body = decl.initializer;
  scanWithReferences(body, info, state);
}

function followImport(imp: { file: string; exportName: string }, state: ScanState): void {
  const targetInfo = loadModule(imp.file);
  if (imp.exportName === '*') {
    scanModuleLevel(targetInfo, state);
    return;
  }
  const key = `${imp.file}::${imp.exportName}`;
  if (state.visited.has(key)) return;
  state.visited.add(key);
  const decl = exportedDecl(targetInfo, imp.exportName);
  if (decl) scanWithReferences(decl, targetInfo, state);
}

function scriptPathFragments(info: ModuleInfo): string[] {
  // literal fragments like "../scripts/export.ts" or "export.ts" resolve
  // against the scanning file's directory (the HERE + join(...) idiom)
  const out: string[] = [];
  const fileDir = dirname(info.file);
  const tryResolve = (joined: string): void => {
    if (!/[\w.-]+\.(ts|mjs|js)$/.test(joined)) return;
    const rel = joined.replace(/^\.\//, '');
    let dir = fileDir;
    for (let up = 0; up < 4; up++) {
      const candidate = resolve(dir, rel);
      if (existsSync(candidate) && statSync(candidate).isFile() && !TEST_RE.test(candidate)) {
        out.push(candidate);
        return;
      }
      dir = dirname(dir);
    }
  };
  const walk = (n: ts.Node): void => {
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && !(ts.isCallExpression(n.parent) && n.parent.arguments.includes(n as never))) {
      tryResolve(n.text);
    }
    if (ts.isCallExpression(n) && /(^|\.)join$|(^|\.)resolve$/.test(n.expression.getText())) {
      // path.join(HERE, "..", "scripts", "x.ts") style: concat literal args,
      // treating bare uppercase dir constants (HERE, TEST_DIR...) as fileDir
      const parts: string[] = [];
      let ok = true;
      for (const arg of n.arguments) {
        if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) parts.push(arg.text);
        else if (ts.isIdentifier(arg) && /^[A-Z][A-Z_]*$/.test(arg.text)) parts.push('');
        else { ok = false; break; }
      }
      if (ok && parts.length > 0) {
        if (parts[0] === '') parts[0] = '.';
        tryResolve(parts.join('/'));
      }
    }
    ts.forEachChild(n, walk);
  };
  walk(info.source);
  return out;
}

export function classifyFile(entry: string): { hits: Hit[] } {
  const abs = resolve(entry);
  const info = loadModule(abs);
  const state: ScanState = { hits: [], visited: new Set() };
  // test file: scan whole (every statement, including function bodies)
  scanNodeForHits(info.source, abs, state.hits, null);
  // then follow its imports and module-level references usage-aware
  for (const st of info.source.statements) {
    scanWithReferencesLight(st, info, state);
  }
  // spawned child scripts: scan whole — a spawned script runs its program
  for (const target of scriptPathFragments(info)) {
    const key = `${target}::whole`;
    if (!state.visited.has(key)) {
      state.visited.add(key);
      scanWithReferences(loadModule(target).source, loadModule(target), state);
    }
  }
  // dedupe hits
  const seen = new Set<string>();
  const hits = state.hits.filter((h) => {
    const k = `${h.file}:${h.line}:${h.kind}:${h.detail}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return { hits };
}

function scanWithReferencesLight(node: ts.Node, info: ModuleInfo, state: ScanState): void {
  // follow references in the test file's statements into imports
  const idents = new Set<string>();
  const walk = (n: ts.Node): void => {
    if (ts.isIdentifier(n)) idents.add(n.text);
    ts.forEachChild(n, walk);
  };
  walk(node);
  for (const name of idents) {
    const imp = info.imports.get(name);
    if (imp) {
      const key = `${imp.file}::${imp.exportName}`;
      if (!state.visited.has(key)) followImport(imp, state);
    }
  }
}

function walkTests(root: string): string[] {
  const out: string[] = [];
  const stack = [root];
  while (stack.length > 0) {
    const dir = stack.pop()!;
    for (const entry of readDirSafe(dir)) {
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) {
        if (entry !== 'node_modules') stack.push(full);
      } else if (TEST_RE.test(entry)) {
        out.push(full);
      }
    }
  }
  return out.sort();
}

import { readdirSync } from 'node:fs';
function readDirSafe(dir: string): string[] {
  try { return readdirSync(dir); } catch { return []; }
}

if (import.meta.main) {
  const roots = process.argv.slice(2).map((r) => resolve(r));
  const all: string[] = [];
  for (const root of roots) for (const f of walkTests(root)) all.push(f);
  const files: Record<string, { verdict: string; hits: Hit[] }> = {};
  let heavy = 0, light = 0;
  for (const file of all) {
    const rel = relative(process.cwd(), file);
    try {
      const { hits } = classifyFile(file);
      const verdict = hits.length > 0 ? 'heavy' : 'light';
      if (verdict === 'heavy') heavy++; else light++;
      files[rel] = { verdict, hits };
    } catch (err) {
      files[rel] = { verdict: 'error', hits: [{ file: rel, kind: 'error', detail: String(err).slice(0, 200), line: 0 }] };
    }
  }
  console.log(JSON.stringify({ summary: { total: all.length, heavy, light }, files }, null, 1));
}
