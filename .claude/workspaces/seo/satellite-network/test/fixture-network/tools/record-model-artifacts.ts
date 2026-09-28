#!/usr/bin/env bun
// record-model-artifacts.ts: re-records the fixture's model/external artifacts
// (04-content pages + weave-manifest, 07-build dist, 07-project) from REAL plan
// output. Run after changing pool/config inputs so recorded bytes stay coherent
// with what network-plan.ts emits.
//
// Usage: bun tools/record-model-artifacts.ts --artifact-root <dir> --control-root <dir>
//
// The script expects a seeded run root where network-init + network-provider-
// discovery + network-plan have already run (persona, sitemap, schema, link-plan,
// dilutors, slot-plan present per site).

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIXTURE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FROZEN = '2026-05-10T12:00:00.000Z';
const LASTMOD = '2026-05-10';
const CLIENT_NAME = 'Cottonwood Plumbing & Drain';

interface SitemapPage { url_path: string; slug: string; page_kind: string; parent_url_path: string | null; display_title: string; question_text?: string }
interface LinkPlanPage { slug: string; page_kind: string; client_link?: { url: string; anchor_type: string; anchor_text: string; position: 'footer' | 'body' } }
interface LinkPlan { pages: LinkPlanPage[]; site_placement?: 'footer' | 'rank' | 'home'; rank_topn_slug?: string }
interface DilutorEntry { url: string; title: string }
interface SiteSpec { site_id: string; working_title: string; target_city: string }

interface ClientConfig { name: string; primary_site: string; expert_name?: string; expert_title?: string }

const readJson = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T;
const writeText = (p: string, v: string) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, v); };
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const PROSE = [
  'A slow drain under a bathroom sink usually traces to a simple trap clog.',
  'Hard desert water leaves mineral scale inside heater tanks over time.',
  'A pressure test at the hose bib tells a homeowner plenty about the main.',
  'Routine flushes keep sediment from hardening at the bottom of the tank.',
  'Repair crews stage parts in the truck so repeat trips stay rare.',
  'Most older homes here still carry mixed copper and polybutylene runs.',
  'Technicians photograph each shutoff valve before work begins on site.',
  'Irrigation backflow checks matter most during the first warm weeks.',
  'Gate valves stick after years of sitting open in hot garages.',
  'Soil shifts under slab lines after long dry stretches break suddenly.',
  'Crews label each branch line so future service calls go faster.',
  'Technicians check the anode rod during every standard heater visit.'
];

// Deterministic per-page prose pick: rotate the bank by a hash offset.
const proseFor = (siteId: string, slug: string, n = 4): string[] => {
  const start = parseInt(sha(siteId + '/' + slug).slice(0, 8), 16) % PROSE.length;
  return Array.from({ length: n }, (_, i) => PROSE[(start + i) % PROSE.length]);
};

interface PagePlan { page: SitemapPage; link: LinkPlanPage; dilutors: DilutorEntry[]; linkPlan: LinkPlan }

function pageBody(site: SiteSpec, plan: PagePlan): { body: string; links: Array<Record<string, string>> } {
  const { page, link, dilutors, linkPlan } = plan;
  const lines: string[] = [...proseFor(site.site_id, page.slug)];
  const links: Array<Record<string, string>> = [];
  dilutors.forEach((entry, i) => {
    lines.push(`See [${entry.title}](${entry.url}) for guidance ${i + 1}.`);
    links.push({ kind: 'dilutor', anchor_text: entry.title, anchor_type: 'dilutor', target_url: entry.url, position: 'dilutor' });
  });
  const cl = link.client_link;
  // Canonical body-link sentence (reconcileSiteContent's own form), so a
  // strip+re-add of the client link lands cleanly instead of duplicating a
  // ranked-list block that would shadow the anchor in a later <ol>. On the
  // rank target the link belongs only inside the ranked list's first item,
  // so no body sentence here.
  const isRankTarget = linkPlan.site_placement === 'rank' && linkPlan.rank_topn_slug === page.slug;
  if (cl !== undefined && cl.position === 'body' && !isRankTarget) {
    lines.push(`See [${cl.anchor_text}](${cl.url}).`);
  }
  let body = lines.join('\n\n');
  if (cl !== undefined && cl.position === 'footer') {
    body += `\n\n<footer><a href="${cl.url}">${cl.anchor_text}</a></footer>`;
  }
  if (cl !== undefined) {
    links.unshift({ kind: 'client', anchor_text: cl.anchor_text, anchor_type: cl.anchor_type, target_url: cl.url, position: cl.position });
  }
  return { body: body + '\n', links };
}

