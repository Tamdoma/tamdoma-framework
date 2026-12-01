import { describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mergeVarietyFindings } from '../scripts/verify-rendered-review';
import {
  parseSiteReviewValue,
  parseVarietyFindings,
  reviewFreshness,
  varietyCoverageComplete,
  type VarietyFindings,
  type VarietyPair,
  writeSiteReview,
} from '../../_shared/libraries/satellite-review-records';

// all-kind-design-review: the network look-alike gate judges every shared
// page kind plus the chrome states, routes verdicts to the site-design
// producer's repair lane, and never produces a profile or slot proposal.
// Red at planning: the pair shape, coverage signature, design finding kind,
// package-hash staleness and pooled-site guard do not exist yet.

const H = (ch: string): string => ch.repeat(64);
const REASONS = {
  composition: 'same split hero',
  type: 'same families and roles',
  colour: 'same warm accent system',
  imagery: 'identical spot illustration',
};

const notConverged = (sites: string[]): VarietyFindings['homepage_photos'] => ({
  sites: sites.map((site) => ({ site, photos: [] })),
  call: 'not_converged',
  reason: 'fixture: no two home pages show the same photo subject',
  groups: [],
});

const baseFinding = (pairs: VarietyPair[]): VarietyFindings => ({
  _schema_version: '1.2.0',
  review_session_id: 'rendered-review-r1-b1/network-variety',
  sites: ['site-1', 'site-2'],
  capture_manifest_hashes: { 'site-1': H('a'), 'site-2': H('b') },
  pairs,
  homepage_photos: notConverged(['site-1', 'site-2']),
});

describe('site-review record: P1-only shape', () => {
  const review = {
    _schema_version: '1.0.0',
    site_id: 'site-1',
    build_record_hash: H('1'),
    dist_tree_hash: H('2'),
    capture_manifest_hash: H('3'),
    review_session_id: 'r1',
    p1: [
      { url_path: '/', width: 360, state: 'default', result: 'pass', evidence: [] },
      { url_path: '/', width: 390, state: 'menu-open', result: 'pass', evidence: [{ capture_path: 'home-390-menu-open.png', selector: null, note: 'menu open' }] },
      { url_path: '/', width: 1024, state: 'header', result: 'pass', evidence: [] },
    ],
    result: 'pass',
    findings: [],
  };

  test('a review with no p2 array parses (P2 left site reviews)', () => {
    const parsed = parseSiteReviewValue(review);
    expect(parsed.result).toBe('pass');
    expect(parsed.p1.length).toBe(3);
  });

  test('kind design parses with url_path/failure (package-defect route)', () => {
    const parsed = parseSiteReviewValue({
      ...review,
      result: 'fail',
      findings: [{ kind: 'design', url_path: '/', failure: 'site.css hides the h1 under .nav-menu' }],
    });
    expect(parsed.findings[0]).toEqual({ kind: 'design', url_path: '/', failure: 'site.css hides the h1 under .nav-menu' });
  });

  test('kind design still parses a legacy finding that carries heading', () => {
    const parsed = parseSiteReviewValue({
      ...review,
      result: 'fail',
      findings: [{ kind: 'design', url_path: '/pricing', heading: 'card-grid', failure: 'heading prints the template part name' }],
    });
    expect(parsed.findings[0]).toEqual({ kind: 'design', url_path: '/pricing', failure: 'heading prints the template part name' });
  });

  test('kind design missing failure halts findings[0].failure', () => {
    expect(() => parseSiteReviewValue({
      ...review,
      result: 'fail',
      findings: [{ kind: 'design', url_path: '/' }],
    })).toThrow(/findings\[0\]\.failure/);
  });

  test('kind assignment no longer parses (profile and slot proposals left review)', () => {
    expect(() =>
      parseSiteReviewValue({
        ...review,
        result: 'fail',
        findings: [{ kind: 'assignment', slots: { hero: 'm1' }, failure: 'look-alike' }],
      }),
    ).toThrow(/kind/);
  });
});

