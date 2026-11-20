#!/usr/bin/env node

// Compares the Formspark forms the built pages render with forms.yaml, both
// ways, so a declaration that drifts from the pages fails before deploy:
//   every forms.yaml entry has a built page at its source rendering a POST
//   form to its action; every rendered Formspark form matches one entry and
//   posts; each (route, action) is declared once; no form keeps the deferred
//   `formspark` action marker. Forms posting elsewhere (alternate providers,
//   site search) and non-formspark entries are not checked here.

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { parse } = require('node-html-parser');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir');
const { walkFiles } = require('./lib/walk-files');

const FORMSPARK_ACTION = /^https:\/\/submit-form\.com\//;
const DEFERRED_MARKER = 'formspark';

const routeKey = (route) => route.replace(/\/+$/, '') || '/';

// dist/index.html -> '/', dist/x/index.html -> '/x', dist/x.html -> '/x'.
function routeForFile(distRoot, file) {
  const rel = '/' + path.relative(distRoot, file).split(path.sep).join('/');
  const stripped = rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel.slice(0, -'.html'.length);
  return routeKey(stripped);
}

function renderedForms(distRoot) {
  return walkFiles(distRoot, '.html').flatMap((file) => {
    const route = routeForFile(distRoot, file);
    return parse(fs.readFileSync(file, 'utf8')).querySelectorAll('form')
      .map((form) => ({
        route,
        action: (form.getAttribute('action') || '').trim(),
        method: (form.getAttribute('method') || 'get').trim().toLowerCase(),
      }))
      .filter((form) => FORMSPARK_ACTION.test(form.action) || form.action === DEFERRED_MARKER);
  });
}

function builtRoutes(distRoot) {
  return new Set(walkFiles(distRoot, '.html').map((file) => routeForFile(distRoot, file)));
}

function verify(formsPath, distRoot) {
  let doc;
  try {
    doc = yaml.load(fs.readFileSync(formsPath, 'utf8'));
  } catch (err) {
    return { findings: [`FORMS_YAML_INVALID:${formsPath} is not parseable YAML: ${err.message}`], entries: 0, forms: 0 };
  }
  if (doc === null || typeof doc !== 'object' || doc.$schema !== 'forms-config-v1' || !Array.isArray(doc.forms)) {
    return { findings: [`FORMS_YAML_INVALID:${formsPath} is not a forms-config-v1 document with a forms list`], entries: 0, forms: 0 };
  }
  if (doc.forms.some((entry) => entry === null || typeof entry !== 'object')) {
    return { findings: [`FORMS_YAML_INVALID:${formsPath} has a null or non-object row in its forms list`], entries: 0, forms: 0 };
  }
  const entries = doc.forms.filter((entry) => entry.provider === 'formspark')
    .map((entry) => ({ route: routeKey(String(entry.source)), action: String(entry.action) }));
  const all = renderedForms(distRoot);
  const forms = all.filter((form) => form.action !== DEFERRED_MARKER);
  const routes = builtRoutes(distRoot);
  const pair = (item) => `${item.route} ${item.action}`;
  const declared = new Set(entries.map(pair));
  const rendered = new Set(forms.map(pair));

  const findings = [
    ...entries.filter((entry, index) => entries.findIndex((other) => pair(other) === pair(entry)) !== index)
      .map((entry) => `FORM_DUPLICATE_ENTRY:${entry.route}:${entry.action}`),
    ...all.filter((form) => form.action === DEFERRED_MARKER)
      .map((form) => `FORM_ACTION_UNWIRED:${form.route}:${form.action}`),
    ...entries.filter((entry) => !routes.has(entry.route))
      .map((entry) => `FORM_ROUTE_NOT_BUILT:${entry.route}:${entry.action}`),
    ...entries.filter((entry) => routes.has(entry.route) && !rendered.has(pair(entry)))
      .map((entry) => `FORM_DECLARED_NOT_RENDERED:${entry.route}:${entry.action}`),
    ...forms.filter((form) => !declared.has(pair(form)))
      .map((form) => `FORM_UNDECLARED:${form.route}:${form.action}`),
    ...forms.filter((form) => form.method !== 'post')
      .map((form) => `FORM_NOT_POST:${form.route}:${form.action}:method=${form.method}`),
  ];
  return { findings: [...new Set(findings)], entries: entries.length, forms: forms.length };
}

