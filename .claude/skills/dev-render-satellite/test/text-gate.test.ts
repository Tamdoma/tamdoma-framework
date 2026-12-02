// text-gate.test.ts: network-text-gates criteria 1-5 and 8 against the real
// build CLI and design-prep over a cheap 10-site network (text-gate-fixture).
// Every run is a spawned child process under an isolated runRoot so
// CLAUDE_PROJECT_DIR + TAMDOMA_TEST_SPEC_ROOT point at the staged network.

import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGateNetwork, DEFAULT_SITES, REPEAT_HEADER, type GateNetwork, type GateSiteSpec } from './text-gate-fixture';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const RUN_SITES = join(REPO, '.claude', 'skills', 'dev-render-satellite', 'scripts', 'run-sites.ts');
const DESIGN_PREP = join(REPO, '.claude', 'skills', 'design-satellite-homepage', 'scripts', 'design-prep.ts');

let runRoot = '';
let net: GateNetwork;

const specRoot = (): string => join(runRoot, '.spec');

const sha256File = (file: string): string => createHash('sha256').update(readFileSync(file)).digest('hex');

// Recursive file inventory of a directory as rel -> sha256, for the
// zero-write assertion (criterion 1).
const treeSnapshot = (root: string): Map<string, string> => {
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) out.set(relative(root, p), sha256File(p));
    }
  };
  walk(root);
  return out;
};

const diffSnapshots = (before: Map<string, string>, after: Map<string, string>): string[] => {
  const changed: string[] = [];
  for (const [rel, hash] of before) if (!after.has(rel) || after.get(rel) !== hash) changed.push(rel);
  for (const rel of after.keys()) if (!before.has(rel)) changed.push(rel);
  return changed.sort();
};

// Link each committed .claude child into runRoot so asset reads resolve while
// every write lands under runRoot/.spec or runRoot/seo.
const linkClaude = (): void => {
  mkdirSync(runRoot, { recursive: true });
  mkdirSync(join(runRoot, '.claude'), { recursive: true });
  for (const entry of readdirSync(join(REPO, '.claude'), { withFileTypes: true })) {
    symlinkSync(join(REPO, '.claude', entry.name), join(runRoot, '.claude', entry.name), entry.isDirectory() ? 'dir' : 'file');
  }
};

const childEnv = (): NodeJS.ProcessEnv => ({
  ...process.env,
  CLAUDE_PROJECT_DIR: runRoot,
  TAMDOMA_TEST_SPEC_ROOT: specRoot()
});

const runSites = (args: string[] = []): { status: number; stdout: string; stderr: string } => {
  const r = spawnSync('bun', [RUN_SITES, '--network', net.networkId, ...args], {
    cwd: runRoot, env: childEnv(), encoding: 'utf8', timeout: 120000
  });
  return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
};

const runDesignPrep = (): { status: number; stdout: string; stderr: string } => {
  const r = spawnSync('bun', [DESIGN_PREP, net.networkId, '--root', net.networkRoot], {
    cwd: runRoot, env: childEnv(), encoding: 'utf8', timeout: 120000
  });
  return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
};

const reviewRequestPath = (siteId: string): string =>
  join(net.networkRoot, siteId, '05-design-system', 'design-review-request.json');

const readReviewRequest = (siteId: string): { reasons: string[]; repairs_used: number } =>
  JSON.parse(readFileSync(reviewRequestPath(siteId), 'utf8'));

const manifestPath = (siteId: string): string =>
  join(net.networkRoot, siteId, '05-design-system', 'site-design', 'manifest.json');

const bumpRepairsUsed = (siteId: string): void => {
  const manifest = JSON.parse(readFileSync(manifestPath(siteId), 'utf8')) as Record<string, unknown>;
  manifest.repairs_used = 1;
  writeFileSync(manifestPath(siteId), JSON.stringify(manifest, null, 2) + '\n');
};

const handoffDir = (): string => join(net.networkRoot, '00-network', 'homepage-design-handoffs');
const handoffFiles = (): string[] => existsSync(handoffDir()) ? readdirSync(handoffDir()).sort() : [];