function pageMarkdown(site: SiteSpec, plan: PagePlan, city: string, workingTitle: string): { markdown: string; body: string; links: Array<Record<string, string>> } {
  const { page } = plan;
  const { body, links } = pageBody(site, plan);
  const meta = `Practical plumbing notes for ${city} homes: ${page.display_title}.`;
  const frontmatter = [
    '---',
    '_schema_version: 2.0.0',
    `_weave_run_id: fixture-weave-${site.site_id}`,
    `_weaver_seed: ${sha(site.site_id + ':' + page.slug).slice(0, 16)}`,
    '_weaver_skill_version: 1.0.0',
    `kind: ${page.page_kind}`,
    `meta_description: "${meta}"`,
    'schema_payload_path: 02-schema/schema.json',
    `slug: ${page.slug}`,
    `title: ${page.display_title} - ${workingTitle}`,
    `url_path: ${page.url_path}`,
    '---'
  ].join('\n');
  return { markdown: frontmatter + '\n' + body, body, links };
}

// The JSON-LD the build embeds: schema payload with content-weaver $refs
// resolved to plain fixture strings, so dist carries concrete entity text.
// The schema mapper withholds the expert name (Person purity gate); the woven
// dist names the client expert as the answer author when config supplies one.
function resolveRefs(node: unknown, expert: { name: string; title?: string; url: string } | null): unknown {
  if (Array.isArray(node)) return node.map((item) => resolveRefs(item, expert));
  if (node !== null && typeof node === 'object') {
    const record = node as Record<string, unknown>;
    if (typeof record['$ref'] === 'string') {
      const ref = record['$ref'] as string;
      return `Fixture copy for ${ref.replace('content-weaver:', '').replace(/_/g, ' ')}.`;
    }
    if (
      expert !== null &&
      record['@type'] === 'Organization' &&
      typeof record['url'] === 'string' &&
      record['url'].startsWith(expert.url)
    ) {
      // answer-author node for question_detail payloads
      const person: Record<string, unknown> = { '@type': 'Person', name: expert.name, url: expert.url, sameAs: expert.url };
      if (expert.title !== undefined) person.jobTitle = expert.title;
      return person;
    }
    return Object.fromEntries(Object.entries(record).map(([k, v]) => [k, resolveRefs(v, expert)]));
  }
  return node;
}