describe('variety findings: kind/state pair shape', () => {
  test('a pair carries state and, for state default, page_kind', () => {
    const findings = parseVarietyFindings(baseFinding([
      { sites: ['site-1', 'site-2'], page_kind: 'home', state: 'default', same_design: false, reasons: REASONS },
      { sites: ['site-1', 'site-2'], state: 'desktop-chrome', same_design: false, reasons: REASONS },
      { sites: ['site-1', 'site-2'], state: 'phone-menu-open', same_design: false, reasons: REASONS },
    ]));
    expect(findings.pairs[0]?.state).toBe('default');
    expect(findings.pairs[0]?.page_kind).toBe('home');
    expect(findings.pairs[1]?.state).toBe('desktop-chrome');
  });

  test('coverage requires every shared kind plus both chrome states per pair', () => {
    const kinds = new Map<string, ReadonlySet<string>>([
      ['site-1', new Set(['home', 'about', 'contact', 'thank_you'])],
      ['site-2', new Set(['home', 'about', 'contact', 'thank_you', 'topn_list'])],
    ]);
    const complete = baseFinding([
      ...(['home', 'about', 'contact', 'thank_you'] as const).map((kind) => ({
        sites: ['site-1', 'site-2'] as [string, string], page_kind: kind, state: 'default' as const, same_design: false, reasons: REASONS,
      })),
      { sites: ['site-1', 'site-2'], state: 'desktop-chrome', same_design: false, reasons: REASONS },
      { sites: ['site-1', 'site-2'], state: 'phone-menu-open', same_design: false, reasons: REASONS },
    ]);
    expect(varietyCoverageComplete(parseVarietyFindings(complete), ['site-1', 'site-2'], kinds)).toBe(true);
    // A judged findings file missing one shared kind or one state is
    // incomplete — the network cannot pass on it (criterion 1).
    const missingKind = parseVarietyFindings({ ...complete, pairs: complete.pairs.slice(1) });
    expect(varietyCoverageComplete(missingKind, ['site-1', 'site-2'], kinds)).toBe(false);
    const missingState = parseVarietyFindings({ ...complete, pairs: complete.pairs.filter((p) => p.state !== 'phone-menu-open') });
    expect(varietyCoverageComplete(missingState, ['site-1', 'site-2'], kinds)).toBe(false);
    // not_found is renderer-owned, never a judged kind.
    const with404 = new Map(kinds);
    with404.set('site-1', new Set([...(kinds.get('site-1') ?? []), 'not_found']));
    expect(varietyCoverageComplete(parseVarietyFindings(complete), ['site-1', 'site-2'], with404)).toBe(true);
  });
});

describe('design repair routing', () => {
  const designed = new Map([
    ['site-1', { repairs_used: 0, revision: 1 }],
    ['site-2', { repairs_used: 0, revision: 1 }],
  ]);

  test('a same-design pair routes to a design request naming the pair', () => {
    const out = mergeVarietyFindings(
      parseVarietyFindings(baseFinding([
        { sites: ['site-2', 'site-1'], page_kind: 'home', state: 'default', same_design: true, reasons: REASONS },
      ])),
      designed,
      new Map(),
    );
    const request = out.requests.get('site-2');
    expect(request?.pairs).toContainEqual(['site-2', 'site-1']);
    expect(request?.reasons.some((r) => r.includes('split hero'))).toBe(true);
    expect(out.blocked).toEqual([]);
  });

  // halt-record criterion 4: a same_design pair whose sites touch a
  // convergence group halting this round writes no request and no row — the
  // judgment deferred past the halt must not file ahead of it.
  test('a same-design pair touching a halting site writes no request and no row', () => {
    const out = mergeVarietyFindings(
      parseVarietyFindings(baseFinding([
        { sites: ['site-2', 'site-1'], page_kind: 'home', state: 'default', same_design: true, reasons: REASONS },
      ])),
      designed,
      new Map(),
      new Set(['site-1']),
    );
    expect(out.requests.size).toBe(0);
    expect(out.blocked).toEqual([]);
  });

  test('a pooled site can never hold the allowance: same-look pairs block rows, never requests', () => {
    // site-pooled is absent from the designed-site map (no package).
    const pooled = parseVarietyFindings({
      ...baseFinding([
        { sites: ['site-pooled', 'site-2'], page_kind: 'home', state: 'default', same_design: true, reasons: REASONS },
      ]),
      sites: ['site-pooled', 'site-2'],
      capture_manifest_hashes: { 'site-pooled': H('a'), 'site-2': H('b') },
      homepage_photos: notConverged(['site-pooled', 'site-2']),
    });
    const out = mergeVarietyFindings(
      pooled,
      new Map([['site-2', { repairs_used: 0, revision: 1 }]]),
      new Map(),
    );
    expect(out.requests.has('site-pooled')).toBe(false);
    expect(out.requests.size).toBe(1); // the designed member still routes
    expect(out.blocked.some((r) => r.site === 'site-pooled')).toBe(false); // one designed member picked the request
    const allBlocked = mergeVarietyFindings(
      parseVarietyFindings({
        ...baseFinding([{ sites: ['site-pooled', 'site-pooled-b'], page_kind: 'home', state: 'default', same_design: true, reasons: REASONS }]),
        sites: ['site-pooled', 'site-pooled-b'],
        capture_manifest_hashes: { 'site-pooled': H('a'), 'site-pooled-b': H('b') },
        homepage_photos: notConverged(['site-pooled', 'site-pooled-b']),
      }),
      new Map(),
      new Map(),
    );
    expect(allBlocked.requests.size).toBe(0);
    expect(allBlocked.blocked.map((r) => r.site).sort()).toEqual(['site-pooled', 'site-pooled-b']);
  });

  test('a spent allowance blocks the second look-alike verdict in the design cycle', () => {
    const out = mergeVarietyFindings(
      parseVarietyFindings(baseFinding([
        { sites: ['site-1', 'site-2'], page_kind: 'home', state: 'default', same_design: true, reasons: REASONS },
      ])),
      new Map([
        ['site-1', { repairs_used: 1, revision: 2 }],
        ['site-2', { repairs_used: 1, revision: 2 }],
      ]),
      new Map(),
    );
    expect(out.requests.size).toBe(0);
    expect(out.blocked.length).toBe(2);
  });

  test('a kind:design finding routes into the design request instead of a content halt', () => {
    const out = mergeVarietyFindings(
      parseVarietyFindings(baseFinding([])),
      designed,
      new Map([['site-1', ['template part "card-grid" printed as a heading on /pricing']]]),
    );
    const request = out.requests.get('site-1');
    expect(request?.reasons).toEqual(['template part "card-grid" printed as a heading on /pricing']);
    expect(out.blocked).toEqual([]);
  });
});

