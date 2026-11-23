const fs = require('fs');
const path = require('path');
const { loadTypeScript } = require('./typescript-resolve.js');

const templatePath = path.join(__dirname, '..', '..', '..', 'kit', 'pattern-markdown-guard.ts');

function finding(file, detail) {
  return { file, line: 1, detail };
}

// One import declaration counts when it points at src/utils/markdown-guard.ts
// AND binds inlineMarkdown: { inlineMarkdown }, { inlineMarkdown as X }, or a
// namespace import (* as G) all bind it; type-only clauses and specifiers and
// default imports never do (mirrors localsOf in composition-page-map-resolver).
function bindsInlineMarkdown(ts, clause) {
  if (!clause || clause.isTypeOnly) return false;
  const bindings = clause.namedBindings;
  if (!bindings) return false;
  if (ts.isNamespaceImport(bindings)) return true;
  for (const specifier of bindings.elements) {
    if (specifier.isTypeOnly) continue;
    const imported = specifier.propertyName ? specifier.propertyName.text : specifier.name.text;
    if (imported === 'inlineMarkdown') return true;
  }
  return false;
}

function checkMarkdownGuard(projectPath) {
  const markdownTsAbs = path.join(projectPath, 'src', 'utils', 'markdown.ts');
  const guardAbs = path.join(projectPath, 'src', 'utils', 'markdown-guard.ts');
  const files = [];

  if (!fs.existsSync(markdownTsAbs)) {
    return { ok: true, files, message: 'no src/utils/markdown.ts — markdown guard check not applicable' };
  }

  if (!fs.existsSync(guardAbs)) {
    files.push(finding('src/utils/markdown-guard.ts', 'Missing consumer-local inline-markdown guard'));
  } else {
    const expected = fs.readFileSync(templatePath);
    const actual = fs.readFileSync(guardAbs);
    if (!actual.equals(expected)) {
      files.push(finding('src/utils/markdown-guard.ts', 'Guard is stale or differs from the kit markdown guard'));
    }
  }

  const ts = loadTypeScript(projectPath);
  const source = ts.createSourceFile(
    markdownTsAbs, fs.readFileSync(markdownTsAbs, 'utf8'),
    ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let bound = false;
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const specifier = ts.isStringLiteral(statement.moduleSpecifier) ? statement.moduleSpecifier.text : null;
    if (!specifier) continue;
    const resolvedBase = path.resolve(path.dirname(markdownTsAbs), specifier);
    const resolved = fs.existsSync(resolvedBase) ? resolvedBase
      : fs.existsSync(resolvedBase + '.ts') ? resolvedBase + '.ts'
      : null;
    if (resolved !== guardAbs) continue;
    if (bindsInlineMarkdown(ts, statement.importClause)) {
      bound = true;
      break;
    }
  }
  if (!bound) {
    files.push(finding('src/utils/markdown.ts', 'Missing inlineMarkdown import bound from ./markdown-guard'));
  }

  return {
    ok: files.length === 0,
    files,
    message: files.length === 0
      ? 'Markdown guard config/helper pair matches the kit contract'
      : 'MARKDOWN_GUARD_STALE: src/utils/markdown-guard.ts must match the kit guard and markdown.ts must import inlineMarkdown from it',
  };
}

module.exports = { checkMarkdownGuard };