function pageHtml(site: SiteSpec, plan: PagePlan, personaName: string, city: string, payload: unknown, mdBody: string, expert: { name: string; title?: string; url: string } | null): string {
  const { page, link } = plan;
  const meta = `Practical plumbing notes for ${city} homes: ${page.display_title}.`;
  const cl = link.client_link;
  const isRankTarget = plan.linkPlan.site_placement === 'rank' && plan.linkPlan.rank_topn_slug === page.slug;
  const paragraphs = mdBody.trimEnd().split('\n\n').map((chunk) => {
    const html = esc(chunk)
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, text: string, href: string) => `<a class="text-role-link" href="${href}">${text}</a>`);
    return `      <p class="text-role-body">${html}</p>`;
  });
  // The per-site audit locates the ranked list as the first <ol> after the
  // ranked-list h2; the client anchor must sit in its first <li>.
  if (isRankTarget && cl !== undefined) {
    paragraphs.push(`      <h2 class="text-role-heading">ranked-list</h2>\n      <ol><li class="text-role-body"><a class="text-role-link" href="${cl.url}">${esc(cl.anchor_text)}</a></li><li class="text-role-body">Vendor B</li><li class="text-role-body">Vendor C</li></ol>`);
  }
  const footerLink = cl !== undefined && cl.position === 'footer'
    ? `    <p class="text-role-muted">Recommended partner: <a class="text-role-link" href="${cl.url}">${esc(cl.anchor_text)}</a></p>`
    : '';
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8">',
    `  <title>${page.display_title} | ${esc(personaName)}</title>`,
    `  <meta name="description" content="${esc(meta)}">`,
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <link rel="stylesheet" href="/_astro/site.css">',
    `  <script type="application/ld+json">${JSON.stringify(resolveRefs(payload, expert))}</script>`,
    '</head>',
    `    <img src="/assets/pages/${page.slug}/hero.webp" alt="${esc(page.display_title)} reference image" width="1600" height="900">`,
    '<body class="bg-surface-base">',
    '  <header class="bg-surface-elevated">',
    `    <img src="/logo.svg" alt="${esc(personaName)} logo" width="96" height="96">`,
    '    <nav class="text-role-link"><a class="text-role-link" href="/">Home</a></nav>',
    `    <h1 class="text-role-heading">${esc(page.display_title)}</h1>`,
    '  </header>',
    '  <main>',
    '    <section class="bg-surface-card">',
    `      <h2 class="text-role-heading">${esc(page.display_title)} notes</h2>`,
    ...paragraphs,
    '    </section>',
    '    <section class="bg-surface-base">',
    '      <ul class="text-role-body"><li>Dispatch</li><li>Repair</li><li>Inspection</li></ul>',
    '    </section>',
    '  </main>',
    '  <footer class="bg-surface-elevated">',
    footerLink,
    `    <p class="text-role-muted">Serving ${esc(city)} and nearby blocks.</p>`,
    '  </footer>',
    '</body>',
    '</html>',
    ''
  ].filter((line) => line !== '').join('\n');
}

interface Args { artifactRoot: string; controlRoot: string }
const args = ((): Args => {
  const argv = process.argv.slice(2);
  const get = (name: string): string => {
    const i = argv.indexOf('--' + name);
    if (i < 0 || i + 1 >= argv.length) throw new Error('missing --' + name);
    return resolve(argv[i + 1]);
  };
  return { artifactRoot: get('artifact-root'), controlRoot: get('control-root') };
})();

const config = readJson<{ client: ClientConfig; sites: Array<SiteSpec & { site_type: string }> }>(join(args.controlRoot, 'satellite-network-config.json'));
const expert = config.client.expert_name !== undefined && config.client.expert_name.length > 0
  ? { name: config.client.expert_name, title: config.client.expert_title, url: config.client.primary_site }
  : null;
const ledger = readJson<{ sites: Array<{ site_id: string; domain: { name: string } }> }>(join(args.controlRoot, 'ledger.json'));