// repair-allowance-per-walk criterion 4: mergeVarietyFindings answers through
// the same shared rule design-prep uses — a member whose stamp names an
// earlier cycle holds again inside its open cycle; a member with no open
// cycle only ever holds below the count.
describe('design repair routing across walks', () => {
  const pair = (a: string, b: string) => parseVarietyFindings(baseFinding([
    { sites: [a, b] as [string, string], page_kind: 'home', state: 'default', same_design: true, reasons: REASONS },
  ]));

  test('criterion 4: a member with an open cycle and an earlier-cycle stamp takes the request despite repairs_used 1', () => {
    const out = mergeVarietyFindings(
      pair('site-1', 'site-2'),
      new Map([
        ['site-1', { repairs_used: 1, revision: 2, repair_cycle_id: 'c1', open_cycle_id: 'c2' }],
        ['site-2', { repairs_used: 1, revision: 2, repair_cycle_id: 'c2', open_cycle_id: 'c2' }],
      ]),
      new Map(),
    );
    const request = out.requests.get('site-1');
    expect(request?.pairs).toEqual([['site-1', 'site-2']]);
    expect(request?.spec_path).toBe('08-review/variety-findings.json');
    expect(out.blocked).toEqual([]);
  });

  test('criterion 4: an absent stamp with an open cycle holds the same way', () => {
    const out = mergeVarietyFindings(
      pair('site-1', 'site-2'),
      new Map([
        ['site-1', { repairs_used: 1, revision: 2, open_cycle_id: 'c2' }],
        ['site-2', { repairs_used: 1, revision: 2, repair_cycle_id: 'c2', open_cycle_id: 'c2' }],
      ]),
      new Map(),
    );
    expect(out.requests.has('site-1')).toBe(true);
    expect(out.blocked).toEqual([]);
  });

  test('criterion 4: a peer with no open cycle never takes the request whatever its stamp', () => {
    for (const repair_cycle_id of ['c1', 'c9'] as const) {
      const out = mergeVarietyFindings(
        pair('site-1', 'site-2'),
        new Map([
          ['site-1', { repairs_used: 1, revision: 2, repair_cycle_id: 'c1', open_cycle_id: 'c2' }],
          ['site-2', { repairs_used: 1, revision: 2, repair_cycle_id }],
        ]),
        new Map(),
      );
      expect(out.requests.has('site-2')).toBe(false);
      expect(out.requests.has('site-1')).toBe(true);
    }
  });

  test('criterion 4: when no member holds, the no-open-cycle peer gets a blocked row', () => {
    const out = mergeVarietyFindings(
      pair('site-1', 'site-2'),
      new Map([
        ['site-1', { repairs_used: 1, revision: 2, repair_cycle_id: 'c2', open_cycle_id: 'c2' }],
        ['site-2', { repairs_used: 1, revision: 2, repair_cycle_id: 'c9' }],
      ]),
      new Map(),
    );
    expect(out.requests.size).toBe(0);
    expect(out.blocked.map((row) => row.site).sort()).toEqual(['site-1', 'site-2']);
  });

  test('check.fix F1: an open walk-holder takes the request even when an unused closed peer is listed first', () => {
    // review-B check.review F1: a single-site walk opens for one member
    // only; an outside peer holding by count is never served by design-prep,
    // so it must not take the pair's request ahead of the open member.
    const out = mergeVarietyFindings(
      pair('site-2', 'site-1'),
      new Map([
        ['site-1', { repairs_used: 1, revision: 2, repair_cycle_id: 'c1', open_cycle_id: 'c2' }],
        ['site-2', { repairs_used: 0, revision: 2 }],
      ]),
      new Map(),
    );
    expect(out.requests.has('site-1')).toBe(true);
    expect(out.requests.has('site-2')).toBe(false);
    expect(out.blocked).toEqual([]);
  });

  test("check.fix round-2: an outside-only pair is recorded without a request while the open walk-holder takes the mixed pair", () => {
    // review-B re-check F1 round 3: a single-site walk opens for site-3 only.
    // design-prep serves only the walk's affected sites, so a request on
    // site-1 or site-2 could never be converted this walk and the gate would
    // hold forever. The outside-only pair is recorded as blocked rows for
    // operator disposition; the mixed pair routes to the open holder.
    const pairs = [
      { sites: ['site-1', 'site-2'] as [string, string], page_kind: 'home', state: 'default', same_design: true, reasons: REASONS },
      { sites: ['site-1', 'site-3'] as [string, string], page_kind: 'home', state: 'default', same_design: true, reasons: REASONS },
    ];
    const findings = parseVarietyFindings({
      ...baseFinding(pairs),
      sites: ['site-1', 'site-2', 'site-3'],
      capture_manifest_hashes: { 'site-1': H('a'), 'site-2': H('b'), 'site-3': H('c') },
      homepage_photos: notConverged(['site-1', 'site-2', 'site-3']),
    });
    const out = mergeVarietyFindings(
      findings,
      new Map([
        ['site-1', { repairs_used: 0, revision: 2 }],
        ['site-2', { repairs_used: 0, revision: 2 }],
        ['site-3', { repairs_used: 1, revision: 2, repair_cycle_id: 'c1', open_cycle_id: 'c2' }],
      ]),
      new Map(),
      new Set(),
      new Set(['site-3']),
    );
    expect(out.requests.has('site-3')).toBe(true);
    expect(out.requests.get('site-3')?.pairs).toEqual([['site-1', 'site-3']]);
    expect(out.requests.has('site-1')).toBe(false);
    expect(out.requests.has('site-2')).toBe(false);
    expect(out.blocked.map((row) => row.site).sort()).toEqual(['site-1', 'site-2']);
  });

  test('check.fix F3: a pooled peer beside a count-spent packaged member writes no row for the pooled member', () => {
    // review-B check.review F3: the cycle-free routing contract — a member
    // absent from the map (no package) never gains a row beside the spent
    // packaged member it cannot rescue.
    const out = mergeVarietyFindings(
      pair('site-1', 'site-2'),
      new Map([['site-2', { repairs_used: 1, revision: 2 }]]),
      new Map(),
    );
    expect(out.blocked.map((row) => row.site)).toEqual(['site-2']);
    expect(out.requests.size).toBe(0);
  });

  test('criterion 4: a fresh member of the walk holds below the count and the spent same-cycle member blocks', () => {
    const out = mergeVarietyFindings(
      pair('site-1', 'site-2'),
      new Map([
        ['site-1', { repairs_used: 1, revision: 2, repair_cycle_id: 'c2', open_cycle_id: 'c2' }],
        ['site-2', { repairs_used: 0, revision: 1, repair_cycle_id: null, open_cycle_id: 'c2' }],
      ]),
      new Map(),
    );
    expect(out.blocked.some((row) => row.site === 'site-1')).toBe(true);
    expect(out.requests.size).toBe(0);
    expect(out.blocked.some((row) => row.site === 'site-2')).toBe(false);
  });
});

