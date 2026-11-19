/**
 * find-repeated-passages CLI tests
 *
 * Spawns the evidence CLI on synthetic write-content manifests and pages in a
 * temp dir. Proves parent-first grouping within one page_type, table rows
 * compared like prose, the skipped text classes, --units selection and the
 * exit 2 input errors. Repeats are verbatim or one link name apart, well clear
 * of the script's evidence thresholds, so no case pins a border value.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';

const SCRIPT: string = path.join(import.meta.dir, '..', '..', 'skills', 'test-verify', 'scripts', 'find-repeated-passages.ts');

type Unit = { unit_id: string; path: string; route: string; page_type: string; body: string };
type Change = { page: string; unit_id: string; text: string };
type Candidate = { passage: string; keep: { page: string; unit_id: string }; change: Change[] };
type Cli = { code: number; stdout: string; stderr: string };

const INSPECT = 'Our technicians inspect every crawl space, attic and foundation edge before they recommend a single treatment for your home.';
const SEAL = 'Each visit ends with a written note that lists the entry points we sealed and the stations we refilled that morning.';
const ROW_TAIL = 'Quarterly visits that seal entry points, set fresh bait stations, check every trap along the fence line and leave a written note at the door each time.';

const tmpRoots: string[] = [];

afterAll(() => {
  for (const dir of tmpRoots) fs.rmSync(dir, { recursive: true, force: true });
});

function page(unit: Unit): string {
  return [
    '---',
    `page_type: "${unit.page_type}"`,
    `slug: "${unit.unit_id}"`,
    `route: "${unit.route}"`,
    '---',
    '',
    '<!-- section: hero -->',
    unit.body,
    '',
    '<!-- METADATA -->',
    '',
    `- Decisions: ${INSPECT}`,
    ''
  ].join('\n');
}

function site(units: Unit[]): string {
  const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'find-repeated-passages-')));
  tmpRoots.push(root);
  const manifest: string = path.join(root, 'manifest.yaml');
  const rows: string[] = units.map((unit) => `  - unit_id: ${unit.unit_id}\n    path: ${unit.path}\n    route: "${unit.route}"\n    spec_path: specs/${unit.unit_id}.yaml`);
  fs.writeFileSync(manifest, ['units:', ...rows, ''].join('\n'));
  for (const unit of units) {
    fs.mkdirSync(path.dirname(path.join(root, unit.path)), { recursive: true });
    fs.writeFileSync(path.join(root, unit.path), page(unit));
  }
  return manifest;
}

function run(args: string[]): Cli {
  const result = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: path.dirname(SCRIPT) });
  return { code: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

function candidates(cli: Cli): Candidate[] {
  expect(cli.code, cli.stderr).toBe(0);
  return (JSON.parse(cli.stdout) as { candidates: Candidate[] }).candidates;
}

const unit = (unit_id: string, route: string, page_type: string, body: string): Unit => ({
  unit_id,
  route,
  page_type,
  path: `${page_type}-pages/${unit_id}.md`,
  body
});

describe('find-repeated-passages CLI', () => {
  test('C1: a deeper sibling repeating its parent is asked to change; the parent keeps the passage', () => {
    const manifest: string = site([
      unit('pest-alderford', '/services/pest-control/alderford/', 'service', `# Pest control in Alderford\n\nAlderford homes sit on clay that holds water against the slab all spring long. ${INSPECT}`),
      unit('pest-control', '/services/pest-control/', 'service', `# Pest control\n\n${INSPECT} We plan the visits around what the inspection actually finds on the property.`),
      unit('alderford', '/locations/alderford/', 'location', `# Alderford\n\n${INSPECT}`)
    ]);
    const found: Candidate[] = candidates(run([manifest]));
    expect(found).toHaveLength(1);
    expect(found[0].keep).toEqual({ page: 'service-pages/pest-control.md', unit_id: 'pest-control' });
    expect(found[0].passage).toContain('inspect every crawl space');
    expect(found[0].change.map((entry) => entry.unit_id)).toEqual(['pest-alderford']);
    expect(found[0].change[0].page).toBe('service-pages/pest-alderford.md');
    expect(found[0].change[0].text).toContain('inspect every crawl space');
  });

  test('C2: a link-table row repeated with only the link name changed is listed like prose', () => {
    const table = (town: string): string =>
      ['| Area | What we do |', '| --- | --- |', `| [Pest control in ${town}](/locations/${town.toLowerCase()}/) | ${ROW_TAIL} |`].join('\n');
    const manifest: string = site([
      unit('alderford', '/locations/alderford/', 'location', `# Alderford\n\n${table('Alderford')}`),
      unit('brookhaven', '/locations/brookhaven/', 'location', `# Brookhaven\n\n${table('Brookhaven')}`)
    ]);
    const found: Candidate[] = candidates(run([manifest]));
    expect(found).toHaveLength(1);
    expect(found[0].passage).toContain('set fresh bait stations');
    expect(found[0].change).toHaveLength(1);
    expect(found[0].change[0].text).toContain('set fresh bait stations');
    expect([found[0].keep.unit_id, found[0].change[0].unit_id].sort()).toEqual(['alderford', 'brookhaven']);
  });

  test('C3: legal and custom pages, approved spans, review quotes and headings never appear in a group', () => {
    const legal = 'This policy explains which personal details we collect when you book a visit and how long we keep each record afterwards.';
    const custom = 'Our spring open day walks visitors through the workshop where every bait station is assembled and labelled by hand.';
    const blockApproved = 'Licensed and insured in three counties since the first truck left the yard, with every technician certified each year.';
    const inlineApproved = 'we answer every call before the end of the same working day, even on the busiest weeks of summer';
    const quote = 'They found the nest behind the dryer vent in ten minutes and showed me exactly how the wasps were getting inside.';
    const blockquote = 'The technician walked the whole fence line with me and pointed out every gap the raccoons had been using all winter.';
    const heading = 'Why homeowners across the valley call us first when they find droppings in the attic or garage';
    const body = (h1: string): string => [
      `# ${h1}`,
      '',
      `## ${heading}`,
      '',
      '<!-- approved: client, intake call, 2026-11-01 -->',
      blockApproved,
      '<!-- /approved -->',
      '',
      `Call us. <!-- approved: client, intake call, 2026-11-01 -->${inlineApproved}<!-- /approved -->. Then we book.`,
      '',
      `A customer wrote after the visit: "${quote}"`,
      '',
      `> ${blockquote}`,
      '',
      SEAL
    ].join('\n');
    const manifest: string = site([
      unit('privacy', '/privacy/', 'legal', `# Privacy\n\n${legal}`),
      unit('terms', '/terms/', 'legal', `# Terms\n\n${legal}`),
      unit('open-day', '/open-day/', 'custom', `# Open day\n\n${custom}`),
      unit('workshop', '/workshop/', 'custom', `# Workshop\n\n${custom}`),
      unit('rodents', '/services/rodents/', 'service', body('Rodent control')),
      unit('rodents-alderford', '/services/rodents/alderford/', 'service', body('Rodent control in Alderford'))
    ]);
    const found: Candidate[] = candidates(run([manifest]));
    const listed: string = JSON.stringify(found);
    for (const skipped of [legal, custom, blockApproved, inlineApproved, quote, blockquote, heading]) {
      expect(listed, skipped).not.toContain(skipped.split(' ').slice(2, 7).join(' '));
    }
    expect(found).toHaveLength(1);
    expect(found[0].passage).toContain('written note that lists the entry points');
    expect(found[0].keep.unit_id).toBe('rodents');
    expect(found[0].change.map((entry) => entry.unit_id)).toEqual(['rodents-alderford']);
  });

  test('C4: with --units the selected page changes even when shallower, and untouched pages never change', () => {
    const manifest: string = site([
      unit('pest-control', '/services/pest-control/', 'service', `# Pest control\n\n${INSPECT}`),
      unit('pest-alderford', '/services/pest-control/alderford/', 'service', `# Pest control in Alderford\n\n${INSPECT} ${SEAL}`),
      unit('pest-brookhaven', '/services/pest-control/brookhaven/', 'service', `# Pest control in Brookhaven\n\n${SEAL}`)
    ]);
    const found: Candidate[] = candidates(run([manifest, '--units', 'pest-control']));
    expect(found).toHaveLength(1);
    expect(found[0].keep.unit_id).toBe('pest-alderford');
    expect(found[0].passage).toContain('inspect every crawl space');
    expect(found[0].change.map((entry) => entry.unit_id)).toEqual(['pest-control']);
    expect(found.flatMap((group) => group.change.map((entry) => entry.unit_id)).filter((id) => id !== 'pest-control')).toEqual([]);
  });

  test('C5: a missing or unreadable manifest exits 2 naming the path', () => {
    const missing: string = path.join(fs.realpathSync(os.tmpdir()), 'find-repeated-passages-missing', 'manifest.yaml');
    const absent: Cli = run([missing]);
    expect(absent.code).toBe(2);
    expect(absent.stderr).toContain(missing);
    expect(absent.stdout).toBe('');

    const root: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'find-repeated-passages-')));
    tmpRoots.push(root);
    const broken: string = path.join(root, 'manifest.yaml');
    fs.writeFileSync(broken, 'units: [\n  - unit_id: a\n');
    const unreadable: Cli = run([broken]);
    expect(unreadable.code).toBe(2);
    expect(unreadable.stderr).toContain(broken);
    expect(unreadable.stdout).toBe('');
  });
});
