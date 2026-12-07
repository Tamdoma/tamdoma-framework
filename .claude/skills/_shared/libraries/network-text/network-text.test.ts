// Unit checks for the network-text collector: the one reader's two
// projections, site modes, carrier scoping and the two-pass grouping on
// hand-built trees. Criterion proofs live in
// write-satellite-content/test/verify-network.test.ts.
import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  bodyTextUnits,
  collectNetworkText,
  isCarrier,
  positionedPageSentences,
  repeatGroups,
  siteModes,
  withinSiteHeadingRepeats,
  writableCyclePages,
  type CollectedNetworkText,
  type TextEntry,
} from './index';
import type { NetworkLedger, SatelliteNetworkConfig } from '../../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { CONTACT_FIELD_PROFILES } from '../../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { validateSitePackage } from '../site-design';

const tmpRoots: string[] = [];
afterEach(() => {
  for (const root of tmpRoots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function tmp(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'network-text-'));
  tmpRoots.push(root);
  return root;
}

const ledgerOf = (sites: { id: string; state: string }[], cycles: unknown = null): NetworkLedger =>
  ({
    sites: sites.map((site) => ({ site_id: site.id, current_state: site.state })),
    phase_log: [],
    update_cycles: cycles,
  }) as unknown as NetworkLedger;

const configOf = (siteIds: string[]): SatelliteNetworkConfig =>
  ({
    sites: siteIds.map((site_id) => ({ site_id, target_city: 'Tucson' })),
    per_site_overrides: [],
  }) as unknown as SatelliteNetworkConfig;

const DOSSIER = { client: { name: 'C', website: 'https://c.example/' }, geographies: [] } as never;

const cycleFor = (siteId: string, ideas: Record<string, unknown>[]): unknown[] => [{
  cycle_id: 'cycle-1',
  opened_at: '2026-09-02T00:00:00Z',
  gate_intent: null,
  sites: [{
    site_id: siteId,
    state: 'open',
    suggestions_sha256: 'x',
    baseline: 'none',
    ideas: ideas.map((idea) => ({ idea, outcome: { status: 'pending' }, planned_slug: null })),
  }],
}];

const entry = (over: Partial<TextEntry>): TextEntry => ({
  siteId: 'site-1', file: 'f', field: 'body', page: 'p', text: 't', norm: 'n',
  chromeNorm: null, role: 'body-sentence', owner: 'writer', lane: 'content', exempt: false,
  ...over,
});

const collected = (over: Partial<CollectedNetworkText>): CollectedNetworkText => ({
  modes: new Map(), writablePages: new Map(), entries: [], failures: [], chromes: [],
  ...over,
});

describe('bodyTextUnits', () => {
  test('surface drops inline code and tags, complete keeps both', () => {
    const body = 'Plain words stand here.\n\n`code span text.`\n\n<div><p>Block words sit together.</p></div>\n';
    const units = bodyTextUnits(body);
    expect(units.surface.map((u) => u.text)).toEqual(['Plain words stand here.']);
    const complete = units.complete.map((u) => u.text);
    expect(complete).toContain('Plain words stand here.');
    expect(complete).toContain('code span text.');
    expect(complete).toContain('Block words sit together.');
  });

  test('table cells emit only on the complete side, one unit per cell', () => {
    const body = '| head |\n| --- |\n| cell words go here together |\n';
    const units = bodyTextUnits(body);
    expect(units.surface).toEqual([]);
    expect(units.complete.length).toBe(2);
    expect(units.complete.every((u) => u.kind === 'cell')).toBe(true);
    expect(units.complete[1].text).toContain('cell words go here together');
  });

  test('positions match positionedPageSentences on ordered-list items', () => {
    const body = 'Intro line stays.\n\n1. First row sentence.\n2. Second row sentence.\n\nAfter list sentence.\n';
    const positioned = positionedPageSentences(body);
    const units = bodyTextUnits(body);
    expect(units.surface.map((u) => ({ text: u.text, olOrd: u.olOrd, liOrd: u.liOrd })))
      .toEqual(positioned.map((p) => ({ text: p.text, olOrd: p.olOrd, liOrd: p.liOrd })));
    expect(positioned.map((p) => p.liOrd)).toEqual([-1, 0, 1, -1]);
  });
});

describe('siteModes and carrier scoping', () => {
  test('state table: writable when affected, read-only otherwise, live surfaces cycle-pages only', () => {
    const ledger = ledgerOf(
      [{ id: 'built-open', state: 'built' }, { id: 'built-rest', state: 'built' },
        { id: 'live-cycle', state: 'live' }, { id: 'live-rest', state: 'live' },
        { id: 'off-cycle', state: 'handed_off' }, { id: 'gone', state: 'archived' }],
      [{ cycle_id: 'cycle-1', sites: [
        { site_id: 'built-open', state: 'open', suggestions_sha256: 'x', baseline: 'none', ideas: [] },
        { site_id: 'live-cycle', state: 'open', suggestions_sha256: 'x', baseline: 'none', ideas: [] },
      ] }]
    );
    const modes = siteModes(ledger, configOf(['built-open', 'live-cycle']));
    expect(modes.get('built-open')).toBe('writable');
    expect(modes.get('built-rest')).toBe('read-only');
    expect(modes.get('live-cycle')).toBe('cycle-pages');
    expect(modes.get('live-rest')).toBe('read-only');
    expect(modes.get('off-cycle')).toBe('read-only');
    expect(modes.has('gone')).toBe(false);
  });

  test('cycle pages come only from non-rejected open ideas', () => {
    const ledger = ledgerOf(
      [{ id: 'site-1', state: 'live' }],
      cycleFor('site-1', [
        { kind: 'refresh', idea_id: 'a', slug: 'page-a', source_body_sha256: 's', angle: 'x', rationale: 'r' },
        { kind: 'internal_link', idea_id: 'b', slug: 'page-b', source_body_sha256: 's', target_slug: 'page-z', anchor_text_options: ['x'] },
        { kind: 'dilutor_refresh', idea_id: 'c', replace_url: 'https://d.example/', candidate_urls: ['https://n.example/'], slugs: ['page-c'] },
      ])
    );
    const pages = writableCyclePages(ledger, 'site-1', ['page-a', 'page-b', 'page-c'], () => null);
    expect([...pages].sort()).toEqual(['page-a', 'page-b', 'page-c']);
    expect(pages.has('page-z')).toBe(false);
  });

  test('carrier rule: writer+writable or writer+cycle page; plan and renderer never carry', () => {
    const ctx = collected({
      modes: new Map([['site-1', 'writable'], ['site-2', 'cycle-pages'], ['site-3', 'read-only']]),
      writablePages: new Map([['site-2', new Set(['p'])]]),
    });
    expect(isCarrier(entry({ siteId: 'site-1' }), ctx)).toBe(true);
    expect(isCarrier(entry({ siteId: 'site-2', page: 'p' }), ctx)).toBe(true);
    expect(isCarrier(entry({ siteId: 'site-2', page: 'other' }), ctx)).toBe(false);
    expect(isCarrier(entry({ siteId: 'site-2', page: null }), ctx)).toBe(false);
    expect(isCarrier(entry({ siteId: 'site-3' }), ctx)).toBe(false);
    expect(isCarrier(entry({ siteId: 'site-1', owner: 'plan' }), ctx)).toBe(false);
    expect(isCarrier(entry({ siteId: 'site-1', owner: 'renderer' }), ctx)).toBe(false);
  });
});

describe('withinSiteHeadingRepeats', () => {
  // within-site-heading-floor: one (siteId, norm) group needs the heading
  // on two or more distinct pages; the keeper is a non-carrier carrying
  // page if one exists, else the first entry in collection order; every
  // other writable carrier page is flagged. Exempt entries never group.
  test('a heading on two distinct pages groups with keeper and flagged carrier pages', () => {
    const ctx = collected({
      modes: new Map([['site-1', 'writable']]),
      entries: [
        entry({ siteId: 'site-1', field: 'heading', page: 'p1', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
        entry({ siteId: 'site-1', field: 'heading', page: 'p2', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
        entry({ siteId: 'site-1', field: 'heading', page: 'p3', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
      ],
    });
    const groups = withinSiteHeadingRepeats(ctx);
    expect(groups.length).toBe(1);
    expect(groups[0].siteId).toBe('site-1');
    expect(groups[0].norm).toBe('same notes');
    expect(groups[0].text).toBe('Same Notes');
    expect(groups[0].keeper).toBe('p1');
    expect(groups[0].pages).toEqual(['p1', 'p2', 'p3']);
    expect(groups[0].flagged).toEqual(['p2', 'p3']);
  });

  test('a heading inside one page alone never groups; entries with no page or exempt never join', () => {
    const ctx = collected({
      modes: new Map([['site-1', 'writable']]),
      entries: [
        entry({ siteId: 'site-1', field: 'heading', page: 'p1', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
        entry({ siteId: 'site-1', field: 'heading', page: 'p1', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
        entry({ siteId: 'site-1', field: 'heading', page: 'p2', text: 'Exempt Notes', norm: 'exempt notes', role: 'heading', exempt: true }),
        entry({ siteId: 'site-1', field: 'heading', page: 'p3', text: 'Exempt Notes', norm: 'exempt notes', role: 'heading' }),
      ],
    });
    expect(withinSiteHeadingRepeats(ctx)).toEqual([]);
  });

  test('a non-carrier carrying page is the keeper whatever its position; carriers elsewhere are all flagged', () => {
    const ctx = collected({
      modes: new Map([['site-1', 'cycle-pages']]),
      writablePages: new Map([['site-1', new Set(['p1', 'p3'])]]),
      entries: [
        entry({ siteId: 'site-1', field: 'heading', page: 'p1', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
        entry({ siteId: 'site-1', field: 'heading', page: 'p2', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
        entry({ siteId: 'site-1', field: 'heading', page: 'p3', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
      ],
    });
    const groups = withinSiteHeadingRepeats(ctx);
    expect(groups.length).toBe(1);
    expect(groups[0].keeper).toBe('p2');
    expect(groups[0].flagged).toEqual(['p1', 'p3']);
  });

  test('a read-only site keeps its first entry and flags nothing', () => {
    const ctx = collected({
      modes: new Map([['site-1', 'read-only']]),
      entries: [
        entry({ siteId: 'site-1', field: 'heading', page: 'p1', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
        entry({ siteId: 'site-1', field: 'heading', page: 'p2', text: 'Same Notes', norm: 'same notes', role: 'heading' }),
      ],
    });
    const groups = withinSiteHeadingRepeats(ctx);
    expect(groups.length).toBe(1);
    expect(groups[0].keeper).toBe('p1');
    expect(groups[0].flagged).toEqual([]);
  });
});

describe('repeatGroups', () => {
  test('writer entries on writable sites carrying a shared norm become carriers', () => {
    const ctx = collected({
      modes: new Map([['site-1', 'writable'], ['site-2', 'writable']]),
      entries: [
        entry({ siteId: 'site-1', norm: 'shared words', text: 'Shared words.' }),
        entry({ siteId: 'site-2', norm: 'shared words', text: 'Shared words.' }),
      ],
    });
    const { groups } = repeatGroups(ctx);
    expect(groups.length).toBe(1);
    expect(groups[0].carriers.length).toBe(2);
  });

  test('exempt and under-floor entries never join a group', () => {
    const ctx = collected({
      modes: new Map([['site-1', 'writable'], ['site-2', 'writable']]),
      entries: [
        entry({ siteId: 'site-1', norm: 'x', exempt: true }),
        entry({ siteId: 'site-2', norm: 'x' }),
      ],
    });
    expect(repeatGroups(ctx).groups).toEqual([]);
  });

  test('plan-owned colliding entries group but never carry', () => {
    const ctx = collected({
      modes: new Map([['site-1', 'writable'], ['site-2', 'writable']]),
      entries: [
        entry({ siteId: 'site-1', norm: 'same', owner: 'writer' }),
        entry({ siteId: 'site-2', norm: 'same', owner: 'plan' }),
        entry({ siteId: 'site-2', norm: 'same', field: 'f2', owner: 'plan' }),
      ],
    });
    const { groups } = repeatGroups(ctx);
    expect(groups.length).toBe(1);
    expect(groups[0].carriers.map((e) => e.siteId)).toEqual(['site-1']);
  });
});

const writeSite = (root: string, siteId: string, body: string): void => {
  const dir = path.join(root, siteId, '04-content');
  fs.mkdirSync(path.join(dir, 'pages'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'pages', 'home.md'),
    '---\nslug: home\nkind: about\ntitle: Home\nmeta_description: Short meta.\n---\n\n' + body);
  fs.writeFileSync(path.join(dir, 'weave-manifest.json'),
    JSON.stringify({ _schema_version: '1.0.0', site_id: siteId, placed_dilutor_urls: [], pages: [{ slug: 'home', kind: 'about' }] }));
};

describe('collectNetworkText', () => {

  test('compares body text across sites; missing manifest names site and file', () => {
    const root = tmp();
    writeSite(root, 'site-1', 'Words that only site one carries.\n');
    writeSite(root, 'site-2', 'Words that only site one carries.\n');
    fs.mkdirSync(path.join(root, 'peer-9'), { recursive: true });
    const result = collectNetworkText({
      artifactRoot: root,
      ledger: ledgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-2', state: 'built' }, { id: 'peer-9', state: 'built' }]),
      config: configOf(['site-1', 'site-2']),
      dossier: DOSSIER,
    });
    const { groups } = repeatGroups(result);
    expect(groups.length).toBe(1);
    expect(result.failures.length).toBe(1);
    expect(result.failures[0].siteId).toBe('peer-9');
    expect(result.failures[0].file).toContain('weave-manifest.json');
  });

  test('package fields are collected once with distinct locators and profile-label ownership', () => {
    const root: string = tmp();
    for (const siteId of ['site-1', 'site-2']) {
      writeSite(root, siteId, siteId + ' has its own body.');
      const dir: string = path.join(root, siteId, '05-design-system', 'site-design');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({
        manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0, theme_mode: 'light',
        direction: 'ltr', palette: {}, fonts: [], acceptance: {}, templates: { about: 'about.html' },
        chrome: 'chrome.html', stylesheet: 'site.css', logo: 'logo.svg', mark: 'mark.svg'
      }));
      fs.writeFileSync(path.join(dir, 'chrome.html'), '<header><label for="full-name">Name</label><input id="full-name" name="name"></header>');
      fs.writeFileSync(path.join(dir, 'about.html'), siteId === 'site-1'
        ? '<main><h2>Please send a message</h2><h2>Please send a message</h2><p>Keep <em>all</em> local records together.</p></main>'
        : '<main>{{{body}}}</main>');
      fs.writeFileSync(path.join(dir, 'logo.svg'), '<svg></svg>');
      fs.writeFileSync(path.join(dir, 'mark.svg'), '<svg></svg>');
    }
    const result: CollectedNetworkText = collectNetworkText({
      artifactRoot: root, ledger: ledgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-2', state: 'built' }]),
      config: configOf(['site-1', 'site-2']), dossier: DOSSIER
    });
    const headings: TextEntry[] = result.entries.filter((entry) => entry.text === 'Please send a message');
    expect(headings).toHaveLength(2);
    expect(headings.every((entry) => entry.role === 'heading')).toBe(true);
    expect(new Set(headings.map((entry) => entry.field)).size).toBe(2);
    const labels: TextEntry[] = result.entries.filter((entry) => entry.text === 'Name');
    expect(labels).toHaveLength(2);
    expect(labels.every((entry) => entry.owner === 'plan' && entry.lane === null)).toBe(true);
    expect(result.entries.filter((entry) => entry.text === 'Keep all local records together.')).toHaveLength(1);
    expect(repeatGroups(result).groups).toEqual([]);
  });

  test('accepted package prose stays contiguous across inline wrappers in every block', () => {
    const root: string = tmp();
    const sentence: string = 'We read every local record before recommending anyone.';
    writeSite(root, 'site-1', sentence + '\n\n## read notes contact us\n');
    writeSite(root, 'site-2', 'The second site has its own body.');
    const dir: string = path.join(root, 'site-2', '05-design-system', 'site-design');
    fs.cpSync(path.resolve(import.meta.dir, '../../../../workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2'), dir, { recursive: true });
    const file: string = path.join(dir, 'templates', 'about.html');
    const template: string = fs.readFileSync(file, 'utf8');
    const profile: typeof CONTACT_FIELD_PROFILES[number] = CONTACT_FIELD_PROFILES.find((entry) => entry.id === 'detailed')!;
    const variants: { tag: string; inline: string }[] = [
      { tag: 'div', inline: 'We read <strong>every local</strong> record <a href="/contact">before recommending</a> anyone.' },
      { tag: 'section', inline: '<span>We read every local record </span><a href="/contact">before recommending</a><span> anyone.</span>' },
      { tag: 'article', inline: 'We read <code>every local</code> record <a href="/contact">before recommending</a> anyone.' }
    ];
    for (const variant of variants) {
      const literal: string = '<' + variant.tag + ' class="bg-surface-base text-role-body">' + variant.inline + '</' + variant.tag + '>';
      const controls: string = '<nav><a href="/about">read notes</a> <a href="/contact">contact us</a></nav>';
      fs.writeFileSync(file, template.replace('</main>', literal + controls + '</main>'));
      expect(validateSitePackage(dir, ['about'], profile), variant.tag).toEqual([]);
      const result: CollectedNetworkText = collectNetworkText({
        artifactRoot: root, ledger: ledgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-2', state: 'built' }]),
        config: configOf(['site-1', 'site-2']), dossier: DOSSIER
      });
      const group = repeatGroups(result).groups.find((entry) => entry.norm === 'we read every local record before recommending anyone');
      expect(group, variant.tag).toBeDefined();
      expect(group!.carriers.some((entry) => entry.siteId === 'site-1' && entry.lane === 'content')).toBe(true);
      expect(result.entries.filter((entry) => entry.siteId === 'site-2' && entry.text === sentence)).toHaveLength(1);
      expect(repeatGroups(result).groups.some((entry) => entry.norm === 'read notes contact us')).toBe(false);
    }
  });

  test('plan client anchors retain the source page slug instead of an array index', () => {
    const root: string = tmp();
    writeSite(root, 'site-1', 'This site has its own body.');
    fs.writeFileSync(path.join(root, 'site-1', '04-content', 'link-plan.json'), JSON.stringify({
      site_placement: 'footer', client_url: 'https://client.example/',
      pages: [{ slug: 'home', page_kind: 'about', client_link: {
        url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Home', position: 'footer'
      } }]
    }));
    const result: CollectedNetworkText = collectNetworkText({
      artifactRoot: root, ledger: ledgerOf([{ id: 'site-1', state: 'built' }]),
      config: configOf(['site-1']), dossier: DOSSIER
    });
    const anchor: TextEntry = result.entries.find((entry) => entry.file === '04-content/link-plan.json')!;
    expect(anchor.page).toBe('home');
    expect(anchor.text).toBe('Client Home');
    expect(anchor.owner).toBe('plan');
  });

  test('a live site missing schema.json names that file; archived sites are skipped', () => {
    const root = tmp();
    writeSite(root, 'site-1', 'site one words stand alone.\n');
    writeSite(root, 'site-4', 'site four words stand alone.\n');
    fs.mkdirSync(path.join(root, 'site-4', '01-persona'), { recursive: true });
    const result = collectNetworkText({
      artifactRoot: root,
      ledger: ledgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-4', state: 'live' }, { id: 'site-5', state: 'archived' }]),
      config: configOf(['site-1']),
      dossier: DOSSIER,
    });
    const files = result.failures.map((f) => f.file);
    expect(files.some((f) => f.includes('site-4') && f.includes('schema.json'))).toBe(true);
    expect(result.entries.every((e) => e.siteId !== 'site-5')).toBe(true);
  });
});

// network-text-gates: the gate's required set is a caller argument. A
// required site emits its input failures through the live-surface rules; a
// non-required site still collects what exists and stays silent, and the
// photo alt locator carries the placement a corrected reply needs.
describe('required sites', () => {
  test('a required affected site emits failures; a non-required affected one stays silent', () => {
    const root = tmp();
    writeSite(root, 'site-1', 'site one words stand alone.\n');
    writeSite(root, 'site-2', 'site two words stand alone.\n');
    fs.mkdirSync(path.join(root, 'site-3'), { recursive: true });
    fs.mkdirSync(path.join(root, 'site-4'), { recursive: true });
    const result = collectNetworkText({
      artifactRoot: root,
      // site-3 and site-4 carry the open cycle: both are affected, so the
      // collector's default suppresses their failures; only the explicit
      // required set surfaces site-3's missing manifest.
      ledger: ledgerOf(
        [
          { id: 'site-1', state: 'built' },
          { id: 'site-2', state: 'built' },
          { id: 'site-3', state: 'audited' },
          { id: 'site-4', state: 'audited' }
        ],
        [{
          cycle_id: 'cycle-1',
          opened_at: '2026-09-02T00:00:00Z',
          gate_intent: null,
          sites: ['site-3', 'site-4'].map((site_id) => ({
            site_id,
            state: 'open',
            suggestions_sha256: 'x',
            baseline: 'none',
            ideas: []
          }))
        }],
      ),
      config: configOf(['site-1', 'site-2', 'site-3', 'site-4']),
      dossier: DOSSIER,
      requiredSiteIds: new Set(['site-3'])
    });
    expect(result.failures.some((failure) => failure.siteId === 'site-3' && failure.file.includes('weave-manifest.json'))).toBe(true);
    expect(result.failures.every((failure) => failure.siteId !== 'site-4')).toBe(true);
  });

  test('a photo alt entry carries the file, page, placement and target locator', () => {
    const root = tmp();
    writeSite(root, 'site-1', 'site one words stand alone.\n');
    writeSite(root, 'site-2', 'site two words stand alone.\n');
    for (const siteId of ['site-1', 'site-2']) {
      fs.mkdirSync(path.join(root, siteId, '06-images'), { recursive: true });
      fs.writeFileSync(path.join(root, siteId, '06-images', 'photos.json'), JSON.stringify({
        _schema_version: '1.0.0',
        entries: [{ file: 'hero.webp', page: 'home', placement: 'inline', target: '0:after', decorative: false, alt: 'Shared alt text repeated across sites' }],
        _content_hashes: {}
      }));
    }
    const result = collectNetworkText({
      artifactRoot: root,
      ledger: ledgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-2', state: 'built' }]),
      config: configOf(['site-1', 'site-2']),
      dossier: DOSSIER
    });
    const alt = result.entries.find((e) => e.file === '06-images/photos.json');
    expect(alt).toBeDefined();
    expect(alt?.field).toBe('alt:hero.webp p=home placement=inline target=0:after');
  });
});

// cut-heavy-satellite replacements for the deleted text-gate build-suite
// (network-text-gates criteria 1-5 proven end to end there): the gate's
// refusal outputs are judged here on tiny hand-built trees — one sentence,
// two sites — instead of a full build run.
describe('gateNetworkText routing', () => {
  test('repeated writer body text across two sites surfaces in the gate result naming the writable carrier', async () => {
    const root = tmp();
    writeSite(root, 'site-1', 'A leak of the same literal sentence.\n');
    writeSite(root, 'site-2', 'A leak of the same literal sentence.\n');
    const { gateNetworkText } = await import('./gate');
    const result = await gateNetworkText({
      artifactRoot: root,
      ledger: ledgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-2', state: 'built' }]),
      config: configOf(['site-1', 'site-2']),
      workedSiteIds: ['site-1'],
    });
    const group = result.repeatGroups.find((candidate) => candidate.entries[0].text.includes('same literal sentence'));
    expect(group, 'a cross-site repeat group exists').toBeTruthy();
    expect(group!.carriers.map((carrier) => carrier.siteId)).toContain('site-1');
    // the report the build halts on names both sites, the text and the route
    const { gateReport } = await import('./gate');
    const report = gateReport(result);
    expect(report).toContain('same literal sentence');
    expect(report).toMatch(/carrier site-1[^\n]*owner=writer[^\n]*network-homepage-design|carrier site-1[^\n]*owner=writer[^\n]*content-review/);
    expect(report).toContain('site-2');
  });

  test('a missing declared package stylesheet is an input failure naming site and file before any write', async () => {
    const root = tmp();
    writeSite(root, 'site-1', 'site one stands alone.\n');
    const dir = path.join(root, 'site-1', '05-design-system', 'site-design');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({
      manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0, theme_mode: 'light',
      direction: 'ltr', palette: {}, fonts: [], acceptance: {}, templates: { about: 'about.html' },
      chrome: 'chrome.html', stylesheet: 'site.css', logo: 'logo.svg', mark: 'mark.svg'
    }));
    // every declared file except site.css
    for (const rel of ['chrome.html', 'about.html', 'logo.svg', 'mark.svg']) {
      fs.writeFileSync(path.join(dir, rel), rel.endsWith('.svg') ? '<svg></svg>' : '<main></main>');
    }
    const { gateNetworkText } = await import('./gate');
    const result = await gateNetworkText({
      artifactRoot: root,
      ledger: ledgerOf([{ id: 'site-1', state: 'built' }]),
      config: configOf(['site-1']),
      workedSiteIds: ['site-1'],
    });
    expect(result.inputFailures.some((failure) =>
      failure.siteId === 'site-1' && failure.file.endsWith(path.join('05-design-system', 'site-design', 'site.css'))
    )).toBe(true);
  });

  test('client dossier identity text repeated verbatim across sites is not exempt from comparison', async () => {
    // P11 reading: private client metadata must never leak verbatim between
    // satellite sites; dossier business names are exempt only as bare labels,
    // so the same sentence embedded in copy still surfaces as a repeat.
    const root = tmp();
    writeSite(root, 'site-1', 'Choose C for every repair, the team said.\n');
    writeSite(root, 'site-2', 'Choose C for every repair, the team said.\n');
    const { gateNetworkText } = await import('./gate');
    const result = await gateNetworkText({
      artifactRoot: root,
      ledger: ledgerOf([{ id: 'site-1', state: 'built' }, { id: 'site-2', state: 'built' }]),
      config: configOf(['site-1', 'site-2']),
      workedSiteIds: ['site-1', 'site-2'],
    });
    const hit = result.repeatGroups.find((group) => group.entries[0].text.includes('Choose C'));
    expect(hit, 'verbatim client-name copy across two sites groups as a repeat').toBeTruthy();
  });
});