describe('package drift staleness', () => {
  test('a capture manifest whose site_package_hash differs from the live package reads stale', async () => {
    const root = mkdtempSync(join(tmpdir(), 'package-drift-'));
    try {
      const siteRoot = join(root, 'site-1');
      const pkg = join(siteRoot, '05-design-system', 'site-design');
      mkdirSync(pkg, { recursive: true });
      writeFileSync(join(pkg, 'manifest.json'), JSON.stringify({ manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0, palette: {}, templates: {}, fonts: [], acceptance: null }));
      mkdirSync(join(siteRoot, '07-build', 'dist'), { recursive: true });
      writeFileSync(join(siteRoot, '07-build', 'build-record.json'), '{}');
      const captureDir = join(siteRoot, '08-review', 'capture');
      mkdirSync(captureDir, { recursive: true });
      writeFileSync(join(captureDir, 'manifest.json'), JSON.stringify({
        _schema_version: '1.0.0', site_id: 'site-1',
        build_record_hash: H('0'), dist_tree_hash: H('0'),
        site_package_hash: H('f'), // drifted: not the live package hash
        pages: [{ url_path: '/', page_kind: 'home', captures: [] }],
      }));
      writeFileSync(join(siteRoot, '08-review', 'site-review.json'), JSON.stringify({
        _schema_version: '1.0.0', site_id: 'site-1',
        build_record_hash: H('0'), dist_tree_hash: H('0'), capture_manifest_hash: H('0'),
        review_session_id: 'r1', p1: [], result: 'pass', findings: [],
      }));
      const { hashFileBytes, treeHashOrEmpty } = await import('../../_shared/libraries/satellite-review-records');
      const { sitePackageHash } = await import('../../_shared/libraries/site-design');
      const review = {
        site_id: 'site-1', result: 'pass' as const, evidence_path: 'x',
        build_record_hash: await hashFileBytes(join(siteRoot, '07-build', 'build-record.json')),
        dist_tree_hash: '', capture_manifest_hash: '',
      };
      review.dist_tree_hash = await treeHashOrEmpty(join(siteRoot, '07-build', 'dist'));
      // Drifted package hash: the review's capture can never be trusted.
      review.capture_manifest_hash = await hashFileBytes(join(captureDir, 'manifest.json'));
      expect(await reviewFreshness(siteRoot, review)).toBe('stale');
      // A manifest bound to the live package hash stays fresh: criterion 4's
      // drift rule is the package hash, not the manifest bytes alone.
      const live = JSON.parse(readFileSync(join(captureDir, 'manifest.json'), 'utf8')) as { site_package_hash?: string };
      live.site_package_hash = await sitePackageHash(siteRoot);
      writeFileSync(join(captureDir, 'manifest.json'), JSON.stringify(live));
      review.capture_manifest_hash = await hashFileBytes(join(captureDir, 'manifest.json'));
      expect(await reviewFreshness(siteRoot, review)).toBe('fresh');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('review surface guards (criterion 5)', () => {
  const sources = [
    '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts',
    '.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts',
  ];
  const repo = join(import.meta.dir, '..', '..', '..', '..');

  test('prepare and verify never read pooled renderer tables', () => {
    for (const rel of sources) {
      const text = readFileSync(join(repo, rel), 'utf8');
      for (const needle of ['scripts/profiles', 'variant-assignment', 'header-measurements', 'modules.json', 'pinned_modules']) {
        expect(text.includes(needle), `${rel} must not reference ${needle}`).toBe(false);
      }
    }
  });

  test('deleted halt names and profile machinery are gone from verify', () => {
    const text = readFileSync(join(repo, sources[1]), 'utf8');
    for (const gone of ['REVIEW_PROFILE_BOUND', 'RENDERED_PROFILE_DEFECT', 'ASSIGNMENT_CONFLICT', 'REVIEW_MODULE_NOT_PINNED', 'RENDERED_MODULE_DEFECT', 'judged-repairs', 'measuredProfileFailures', 'profileFinding']) {
      expect(text.includes(gone), `${gone} must leave verify`).toBe(false);
    }
    expect(text.includes('network-variety'), 'design request source is network-variety').toBe(true);
  });

  test('build-record stops hashing pooled assignment files for package sites', () => {
    const text = readFileSync(join(repo, '.claude/skills/_shared/libraries/build-record.ts'), 'utf8');
    // variant_assignment/chrome_plan are pooled-era inputs: on a package
    // site their hash slots must be EMPTY_SHA256, gated on hasSitePackage —
    // not whatever bytes happen to be on disk. chrome is hashed from
    // chrome.json for every site (package renderers read it).
    for (const key of ['variant_assignment', 'chrome_plan']) {
      const gated = new RegExp(`${key}:\\s*[^\n]*hasSitePackage`);
      expect(gated.test(text), `${key} hash must be gated on hasSitePackage`).toBe(true);
    }
  });
});

// photo-relevance-review (brief criterion 4): the site review record grows an
// optional photos verdict array the writer validates and the parser reads
// back; records written before the field existed still parse, and a verdict
// missing a field, carrying an unknown result or a bad href is refused.
// Red at planning: the photos field does not exist on the record contract.

describe('site-review photo verdicts (photo-relevance-review criterion 4)', () => {
  const verdict = {
    entry_index: 0,
    url_path: '/laser',
    asset_href: '/assets/laser.a1b2c3d4e5f60718.webp',
    rule_version: '1.0.0',
    result: 'pass',
    shows: 'a CO2 laser device',
  };
  const baseReview = {
    _schema_version: '1.0.0',
    site_id: 'site-1',
    build_record_hash: H('1'),
    dist_tree_hash: H('2'),
    capture_manifest_hash: H('3'),
    review_session_id: 'r1',
    p1: [],
    result: 'pass',
    findings: [],
  };

  test('a review carrying valid verdicts parses and round-trips through writeSiteReview', async () => {
    const siteRoot = mkdtempSync(join(tmpdir(), 'photo-verdict-record-'));
    try {
      const value = { ...baseReview, photos: [verdict, { ...verdict, entry_index: 1, result: 'fail' }] };
      const parsed = parseSiteReviewValue(JSON.parse(JSON.stringify(value)));
      expect(parsed.photos).toEqual(value.photos);
      mkdirSync(join(siteRoot, '08-review'), { recursive: true });
      await writeSiteReview(siteRoot, parsed);
      const written = JSON.parse(readFileSync(join(siteRoot, '08-review', 'site-review.json'), 'utf8'));
      expect(written.photos).toEqual(value.photos);
    } finally {
      rmSync(siteRoot, { recursive: true, force: true });
    }
  });

  test('a peer review written before this change still parses', () => {
    const parsed = parseSiteReviewValue(JSON.parse(JSON.stringify(baseReview)));
    expect(parsed.photos).toBeUndefined();
  });

  test('the checked-in peer fixture review still parses', () => {
    const fixture = JSON.parse(readFileSync(join(
      import.meta.dir,
      '../../../workspaces/seo/satellite-network/test/fixture-network/homepage-chain/review/accept/site-1/site-review.json',
    ), 'utf8'));
    const parsed = parseSiteReviewValue(fixture);
    expect(parsed.site_id).toBe('site-1');
  });

  test.each([
    ['a missing field', { entry_index: 0, asset_href: '/assets/a.b.webp', rule_version: '1.0.0', result: 'pass', shows: 'x' }, 'url_path'],
    ['an unknown result', { ...verdict, result: 'skip' }, 'result'],
    ['a bad href', { ...verdict, asset_href: 'not-an-asset' }, 'asset_href'],
    ['a negative entry index', { ...verdict, entry_index: -1 }, 'entry_index'],
    ['an empty shows', { ...verdict, shows: '' }, 'shows'],
  ])('writeSiteReview refuses a malformed verdict: %s', (_label, broken, field) => {
    expect(() => parseSiteReviewValue(JSON.parse(JSON.stringify({ ...baseReview, photos: [broken] }))))
      .toThrow(field);
  });

  // check.review F1: the writer validates against site-review.schema.json
  // independently of the parser — the criterion's malformed set must die on
  // the write path itself.
  test.each([
    ['a missing field', { entry_index: 0, asset_href: '/assets/a.b.webp', rule_version: '1.0.0', result: 'pass', shows: 'x' }, 'url_path'],
    ['an unknown result', { ...verdict, result: 'skip' }, 'result'],
    ['a bad href', { ...verdict, asset_href: 'not-an-asset' }, 'asset_href'],
  ])('writeSiteReview refuses a malformed verdict at schema: %s', async (_label, broken, field) => {
    const siteRoot = mkdtempSync(join(tmpdir(), 'photo-verdict-write-'));
    try {
      mkdirSync(join(siteRoot, '08-review'), { recursive: true });
      await expect(
        writeSiteReview(siteRoot, JSON.parse(JSON.stringify({ ...baseReview, photos: [broken] }))),
      ).rejects.toThrow(field);
    } finally {
      rmSync(siteRoot, { recursive: true, force: true });
    }
  });
});
