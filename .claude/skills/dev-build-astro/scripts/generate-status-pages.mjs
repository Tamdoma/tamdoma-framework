#!/usr/bin/env node
/**
 * generate-status-pages.mjs — emit the default 404 plus thank-you / form-error
 * / per-form thank_you_path pages generated from the project's own layout,
 * props, page data and components.
 *
 * Usage:
 *   node generate-status-pages.mjs --project <dir> --forms <json> [--status-lead <path>] [--schema-facts <json>]
 *   node generate-status-pages.mjs --self-test
 *
 * --forms is a JSON array of {name, form_key?, thank_you_path?}. Each form's
 * lead key is the entry's form_key verbatim (slashes survive because
 * status-lead.js URL-decodes params.get('form')); when form_key is absent the
 * key falls back to name slugified. Empty or absent file emits only the
 * default 404. Prints {written, written_data, preserved, skipped, findings, ...}
 * JSON on stdout.
 * Exits non-zero on invocation errors (missing flags, unreadable forms file) and
 * on STATUS_PANEL_MISSING before any write.
 *
 * --schema-facts is the inject-schema-facts.ts output ({ "<route>": schema_facts }).
 * A generated page whose route it plans inlines that graph verbatim as its one
 * application/ld+json script, escaped like page-assembly pages; a preserved
 * page at a planned route that has none reports
 * STATUS_PAGE_REPAIR:<page>:application/ld+json:<owner>.
 *
 * The shared status-kind map lives in _shared/scripts/status-kind.js; the
 * /thank-you and /form-error targets resolve their kind through it.
 *
 * Page data lives at src/data/pages/<route path>.json, mirroring the page
 * under src/pages/, so two routes sharing a filename stem keep separate copy.
 * Missing data files are produced; project-authored files are never rewritten.
 * src/components/StatusPanel.astro is a project component (authored from the
 * design's own opening hero, so the page sits under the header like every
 * other page); without it the generator halts STATUS_PANEL_MISSING and writes
 * nothing. Generated page bodies hold components only.
 *
 * ponytail: the layout Props surface is read by regex on `interface Props` plus
 * the `= Astro.props` destructure (non-optional keys without a destructure
 * default are required). Imported types, spreads and computed members are
 * invisible. Upgrade path: a real TS/astro parser when a layout outgrows this.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import statusKindModule from '../../_shared/scripts/status-kind.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_STATUS_LEAD = path.resolve(HERE, '..', 'kit', 'status-lead.js');

// The shared status-kind map: /thank-you and /form-error derive their kind
// from the route; offer thank_you_path routes keep the literal 'thank-you'.
const { statusKindForRoute } = statusKindModule;

const STATUS_COPY = {
  'thank-you': {
    title: 'Thank you',
    description: 'Submission received.',
    hero: { eyebrow: 'Submission received', title: 'Thank you', lead: 'Your submission reached us.' },
    block: { heading: 'What happens next', body: 'A team member will follow up shortly.' },
    home: 'Return Home'
  },
  'form-error': {
    title: 'Something went wrong',
    description: 'The submission could not be sent.',
    hero: { eyebrow: 'Submission failed', title: 'Something went wrong', lead: 'The submission could not be sent.' },
    block: { heading: 'What to do', body: 'Try again, or reach us another way.' },
    home: 'Return Home'
  },
  'not-found': {
    title: 'Page Not Found',
    description: 'The requested page could not be found.',
    hero: { eyebrow: '404', title: 'Page Not Found', lead: 'The page you are looking for is not available.' },
    block: { heading: 'What to do', body: 'Check the address, or head back to the homepage.' },
    home: 'Return Home'
  }
};

function relPosix(project, abs) {
  return path.relative(project, abs).split(path.sep).join('/');
}

function relImport(fromFile, toFile) {
  let rel = path.relative(path.dirname(fromFile), toFile).split(path.sep).join('/');
  if (!rel.startsWith('.')) rel = './' + rel;
  return rel;
}

function walkAstro(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkAstro(p));
    else if (entry.isFile() && entry.name.endsWith('.astro')) out.push(p);
  }
  return out;
}

/**
 * Layout resolution: a single src/layouts/*.astro wins; else BaseLayout.astro;
 * else majority import of layouts/*.astro across src/pages; else null.
 */
