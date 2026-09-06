import * as ts from 'typescript';

// The zero-assertion guard's measurement, kept dependency-light because the preload loads it into
// every self-test entry process. An entrypoint reports the number of its own top-level statements
// that executed: declarations (imports, exports, functions, classes, types, variables) are not
// counted, a variable statement counts only when an initializer does executable work, so a file whose only `import.meta.main` sits inside a quoted fixture string — the B18/M4
// shape, a declared entrypoint that loads, runs nothing and exits 0 — reports zero.
export const ENTRY_EXECUTION_MARKER = 'quality: entry-executed ';
export const ENTRY_EXECUTION_HOOK = '__qualityEntryExecuted';

const DECLARATION_KINDS: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.ImportDeclaration,
  ts.SyntaxKind.ImportEqualsDeclaration,
  ts.SyntaxKind.ExportDeclaration,
  ts.SyntaxKind.ExportAssignment,
  ts.SyntaxKind.FunctionDeclaration,
  ts.SyntaxKind.ClassDeclaration,
  ts.SyntaxKind.InterfaceDeclaration,
  ts.SyntaxKind.TypeAliasDeclaration,
  ts.SyntaxKind.EnumDeclaration,
  ts.SyntaxKind.ModuleDeclaration,
  ts.SyntaxKind.EmptyStatement
]);

const WORK_KINDS: ReadonlySet<ts.SyntaxKind> = new Set([
  ts.SyntaxKind.CallExpression,
  ts.SyntaxKind.NewExpression,
  ts.SyntaxKind.AwaitExpression,
  ts.SyntaxKind.TaggedTemplateExpression
]);

// Executable work inside an expression: a call, construction, await or tagged template reached
// without entering a function or class body, whose contents run later or never.
function hasExecutableWork(node: ts.Node): boolean {
  if (ts.isFunctionLike(node) || ts.isClassLike(node)) return false;
  if (WORK_KINDS.has(node.kind)) return true;
  return node.forEachChild(hasExecutableWork) === true;
}

// A variable statement counts only when an initializer does executable work (round-1 F9): a
// self-test asserting inside a `const` initializer executed, while a table of literals or a
// declared arrow did not.
function isExecutable(statement: ts.Statement): boolean {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.some(
      (declaration) => declaration.initializer !== undefined && hasExecutableWork(declaration.initializer)
    );
  }
  return !DECLARATION_KINDS.has(statement.kind);
}

// The source with a hook call spliced in front of every executable top-level statement.
export function instrumentEntry(sourceText: string, fileName: string): string {
  const source = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true);
  const starts = source.statements
    .filter(isExecutable)
    .map((statement) => statement.getStart(source))
    .sort((left, right) => right - left);
  let instrumented = sourceText;
  for (const start of starts) {
    instrumented = `${instrumented.slice(0, start)}globalThis.${ENTRY_EXECUTION_HOOK}();${instrumented.slice(start)}`;
  }
  return instrumented;
}

export function formatEntryExecutionLine(executed: number): string {
  return `${ENTRY_EXECUTION_MARKER}${executed}`;
}

// The count the entry process reported, or nothing when no report line exists: an entry that never
// reached its exit hook has no measurement, which the caller raises rather than reads as zero.
export function parseEntryExecutionLine(stdout: string): number | undefined {
  const line = stdout.split(/\r?\n/).find((candidate) => candidate.startsWith(ENTRY_EXECUTION_MARKER));
  if (line === undefined) return undefined;
  const executed = Number(line.slice(ENTRY_EXECUTION_MARKER.length));
  if (!Number.isInteger(executed) || executed < 0) throw new Error(`entry execution report is malformed: ${line}`);
  return executed;
}