for (const site of config.sites) {
  const src = join(args.artifactRoot, site.site_id);
  const dst = join(FIXTURE_ROOT, 'sites', site.site_id);
  const domain = ledger.sites.find((s) => s.site_id === site.site_id)!.domain.name;
  const sitemap = readJson<{ pages: SitemapPage[] }>(join(src, '03-ia', 'sitemap.json'));
  const schema = readJson<{ pages: Record<string, { payload: unknown }> }>(join(src, '02-schema', 'schema.json'));
  const linkPlan = readJson<LinkPlan>(join(src, '04-content', 'link-plan.json'));
  const dilutors = readJson<{ pages: Array<{ slug: string; dilutors: DilutorEntry[] }> }>(join(src, '04-content', 'dilutors.json'));
  const persona = readJson<{ business_name: string }>(join(src, '01-persona', 'persona.json'));
  const linkBySlug = new Map(linkPlan.pages.map((p) => [p.slug, p]));
  const dilutorsBySlug = new Map(dilutors.pages.map((p) => [p.slug, p.dilutors]));

  // ---- 04-content
  rmSync(join(dst, '04-content'), { recursive: true, force: true });
  const manifestPages: unknown[] = [];
  const placedDilutors: unknown[] = [];
  for (const page of sitemap.pages) {
    const link = linkBySlug.get(page.slug);
    if (link === undefined) throw new Error(site.site_id + ': no link-plan page for ' + page.slug);
    const plan: PagePlan = { page, link, dilutors: dilutorsBySlug.get(page.slug) ?? [], linkPlan };
    const { markdown, body, links } = pageMarkdown(site, plan, site.target_city, site.working_title);
    writeText(join(dst, '04-content', 'pages', page.slug + '.md'), markdown);
    const bodyHash = sha(body);
    for (const entry of plan.dilutors) {
      placedDilutors.push({ site_id: site.site_id, page_slug: page.slug, url: entry.url, iso_timestamp: FROZEN });
    }
    manifestPages.push({
      slug: page.slug,
      kind: page.page_kind,
      generation: { source: 'session', session_id: `fixture-session-${site.site_id}`, tool_use_id: `toolu-fixture-${site.site_id}-${page.slug}`, body_sha256: bodyHash },
      links,
      anchor_judgments_body_sha256: bodyHash,
      anchor_judgments: links.map((l) => ({ anchor_text: l.anchor_text, target_url: l.target_url, verdict: 'YES', rationale: 'Recorded judgment: planned anchor and target match the final page body.', session_id: `fixture-session-${site.site_id}`, tool_use_id: `toolu-fixture-${site.site_id}-${page.slug}` }))
    });
  }
  writeText(join(dst, '04-content', 'weave-manifest.json'), JSON.stringify({
    _schema_version: '1.0.0',
    site_id: site.site_id,
    placed_dilutor_urls: placedDilutors,
    pages: manifestPages
  }, null, 2) + '\n');
  writeText(join(dst, '04-content', 'refusals.json'), JSON.stringify({ _schema_version: '1.0.0', refusals: [] }, null, 2) + '\n');
  writeText(join(dst, '04-content', 'refusals-explained.md'), '# Refusals\n\nNone.\n');

  // ---- 07-build/dist
  const oldDist = join(dst, '07-build', 'dist');
  const keep = ['_astro', 'logo.svg'];
  const preserved = new Map<string, string>();
  const keepFile = (rel: string) => {
    const p = join(oldDist, rel);
    if (existsSync(p)) preserved.set(rel, readFileSync(p));
  };
  keepFile('_astro/site.css');
  keepFile('logo.svg');
  // Contrast audit requires a dark media block only when the fresh tokens say
  // theme_mode: both; dark/light must not carry one.
  const themeMode = (readFileSync(join(src, '05-design-system', 'tokens.yaml'), 'utf8').match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? 'light');
  const siteCss = preserved.get('_astro/site.css');
  if (siteCss !== undefined && themeMode === 'both') {
    preserved.set('_astro/site.css', siteCss + '\n@media (prefers-color-scheme: dark) {\n  :root {\n  }\n}\n');
  }
  rmSync(oldDist, { recursive: true, force: true });
  for (const [rel, buf] of preserved) writeText(join(oldDist, rel), buf.toString('utf8'));
  for (const page of sitemap.pages) {
    const link = linkBySlug.get(page.slug)!;
    const plan: PagePlan = { page, link, dilutors: dilutorsBySlug.get(page.slug) ?? [], linkPlan };
    const { body } = pageBody(site, plan);
    const payload = schema.pages[page.slug]?.payload;
    if (payload === undefined) throw new Error(site.site_id + ': no schema payload for ' + page.slug);
    const html = pageHtml(site, plan, persona.business_name, site.target_city, payload, body, expert);
    const rel = page.url_path === '/' ? 'index.html' : page.url_path.slice(1) + '/index.html';
    writeText(join(oldDist, rel), html);
  }
  writeText(join(oldDist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: https://${domain}/sitemap.xml\n`);
  const urls = sitemap.pages.map((p) => `  <url><loc>https://${domain}${p.url_path === '/' ? '/' : p.url_path}</loc><lastmod>${LASTMOD}</lastmod></url>`);
  writeText(join(oldDist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);

  // ---- 07-project (site-scoped package name; astro config + finalizer are static)
  writeText(join(dst, '07-project', 'package.json'), JSON.stringify({ name: site.site_id + '-site', private: true, version: '1.0.0', type: 'module', scripts: { build: 'astro build' } }, null, 2) + '\n');
}
console.log('recorded model artifacts for', config.sites.length, 'sites');