function resolveLayout(project) {
  const dir = path.join(project, 'src', 'layouts');
  const candidates = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((f) => f.endsWith('.astro')).sort()
    : [];
  if (candidates.length === 1) return path.join(dir, candidates[0]);
  if (candidates.includes('BaseLayout.astro')) return path.join(dir, 'BaseLayout.astro');

  const tally = new Map();
  for (const page of walkAstro(path.join(project, 'src', 'pages'))) {
    const src = fs.readFileSync(page, 'utf8');
    for (const m of src.matchAll(/from\s+['"](\.[^'"]*\/layouts\/[^'"]+\.astro)['"]/g)) {
      const resolved = path.resolve(path.dirname(page), m[1]);
      tally.set(resolved, (tally.get(resolved) ?? 0) + 1);
    }
  }
  let best = null;
  for (const [file, count] of tally) {
    if (best === null || count > best.count) best = { file, count };
  }
  return best?.file ?? null;
}

/**
 * Required-at-callsite props: non-optional keys in `interface Props` that have
 * no default in the `= Astro.props` destructure.
 */
function requiredProps(layoutSrc) {
  const iface = layoutSrc.match(/interface\s+Props(?:\s+extends\s+[^{}]+)?\s*\{([\s\S]*?)\}/);
  const declared = [];
  if (iface) {
    const body = iface[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    for (const m of body.matchAll(/(?:^|[\n;,])\s*(?:readonly\s+)?([A-Za-z_$][\w$]*)\s*(\?)?\s*:/g)) {
      if (!m[2]) declared.push(m[1]);
    }
  }
  const destructure = layoutSrc.match(/const\s*\{([\s\S]*?)\}\s*=\s*Astro\.props/);
  const defaulted = new Set();
  if (destructure) {
    for (const m of destructure[1].matchAll(/([A-Za-z_$][\w$]*)\s*(?::\s*[A-Za-z_$][\w$]*)?\s*=/g)) {
      defaulted.add(m[1]);
    }
  }
  return declared.filter((name) => !defaulted.has(name));
}

function componentName(stem) {
  const name = stem.replace(/[^A-Za-z0-9_$]/g, '');
  return /^[A-Za-z_$]/.test(name) ? name : 'C' + name;
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Stripped thank_you_path; 'unsafe' when it would escape src/pages; null when absent/empty. */
function pagePathOf(entry) {
  if (typeof entry.thank_you_path !== 'string') return null;
  const stripped = entry.thank_you_path.trim().replace(/^\/+|\/+$/g, '');
  if (stripped === '') return null;
  const safe = stripped.split('/').every((seg) => seg !== '' && seg !== '..' && seg !== '.');
  return safe ? stripped : 'unsafe';
}

/** Expression for a prop satisfied by name lookup: data.<prop>, then data.meta.<prop>. */
function propExpr(data, prop) {
  if (data !== null && typeof data === 'object' && Object.prototype.hasOwnProperty.call(data, prop)) {
    return 'data.' + prop;
  }
  const meta = data !== null && typeof data === 'object' ? data.meta : undefined;
  if (meta !== null && typeof meta === 'object' && Object.prototype.hasOwnProperty.call(meta, prop)) {
    return 'data.meta.' + prop;
  }
  return null;
}

function loadBindings(project) {
  const file = path.join(project, '.page-bindings.json');
  if (!fs.existsSync(file)) return new Map();
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  const map = new Map();
  for (const binding of Array.isArray(parsed) ? parsed : []) {
    if (binding && typeof binding.route === 'string') {
      map.set(binding.route.replace(/\/+$/, '') || '/', binding);
    }
  }
  return map;
}

function routeOf(targetRel) {
  const inner = targetRel.replace(/^src\/pages\//, '').replace(/\.astro$/, '');
  return '/' + inner;
}

function readJson(file) {
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function resolveTransport(project) {
  const analytics = readJson(path.join(project, 'src', 'data', 'analytics.public.json'));
  if (analytics && typeof analytics === 'object') {
    if (analytics.gtm_container_id) return 'gtm';
    if (analytics.ga4_measurement_id) return 'ga4-direct';
  }
  return 'none';
}

/**
 * Page data file for an emission target, keyed by full route: the same path
 * under src/data/pages/ as the page holds under src/pages/.
 */
function dataRelOf(targetRel) {
  return targetRel.replace(/^src\/pages\//, 'src/data/pages/').replace(/\.astro$/, '.json');
}

/**
 * @param {{project: string, entries: object[], statusLeadPath?: string}} input
 * @returns {{written: string[], written_data: string[], preserved: object[], skipped: object[], findings: string[]}}
 */
const routeKey = (route) => route.replace(/\/+$/, '') || '/';

function generateStatusPages({ project, entries, statusLeadPath = DEFAULT_STATUS_LEAD, schemaFacts = {} }) {
  const graphs = new Map(Object.entries(schemaFacts).map(([route, facts]) => [routeKey(route), facts.graph]));
  const statusPanelPath = path.join(project, 'src', 'components', 'StatusPanel.astro');
  if (!fs.existsSync(statusPanelPath)) {
    throw new Error('STATUS_PANEL_MISSING: ' + statusPanelPath + ' does not exist; author it from the design\'s opening hero component before generating status pages');
  }
  const report = {
    written: [],
    written_data: [],
    preserved: [],
    skipped: [],
    findings: [],
    layout: null,
    lang: null,
    main_landmark: null,
    transport: resolveTransport(project)
  };

  const layoutPath = resolveLayout(project);
  let props = [];
  if (layoutPath === null) {
    report.findings.push('STATUS_LAYOUT_MISSING');
  } else {
    report.layout = relPosix(project, layoutPath);
    const layoutSrc = fs.readFileSync(layoutPath, 'utf8');
    props = requiredProps(layoutSrc);
    const main = layoutSrc.match(/<main\b[^>]*\bid\s*=\s*["']([^"']+)["']/);
    if (main) report.main_landmark = main[1];
    else report.findings.push('STATUS_MAIN_LANDMARK_MISSING:' + report.layout);
    const lang = layoutSrc.match(/<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/);
    report.lang = lang ? lang[1] : null;
  }

  const layoutName = layoutPath ? componentName(path.basename(layoutPath, '.astro')) : 'Layout';
  const bindings = loadBindings(project);
  const forms = [];
  const seenKeys = new Set();
  for (const entry of entries) {
    if (entry && typeof entry.name === 'string' && entry.name !== '') {
      const key = typeof entry.form_key === 'string' && entry.form_key !== '' ? entry.form_key : slugify(entry.name);
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        forms.push({ key, name: entry.name });
      }
    }
  }

  // Emission targets in deterministic order: the default 404 first, then the
  // shared thank-you, per-path pages in first-seen order, form-error last.
  const targets = [{ rel: 'src/pages/404.astro', kind: 'not-found' }];
  if (entries.some((entry) => pagePathOf(entry) === null)) {
    targets.push({ rel: 'src/pages/thank-you.astro', kind: statusKindForRoute(routeOf('src/pages/thank-you.astro')) });
  }
  const seenPaths = new Set();
  for (const entry of entries) {
    const rel = pagePathOf(entry);
    if (rel === 'unsafe') {
      report.findings.push('STATUS_THANK_YOU_PATH_UNSAFE:' + String(entry.thank_you_path));
    } else if (rel !== null && !seenPaths.has(rel)) {
      seenPaths.add(rel);
      targets.push({ rel: 'src/pages/' + rel + '.astro', kind: 'thank-you' });
    }
  }
  if (entries.length > 0) {
    targets.push({ rel: 'src/pages/form-error.astro', kind: statusKindForRoute(routeOf('src/pages/form-error.astro')) });
  }

  let lead = undefined; // {src} | {missing:true} | undefined (not yet attempted)
  let leadFindingEmitted = false;

  for (const target of targets) {
    const abs = path.join(project, target.rel);

    // A project file at an emission target is never touched: check and report.
    if (fs.existsSync(abs)) {
      const content = fs.readFileSync(abs, 'utf8');
      const needed = [
        ...(target.kind === 'thank-you' ? ['initStatusLead'] : []),
        'noIndex',
        ...(graphs.has(routeOf(target.rel)) ? ['application/ld+json'] : [])
      ];
      const binding = bindings.get(routeOf(target.rel));
      const owner = binding && Array.isArray(binding.sources) && binding.sources.length > 0
        ? binding.sources[0]
        : 'page-batch';
      const missing = needed.filter((token) => !content.includes(token));
      const targetFindings = missing.map((what) => 'STATUS_PAGE_REPAIR:' + target.rel + ':' + what + ':' + owner);
      report.findings.push(...targetFindings);
      report.preserved.push({ path: target.rel, owner, findings: targetFindings });
      continue;
    }

    if (layoutPath === null) continue; // STATUS_LAYOUT_MISSING already reported

    const dataRel = dataRelOf(target.rel);
    const dataPath = path.join(project, dataRel);
    let data = readJson(dataPath);

    const wanted = ['title', 'description', ...props.filter((p) => !['title', 'description', 'noIndex'].includes(p))];
    let exprs = {};
    let unsatisfied = [];
    for (const prop of wanted) {
      const expr = propExpr(data, prop);
      if (expr === null) unsatisfied.push(prop);
      else exprs[prop] = expr;
    }
    if (unsatisfied.length > 0 && !fs.existsSync(dataPath)) {
      // No project data at the route-mirrored path: produce it. meta.title /
      // meta.description cover the first two wanted props; every remaining
      // required layout prop gets a TODO slot and a seeded finding.
      const copy = STATUS_COPY[target.kind];
      const seeded = {
        meta: { title: copy.title, description: copy.description },
        hero: copy.hero,
        block: copy.block,
        home: copy.home
      };
      const seededProps = wanted.slice(2);
      for (const prop of seededProps) seeded[prop] = 'TODO';
      fs.mkdirSync(path.dirname(dataPath), { recursive: true });
      fs.writeFileSync(dataPath, JSON.stringify(seeded, null, 2) + '\n');
      data = seeded;
      report.written_data.push(dataRel);
      report.findings.push(seededProps.length > 0
        ? 'STATUS_DATA_SEEDED:' + dataRel + ':' + seededProps.join(',')
        : 'STATUS_DATA_SEEDED:' + dataRel);
      exprs = {};
      unsatisfied = [];
      for (const prop of wanted) {
        const expr = propExpr(data, prop);
        if (expr === null) unsatisfied.push(prop);
        else exprs[prop] = expr;
      }
    }
    if (unsatisfied.length > 0) {
      const reasons = unsatisfied.map((prop) => 'STATUS_PROP_UNSATISFIED:' + prop);
      report.findings.push(...reasons.map((r) => r + ':' + target.rel));
      report.skipped.push({ path: target.rel, reasons });
      continue;
    }

    let leadSrc = null;
    if (target.kind === 'thank-you') {
      if (lead === undefined) {
        try {
          lead = { src: fs.readFileSync(statusLeadPath, 'utf8') };
        } catch {
          lead = { missing: true };
        }
      }
      if (lead.missing) {
        if (!leadFindingEmitted) {
          report.findings.push('STATUS_LEAD_SCRIPT_MISSING:' + statusLeadPath);
          leadFindingEmitted = true;
        }
        report.skipped.push({ path: target.rel, reasons: ['STATUS_LEAD_SCRIPT_MISSING'] });
        continue;
      }
      leadSrc = lead.src;
    }

    const graph = graphs.get(routeOf(target.rel));
    const attrs = [
      'title={' + exprs.title + '}',
      'description={' + exprs.description + '}',
      'noIndex={true}',
      ...wanted.slice(2).map((prop) => prop + '={' + exprs[prop] + '}')
    ];

    const frontmatter = [
      '---',
      "import " + layoutName + " from '" + relImport(abs, layoutPath) + "';",
      "import StatusPanel from '" + relImport(abs, statusPanelPath) + "';",
      "import data from '" + relImport(abs, dataPath) + "';",
      ...(graph === undefined ? [] : [
        'const jsonLd = ' + JSON.stringify(JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/<(\/script)/gi, '<\\$1')) + ';'
      ]),
      '---',
      ''
    ].filter((l) => l !== null);

    const children = [];
    if (graph !== undefined) {
      children.push('  <script type="application/ld+json" is:inline set:html={jsonLd} />');
    }
    if (target.kind === 'thank-you') {
      children.push('  <script is:inline slot="head">');
      children.push(leadSrc.trim());
      children.push('initStatusLead(' + JSON.stringify({ transport: report.transport, forms }) + ');');
      children.push('  </script>');
    }
    children.push('  <StatusPanel data={data} />');

    const page = [
      ...frontmatter,
      '<' + layoutName + ' ' + attrs.join(' ') + '>',
      ...children,
      '</' + layoutName + '>',
      ''
    ].join('\n');

    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, page);
    report.written.push(target.rel);
  }

  return report;
}

// ---------- self test ----------

function write(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

const FIXTURE_LAYOUT = `---
interface Props {
  title: string;
  description?: string;
  noIndex?: boolean;
  theme: string;
}
const { title, description = '', noIndex = false, theme } = Astro.props;
---
<html lang="en">
  <head>
    <title>{title} | {theme}</title>
    {noIndex && <meta name="robots" content="noindex" />}
  </head>
  <body>
    <main id="content"><slot /></main>
  </body>
</html>
`;

const PAGE_DATA = JSON.stringify({
  theme: 'dark',
  meta: { title: 'Fixture title', description: 'Fixture description' },
  hero: { eyebrow: 'e', title: 'h', lead: 'l' },
  block: { heading: 'b', body: 'c' },
  home: 'Home'
}, null, 2);

function buildFixture(root, { statusPanel = true } = {}) {
  write(root, 'src/layouts/BaseLayout.astro', FIXTURE_LAYOUT);
  write(root, 'src/data/analytics.public.json', JSON.stringify({ gtm_container_id: 'GTM-TEST' }));
  write(root, 'src/data/pages/thank-you.json', PAGE_DATA);
  write(root, 'src/data/pages/offers/x/thanks.json', PAGE_DATA);
  write(root, 'src/data/pages/form-error.json', PAGE_DATA);
  if (statusPanel) {
    write(root, 'src/components/StatusPanel.astro', '---\nconst { data } = Astro.props;\n---\n<section>{data.hero.title}</section>\n');
  }
}

function selfTest() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'generate-status-pages-'));
  const lead = path.join(tmp, 'status-lead-stub.js');
  fs.writeFileSync(lead, 'window.initStatusLead = function initStatusLead(opts) { window.__statusLead = opts; };\n');

  let failures = 0;
  const check = (name, cond, detail = '') => {
    if (cond) console.log('[ok] ' + name);
    else { failures += 1; console.error('[FAIL] ' + name + (detail ? ' — ' + detail : '')); }
  };

  // --- fixture A: extra required prop, non-main-content main id, owned page ---
  const a = path.join(tmp, 'a');
  buildFixture(a);
  write(a, '.page-bindings.json', JSON.stringify([
    { route: '/form-error', data_file: null, template: null, sources: ['batch-unit-3'] }
  ]));
  const owned = "---\nimport BaseLayout from '../layouts/BaseLayout.astro';\n---\n<BaseLayout title=\"Mine\" theme=\"dark\"><p>mine</p></BaseLayout>\n";
  write(a, 'src/pages/form-error.astro', owned);

  // Authored-but-incomplete data stays authored: /zzz/nodata has a partial
  // data file, so its page is still skipped with STATUS_PROP_UNSATISFIED.
  write(a, 'src/data/pages/zzz/nodata.json', JSON.stringify({ meta: { title: 'Partial' } }));
  // /offers/b/thanks has no data file: it is produced.
  const reportA = generateStatusPages({
    project: a,
    entries: [
      { name: 'Quote Form', thank_you_path: '/offers/x/thanks/' },
      { name: 'Contact Form' },
      { name: 'Offer B Lead', form_key: 'offer/offer-b/lead' },
      { name: 'No Data Form', thank_you_path: '/zzz/nodata/' },
      { name: 'Fresh Offer', thank_you_path: '/offers/b/thanks/' }
    ],
    statusLeadPath: lead
  });

  check('A: layout resolved', reportA.layout === 'src/layouts/BaseLayout.astro', reportA.layout);
  check('A: main landmark id', reportA.main_landmark === 'content', String(reportA.main_landmark));
  check('A: transport gtm', reportA.transport === 'gtm', reportA.transport);
  check('A: written pages', JSON.stringify([...reportA.written].sort()) === JSON.stringify([
    'src/pages/404.astro', 'src/pages/offers/x/thanks.astro', 'src/pages/offers/b/thanks.astro', 'src/pages/thank-you.astro'
  ].sort()), JSON.stringify(reportA.written));
  check('A: missing data produced', JSON.stringify(reportA.written_data ?? []) === JSON.stringify([
    'src/data/pages/404.json', 'src/data/pages/offers/b/thanks.json'
  ]), JSON.stringify(reportA.written_data));
  check('A: report drops the components key', !('components_' + 'written' in reportA),
    Object.keys(reportA).join(','));

  const ty = fs.readFileSync(path.join(a, 'src/pages/thank-you.astro'), 'utf8');
  check('A: layout import', ty.includes("import BaseLayout from '../layouts/BaseLayout.astro';"));
  check('A: data import', ty.includes("import data from '../data/pages/thank-you.json';"));
  check('A: props passed', ty.includes('title={data.meta.title}') && ty.includes('description={data.meta.description}') && ty.includes('noIndex={true}') && ty.includes('theme={data.theme}'));
  check('A: lead inlined + init call', ty.includes('window.initStatusLead') && ty.includes('<script is:inline slot="head">'));
  check('A: init args', ty.includes('initStatusLead({"transport":"gtm","forms":[{"key":"quote-form","name":"Quote Form"},{"key":"contact-form","name":"Contact Form"},{"key":"offer/offer-b/lead","name":"Offer B Lead"},{"key":"no-data-form","name":"No Data Form"},{"key":"fresh-offer","name":"Fresh Offer"}]})'));
  check('A: form_key verbatim (slashes)', ty.includes('"key":"offer/offer-b/lead"'));
  check('A: no DOM sniff', !ty.includes('gtm.js'));
  check('A: StatusPanel used', ty.includes("import StatusPanel from '../components/StatusPanel.astro';") && ty.includes('<StatusPanel data={data} />'));

  const nestedPath = path.join(a, 'src/pages/offers/x/thanks.astro');
  const nested = fs.existsSync(nestedPath) ? fs.readFileSync(nestedPath, 'utf8') : '';
  check('A: nested imports', nested.includes("from '../../../layouts/BaseLayout.astro'") && nested.includes("from '../../../data/pages/offers/x/thanks.json'"));

  const seededPagePath = path.join(a, 'src/pages/offers/b/thanks.astro');
  const seededDataPath = path.join(a, 'src/data/pages/offers/b/thanks.json');
  const seededPage = fs.existsSync(seededPagePath) ? fs.readFileSync(seededPagePath, 'utf8') : '';
  const seededData = fs.existsSync(seededDataPath) ? JSON.parse(fs.readFileSync(seededDataPath, 'utf8')) : {};
  check('A: seeded data import', seededPage.includes("from '../../../data/pages/offers/b/thanks.json'"));
  check('A: seeded data satisfies required props', typeof seededData.theme === 'string'
    && seededData.meta !== undefined && typeof seededData.meta.title === 'string' && typeof seededData.meta.description === 'string'
    && seededData.hero !== undefined && seededData.block !== undefined, JSON.stringify(seededData));
  check('A: seeded props passed', seededPage.includes('title={data.meta.title}') && seededPage.includes('theme={data.theme}'));
  check('A: seeded finding', (reportA.findings ?? []).some((f) => f.startsWith('STATUS_DATA_SEEDED:src/data/pages/offers/b/thanks.json')), JSON.stringify(reportA.findings));

  const require = createRequire(import.meta.url);
  const { findFirstDisallowedHtmlTag, splitFrontmatter } = require('./lib/architecture/scan-helpers.js');
  for (const rel of ['src/pages/thank-you.astro', 'src/pages/offers/x/thanks.astro', 'src/pages/offers/b/thanks.astro']) {
    if (!fs.existsSync(path.join(a, rel))) {
      check('A: Check 2 admits ' + rel, false, 'page not written');
      continue;
    }
    const { body } = splitFrontmatter(fs.readFileSync(path.join(a, rel), 'utf8'));
    const found = findFirstDisallowedHtmlTag(body);
    check('A: Check 2 admits ' + rel, found === null, found === null ? '' : 'denied <' + found.tag + '> line ' + String(found.line));
  }
  // The generator itself holds no panel source and no components key in the report.
  // Literals are concatenated so this check does not self-match its own source.
  const selfSource = fs.readFileSync(fileURLToPath(import.meta.url), 'utf8');
  check('A: no panel source in generator', !selfSource.includes('STATUS_PANEL' + '_SOURCE') && !selfSource.includes('components_' + 'written'));

  // --- fixture P: no StatusPanel halts before any write ---
  const pDir = path.join(tmp, 'p');
  buildFixture(pDir, { statusPanel: false });
  let halt = '';
  try {
    generateStatusPages({ project: pDir, entries: [{ name: 'F' }], statusLeadPath: lead });
  } catch (error) {
    halt = String(error.message);
  }
  check('P: missing panel halts', halt.startsWith('STATUS_PANEL_MISSING:'), halt);
  check('P: nothing written', !fs.existsSync(path.join(pDir, 'src/pages')) && !fs.existsSync(path.join(pDir, 'src/data/pages/404.json')) && !fs.existsSync(path.join(pDir, 'src/components/StatusPanel.astro')));

  // --- fixture K: Korvat shape — authored 404, empty forms ---
  const kDir = path.join(tmp, 'k');
  buildFixture(kDir, { statusPanel: false });
  const k404 = "---\n---\n<h1>Authored 404</h1>\n";
  write(kDir, 'src/pages/404.astro', k404);
  // Run 1: no panel — the real CLI exits non-zero with STATUS_PANEL_MISSING and writes nothing.
  const kRun1 = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--project', kDir, '--forms', path.join(kDir, 'forms-empty.json')], { encoding: 'utf8' });
  check('K: missing panel exits non-zero', kRun1.status !== 0, 'status ' + String(kRun1.status));
  check('K: missing panel message', (kRun1.stderr || '').includes('STATUS_PANEL_MISSING:') || (kRun1.stdout || '').includes('STATUS_PANEL_MISSING:'), String(kRun1.stderr || kRun1.stdout).slice(0, 300));
  check('K: nothing written', !fs.existsSync(path.join(kDir, 'src/pages/form-error.astro')) && !fs.existsSync(path.join(kDir, 'src/data/pages/404.json')) && fs.readFileSync(path.join(kDir, 'src/pages/404.astro'), 'utf8') === k404 && !fs.existsSync(path.join(kDir, 'src/components/StatusPanel.astro')));
  // Run 2: authored panel present — generator exits 0, writes nothing new, authored 404 byte-identical.
  write(kDir, 'src/components/StatusPanel.astro', '---\nconst { data } = Astro.props;\n---\n<section>{data.hero.title}</section>\n');
  const kRun2 = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--project', kDir, '--forms', path.join(kDir, 'forms-empty.json')], { encoding: 'utf8' });
  const kReport = kRun2.status === 0 ? JSON.parse(kRun2.stdout) : {};
  check('K: panel present exits 0', kRun2.status === 0, 'status ' + String(kRun2.status) + ' ' + String(kRun2.stderr).slice(0, 200));
  check('K: nothing written with authored 404', Array.isArray(kReport.written) && kReport.written.length === 0, JSON.stringify(kReport.written));
  check('K: 404 byte-identical', fs.readFileSync(path.join(kDir, 'src/pages/404.astro'), 'utf8') === k404);
  check('K: panel exists', fs.existsSync(path.join(kDir, 'src/components/StatusPanel.astro')));

  check('A: preserved target', reportA.preserved.length === 1 && reportA.preserved[0].path === 'src/pages/form-error.astro', JSON.stringify(reportA.preserved));
  check('A: owner from binding', reportA.preserved[0].owner === 'batch-unit-3', reportA.preserved[0].owner);
  check('A: repair finding', reportA.findings.includes('STATUS_PAGE_REPAIR:src/pages/form-error.astro:noIndex:batch-unit-3'), JSON.stringify(reportA.findings));
  check('A: owned file untouched', fs.readFileSync(path.join(a, 'src/pages/form-error.astro'), 'utf8') === owned);
  check('A: authored-incomplete data keeps skip', reportA.findings.includes('STATUS_PROP_UNSATISFIED:description:src/pages/zzz/nodata.astro'), JSON.stringify(reportA.findings));
  check('A: skipped page not written', !fs.existsSync(path.join(a, 'src/pages/zzz/nodata.astro')));
  check('A: authored partial data untouched', JSON.parse(fs.readFileSync(path.join(a, 'src/data/pages/zzz/nodata.json'), 'utf8')).meta.title === 'Partial');

  // --- fixture B: StatusPanel component branch ---
  const b = path.join(tmp, 'b');
  buildFixture(b, { statusPanel: true });
  const reportB = generateStatusPages({ project: b, entries: [{ name: 'Contact Form' }], statusLeadPath: lead });
  const tyb = fs.readFileSync(path.join(b, 'src/pages/thank-you.astro'), 'utf8');
  const feb = fs.readFileSync(path.join(b, 'src/pages/form-error.astro'), 'utf8');
  check('B: StatusPanel used', tyb.includes("import StatusPanel from '../components/StatusPanel.astro';") && tyb.includes('<StatusPanel data={data} />'));
  check('B: form-error written', reportB.written.includes('src/pages/form-error.astro'));
  check('B: form-error no lead script', !feb.includes('initStatusLead') && !feb.includes('slot="head"'));
  check('B: authored component kept', fs.readFileSync(path.join(b, 'src/components/StatusPanel.astro'), 'utf8').includes('<section>{data.hero.title}</section>'));
  check('B: authored data kept', JSON.stringify(reportB.written_data ?? []) === JSON.stringify([
    'src/data/pages/404.json'
  ]), JSON.stringify(reportB.written_data));

  // --- fixture G: two offers, same stem different routes get own data ---
  const g = path.join(tmp, 'g');
  buildFixture(g);
  const reportG = generateStatusPages({
    project: g,
    entries: [
      { name: 'Offer A Lead', thank_you_path: '/offers/a/thanks/' },
      { name: 'Offer B Lead', thank_you_path: '/offers/b/thanks/' }
    ],
    statusLeadPath: lead
  });
  check('G: both routes emitted', JSON.stringify([...reportG.written].sort()) === JSON.stringify([
    'src/pages/404.astro', 'src/pages/offers/a/thanks.astro', 'src/pages/offers/b/thanks.astro', 'src/pages/form-error.astro'
  ].sort()), JSON.stringify(reportG.written));
  check('G: own data per route', JSON.stringify([...(reportG.written_data ?? [])].sort()) === JSON.stringify([
    'src/data/pages/404.json', 'src/data/pages/offers/a/thanks.json', 'src/data/pages/offers/b/thanks.json'
  ].sort()), JSON.stringify(reportG.written_data));
  const gaPath = path.join(g, 'src/pages/offers/a/thanks.astro');
  const gbPath = path.join(g, 'src/pages/offers/b/thanks.astro');
  const ga = fs.existsSync(gaPath) ? fs.readFileSync(gaPath, 'utf8') : '';
  const gb = fs.existsSync(gbPath) ? fs.readFileSync(gbPath, 'utf8') : '';
  check('G: route imports own data', ga.includes("from '../../../data/pages/offers/a/thanks.json'")
    && gb.includes("from '../../../data/pages/offers/b/thanks.json'"));

  // --- fixture H: project-authored data at the mirrored route is preserved ---
  const h = path.join(tmp, 'h');
  buildFixture(h);
  const authoredData = '{\n  "meta": { "title": "Keep me", "description": "Authored copy." },\n  "theme": "brand",\n  "hero": { "eyebrow": "e", "title": "h", "lead": "l" },\n  "block": { "heading": "b", "body": "c" }\n}\n';
  write(h, 'src/data/pages/offers/x/thanks.json', authoredData);
  const reportH = generateStatusPages({
    project: h,
    entries: [{ name: 'Quote Form', thank_you_path: '/offers/x/thanks/' }],
    statusLeadPath: lead
  });
  const hDataPath = path.join(h, 'src/data/pages/offers/x/thanks.json');
  const hPagePath = path.join(h, 'src/pages/offers/x/thanks.astro');
  check('H: authored data preserved', !(reportH.written_data ?? []).includes('src/data/pages/offers/x/thanks.json')
    && fs.existsSync(hDataPath) && fs.readFileSync(hDataPath, 'utf8') === authoredData);
  check('H: page uses authored data', reportH.written.includes('src/pages/offers/x/thanks.astro')
    && fs.existsSync(hPagePath) && fs.readFileSync(hPagePath, 'utf8').includes("from '../../../data/pages/offers/x/thanks.json'"));

  // --- fixture I: malformed authored data is never replaced with seed copy ---
  const i = path.join(tmp, 'i');
  buildFixture(i);
  const malformedData = '{ "meta": { "title": "Authored title", } }\n';
  write(i, 'src/data/pages/thank-you.json', malformedData);
  const reportI = generateStatusPages({
    project: i,
    entries: [{ name: 'Contact Form' }],
    statusLeadPath: lead
  });
  check('I: malformed authored data preserved and page skipped',
    fs.readFileSync(path.join(i, 'src/data/pages/thank-you.json'), 'utf8') === malformedData
      && !reportI.written_data.includes('src/data/pages/thank-you.json')
      && reportI.skipped.some((page) => page.path === 'src/pages/thank-you.astro')
      && !fs.existsSync(path.join(i, 'src/pages/thank-you.astro')));

  // --- fixture C: no layout ---
  const c = path.join(tmp, 'c');
  write(c, 'src/data/pages/thank-you.json', PAGE_DATA);
  write(c, 'src/components/StatusPanel.astro', '---\nconst { data } = Astro.props;\n---\n<section>{data.hero.title}</section>\n');
  const reportC = generateStatusPages({ project: c, entries: [{ name: 'F' }], statusLeadPath: lead });
  check('C: layout missing', reportC.findings.includes('STATUS_LAYOUT_MISSING'), JSON.stringify(reportC.findings));
  check('C: nothing written', reportC.written.length === 0 && !fs.existsSync(path.join(c, 'src/pages/thank-you.astro')));

  // --- empty entries: a fresh project emits only the default 404 ---
  const d = path.join(tmp, 'd');
  buildFixture(d);
  const reportD = generateStatusPages({ project: d, entries: [], statusLeadPath: lead });
  check('D: empty entries emit only the default 404', JSON.stringify(reportD.written) === JSON.stringify(['src/pages/404.astro']), JSON.stringify(reportD.written));

  // --- fixture N: the default 404 is a generated status page ---
  const n = path.join(tmp, 'n');
  buildFixture(n);
  const reportN = generateStatusPages({ project: n, entries: [], statusLeadPath: lead });
  check('N: 404 page written', reportN.written.includes('src/pages/404.astro'), JSON.stringify(reportN.written));
  check('N: 404 data produced', (reportN.written_data ?? []).includes('src/data/pages/404.json'), JSON.stringify(reportN.written_data));
  const nf = fs.existsSync(path.join(n, 'src/pages/404.astro')) ? fs.readFileSync(path.join(n, 'src/pages/404.astro'), 'utf8') : '';
  check('N: 404 binds noIndex + StatusPanel', nf.includes('noIndex={true}') && nf.includes('<StatusPanel data={data} />'));
  check('N: 404 imports own data', nf.includes("import data from '../data/pages/404.json';"));
  const nfData = fs.existsSync(path.join(n, 'src/data/pages/404.json')) ? JSON.parse(fs.readFileSync(path.join(n, 'src/data/pages/404.json'), 'utf8')) : {};
  check('N: 404 seeded copy', typeof nfData.meta === 'object' && typeof nfData.meta.title === 'string' && nfData.meta.title !== '', JSON.stringify(nfData.meta));

  // --- fixture S: planned schema facts reach generated and preserved pages ---
  const s = path.join(tmp, 's');
  buildFixture(s);
  const sOwned = "---\nimport BaseLayout from '../layouts/BaseLayout.astro';\n---\n<BaseLayout title=\"Mine\" theme=\"dark\"><p>mine</p></BaseLayout>\n";
  write(s, 'src/pages/form-error.astro', sOwned);
  const sGraph = [{ '@type': 'WebPage', '@id': 'https://example.com/thank-you#webpage', name: '</script>' }];
  const reportS = generateStatusPages({
    project: s,
    entries: [{ name: 'Contact Form' }],
    statusLeadPath: lead,
    schemaFacts: { '/thank-you/': { graph: sGraph }, '/form-error': { graph: sGraph } }
  });
  const sty = fs.readFileSync(path.join(s, 'src/pages/thank-you.astro'), 'utf8');
  check('S: planned graph emitted once on the generated page',
    sty.split('application/ld+json').length === 2 && sty.includes('set:html={jsonLd}') && sty.includes('https://example.com/thank-you#webpage'), sty);
  check('S: graph text cannot close the script', !sty.includes('</script>"'), sty);
  check('S: preserved page without the graph is a repair finding',
    reportS.findings.includes('STATUS_PAGE_REPAIR:src/pages/form-error.astro:application/ld+json:page-batch'), JSON.stringify(reportS.findings));
  const s404 = fs.readFileSync(path.join(s, 'src/pages/404.astro'), 'utf8');
  check('S: an unplanned route emits no graph', !s404.includes('application/ld+json'), s404);

  if (failures > 0) {
    console.error(failures + ' self-test failure(s)');
    return 1;
  }
  console.log('[PASS] generate-status-pages self-test');
  return 0;
}

// ---------- cli ----------

function argValue(argv, flag) {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--self-test')) process.exit(selfTest());

  const project = argValue(argv, '--project');
  const formsPath = argValue(argv, '--forms');
  if (!project || !formsPath) {
    console.error('usage: generate-status-pages.mjs --project <dir> --forms <json> [--status-lead <path>] [--schema-facts <json>]');
    process.exit(2);
  }

  let entries = [];
  if (fs.existsSync(formsPath)) {
    const raw = fs.readFileSync(formsPath, 'utf8');
    if (raw.trim() !== '') {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        console.error('unreadable forms file (expected JSON array): ' + formsPath);
        process.exit(2);
      }
      entries = parsed.filter((entry) => entry !== null && typeof entry === 'object' && !Array.isArray(entry));
    }
  }

  const report = generateStatusPages({
    project: path.resolve(project),
    entries,
    statusLeadPath: path.resolve(argValue(argv, '--status-lead') ?? DEFAULT_STATUS_LEAD),
    schemaFacts: argValue(argv, '--schema-facts') === undefined
      ? {}
      : JSON.parse(fs.readFileSync(argValue(argv, '--schema-facts'), 'utf8'))
  });
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}

main();
