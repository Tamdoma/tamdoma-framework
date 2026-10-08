const babelParser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

const JAVASCRIPT_MIME_ESSENCES = new Set([
  'application/ecmascript',
  'application/javascript',
  'application/x-ecmascript',
  'application/x-javascript',
  'text/ecmascript',
  'text/javascript',
  'text/javascript1.0',
  'text/javascript1.1',
  'text/javascript1.2',
  'text/javascript1.3',
  'text/javascript1.4',
  'text/javascript1.5',
  'text/jscript',
  'text/livescript',
  'text/x-ecmascript',
  'text/x-javascript',
]);

function literalLocation(node) {
  return node.loc ? `${node.loc.start.line}:${node.loc.start.column}` : `${node.start}:${node.end}`;
}

function parseErrorLocation(error) {
  return error.loc ? `${error.loc.line}:${error.loc.column}` : 'unknown';
}

function isExecutableInlineScript(attributes) {
  if (attributes.has('src')) return false;
  const type = (attributes.get('type') || '').trim().toLowerCase();
  const mimeEssence = type.split(';', 1)[0].trim();
  return type === '' || type === 'module' || JAVASCRIPT_MIME_ESSENCES.has(mimeEssence);
}

function pushCandidate(candidates, spans, node, reference) {
  const span = `${node.start}:${node.end}`;
  if (spans.has(span)) return;
  spans.add(span);
  candidates.push({ location: literalLocation(node), reference });
}

function collectScriptReferences(source) {
  let ast;
  try {
    ast = babelParser.parse(source, { sourceType: 'unambiguous', ranges: true });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { candidates: [], parseError: { location: parseErrorLocation(error) } };
    }
    throw error;
  }

  const candidates = [];
  const spans = new Set();
  traverse(ast, {
    StringLiteral(pathRef) {
      pushCandidate(candidates, spans, pathRef.node, pathRef.node.value);
    },
    TemplateLiteral(pathRef) {
      const node = pathRef.node;
      const quasi = node.quasis[0];
      const reference = quasi.value.cooked ?? quasi.value.raw;
      pushCandidate(candidates, spans, node.expressions.length === 0 ? node : quasi, reference);
    },
  });
  return { candidates, parseError: null };
}

function collectInlineScriptReferences(node, attributes, relativePath, ordinal) {
  if (!isExecutableInlineScript(attributes)) return null;
  const source = (node.childNodes || [])
    .filter((child) => child.nodeName === '#text')
    .map((child) => child.value)
    .join('');
  return {
    file: `${relativePath}#inline-script-${ordinal}`,
    ...collectScriptReferences(source),
  };
}

module.exports = {
  isExecutableInlineScript,
  collectInlineScriptReferences,
  collectScriptReferences,
};