function argValue(args, flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

function selfTest() {
  const os = require('os');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-form-declarations-'));
  const action = 'https://submit-form.com/AbCd';
  const page = (body) => `<!doctype html><html><body>${body}</body></html>`;
  const post = `<form method="POST" action="${action}"><button>Send</button></form>`;
  const write = (dir, rel, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  };
  const forms = (sources) => yaml.dump({ $schema: 'forms-config-v1', forms: [
    ...sources.map((source) => ({ provider: 'formspark', action, source })),
    { provider: 'other', action: 'https://example.com/f', source: '/elsewhere' },
  ] });
  const cases = [
    ['pass', { 'index.html': page(post), 'a/index.html': page(post), 'b.html': page('<form role="search" action="/search"></form>') }, ['/', '/a/'], []],
    ['undeclared', { 'index.html': page(post), 'a/index.html': page(post) }, ['/'], ['FORM_UNDECLARED:/a']],
    ['not-rendered', { 'index.html': page(post), 'a/index.html': page('<p>none</p>') }, ['/', '/a'], ['FORM_DECLARED_NOT_RENDERED:/a']],
    ['get-method', { 'index.html': page(`<form method="get" action="${action}"></form>`) }, ['/'], ['FORM_NOT_POST:/']],
    ['stale-route', { 'index.html': page(post) }, ['/', '/gone'], ['FORM_ROUTE_NOT_BUILT:/gone']],
    ['duplicate', { 'index.html': page(post) }, ['/', '/'], ['FORM_DUPLICATE_ENTRY:/']],
    ['invalid-doc', { 'index.html': page('<p>none</p>') }, null, ['FORMS_YAML_INVALID']],
    ['unwired', { 'index.html': page(post), 'a.html': page('<form method="post" action="formspark"></form>') }, ['/'], ['FORM_ACTION_UNWIRED:/a']],
  ];
  let failures = 0;
  for (const [name, files, sources, expected] of cases) {
    const dir = path.join(root, name);
    for (const [rel, text] of Object.entries(files)) write(path.join(dir, 'dist'), rel, text);
    write(dir, 'forms.yaml', sources === null ? 'forms: []\n' : forms(sources));
    const { findings } = verify(path.join(dir, 'forms.yaml'), path.join(dir, 'dist'));
    const ok = expected.length === 0
      ? findings.length === 0
      : findings.length === expected.length && expected.every((prefix) => findings.some((finding) => finding.startsWith(prefix)));
    if (!ok) {
      failures += 1;
      console.error(`${name}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(findings)}`);
    }
  }
  fs.rmSync(root, { recursive: true, force: true });
  if (failures > 0) return 1;
  console.log('[PASS] verify-form-declarations fixtures verified');
  return 0;
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  process.exit(selfTest());
}

const projectPath = path.resolve(args[0] || '.');
const formsPath = argValue(args, '--forms-path');
if (!formsPath) {
  console.error('FORMS_PATH_MISSING: pass --forms-path <forms.yaml>');
  process.exit(1);
}
if (!fs.existsSync(formsPath)) {
  console.error(`FORMS_YAML_MISSING: ${formsPath}`);
  process.exit(1);
}
const parsed = parseDistRoot(args);
if (parsed.error) {
  console.error(`${parsed.error.code}: ${parsed.error.message}`);
  process.exit(1);
}
const asserted = assertDistRoot(projectPath, parsed.distRoot);
if (asserted.error) {
  console.error(`${asserted.error.code}: ${asserted.error.message}`);
  process.exit(1);
}
const result = verify(formsPath, asserted.distRoot);
for (const finding of result.findings) console.error(finding);
if (result.findings.length > 0) process.exit(1);
console.log(`verify-form-declarations: ok (${result.entries} entries, ${result.forms} rendered forms)`);
