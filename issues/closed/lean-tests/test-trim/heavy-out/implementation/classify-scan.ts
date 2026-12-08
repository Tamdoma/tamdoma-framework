#!/usr/bin/env bun
// classify-scan.ts — heavy-out nomination scan, stage-1 wired set.
// Enumerates every file framework:verify reaches at HEAD, classifies each
// with the usage-aware heavy classifier carried from verify-area-lanes
// (implementation/classify-heavy.ts), and emits unresolved-spawn skip
// signals plus domain token hits for the confirmation read.
// Run inside the leaf worktree: bun <this> <worktree-root> <out.json>

import ts from 'typescript';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';

const TEST_RE = /(\.(test|spec)\.(ts|tsx|js|mjs|mts|cjs|jsx)|_test\.(ts|js|mts|mjs|cjs|jsx))$/;

const BROWSER_CALL = /^(chromium|firefox|webkit|puppeteer)\.(launch|launchPersistentContext)$/;
const BROWSER_IDENT = new Set(['launchTestBrowser', 'mintBrowserRuntime']);
const SPAWN_CALLS = new Set(['spawn', 'spawnSync', 'execFile', 'execFileSync', 'exec', 'execSync', 'Bun.spawn', 'Bun.spawnSync']);
const BUILD_CMD = /(?:^|\s)(?:bunx\s+)?astro\s+build(?:\s|$)|(?:^|\s)(?:bunx\s+)?astro\s+dev(?!\s+stop)(?:\s|$)|(?:^|\s)(?:bunx\s+)?astro\s+preview(?:\s|$)|(?:^|\s)vite\s+(?:build|dev)(?:\s|$)|(?:^|\s)bun\s+run\s+build(?:\s|$)|(?:^|\s)bun\s+build(?:\s|$)/;