const resetNetwork = (mutate?: (sites: GateSiteSpec[]) => GateSiteSpec[]): void => {
  rmSync(join(runRoot, 'seo'), { recursive: true, force: true });
  rmSync(specRoot(), { recursive: true, force: true });
  rmSync(join(runRoot, '.temp'), { recursive: true, force: true });
  const sites = mutate === undefined ? DEFAULT_SITES : mutate(DEFAULT_SITES.map((s) => ({ ...s })));
  net = buildGateNetwork(runRoot, 'fixture-textgate-2026-q2', sites);
  for (const site of sites) {
    const images = join(net.networkRoot, site.siteId, '06-images');
    mkdirSync(images, { recursive: true });
    writeFileSync(join(images, 'photos.json'), JSON.stringify({ _schema_version: '1.0.0', entries: [], _content_hashes: {} }) + '\n');
  }
};

beforeAll(() => {
  runRoot = mkdtempSync(join(tmpdir(), 'text-gate-'));
  linkClaude();
  resetNetwork();
});

afterAll(() => {
  rmSync(runRoot, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// criteria 1-2: refusal before any write, naming both sites, the text, the
// writable carrier, its source file+field, owner kind and entry phase.
// ---------------------------------------------------------------------------
describe('build gate refusal', () => {
  test('a cross-site package-text repeat halts NETWORK_TEXT_REPEAT before any build write', () => {
    resetNetwork();
    const before = treeSnapshot(join(runRoot, 'seo'));
    const beforeSpec = treeSnapshot(specRoot());
    const r = runSites();
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('NETWORK_TEXT_REPEAT');
    // criterion 2: the refusal names both sites, the repeated text, the
    // writable carrier's file+field, owner kind and the entry phase.
    expect(r.stderr).toContain('site-9');
    expect(r.stderr).toContain('site-10');
    expect(r.stderr).toContain(REPEAT_HEADER);
    expect(r.stderr).toMatch(/site-9[^\n]*network-homepage-design/);
    expect(r.stderr).toContain('owner=writer');
    // criterion 4: the request lands on the writable carrier only.
    expect(existsSync(reviewRequestPath('site-9'))).toBe(true);
    const request = readReviewRequest('site-9');
    expect(request.reasons.some((reason) => reason.startsWith('SITE_PACKAGE_TEXT_REPEAT') && reason.includes(REPEAT_HEADER))).toBe(true);
    expect(existsSync(reviewRequestPath('site-10'))).toBe(false);
    // criterion 1: nothing else changed - no ledger row, no 07-build, no
    // 00-network writes, no other request files.
    const changed = diffSnapshots(before, treeSnapshot(join(runRoot, 'seo')));
    expect(changed).toEqual([relative(join(runRoot, 'seo'), reviewRequestPath('site-9'))]);
    expect(diffSnapshots(beforeSpec, treeSnapshot(specRoot()))).toEqual([]);
  });

  test('sites outside --sites are still compared', () => {
    resetNetwork();
    const r = runSites(['--sites', 'site-3,site-4']);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('NETWORK_TEXT_REPEAT');
    expect(r.stderr).toContain('site-9');
    expect(r.stderr).toContain('site-10');
  });

  test('--dev-source carries the same gate', () => {
    resetNetwork();
    const r = runSites(['--dev-source']);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('NETWORK_TEXT_REPEAT');
  });

  test('a missing declared package stylesheet refuses before any write', () => {
    resetNetwork((sites) => sites.map((site) => site.siteId === 'site-3'
      ? { ...site, drop: ['05-design-system/site-design/site.css'] }
      : site));
    const before: Map<string, string> = treeSnapshot(runRoot);
    const result: { status: number; stdout: string; stderr: string } = runSites();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('NETWORK_TEXT_INPUT');
    expect(result.stderr).toContain('site-3/05-design-system/site-design/site.css');
    expect(diffSnapshots(before, treeSnapshot(runRoot))).toEqual([]);
  });

  test('a worked site with a missing late source halts NETWORK_TEXT_INPUT naming site and file', () => {
    resetNetwork((sites) => sites.map((s) => s.siteId === 'site-7' ? { ...s, drop: ['04-content/home-display.json'] } : s));
    const r = runSites();
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('NETWORK_TEXT_INPUT');
    expect(r.stderr).toContain('site-7');
    expect(r.stderr).toContain('home-display.json');
    expect(existsSync(reviewRequestPath('site-7'))).toBe(false);
    expect(existsSync(reviewRequestPath('site-9'))).toBe(false);
  });

  test('an unbuilt non-worked site with a missing late source does not refuse', () => {
    resetNetwork((sites) => sites.map((s) => s.siteId === 'site-8' ? { ...s, drop: ['04-content/home-display.json'] } : s));
    // No repeat planted on site-8's peers: the only finding is the site-9/10
    // pair, which would refuse, so drop it too by giving site-10 a fresh header.
    rmSync(join(net.networkRoot, 'site-10', '05-design-system', 'site-design', 'chrome.html'));
    writeFileSync(join(net.networkRoot, 'site-10', '05-design-system', 'site-design', 'chrome.html'),
      '<html><body><header><h1>Unique header for site-10 now.</h1></header>{{{body}}}</body></html>\n');
    const r = runSites(['--sites', 'site-3,site-4']);
    expect(r.stderr).not.toContain('NETWORK_TEXT_INPUT');
    expect(r.stderr).not.toContain('NETWORK_TEXT_REPEAT');
    // The build proceeded past the gate into the render path and failed on
    // the first post-gate input (the fixture carries no render inputs past
    // the authored text surface).
    expect(r.status).toBe(1);
    expect(r.stderr.trim().length).toBeGreaterThan(0);
  });

  test('a halted subset peer owes late sources only after a build', () => {
    resetNetwork((sites) => sites.map((site) => {
      if (site.siteId === 'site-8') return { ...site, state: 'halted', drop: ['04-content/home-display.json'] };
      if (site.siteId === 'site-10') return { ...site, package: { ...site.package, headerText: 'Unique site-10 header.' } };
      return site;
    }));
    const unbuilt: { status: number; stdout: string; stderr: string } = runSites(['--sites', 'site-3,site-4']);
    expect(unbuilt.stderr).not.toContain('NETWORK_TEXT_INPUT');
    expect(unbuilt.stderr).not.toContain('NETWORK_TEXT_REPEAT');

    const record: { site_id: string } = JSON.parse(readFileSync(join(net.networkRoot, 'site-7', '07-build', 'build-record.json'), 'utf8'));
    mkdirSync(join(net.networkRoot, 'site-8', '07-build'), { recursive: true });
    writeFileSync(join(net.networkRoot, 'site-8', '07-build', 'build-record.json'), JSON.stringify({ ...record, site_id: 'site-8' }));
    const built: { status: number; stdout: string; stderr: string } = runSites(['--sites', 'site-3,site-4']);
    expect(built.stderr).toContain('NETWORK_TEXT_INPUT');
    expect(built.stderr).toContain('site-8/04-content/home-display.json');

    rmSync(join(net.networkRoot, 'site-8', '07-build', 'build-record.json'));
    const ledgerPath: string = join(net.controlRoot, 'ledger.json');
    const ledger: { phase_log: object[] } = JSON.parse(readFileSync(ledgerPath, 'utf8'));
    writeFileSync(ledgerPath, JSON.stringify({ ...ledger, phase_log: [...ledger.phase_log, {
      phase: 'site-render', site_id: 'site-8', status: 'completed',
      started_at: '2026-05-10T00:00:00Z', completed_at: '2026-05-10T00:00:00Z',
      input_hash: 'input', output_hash: 'output', deliverables: [], error: null
    }] }));
    const recorded: { status: number; stdout: string; stderr: string } = runSites(['--sites', 'site-3,site-4']);
    expect(recorded.stderr).toContain('NETWORK_TEXT_INPUT');
    expect(recorded.stderr).toContain('site-8/04-content/home-display.json');
  });

  test('a cross-site body repeat halts before any write on the repeated body or its peers', () => {
    const repeated = 'Shared drain note every site repeats word for word.\n';
    resetNetwork((sites) => sites.map((s) => {
      if (s.siteId === 'site-3' || s.siteId === 'site-4') return { ...s, body: repeated };
      return s;
    }));
    const roots = ['site-3', 'site-4', 'site-5'].map((id) => join(net.networkRoot, id));
    const before = roots.map((root) => treeSnapshot(root));
    const r = runSites(['--sites', 'site-3']);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('NETWORK_TEXT_REPEAT');
    expect(r.stderr).toContain('site-3');
    expect(r.stderr).toContain('site-4');
    roots.forEach((root, index) => {
      expect(diffSnapshots(before[index] as Map<string, string>, treeSnapshot(root))).toEqual([]);
    });
  });

  test('a repaired body repeat builds past the gate', () => {
    const repeated = 'Shared drain note every site repeats word for word.\n';
    resetNetwork((sites) => sites.map((s) => {
      if (s.siteId === 'site-3' || s.siteId === 'site-4') return { ...s, body: repeated };
      return s;
    }));
    expect(runSites(['--sites', 'site-3']).stderr).toContain('NETWORK_TEXT_REPEAT');
    // The repair is a body rewrite: re-stage the same network with site-3's
    // body unique again and the fixture's planted header repeat cleared,
    // and the build proceeds past the gate (the slim fixture then fails on
    // a post-gate input, never on the text gate).
    resetNetwork((sites) => sites.map((s) => {
      if (s.siteId === 'site-4') return { ...s, body: repeated };
      if (s.siteId === 'site-9' || s.siteId === 'site-10') return { ...s, package: { ...s.package, headerText: 'Unique header for ' + s.siteId + '.' } };
      return s;
    }));
    const r = runSites(['--sites', 'site-3']);
    expect(r.status).toBe(1);
    expect(r.stderr).not.toContain('NETWORK_TEXT_REPEAT');
    expect(r.stderr).not.toContain('NETWORK_TEXT_INPUT');
  });

  test('CSS gating follows writable mode independently of build subset and history', () => {
    resetNetwork((sites) => sites.map((site) => {
      if (site.siteId === 'site-8') return { ...site, package: {
        ...site.package, stylesheet: 'a::before { content: "Call now"; }'
      } };
      if (site.siteId === 'site-9' || site.siteId === 'site-10') return { ...site, package: {
        ...site.package, headerText: 'Distinct header for ' + site.siteId + '.'
      } };
      return site;
    }));
    const writable: { status: number; stdout: string; stderr: string } = runSites(['--sites', 'site-3,site-4']);
    expect(writable.stderr).toContain('NETWORK_TEXT_REPEAT');
    expect(writable.stderr).toContain('site-8');
    expect(writable.stderr).toContain('SITE_PACKAGE_CSS_CONTENT');

    writeFileSync(join(net.networkRoot, 'site-8', '05-design-system', 'site-design', 'site.css'), 'a::before { content: "→"; }');
    const peerRoot: string = join(net.networkRoot, 'site-10');
    writeFileSync(join(peerRoot, '05-design-system', 'site-design', 'site.css'), 'a::before { content: "Call now"; }');
    const before: Map<string, string> = treeSnapshot(peerRoot);
    const readOnly: { status: number; stdout: string; stderr: string } = runSites(['--sites', 'site-3,site-4']);
    expect(readOnly.stderr).not.toContain('NETWORK_TEXT_REPEAT');
    expect(readOnly.stderr).not.toContain('NETWORK_TEXT_INPUT');
    expect(diffSnapshots(before, treeSnapshot(peerRoot))).toEqual([]);
  });

  test('a body repeat against package template text refuses, writes the package-side request, and survives body repair through prep and build', () => {
    // Criterion 1 + 5: a body-vs-late-text group pairs a content-lane
    // carrier (site-3's page body) with a design-lane carrier (site-9's
    // saved package template). The refusal writes only the carrier's
    // request; repairing the body side clears the group while the package
    // request stays pending and unconsumed through design-prep and the
    // next build.
    const repeated = 'Shared drain guidance every site keeps verbatim.';
    resetNetwork((sites) => sites.map((s) => {
      if (s.siteId === 'site-3') return { ...s, body: 'Lead-in for site-3 only.\n\n' + repeated + '\n' };
      if (s.siteId === 'site-9' || s.siteId === 'site-10') return { ...s, package: { ...s.package, headerText: 'Unique header for ' + s.siteId + '.' } };
      return s;
    }));
    const templatePath = join(net.networkRoot, 'site-9', '05-design-system', 'site-design', 'templates', 'home.html');
    writeFileSync(templatePath, '<main><p>' + repeated + '</p>{{{body}}}</main>\n');
    const requestFile = join('site-9', '05-design-system', 'design-review-request.json');
    const requestPath = join(net.networkRoot, requestFile);
    const packageDirPath = join(net.networkRoot, 'site-9', '05-design-system', 'site-design');

    const beforeControl = treeSnapshot(net.controlRoot);
    const beforeNetwork = treeSnapshot(net.networkRoot);
    const refused = runSites(['--sites', 'site-3']);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('NETWORK_TEXT_REPEAT');
    expect(refused.stderr).toContain('site-3');
    expect(refused.stderr).toContain('site-9');
    expect(refused.stderr).toContain('carrier site-9');
    expect(refused.stderr).toContain('templates/home.html');
    // The full protected-write barrier: ledger/control and every site
    // byte-identical except the carrier's request file the gate writes.
    expect(diffSnapshots(beforeControl, treeSnapshot(net.controlRoot))).toEqual([]);
    expect(diffSnapshots(beforeNetwork, treeSnapshot(net.networkRoot))).toEqual([requestFile]);
    const request = JSON.parse(readFileSync(requestPath, 'utf8'));
    expect(request.consumed_at).toBeUndefined();
    expect(request.reasons.some((r: string) => r.startsWith('SITE_PACKAGE_TEXT_REPEAT'))).toBe(true);
    const packageSnapshot = treeSnapshot(packageDirPath);

    // Repair only the body side; the package bytes and its request stay.
    const repaired = 'Repaired body for site-3 stands alone now.\n';
    const site3 = join(net.networkRoot, 'site-3', '04-content');
    writeFileSync(join(site3, 'pages', 'home.md'),
      '---\ntitle: site-3 home\nmeta_description: A page about site-3 services.\n---\n\n' + repaired);
    writeFileSync(join(site3, 'bodies', 'home.body.md'), repaired);
    writeFileSync(join(site3, 'evidence', 'home.json'), JSON.stringify({
      generation: { body_sha256: createHash('sha256').update('\n' + repaired).digest('hex') },
      topic_bindings: [], claim_bindings: [], quotations: []
    }, null, 2) + '\n');
    expect(diffSnapshots(packageSnapshot, treeSnapshot(packageDirPath))).toEqual([]);

    // design-prep reads the retained request: its only gate reason is
    // dead, so no repair unit and no consumption.
    mkdirSync(join(net.networkRoot, '00-network'), { recursive: true });
    writeFileSync(join(net.networkRoot, '00-network', 'homepage-directions.json'), JSON.stringify(
      Array.from({ length: 10 }, (_v, i) => ({
        site_id: 'site-' + (i + 1),
        direction: 'direction-' + (i + 1),
        kinds: { home: 'home-idea-' + (i + 1) },
        arrangements: { home: 'one-column' },
        lockup: 'separate', pinning: 'static'
      }))
    ));
    const prep = runDesignPrep();
    expect(prep.status).toBe(0);
    // satellite-spread-copy: concentrated directions no longer refuse, so
    // prep now routes site-7's legitimate home-rebind (its built package's
    // home template lacks {{{display.lines}}}). What the text gate must
    // leave alone is the retained request's carrier — site-9 — not every
    // site file.
    expect(handoffFiles()).not.toContain('site-9.json');
    const afterPrep = JSON.parse(readFileSync(requestPath, 'utf8'));
    expect(afterPrep.consumed_at).toBeUndefined();
    expect(afterPrep.reasons).toEqual(request.reasons);

    // The next build on the same network passes the text gate (the slim
    // fixture then fails on a post-gate input, never on the gate).
    const built = runSites(['--sites', 'site-3']);
    expect(built.status).toBe(1);
    expect(built.stderr).not.toContain('NETWORK_TEXT_REPEAT');
    expect(built.stderr).not.toContain('NETWORK_TEXT_INPUT');
    expect(JSON.parse(readFileSync(requestPath, 'utf8')).consumed_at).toBeUndefined();
  });

  test('a read-only package with pre-rule CSS copy does not block another site build', () => {
    resetNetwork((sites) => sites.map((site) => {
      if (site.siteId === 'site-9') return { ...site, package: { ...site.package, headerText: 'Unique site-9 header.' } };
      if (site.siteId === 'site-10') return { ...site, package: {
        ...site.package, headerText: 'Unique site-10 header.', stylesheet: 'a::before { content: "Call now"; }'
      } };
      return site;
    }));
    const peerRoot: string = join(net.networkRoot, 'site-10');
    const before: Map<string, string> = treeSnapshot(peerRoot);
    const result: { status: number; stdout: string; stderr: string } = runSites(['--sites', 'site-3,site-4']);
    expect(result.stderr).not.toContain('NETWORK_TEXT_REPEAT');
    expect(result.stderr).not.toContain('NETWORK_TEXT_INPUT');
    expect(diffSnapshots(before, treeSnapshot(peerRoot))).toEqual([]);
  });

  test('a package content value that produces words refuses on the worked site and a glyph string passes', () => {
    resetNetwork((sites) => sites.map((s) => {
      // G5: the CSS check binds writable sites — the violating site is
      // worked and writable, independent of build history (F8).
      if (s.siteId === 'site-10') return { ...s, state: 'building', package: { ...s.package, headerText: 'Unique header for site-10.', stylesheet: 'a::before { content: "Read more now"; }\n' } };
      if (s.siteId === 'site-9') return { ...s, package: { ...s.package, headerText: 'Unique header for site-9.', stylesheet: 'a::before { content: "→"; }\n.b::after { content: counter(item); }\n' } };
      return s;
    }));
    const r = runSites();
    expect(r.status).toBe(1);
    expect(r.stderr).toContain('NETWORK_TEXT_REPEAT');
    expect(r.stderr).toContain('site-10');
    expect(r.stderr).toContain('SITE_PACKAGE_CSS_CONTENT');
    expect(r.stderr).not.toMatch(/site-9[^\n]*SITE_PACKAGE_CSS_CONTENT/);
  });
});

// ---------------------------------------------------------------------------
// criteria 4-5: the merged request routes repair to the design step; a spent
// allowance blocks only that site; prep drops a gate reason the collector no
// longer sees, so a cleared repeat emits no repair and the build proceeds.
// ---------------------------------------------------------------------------
describe('design-lane routing', () => {
  test('the gate-written request blocks a spent carrier and a cleared repeat emits no repair then builds past the gate', () => {
    resetNetwork();
    // Seed the refusal once to produce the merged request.
    expect(runSites().stderr).toContain('NETWORK_TEXT_REPEAT');
    expect(existsSync(reviewRequestPath('site-9'))).toBe(true);

    // Spent allowance (manifest): the request survives a rerun of the
    // refusing build (merge, no clobber) and prep blocks only that site.
    bumpRepairsUsed('site-9');
    // design-prep needs a directions row per site before it can repair.
    mkdirSync(join(net.networkRoot, '00-network'), { recursive: true });
    writeFileSync(join(net.networkRoot, '00-network', 'homepage-directions.json'), JSON.stringify(
      DEFAULT_SITES.map((spec, index) => ({
        site_id: spec.siteId,
        direction: 'fixture direction ' + spec.siteId,
        kinds: { home: 'idea-' + index },
        arrangements: { home: ['grid', 'split', 'one-column'][index % 3] },
        lockup: index % 2 === 0 ? 'integrated' : 'separate',
        pinning: index % 2 === 0 ? 'sticky' : 'static'
      }))
    ));
    const rerun = runSites();
    expect(rerun.status).toBe(1);
    expect(rerun.stderr).toContain('NETWORK_TEXT_REPEAT');
    expect((JSON.parse(readFileSync(manifestPath('site-9'), 'utf8')) as { repairs_used: number }).repairs_used).toBe(1);
    const blockedPrep = runDesignPrep();
    expect(blockedPrep.status).toBe(0);
    expect((blockedPrep.stdout ?? '') + (blockedPrep.stderr ?? '')).toContain('design repair ignored for site-9: allowance already spent this walk');
    // Other sites may take ordinary design units; the spent carrier takes
    // none — no repair or design handoff for site-9.
    expect(handoffFiles().filter((f) => f.startsWith('site-9'))).toEqual([]);

    // Repair the carrier: site-9's header no longer matches site-10, so the
    // request's reason is dead (the collector no longer sees the repeat).
    writeFileSync(join(net.networkRoot, 'site-9', '05-design-system', 'site-design', 'chrome.html'),
      '<html><body><header><h1>Site-9 header rewritten after refusal.</h1></header>{{{body}}}</body></html>\n');
    // restore the allowance so a surviving reason would emit a repair
    writeFileSync(manifestPath('site-9'), JSON.stringify({
      ...(JSON.parse(readFileSync(manifestPath('site-9'), 'utf8')) as Record<string, unknown>),
      repairs_used: 0
    }, null, 2) + '\n');
    const prep = runDesignPrep();
    expect(prep.status).toBe(0);
    // criterion 5: no repair for a cleared request — no handoff is
    // emitted for site-9's dead reasons.
    expect(handoffFiles().filter((f) => f.startsWith('site-9'))).toEqual([]);
    const request = readReviewRequest('site-9');
    expect((request as { consumed_at?: unknown }).consumed_at).toBeUndefined();

    // The build now passes the gate into the render path.
    const build = runSites();
    expect(build.stderr).not.toContain('NETWORK_TEXT_REPEAT');
    expect(build.stderr).not.toContain('NETWORK_TEXT_INPUT');
    expect(build.status).toBe(1);
  });
});
