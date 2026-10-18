const path = require('path');

// Denylist of HTML tags that indicate content in pages (composition-only violation)
const DENIED_TAGS = [
  'section', 'article', 'aside', 'nav', 'header', 'footer',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'ul', 'ol', 'li', 'a',
  'img', 'picture', 'figure', 'figcaption',
  'form', 'input', 'textarea', 'button', 'label',
  'table', 'thead', 'tbody', 'tr', 'td', 'th',
  'blockquote', 'pre', 'code',
];

// Allowed tags in page body (neutral wrappers)
const ALLOWED_TAGS = ['main', 'div', 'span', 'style', 'script', 'noscript', 'slot'];

// Tags that are neither allowed nor denied (will trigger warning)
// These are technically allowed but suspicious in a composition-only page
const SUSPICIOUS_TAGS = ['svg', 'iframe', 'video', 'audio', 'canvas', 'embed', 'object'];

function splitFrontmatter(source) {
  const match = source.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n([\s\S]*)$/);
  if (!match) return { frontmatter: '', body: source };
  return { frontmatter: match[1] || '', body: match[2] || '' };
}

function lineNumberAt(source, index) {
  return source.slice(0, index).split(/\r?\n/).length;
}

function isInsideDir(filePath, dirPath) {
  const rel = path.relative(dirPath, filePath);
  return rel && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function normalizeComponentPath(value) {
  return String(value || '').replace(/\\/g, '/').replace(/^\.\//, '');
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function resolveImport(projectPath, fromFile, spec) {
  const fromDir = path.dirname(fromFile);
  if (spec.startsWith('./') || spec.startsWith('../')) return path.resolve(fromDir, spec);
  if (spec.startsWith('@/') || spec.startsWith('~/')) return path.join(projectPath, 'src', spec.slice(2));
  if (spec.startsWith('/')) return path.join(projectPath, spec.replace(/^\//, ''));
  return null;
}

function findJsonImportsInFrontmatter(projectPath, pageFile, frontmatter) {
  const imports = [];
  const re = /import\s+[\s\S]*?\sfrom\s+['"]([^'"]+\.json)['"]/g;
  let m;
  while ((m = re.exec(frontmatter))) {
    const spec = m[1];
    const abs = resolveImport(projectPath, pageFile, spec);
    if (abs) imports.push(abs);
  }
  return imports;
}

// Remove text that is not page markup: self-closing script/style elements,
// bodied script/style elements, and HTML comments. Replaced spans become
// same-length whitespace (non-newline chars only) so reported line numbers
// keep pointing at the real line.
function stripNonMarkupText(body) {
  const blank = (text) => text.replace(/[^\n]/g, ' ');
  // Self-closing first so their /> cannot act as an opener that swallows
  // later text via the body patterns below.
  let out = body.replace(/<(script|style)\b[^>]*\/>/g, (m) => blank(m));
  out = out.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, (m) => blank(m));
  // Comments last so a comment inside a script/style body dies with its
  // element and a comment containing "<script>" orphans no closer.
  out = out.replace(/<!--[\s\S]*?-->/g, (m) => blank(m));
  return out;
}

function findFirstDisallowedHtmlTag(body) {
  const allowSet = new Set(ALLOWED_TAGS.map(t => t.toLowerCase()));
  const denySet = new Set(DENIED_TAGS.map(t => t.toLowerCase()));

  const scan = stripNonMarkupText(body);
  // Match opening HTML tags (lowercase only - Astro components are PascalCase)
  const re = /<\s*([a-z][a-z0-9:-]*)\b/g;
  let m;
  while ((m = re.exec(scan))) {
    const tag = m[1].toLowerCase();
    if (allowSet.has(tag)) continue;
    if (denySet.has(tag)) {
      const before = scan.slice(0, m.index);
      const line = before.split(/\r?\n/).length;
      return { tag, line };
    }
  }
  return null;
}

function countAllDisallowedTags(body) {
  const denySet = new Set(DENIED_TAGS.map(t => t.toLowerCase()));
  const scan = stripNonMarkupText(body);
  const re = /<\s*([a-z][a-z0-9:-]*)\b/g;
  const found = [];
  let m;
  while ((m = re.exec(scan))) {
    const tag = m[1].toLowerCase();
    if (denySet.has(tag)) {
      found.push(tag);
    }
  }
  return found;
}

// Find suspicious tags (not in allow or deny lists)
function findSuspiciousTags(body) {
  const allowSet = new Set(ALLOWED_TAGS.map(t => t.toLowerCase()));
  const denySet = new Set(DENIED_TAGS.map(t => t.toLowerCase()));
  const suspiciousSet = new Set(SUSPICIOUS_TAGS.map(t => t.toLowerCase()));

  const scan = stripNonMarkupText(body);
  const re = /<\s*([a-z][a-z0-9:-]*)\b/g;
  const found = [];
  let m;
  while ((m = re.exec(scan))) {
    const tag = m[1].toLowerCase();
    // Skip allowed and denied tags
    if (allowSet.has(tag) || denySet.has(tag)) continue;
    // Flag suspicious or unknown lowercase tags
    if (suspiciousSet.has(tag) || !tag.includes('-')) {
      const before = scan.slice(0, m.index);
      const line = before.split(/\r?\n/).length;
      found.push({ tag, line });
    }
  }
  return found;
}

// Check for significant text content in page body (outside components)
function findLiteralTextContent(body) {
  // Script/style bodies and comments are not page copy
  let stripped = stripNonMarkupText(body);
  // Remove Astro components (PascalCase tags like <Layout>, <HeroSection />)
  stripped = stripped.replace(/<[A-Z][A-Za-z0-9]*[^>]*\/?>/g, '');
  // Remove closing Astro component tags
  stripped = stripped.replace(/<\/[A-Z][A-Za-z0-9]*>/g, '');
  // Remove all HTML tags (lowercase)
  stripped = stripped.replace(/<\/?[a-z][a-z0-9:-]*[^>]*\/?>/gi, '');
  // Remove Astro expressions {expression}
  stripped = stripped.replace(/\{[^}]*\}/g, '');
  // Remove whitespace-only content
  stripped = stripped.replace(/\s+/g, ' ').trim();

  // If there's significant text left (more than just punctuation/whitespace), flag it
  const significantText = stripped.replace(/[^\w]/g, '');
  if (significantText.length > 10) {
    // Find first non-whitespace text for location
    const textMatch = body.match(/>\s*([A-Za-z][A-Za-z\s]{10,})/);
    if (textMatch) {
      const before = body.slice(0, textMatch.index);
      const line = before.split(/\r?\n/).length;
      const preview = textMatch[1].slice(0, 30).trim() + (textMatch[1].length > 30 ? '...' : '');
      return { found: true, line, preview, length: significantText.length };
    }
    return { found: true, line: 1, preview: stripped.slice(0, 30), length: significantText.length };
  }
  return { found: false };
}

module.exports = {
  splitFrontmatter,
  lineNumberAt,
  isInsideDir,
  normalizeComponentPath,
  escapeRegExp,
  resolveImport,
  findJsonImportsInFrontmatter,
  stripNonMarkupText,
  findFirstDisallowedHtmlTag,
  countAllDisallowedTags,
  findSuspiciousTags,
  findLiteralTextContent,
};
