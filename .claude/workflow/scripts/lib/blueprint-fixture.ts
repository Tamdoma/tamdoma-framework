/**
 * blueprint-fixture — plants the upstream deliverable surface a real
 * dev-build-astro build receives inside a proof consumer: a building Astro
 * project (kit shape, components, data files), composition maps, writer
 * census, business lane, analytics config, and the provision receipt seed.
 *
 * The project skeleton reuses the committed test/mpa-navigation fixture
 * (verified kit shape: sitemap-finalizer, site-url, build-origin, layered
 * CSS, head-slot carrier) minus its pages and legacy form components; page
 * files and the form component are what the dispatched sessions must write.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import type { BlueprintConsumer } from './blueprint-run';
import { consumerPath, consumerWrite } from './blueprint-run';

const LIB_DIR = __dirname;
const FRAMEWORK_ROOT = path.resolve(LIB_DIR, '..', '..', '..', '..');
const MPA_FIXTURE = path.join(FRAMEWORK_ROOT, '.claude', 'skills', 'dev-build-astro', 'test', 'mpa-navigation');

export const RETAINED_FORMS: Record<string, { form_id: string; botpoison_public_key: string }> = {
  'site/contact': {
    form_id: 'DflCxYxDi',
    botpoison_public_key: 'pk_13134554-8c05-400b-ae0e-0144ddd00756',
  },
};

// Holder workspace for the retained fixtures (FORMSPARK_WORKSPACE_ID in the
// holder .env). The receipt's top-level workspace_id must match it or
// provision reports a mismatch.
export const FIXTURE_WORKSPACE_ID = 'hgm2OQk4j';

export const FIXTURE_RECIPIENTS_LIST = ['ijuras@gmail.com', 'tamdomadoo@gmail.com'];

// sha256 of the consumer's trimmed spam-words.txt — loadSpamWords normalizes
// before hashing, so this constant must match the stripped content.
const SPAM_WORDS_SHA256 = 'faa6af2a36939c4124fedd144b942c59e1c1d4aa51f44fcd14047239e554a82c';

export interface FixturePage {
  unit_id: string;
  route: string;
  title: string;
  sections: Array<{ id: string; component: string }>;
  form?: { purpose: string; actionMarker?: boolean }; // actionMarker: composition plants action { literal: 'formspark' } instead of the resolved endpoint
  gate12?: boolean;  // emit a binding on every section so the planted composition can stand alone at Gate 12 (marker case); unset keeps the historical shape
}

export interface PlantSpec {
  siteRel: string;                 // e.g. 'landing-pages/f3-site'
  projectName: string;
  workspace: string;
  siteUrl: string;
  pages: FixturePage[];
  offerSlug?: string;              // bound offer run: pages assemble under src/pages/<slug>/
  businessData?: { conversion: string; brief: string; info: string };
  analytics?: boolean;             // plant analytics-config + GA4 integrations lane
  reserveOfferDir?: boolean;      // leave src/offers/<slug>/ creation to reserve-offer (real order)
  statusPages?: boolean;          // default plants project-authored thank-you/form-error pages+data; false leaves the status assets absent (forms-capture-cases)
}

// Component names follow the architecture-compliance Check 16 convention:
// comp-<name> maps to <Name>.astro, so assembled pages import Hero, Body,
// Nav and SectionForm and the render-order check finds no extras.
const SECTION_COMPONENT: Record<string, string> = {
  'comp-hero': 'Hero',
  'comp-body': 'Body',
  'comp-nav': 'Nav',
  'comp-section-form': 'SectionForm',
};

function pageDataJson(page: FixturePage): string {
  const sections: Record<string, unknown> = {};
  for (const s of page.sections) {
    sections[s.id] = {
      sectionId: s.id,
      parseStatus: 'structured',
      component: s.component,
      blocks: [{ type: 'paragraph', text: 'Fixture ' + page.unit_id + ' ' + s.id + ' content.' }],
    };
  }
  return JSON.stringify({
    meta: { title: page.title, description: 'Fixture page ' + page.unit_id },
    sections,
  }, null, 2) + '\n';
}

export function compositionJson(page: FixturePage): string {
  const sections = page.sections.map((s, i) => {
    const base: Record<string, unknown> = {
      order: i + 1,
      component: s.component,
      content_source: s.id,
    };
    if (page.gate12 === true) {
      base.binding = {
        consumer_id: s.id,
        sources: [s.id],
        component: s.component,
        // One claiming ref per bound section: without it the section's writer
        // fragment units stay unclaimed and Gate 12 reports unbound-unit.
        props: { [s.id]: { ref: s.id } },
        shown: [],
      };
    }
    if (s.component === 'comp-section-form' && page.form !== undefined) {
      base.shape = 'body-prose';
      base.binding = {
        consumer_id: 'form',
        sources: ['form'],
        component: s.component,
        props: {
          heading: { ref: 'form' },
          action: {
            literal: page.form.actionMarker === true
              ? 'formspark'
              : 'https://submit-form.com/' + RETAINED_FORMS['site/contact'].form_id,
          },
          submitLabel: { literal: 'Send' },
        },
        shown: [],
      };
    }
    return base;
  });
  return JSON.stringify({
    $schema: 'composition-v1',
    page: page.route,
    pageType: 'CUSTOM',
    title: page.title,
    sections,
  }, null, 2) + '\n';
}

// Minimal presentational form shell. The worker replaces/extends it per
// forms/formspark; what must exist pre-assembly is a component the
// composition can name.
// comp-section-form emits the real form element: page-assembly invokes
// forms/formspark, which fills the action, data-botpoison-public-key, and
// hidden fields at the page level; the component owns the control fields.
const COMP_SECTION_FORM = `---
interface Props {
  heading?: string | string[];
  action?: string;
  submitLabel?: string;
  botpoisonKey?: string;
  redirect?: string;
  errorUrl?: string;
}
const { heading = '', action = '', submitLabel = 'Send', botpoisonKey = '', redirect = '', errorUrl = '' } = Astro.props;
---
<section class="comp-section-form">
  <h2>{Array.isArray(heading) ? heading.join(' ') : heading}</h2>
  <script src="https://unpkg.com/@botpoison/browser" async></script>
  <form method="post" action={action} data-botpoison-public-key={botpoisonKey}>
    <input type="hidden" name="_redirect" value={redirect} />
    <input type="hidden" name="_error" value={errorUrl} />
    <input type="hidden" name="_append" value="false" />
    <input type="hidden" name="_botpoison" />
    <label>Name <input name="name" type="text" required /></label>
    <label>Email <input name="email" type="email" required /></label>
    <label>Message <textarea name="message" required></textarea></label>
    <button type="submit">{submitLabel}</button>
  </form>
</section>
`;

// Status/archetype pages mirror the mpa-navigation fixture shape: data-file
// driven (page-import check) and no inline markup text. They are the
// project-authored overrides finalize preserves.
const STATUS_PAGE = (dataKey: string) => `---
import BaseLayout from "../layouts/BaseLayout.astro";
import Hero from "../components/Hero.astro";
import Body from "../components/Body.astro";
import Nav from "../components/Nav.astro";
import data from "../data/pages/${dataKey}.json";
---
<BaseLayout title={data.meta.title} description={data.meta.description} noIndex={true}>
  <Hero eyebrow={data.hero.eyebrow} title={data.hero.title} lead={data.hero.lead} />
  <Body heading={data.block.heading} body={data.block.body} />
  <Nav />
</BaseLayout>
`;

const STATUS_DATA = (title: string, lead: string) => JSON.stringify({
  meta: { title, description: 'Fixture ' + title + ' page.' },
  hero: { eyebrow: 'Fixture', title, lead },
  block: { heading: 'Details', body: 'Fixture body copy for ' + title + '.' },
}, null, 2) + '\n';

export function plantFixtureProject(bc: BlueprintConsumer, spec: PlantSpec): {
  siteRel: string;
  compositionsRel: string;
  writerManifestRel: string;
  secondaryRel: string;
  schemaRecsRel: string;
  componentLibraryRel: string;
  componentMapRel: string;
  analyticsConfigRel: string | null;
  businessDataRel: string | null;
} {
  const consumer = bc.consumer.root;
  const siteAbs = consumerPath(bc, spec.siteRel);
  fs.mkdirSync(siteAbs, { recursive: true });

  // 1. Skeleton: kit files from the committed mpa-navigation fixture.
  for (const f of ['astro.config.mjs', 'sitemap-finalizer.cjs', 'site-url.cjs', 'build-origin.cjs',
    'package.json', 'bun.lock', 'font-delivery.json']) {
    fs.copyFileSync(path.join(MPA_FIXTURE, f), path.join(siteAbs, f));
  }
  fs.mkdirSync(path.join(siteAbs, 'src', 'styles'), { recursive: true });
  fs.mkdirSync(path.join(siteAbs, 'src', 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(siteAbs, 'src', 'layouts'), { recursive: true });
  fs.mkdirSync(path.join(siteAbs, 'src', 'components'), { recursive: true });
  fs.mkdirSync(path.join(siteAbs, 'src', 'pages'), { recursive: true });
  fs.mkdirSync(path.join(siteAbs, 'src', 'data', 'pages'), { recursive: true });
  for (const f of ['app.css', 'motion.css']) {
    fs.copyFileSync(path.join(MPA_FIXTURE, 'src', 'styles', f), path.join(siteAbs, 'src', 'styles', f));
  }
  for (const f of ['motion-observer.js', 'page-url.ts']) {
    fs.copyFileSync(path.join(MPA_FIXTURE, 'src', 'scripts', f), path.join(siteAbs, 'src', 'scripts', f));
  }
  // BaseLayout's default nav slot links /about, which this plant never
  // builds; rewrite it to /contact so the planted skeleton's own links
  // resolve under the post-build href gate. Written under the convention
  // name Nav.astro for the same reason.
  fs.writeFileSync(path.join(siteAbs, 'src', 'layouts', 'BaseLayout.astro'),
    fs.readFileSync(path.join(MPA_FIXTURE, 'src', 'layouts', 'BaseLayout.astro'), 'utf8')
      .split('href="/about"').join('href="/contact"'));
  // The planted site builds format:'directory' so fileRoute() maps
  // contact/index.html to /contact/, matching the unit-route keys that
  // compute-batch-assignments and schema-conformance share.
  fs.writeFileSync(path.join(siteAbs, 'astro.config.mjs'),
    fs.readFileSync(path.join(MPA_FIXTURE, 'astro.config.mjs'), 'utf8')
      .replace("format: 'file'", "format: 'directory'"));
  const componentCopies: Array<[string, string]> = [
    ['PageHero.astro', 'Hero.astro'],
    ['ContentBlock.astro', 'Body.astro'],
    ['NavMenu.astro', 'Nav.astro'],
    ['NoBfcache.astro', 'NoBfcache.astro'],
    ['ContactForm.astro', 'ContactForm.astro'],
    ['Analytics.astro', 'Analytics.astro'],
  ];
  for (const [src, dest] of componentCopies) {
    let text = fs.readFileSync(path.join(MPA_FIXTURE, 'src', 'components', src), 'utf8')
      .split('href="/about"').join('href="/contact"');
    // The assembler feeds sectionProse() string[] to text props; accept both
    // shapes so `npx astro check` admits the generated pages.
    text = text.replace('  lead: string;', '  lead: string | string[];')
      .replace('<p class="lead">{lead}</p>', '<p class="lead">{Array.isArray(lead) ? lead.join(\' \') : lead}</p>')
      .replace('  body: string;', '  body: string | string[];')
      .replace('<p>{body}</p>', '<p>{Array.isArray(body) ? body.join(\' \') : body}</p>');
    fs.writeFileSync(path.join(siteAbs, 'src', 'components', dest), text);
  }
  fs.writeFileSync(path.join(siteAbs, 'src', 'components', 'SectionForm.astro'), COMP_SECTION_FORM);
  // Project-authored archetype pages: finalize skips emitting its own when
  // these exist. 404 is never auto-emitted. statusPages:false withholds the
  // thank-you/form-error pair so a first-form build must produce them.
  const archetypes: Array<[string, string, string]> = spec.statusPages === false
    ? [['404', '404', 'The requested page does not exist.']]
    : [
        ['thank-you', 'thank-you', 'Submission recorded.'],
        ['form-error', 'form-error', 'The submission could not be sent.'],
        ['404', '404', 'The requested page does not exist.'],
      ];
  for (const [page, key, lead] of archetypes) {
    fs.writeFileSync(path.join(siteAbs, 'src', 'pages', page + '.astro'), STATUS_PAGE(key));
    fs.writeFileSync(path.join(siteAbs, 'src', 'data', 'pages', key + '.json'), STATUS_DATA(key === '404' ? 'Not found' : lead.replace(/\.$/, ''), lead));
  }

  // Per-page data under src/data/pages/ AND the approved lane assembly reads.
  for (const page of spec.pages) {
    const data = pageDataJson(page);
    consumerWrite(bc, spec.siteRel + '/src/data/pages/' + page.unit_id + '.json', data);
    consumerWrite(bc, spec.siteRel + '/src/data/_approved/' + page.unit_id + '.json', data);
  }
  // Analytics sink: consent-lifecycle/apply-config write it, but the fixture's
  // Analytics.astro reads it at render time, so a prefilled sink keeps the
  // first build green either way.
  consumerWrite(bc, spec.siteRel + '/src/data/analytics.public.json',
    JSON.stringify({ ga4_measurement_id: 'G-FIXTURE1', spa_mode: false }, null, 2) + '\n');

  // Offer runs read components/data/tokens/fonts from src/offers/<slug>/.
  // When reserveOfferDir is set the caller runs reserve-offer first (the real
  // order) and this copy happens on a second pass.
  if (spec.offerSlug !== undefined && spec.reserveOfferDir !== true) {
    const slugDir = path.join(siteAbs, 'src', 'offers', spec.offerSlug);
    fs.mkdirSync(path.join(slugDir, 'components'), { recursive: true });
    fs.mkdirSync(path.join(slugDir, 'data', '_approved'), { recursive: true });
    for (const f of ['Hero.astro', 'Body.astro', 'Nav.astro', 'SectionForm.astro']) {
      fs.copyFileSync(path.join(siteAbs, 'src', 'components', f), path.join(slugDir, 'components', f));
    }
    for (const page of spec.pages) {
      fs.writeFileSync(path.join(slugDir, 'data', '_approved', page.unit_id + '.json'), pageDataJson(page));
    }
    fs.writeFileSync(path.join(slugDir, 'font-delivery.json'),
      fs.readFileSync(path.join(MPA_FIXTURE, 'font-delivery.json'), 'utf8'));
  }

  // 2. Composition maps + writer census + secondary list under .temp.
  const fxRel = '.temp/f3-fixtures/' + spec.projectName;
  const compositionsRel = fxRel + '/composition-maps';
  for (const page of spec.pages) {
    consumerWrite(bc, compositionsRel + '/custom/' + page.unit_id + '.json', compositionJson(page));
  }
  // nav-closure reads the spec only for navigation-spec-v1 shape
  // validation; planted pages must be anchor-reachable from /. The
  // fixture's NavMenu already anchors / and /contact. Every planted
  // page becomes a link item and a footer link so the inventory
  // stays complete.
  const navRoute = (route: string): string =>
    route !== '/' && route.endsWith('/') ? route.slice(0, -1) : route;
  const navLinks = spec.pages.map((p) => ({
    type: 'link', label: p.title, href: navRoute(p.route),
  }));
  consumerWrite(bc, compositionsRel + '/_navigation-spec.json', JSON.stringify({
    $schema: 'navigation-spec-v1',
    desktop: { items: navLinks },
    footer: { columns: [{ links: navLinks.map(({ label, href }) => ({ label, href })) }] },
  }, null, 2) + '\n');

  // family-membership resolves unit.path relative to the manifest file's
  // directory, so the paths are manifest-relative basenames.
  const writerManifestRel = fxRel + '/writer/manifest.yaml';
  consumerWrite(bc, writerManifestRel, yaml.dump({
    units: spec.pages.map((p) => ({
      unit_id: p.unit_id,
      unit_type: 'page',
      path: p.unit_id + '.md',
      route: p.route,
      status: 'written',
      page_type: 'CUSTOM',
    })),
  }));
  for (const page of spec.pages) {
    consumerWrite(bc, fxRel + '/writer/' + page.unit_id + '.md',
      '# ' + page.title + '\n\nFixture writer content for ' + page.unit_id + '.\n');
  }
  const secondaryRel = fxRel + '/planner-secondary.txt';
  consumerWrite(bc, secondaryRel, '');

  // dev-build-astro declares schema_recommendations_path as a required handoff
  // input (bound by the schema-conformance gate), and the schema injector
  // requires the <!-- schema-plan:v1 --> machine plan or it halts
  // SCHEMA_PLAN_MISSING. Plant one BASIC template per fixture route.
  const schemaRecsRel = fxRel + '/seo/schema-recommendations.md';
  // Plan routes stay unit routes (/contact/): compute-batch-assignments
  // covers them per unit, and under the planted format:'directory' build
  // fileRoute() returns the same key for contact/index.html.
  const schemaRoutes = Object.fromEntries(spec.pages.map((p) => [p.route, {
    template: 'BASIC',
    tokens: { 'site-url': spec.siteUrl, 'page-url': spec.siteUrl + p.route },
  }]));
  const schemaPlan = {
    plan_format: 'schema-plan/v1',
    scope: 'local',
    producer_revision: 'f3-fixture@1',
    tokens: ['site-url', 'page-url'],
    templates: {
      BASIC: {
        graph: [
          { '@type': 'LocalBusiness', '@id': '[site-url]#organization', name: 'Fixture Business', url: '[site-url]' },
          { '@type': 'WebPage', '@id': '[page-url]#webpage', url: '[page-url]' },
        ],
      },
    },
    routes: schemaRoutes,
  };
  consumerWrite(bc, schemaRecsRel,
    '# Schema recommendations\n\nLocal scope: Fixture Business.\n\n'
      + '<!-- schema-plan:v1 -->\n```json\n' + JSON.stringify(schemaPlan, null, 2) + '\n```\n');

  const componentLibraryRel = fxRel + '/component-library/_component-library.html';
  consumerWrite(bc, componentLibraryRel,
    spec.pages.length === 0 ? '<div></div>\n'
      : '<section id="comp-hero"></section><section id="comp-body"></section><section id="comp-nav"></section><section id="comp-section-form"></section>\n');
  const componentMap: Record<string, { astroComponent: string }> = {};
  for (const [comp, astro] of Object.entries(SECTION_COMPONENT)) {
    componentMap[comp] = { astroComponent: 'src/components/' + astro + '.astro' };
  }
  const componentMapRel = fxRel + '/component-library/_component-map.json';
  consumerWrite(bc, componentMapRel, JSON.stringify({ components: componentMap }, null, 2) + '\n');

  // 3. Business lane + analytics config.
  let businessDataRel: string | null = null;
  if (spec.businessData !== undefined) {
    businessDataRel = '.spec/shared/business';
    consumerWrite(bc, businessDataRel + '/goals/conversion.md', spec.businessData.conversion);
    consumerWrite(bc, businessDataRel + '/campaigns/brief.md', spec.businessData.brief);
    consumerWrite(bc, businessDataRel + '/business/info.md', spec.businessData.info);
  }
  let analyticsConfigRel: string | null = null;
  if (spec.analytics === true) {
    analyticsConfigRel = fxRel + '/analytics-config.yaml';
    consumerWrite(bc, analyticsConfigRel,
      fs.readFileSync(path.join(MPA_FIXTURE, 'analytics-config.yaml'), 'utf8'));
    consumerWrite(bc, '.spec/shared/business/integrations/google-analytics.yaml',
      '$schema: ga-integrations-v1\nga4:\n  measurement_id: G-FIXTURE1\n');
  }

  // Per-page specs the batch worker reads as unit context.
  for (const page of spec.pages) {
    consumerWrite(bc, fxRel + '/specs/' + page.unit_id + '.md',
      '# ' + page.title + '\n\nAssemble ' + page.route + ' from its composition JSON and the approved data file.\n');
  }

  // Section-marked writer pages: Gate 12 rebuilds its writer-source inventory
  // from these files, so bound composition sources need a `<!-- section: <id> -->`
  // marker under a slug frontmatter matching the page's writer slug. Only
  // gate12 pages plant them — other cases never invoke the binding gate.
  const writerPagesRel = fxRel + '/writer/pages';
  for (const page of spec.pages) {
    if (page.gate12 !== true) continue;
    const markedSections = page.sections
      .map((s) => '<!-- section: ' + s.id + ' -->\n## Fixture ' + page.unit_id + ' ' + s.id)
      .join('\n\n');
    consumerWrite(bc, writerPagesRel + '/' + page.unit_id + '.md',
      '---\nslug: ' + page.unit_id + '\nroute: ' + page.route + '\n---\n\n' + markedSections + '\n');
  }

  // Pre-build CSP policy. The setup step's write-policy run is the session's
  // call, and post-build CSP freshness demands a recorded policy; planting
  // the analytics+font-delivery policy here makes the gate deterministic.
  // forms.yaml does not exist until forms-declaration runs, so --forms is
  // absent on purpose — the pre-check reruns with the same inputs.
  const writePolicy = path.join(FRAMEWORK_ROOT, '.claude', 'skills', '_shared', 'libraries', 'csp', 'scripts', 'write-policy.ts');
  const policyArgs = [
    writePolicy,
    '--project', siteAbs,
    '--font-delivery', 'font-delivery.json',
    '--out-headers', 'public/_headers',
    '--out-policy', 'csp-policy.json',
  ];
  if (spec.analytics === true) {
    policyArgs.push('--analytics', path.join(consumer, analyticsConfigRel ?? ''));
  }
  const policy = Bun.spawnSync(['bun', ...policyArgs], { cwd: siteAbs, stdout: 'pipe', stderr: 'pipe' });
  if (policy.exitCode !== 0) {
    throw new Error('blueprint-fixture: write-policy failed at ' + spec.siteRel + ': ' + (policy.stderr.toString() + policy.stdout.toString()).slice(0, 400));
  }

  // The fetch call log lives under a fixed consumer path; create it so the
  // bunfig preload shim can append from any subprocess cwd.
  fs.mkdirSync(path.join(consumer, '.temp', 'formspark-proof'), { recursive: true });
  fs.writeFileSync(path.join(consumer, '.temp', 'formspark-proof', 'call-log.jsonl'), '');

  // 4. Project deps once, so build-verify's npm run build works in-session.
  const install = Bun.spawnSync(['bun', 'install'], { cwd: siteAbs, stdout: 'pipe', stderr: 'pipe' });
  if (install.exitCode !== 0) {
    throw new Error('blueprint-fixture: bun install failed at ' + spec.siteRel + ': ' + install.stderr.toString().slice(0, 400));
  }

  return {
    siteRel: spec.siteRel,
    compositionsRel,
    writerManifestRel,
    secondaryRel,
    schemaRecsRel,
    componentLibraryRel,
    componentMapRel,
    analyticsConfigRel,
    businessDataRel,
  };
}

// Seed the canonical provision receipt. protection defaults to ready;
// workspace_id comes from the retained fixture set.
export function seedReceipt(bc: BlueprintConsumer, entries: Array<{
  key: string;
  form_id: string;
  botpoison_public_key: string;
  owner: string;
  protection?: string;
  recipients?: string[];
}>): void {
  const rel = '.spec/shared/business/integrations/formspark.yaml';
  const doc = {
    schema: 'formspark-receipt-v1',
    workspace_id: FIXTURE_WORKSPACE_ID,
    entries: entries.map((e) => ({
      key: e.key,
      owner: e.owner,
      name: 'Fixture ' + e.key,
      form_id: e.form_id,
      workspace_id: FIXTURE_WORKSPACE_ID,
      protection: e.protection ?? 'ready',
      intent_at: '2026-10-10T00:00:00Z',
      botpoison_public_key: e.botpoison_public_key,
      recipients_confirmation: 'unknown',
      applied: {
        notification_emails: e.recipients ?? FIXTURE_RECIPIENTS_LIST,
        custom_spam_words_sha256: SPAM_WORDS_SHA256,
        automatic_spam_filter: true,
        custom_honeypot: null,
        email_threading: true,
      },
    })),
  };
  consumerWrite(bc, rel, yaml.dump(doc));
}

export function receiptEntries(bc: BlueprintConsumer): Array<Record<string, unknown>> {
  const rel = '.spec/shared/business/integrations/formspark.yaml';
  const abs = consumerPath(bc, rel);
  if (!fs.existsSync(abs)) return [];
  const doc = yaml.load(fs.readFileSync(abs, 'utf8')) as { entries?: Array<Record<string, unknown>> };
  return doc.entries ?? [];
}