// Domain tokens the token classifier cannot see: emdash conversion, whole-site
// renders, lighthouse, capture tooling, long-lived server boots.
const DOMAIN_TOKENS: Record<string, RegExp> = {
  lighthouse: /\blighthouse\b|chrome-launcher/,
  'emdash-convert': /runEmdashConversion|emdash convert|convertSite\(|convertEmDash|EmdashConverter/,
  'render-site': /renderSite\(|render-site|renderWholeSite/,
  'dev-server': /astro dev|vite dev|bun run dev|wrangler dev|startLocalEmDash|startEmDashServer/,
  capture: /capture-chain|captureEvidence|takeScreenshot|page\.screenshot/,
};

export interface Hit { file: string; kind: string; detail: string; line: number }

interface ModuleInfo {
  file: string;
  source: ts.SourceFile;
  imports: Map<string, { file: string; exportName: string }>;
  sideEffectSpecs: string[];
  decls: Map<string, ts.Node>;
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
      const target = resolveImport(abs, st.moduleSpecifier.text);
      if (target) sideEffectSpecs.push(target);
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

function bindingInitializer(node: ts.Node, name: string): ts.Expression | null {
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

function spawnScriptTargets(call: ts.CallExpression): string[] {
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

interface ScanState {
  hits: Hit[];
  unresolvedSpawns: Hit[];
  visited: Set<string>;
}

function scanNodeForHits(node: ts.Node, file: string, state: ScanState, insideFn: string | null): void {
  const visit = (n: ts.Node, fnBody: ts.Node | null): void => {
    if (ts.isCallExpression(n)) {
      const callee = calleeText(n.expression);
      if (BROWSER_CALL.test(callee)) {
        state.hits.push({ file, kind: 'browser-launch', detail: callee, line: lineOf(n) });
      }
      if (/^Bun\.serve$/.test(callee)) {
        state.hits.push({ file, kind: 'server-start', detail: callee, line: lineOf(n) });
      }
      if (/^new Miniflare$/.test(callee) || callee === 'unstable_dev') {
        state.hits.push({ file, kind: 'server-start', detail: callee, line: lineOf(n) });
      }
      if (callee === 'createServer' || callee === 'http.createServer' || callee === 'net.createServer' || callee.endsWith('.createServer')) {
        const scope = fnBody ?? n;
        const text = scope.getText();
        const probe = /\.listen\(\s*0[\s,)]/.test(text) && /\.close\(/.test(text);
        if (!probe) state.hits.push({ file, kind: 'server-start', detail: callee, line: lineOf(n) });
      }
      if (SPAWN_CALLS.has(callee) || SPAWN_CALLS.has(callee.split('.').slice(-2).join('.'))) {
        const argvText = spawnArgvText(n).join(' ');
        if (BUILD_CMD.test(' ' + argvText + ' ')) {
          state.hits.push({ file, kind: 'build-run', detail: argvText.slice(0, 80), line: lineOf(n) });
        }
        // skip signal: a spawn whose argv constant-folds to nothing and is
        // not a zero-arg call (zero-arg spawns do not exist in practice)
        if (spawnArgvText(n).length === 0 && n.arguments.length > 0) {
          state.unresolvedSpawns.push({ file, kind: 'unresolved-spawn', detail: callee, line: lineOf(n) });
        }
        for (const target of spawnScriptTargets(n)) {
          state.hits.push({ file, kind: 'spawn-target', detail: target, line: lineOf(n) });
        }
      }
    }
    if (ts.isNewExpression(n)) {
      const callee = calleeText(n.expression);
      if (callee === 'Miniflare') state.hits.push({ file, kind: 'server-start', detail: 'new Miniflare', line: lineOf(n) });
    }
    if (ts.isIdentifier(n) && BROWSER_IDENT.has(n.text)) {
      if (!(ts.isFunctionDeclaration(n.parent) || ts.isVariableDeclaration(n.parent) || ts.isImportSpecifier(n.parent) || ts.isExportSpecifier(n.parent))) {
        state.hits.push({ file, kind: 'browser-launch', detail: n.text, line: lineOf(n) });
      }
    }
    const isFn = ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n);
    ts.forEachChild(n, (c) => visit(c, isFn ? n : fnBody));
  };
  const lineOf = (n: ts.Node): number => node.getSourceFile().getLineAndCharacterOfPosition(n.getStart()).line + 1;
  visit(node, null);
}

function exportedDecl(info: ModuleInfo, exportName: string): ts.Node | null {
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
  return info.decls.get(exportName) ?? null;
}

function scanModuleLevel(info: ModuleInfo, state: ScanState): void {
  const key = `${info.file}::module`;
  if (state.visited.has(key)) return;
  state.visited.add(key);
  for (const st of info.source.statements) {
    if (ts.isImportDeclaration(st) || ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) ||
        ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isExportDeclaration(st) ||
        ts.isVariableStatement(st)) {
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
  scanNodeForHits(node, info.file, state, null);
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

function classifyFile(entry: string): { hits: Hit[]; unresolvedSpawns: Hit[] } {
  const abs = resolve(entry);
  const info = loadModule(abs);
  const state: ScanState = { hits: [], unresolvedSpawns: [], visited: new Set() };
  scanNodeForHits(info.source, abs, state, null);
  for (const st of info.source.statements) {
    scanWithReferencesLight(st, info, state);
  }
  for (const target of scriptPathFragments(info)) {
    const key = `${target}::whole`;
    if (!state.visited.has(key)) {
      state.visited.add(key);
      scanWithReferences(loadModule(target).source, loadModule(target), state);
    }
  }
  const dedupe = (hits: Hit[]): Hit[] => {
    const seen = new Set<string>();
    return hits.filter((h) => {
      const k = `${h.file}:${h.line}:${h.kind}:${h.detail}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  return { hits: dedupe(state.hits), unresolvedSpawns: dedupe(state.unresolvedSpawns) };
}

function scanWithReferencesLight(node: ts.Node, info: ModuleInfo, state: ScanState): void {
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

// ---- wired-set expansion (mirrors verify-aliases.test.ts) ----

function normalizeTestArg(arg: string): string {
  return arg.replace(/^\.\//, '').replace(/\/+$/, '');
}

function isTestFileName(fileName: string): boolean {
  return /\.(test|spec)\.[^.]+$/.test(fileName) || /_test\.[^.]+$/.test(fileName);
}

interface BunTestInvocation {
  paths: string[];
  ignorePatterns: string[];
}

function bunTestInvocations(body: string): BunTestInvocation[] {
  const invocations: BunTestInvocation[] = [];
  for (const segment of body.split('&&')) {
    const tokens = segment.trim().split(/\s+/).filter((token) => token !== '');
    const start = tokens.findIndex((token, index) => token === 'bun' && tokens[index + 1] === 'test');
    if (start === -1) continue;
    const invocation: BunTestInvocation = { paths: [], ignorePatterns: [] };
    for (let index = start + 2; index < tokens.length; index += 1) {
      const token = tokens[index];
      if (token === '--path-ignore-patterns') {
        const value = tokens[index + 1];
        if (value !== undefined) {
          invocation.ignorePatterns.push(value);
          index += 1;
        }
      } else if (token.startsWith('--path-ignore-patterns=')) {
        invocation.ignorePatterns.push(token.slice('--path-ignore-patterns='.length));
      } else if (!token.startsWith('-')) {
        invocation.paths.push(token);
      }
    }
    invocations.push(invocation);
  }
  return invocations;
}

function ignoredByPatterns(entry: string, patterns: string[]): boolean {
  return patterns.some((pattern) => new Bun.Glob(pattern).match(entry));
}

interface TreeAccess {
  isFile(entry: string): boolean;
  isDirectory(entry: string): boolean;
  listTestFiles(dir: string): string[];
  readFile?(entry: string): string;
}

function worktreeTree(root: string): TreeAccess {
  const stats = (entry: string): ReturnType<typeof statSync> | null => {
    try {
      return statSync(join(root, entry));
    } catch {
      return null;
    }
  };
  return {
    readFile: (entry: string): string => readFileSync(join(root, entry), 'utf8'),
    isFile: (entry) => stats(entry)?.isFile() ?? false,
    isDirectory: (entry) => stats(entry)?.isDirectory() ?? false,
    listTestFiles: (dir) => {
      const found: string[] = [];
      const walk = (current: string): void => {
        for (const child of readdirSync(join(root, current), { withFileTypes: true })) {
          const rel = `${current}/${child.name}`;
          if (child.isDirectory()) walk(rel);
          else if (isTestFileName(child.name)) found.push(rel);
        }
      };
      walk(dir);
      return found.sort();
    },
  };
}

function scriptFileTargets(body: string): string[] {
  const matches = body.match(/(?<![\w$])(?:\.\/)?(?:\.claude|integrations)\/[\w.\-/]+/g) ?? [];
  return [...new Set(matches.map((match) => normalizeTestArg(match)))].sort();
}

const leadTriggerRunner: string = '.claude/skills/dev-build-astro/test/lead-trigger/run.js';
const mpaNavigationRunner: string = '.claude/skills/dev-build-astro/test/mpa-navigation/run.js';

const specRunners: Map<string, string> = new Map([
  [leadTriggerRunner, 'PROJECTS'],
  [mpaNavigationRunner, 'SPECS'],
]);

function runnerProjectSpecs(runner: string, arrayName: string, tree: TreeAccess): string[] {
  if (tree.readFile === undefined) return [];
  let sourceText: string;
  try {
    sourceText = tree.readFile(runner);
  } catch {
    return [];
  }
  const source: ts.SourceFile = ts.createSourceFile(runner, sourceText, ts.ScriptTarget.Latest, true);
  const projects: ts.VariableDeclaration | undefined = source.statements
    .filter(ts.isVariableStatement)
    .flatMap((statement) => [...statement.declarationList.declarations])
    .find((declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === arrayName);
  if (projects === undefined) return [];
  if (projects.initializer === undefined || !ts.isArrayLiteralExpression(projects.initializer)) {
    throw new Error(`${runner}: expected a ${arrayName} array`);
  }
  return projects.initializer.elements.map((project): string => {
    let specText: string;
    if (ts.isObjectLiteralExpression(project)) {
      const spec: ts.PropertyAssignment | undefined = project.properties
        .filter(ts.isPropertyAssignment)
        .find((property) => ts.isIdentifier(property.name) && property.name.text === 'spec');
      if (spec === undefined || !ts.isStringLiteral(spec.initializer)) {
        throw new Error(`${runner}: expected a literal project spec`);
      }
      specText = spec.initializer.text;
    } else if (ts.isStringLiteral(project)) {
      specText = project.text;
    } else {
      throw new Error(`${runner}: expected a project object or spec string`);
    }
    return join(dirname(runner), specText).replace(/\\/g, '/');
  });
}

function reachableScriptNames(scripts: Record<string, string>, rootScript: string): Set<string> {
  const names = new Set<string>();
  const visited = new Set<string>();
  function visit(scriptName: string): void {
    if (visited.has(scriptName)) return;
    visited.add(scriptName);
    const script = scripts[scriptName];
    if (typeof script !== 'string' || script.trim() === '') return;
    names.add(scriptName);
    for (const match of script.matchAll(/\bbun\s+run\b([^&|;]*)/g)) {
      for (const token of match[1].split(/\s+/)) {
        if (token !== '' && !token.startsWith('--')) {
          visit(token);
        }
      }
    }
  }
  visit(rootScript);
  return names;
}

function expandScriptFiles(scripts: Record<string, string>, name: string, tree: TreeAccess): string[] {
  const body = scripts[name];
  if (typeof body !== 'string') return [];
  const files = new Set<string>();
  for (const segment of body.split('&&')) {
    const tokens = segment.trim().split(/\s+/);
    const nodeIndex = tokens.indexOf('node');
    if (nodeIndex !== -1) {
      const declaration = specRunners.get(normalizeTestArg(tokens[nodeIndex + 1] ?? ''));
      if (declaration !== undefined) {
        for (const specFile of runnerProjectSpecs(tokens[nodeIndex + 1], declaration, tree)) {
          files.add(specFile);
        }
      }
    }
  }
  for (const invocation of bunTestInvocations(body)) {
    for (const arg of invocation.paths) {
      if (arg.startsWith('.') && !arg.startsWith('./')) continue;
      const entry = normalizeTestArg(arg);
      if (entry === '') continue;
      if (ignoredByPatterns(entry, invocation.ignorePatterns)) continue;
      if (tree.isFile(entry)) {
        files.add(entry);
      } else if (tree.isDirectory(entry)) {
        for (const file of tree.listTestFiles(entry)) {
          if (!ignoredByPatterns(file, invocation.ignorePatterns)) files.add(file);
        }
      }
    }
  }
  return [...files].sort();
}

// runner files: scriptFileTargets that exist as files, minus bun-test path
// args already expanded (they are covered as test files). Includes non-test
// scripts (runners, fixture drivers, verifier programs), playwright configs,
// and e2e spec files a sh -c body names bare (they are no bun-test path arg).
function expandRunnerFiles(scripts: Record<string, string>, name: string, tree: TreeAccess): string[] {
  const body = scripts[name];
  if (typeof body !== 'string') return [];
  const files = new Set<string>();
  for (const target of scriptFileTargets(body)) {
    if (!tree.isFile(target)) continue;
    if (isTestFileName(target)) continue;
    files.add(target);
  }
  return [...files].sort();
}

// Spec files a playwright or node runner body names that ARE test files but
// never appear as a bun-test path arg (sh -c quoting hides them from path
// expansion). They belong to the file corpus, not the runner corpus.
function expandSpecTargets(scripts: Record<string, string>, name: string, tree: TreeAccess): string[] {
  const body = scripts[name];
  if (typeof body !== 'string') return [];
  const files = new Set<string>();
  for (const target of scriptFileTargets(body)) {
    if (tree.isFile(target) && isTestFileName(target)) files.add(target);
  }
  return [...files].sort();
}

if (import.meta.main) {
  const root = resolve(process.argv[2] ?? process.cwd());
  const outPath = process.argv[3];
  process.chdir(root);
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  const scripts = pkg.scripts;
  const tree = worktreeTree(root);

  const steps = [...reachableScriptNames(scripts, 'framework:verify')].filter((n) => n !== 'framework:verify');
  const perFile = new Map<string, Set<string>>(); // file -> scripts
  const perRunner = new Map<string, Set<string>>();
  const scriptFiles = new Map<string, string[]>();
  const scriptRunners = new Map<string, string[]>();

  for (const step of steps) {
    const files = [...new Set([...expandScriptFiles(scripts, step, tree), ...expandSpecTargets(scripts, step, tree)])].sort();
    const runners = expandRunnerFiles(scripts, step, tree);
    scriptFiles.set(step, files);
    scriptRunners.set(step, runners);
    for (const f of files) {
      if (!perFile.has(f)) perFile.set(f, new Set());
      perFile.get(f)!.add(step);
    }
    for (const r of runners) {
      if (!perRunner.has(r)) perRunner.set(r, new Set());
      perRunner.get(r)!.add(step);
    }
  }

  const onDemandList = readFileSync(join(root, '.claude/hooks/tests/verify-on-demand.txt'), 'utf8')
    .split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#'));
  const onDemand = new Set(onDemandList);

  // drop files already outside verify
  const allFiles = [...perFile.keys()].filter((f) => !onDemand.has(f)).sort();
  const allRunners = [...perRunner.keys()].filter((f) => !onDemand.has(f)).sort();

  const DEFERRED = /^\.claude\/(skills\/dev-build-emdash|workspaces\/seo\/satellite-network)\//;

  const result: Record<string, unknown> = {
    steps: steps.sort(),
    files: {} as Record<string, unknown>,
    runners: {} as Record<string, unknown>,
    summary: {} as Record<string, number>,
  };
  const filesOut = result.files as Record<string, unknown>;
  const runnersOut = result.runners as Record<string, unknown>;

  let heavy = 0, light = 0, errors = 0, deferred = 0;
  for (const file of allFiles) {
    const areaDeferred = DEFERRED.test(file);
    let classification: { hits: Hit[]; unresolvedSpawns: Hit[] } = { hits: [], unresolvedSpawns: [] };
    let error: string | null = null;
    try {
      classification = classifyFile(join(root, file));
    } catch (err) {
      error = String(err).slice(0, 200);
    }
    // domain token counts in the file itself
    let text = '';
    try { text = readFileSync(join(root, file), 'utf8'); } catch { /* unreadable */ }
    const tokens: Record<string, number[]> = {};
    const lines = text.split('\n');
    for (const [name, re] of Object.entries(DOMAIN_TOKENS)) {
      const hitLines: number[] = [];
      lines.forEach((line, i) => { if (re.test(line)) hitLines.push(i + 1); });
      if (hitLines.length > 0) tokens[name] = hitLines.slice(0, 10);
    }
    const verdict = error ? 'error' : (classification.hits.some((h) => h.kind !== 'spawn-target') ? 'heavy' : 'light');
    if (areaDeferred) deferred++;
    else if (verdict === 'heavy') heavy++;
    else if (verdict === 'light') light++;
    else errors++;
    filesOut[file] = {
      verdict,
      hits: classification.hits.map((h) => ({ ...h, file: relative(root, h.file) })),
      unresolvedSpawns: classification.unresolvedSpawns.map((h) => ({ ...h, file: relative(root, h.file) })),
      domainTokens: tokens,
      scripts: [...perFile.get(file)!],
      deferredArea: areaDeferred,
      error,
    };
  }
  for (const runner of allRunners) {
    const areaDeferred = DEFERRED.test(runner);
    let classification: { hits: Hit[]; unresolvedSpawns: Hit[] } = { hits: [], unresolvedSpawns: [] };
    let error: string | null = null;
    try {
      classification = classifyFile(join(root, runner));
    } catch (err) {
      error = String(err).slice(0, 200);
    }
    let text = '';
    try { text = readFileSync(join(root, runner), 'utf8'); } catch { /* unreadable */ }
    const tokens: Record<string, number[]> = {};
    const lines = text.split('\n');
    for (const [name, re] of Object.entries(DOMAIN_TOKENS)) {
      const hitLines: number[] = [];
      lines.forEach((line, i) => { if (re.test(line)) hitLines.push(i + 1); });
      if (hitLines.length > 0) tokens[name] = hitLines.slice(0, 10);
    }
    const verdict = error ? 'error' : (classification.hits.some((h) => h.kind !== 'spawn-target') ? 'heavy' : 'light');
    runnersOut[runner] = {
      verdict,
      hits: classification.hits.map((h) => ({ ...h, file: relative(root, h.file) })),
      unresolvedSpawns: classification.unresolvedSpawns.map((h) => ({ ...h, file: relative(root, h.file) })),
      domainTokens: tokens,
      scripts: [...perRunner.get(runner)!],
      deferredArea: areaDeferred,
      error,
    };
  }
  result.summary = {
    steps: steps.length,
    testFiles: allFiles.length,
    runnerFiles: allRunners.length,
    heavyStage1Candidates: heavy,
    light: light,
    errors,
    deferredAreaFiles: deferred,
  };
  result.scriptFiles = Object.fromEntries(scriptFiles);
  result.scriptRunners = Object.fromEntries(scriptRunners);

  const json = JSON.stringify(result, null, 1);
  if (outPath) {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(outPath, json);
    console.log(`written ${outPath}: ${allFiles.length} test files, ${allRunners.length} runners, ${steps.length} steps`);
  } else {
    console.log(json);
  }
}
