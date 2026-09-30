#!/usr/bin/env bun
/**
 * verify-emdash-queries.ts — static cache/query checker for an emdash site.
 *
 * Usage:
 *   bun verify-emdash-queries.ts <project>
 *
 * Scans <project>/src/** .ts and .astro files with the TypeScript compiler API. For
 * .astro files only the frontmatter fence (between the first two `---` lines
 * at file start) is parsed; the template body is not TypeScript and is never
 * read. Calls are matched by callee name plus path class only — imports are
 * never resolved (plan D4/N2).
 *
 * Codes (one per rule, reported as CODE:file:line, exit 1 on any finding):
 *   CACHE_SET_OUTSIDE_ROUTE    Astro.cache.set outside src/pages/**
 *   SHARED_LOADER_WITHOUT_HINT route calls getMenu(, getEmDashEntry("site",...)
 *                              or getSiteSetting( (unless loadSiteSettings is
 *                              used) with no Astro.cache.set in the file
 *   SITE_SETTINGS_BATCH_READ   getSiteSettings( or getSiteSettingsWithCacheHint(
 *   LOCALS_DB_READ             any read of Astro.locals.emdash.db
 *   UNBOUNDED_LISTING          getEmDashCollection( without a second argument
 *                              carrying a literal `limit` property
 *   ID_ARRAY_FILTER            a where: initializer containing an array literal
 *                              or an identifier bound to one in the same file
 *   FETCH_IN_LOOP              getEmDash* call inside a loop or a forEach/map
 *                              callback (checked via AST ancestors)
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';

const BATCH_READERS = new Set(['getSiteSettings', 'getSiteSettingsWithCacheHint']);
const ITERATION_KINDS = new Set([
  ts.SyntaxKind.ForStatement,
  ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.ForOfStatement,
  ts.SyntaxKind.WhileStatement,
  ts.SyntaxKind.DoStatement,
]);
const CALLBACK_METHODS = new Set(['forEach', 'map']);

const walk = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else if (/\.(ts|astro)$/.test(entry.name)) files.push(full);
  }
  return files;
};

const frontmatter = (text: string): { code: string; offset: number } | null => {
  const firstBreak = text.indexOf('\n');
  if (firstBreak < 0 || text.slice(0, firstBreak).trim() !== '---') return null;
  const body = text.slice(firstBreak + 1);
  const close = body.indexOf('\n---');
  if (close < 0) return null;
  return { code: body.slice(0, close), offset: 1 };
};

const calleeName = (node: ts.CallExpression): string | undefined => {
  const expr = node.expression;
  if (ts.isIdentifier(expr)) return expr.text;
  if (ts.isPropertyAccessExpression(expr)) return expr.name.text;
  return undefined;
};

const chainText = (node: ts.PropertyAccessExpression): string => {
  const parts = [node.name.text];
  let current: ts.Expression = node.expression;
  while (ts.isPropertyAccessExpression(current)) {
    parts.unshift(current.name.text);
    current = current.expression;
  }
  if (ts.isIdentifier(current)) parts.unshift(current.text);
  return parts.join('.');
};

const isWriteTarget = (node: ts.PropertyAccessExpression): boolean => {
  const parent = node.parent;
  if (ts.isBinaryExpression(parent) && parent.left === node) {
    const op = parent.operatorToken.kind;
    return op >= ts.SyntaxKind.FirstAssignment && op <= ts.SyntaxKind.LastAssignment;
  }
  if (ts.isPrefixUnaryExpression(parent) || ts.isPostfixUnaryExpression(parent)) {
    return parent.operator === ts.SyntaxKind.PlusPlusToken || parent.operator === ts.SyntaxKind.MinusMinusToken;
  }
  return false;
};

const insideIteration = (node: ts.Node): boolean => {
  for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
    if (ITERATION_KINDS.has(ancestor.kind)) return true;
    if (
      (ts.isArrowFunction(ancestor) || ts.isFunctionExpression(ancestor)) &&
      ts.isCallExpression(ancestor.parent) &&
      ancestor.parent.arguments.some((arg) => arg === ancestor) &&
      ts.isPropertyAccessExpression(ancestor.parent.expression) &&
      CALLBACK_METHODS.has(ancestor.parent.expression.name.text)
    ) {
      return true;
    }
  }
  return false;
};

const hasLiteralLimit = (node: ts.CallExpression): boolean => {
  const options = node.arguments[1];
  return (
    options !== undefined &&
    ts.isObjectLiteralExpression(options) &&
    options.properties.some(
      (prop) =>
        (ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)) &&
        ts.isIdentifier(prop.name) &&
        prop.name.text === 'limit'
    )
  );
};

const unwrap = (node: ts.Expression): ts.Expression =>
  ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node)
    ? unwrap(node.expression)
    : node;

export function checkProject(projectRoot: string): string[] {
  const srcDir = join(projectRoot, 'src');
  const findings: string[] = [];

  for (const file of walk(srcDir).sort()) {
    const rel = relative(projectRoot, file).split('\\').join('/');
    const isRoute = rel.startsWith('src/pages/');
    const raw = readFileSync(file, 'utf8');
    const source = file.endsWith('.astro') ? frontmatter(raw) : { code: raw, offset: 0 };
    if (source === null) continue;
    const { code, offset } = source;

    const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

    // ponytail: array bindings are only in-file const/let declarations whose
    // initializer unwraps (as/satisfies/non-null) to an array literal.
    // Imported arrays, call returns and member access are out of static reach;
    // upgrade path is a type-checker pass instead of name resolution.
    const bindings = new Map<ts.Node, Map<string, boolean>>();
    const isScope = (node: ts.Node): boolean =>
      ts.isSourceFile(node) ||
      ts.isBlock(node) ||
      ts.isModuleBlock(node) ||
      ts.isCaseBlock(node) ||
      ts.isFunctionLike(node) ||
      ts.isForStatement(node) ||
      ts.isForInStatement(node) ||
      ts.isForOfStatement(node) ||
      ts.isCatchClause(node);
    const isFunctionScope = (node: ts.Node): boolean =>
      ts.isSourceFile(node) || ts.isFunctionLike(node);
    const scopeForDecl = (node: ts.Node, blockScoped: boolean): ts.Node => {
      let current: ts.Node | undefined = node.parent;
      while (current) {
        if (blockScoped ? isScope(current) : isFunctionScope(current)) return current;
        current = current.parent;
      }
      return sf;
    };
    const recordName = (scope: ts.Node, name: string, arrayInit: boolean): void => {
      const map = bindings.get(scope) ?? new Map<string, boolean>();
      map.set(name, arrayInit);
      bindings.set(scope, map);
    };
    const collect = (node: ts.Node): void => {
      if (ts.isVariableDeclaration(node)) {
        const blockScoped =
          ts.isCatchClause(node.parent) ||
          (ts.isVariableDeclarationList(node.parent) &&
            (ts.getCombinedNodeFlags(node.parent) & ts.NodeFlags.BlockScoped) !== 0);
        const scope = scopeForDecl(node, blockScoped);
        if (ts.isIdentifier(node.name)) {
          const arrayInit =
            node.initializer !== undefined &&
            blockScoped &&
            ts.isArrayLiteralExpression(unwrap(node.initializer));
          recordName(scope, node.name.text, arrayInit);
        } else {
          for (const element of node.name.elements) {
            if (ts.isBindingElement(element) && ts.isIdentifier(element.name)) {
              recordName(scope, element.name.text, false);
            }
          }
        }
      }
      if (ts.isFunctionLike(node)) {
        for (const param of node.parameters) {
          if (ts.isIdentifier(param.name)) {
            recordName(node, param.name.text, false);
          } else {
            for (const element of param.name.elements) {
              if (ts.isBindingElement(element) && ts.isIdentifier(element.name)) {
                recordName(node, element.name.text, false);
              }
            }
          }
        }
      }
      ts.forEachChild(node, collect);
    };
    collect(sf);

    const resolvesToArray = (name: string, from: ts.Node): boolean => {
      let current: ts.Node | undefined = from;
      while (current) {
        if (isScope(current)) {
          const map = bindings.get(current);
          if (map?.has(name)) return map.get(name) ?? false;
        }
        if (current === sf) return false;
        current = current.parent;
      }
      return false;
    };

    const containsProhibitedArray = (node: ts.Node): boolean => {
      if (ts.isArrayLiteralExpression(node)) return true;
      if (ts.isIdentifier(node)) return resolvesToArray(node.text, node);
      if (ts.isPropertyAssignment(node)) return containsProhibitedArray(node.initializer);
      if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) return false;
      let found = false;
      ts.forEachChild(node, (child) => {
        if (!found) found = containsProhibitedArray(child);
      });
      return found;
    };
    const lineOf = (node: ts.Node): number => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1 + offset;
    const report = (codeName: string, node: ts.Node): void => {
      findings.push(codeName + ':' + rel + ':' + lineOf(node));
    };

    let hasCacheSet = false;
    let hasLoadSiteSettings = false;
    let sharedTrigger: ts.CallExpression | undefined;
    let settingTrigger: ts.CallExpression | undefined;

    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        const name = calleeName(node);
        if (
          ts.isPropertyAccessExpression(node.expression) &&
          chainText(node.expression) === 'Astro.cache.set'
        ) {
          hasCacheSet = true;
          if (!isRoute) report('CACHE_SET_OUTSIDE_ROUTE', node);
        }
        if (name === 'loadSiteSettings') hasLoadSiteSettings = true;
        if (name !== undefined && BATCH_READERS.has(name)) report('SITE_SETTINGS_BATCH_READ', node);
        if (name === 'getEmDashCollection' && !hasLiteralLimit(node)) report('UNBOUNDED_LISTING', node);
        if (name !== undefined && name.startsWith('getEmDash') && insideIteration(node)) {
          report('FETCH_IN_LOOP', node);
        }
        if (isRoute) {
          if (
            name === 'getMenu' ||
            (name === 'getEmDashEntry' &&
              node.arguments.length > 0 &&
              ts.isStringLiteral(node.arguments[0]) &&
              node.arguments[0].text === 'site')
          ) {
            sharedTrigger ??= node;
          }
          if (name === 'getSiteSetting') settingTrigger ??= node;
        }
      }
      if (
        ts.isPropertyAccessExpression(node) &&
        chainText(node) === 'Astro.locals.emdash.db' &&
        !isWriteTarget(node)
      ) {
        report('LOCALS_DB_READ', node);
      }
      if (
        ts.isPropertyAssignment(node) &&
        (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) &&
        node.name.text === 'where' &&
        containsProhibitedArray(node.initializer)
      ) {
        report('ID_ARRAY_FILTER', node);
      }
      ts.forEachChild(node, visit);
    };
    ts.forEachChild(sf, visit);

    const trigger = sharedTrigger ?? (hasLoadSiteSettings ? undefined : settingTrigger);
    if (isRoute && trigger && !hasCacheSet) report('SHARED_LOADER_WITHOUT_HINT', trigger);
  }

  return Array.from(new Set(findings)).sort();
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    console.error('usage: bun verify-emdash-queries.ts <project>');
    process.exit(2);
  }
  const projectRoot = resolve(args[0]);
  if (!existsSync(join(projectRoot, 'src'))) {
    console.error('SOURCE_DIR_MISSING:' + join(projectRoot, 'src'));
    process.exit(1);
  }
  const findings = checkProject(projectRoot);
  for (const finding of findings) console.error(finding);
  if (findings.length > 0) {
    console.log('emdash-queries: ' + findings.length + ' findings');
    process.exit(1);
  }
  console.log('emdash-queries: ok');
  process.exit(0);
}
