/**
 * check-writing-pages tests
 *
 * Runs checkWritingPages on three hand-written passing fixtures (LBW local
 * service page, NBW national solution page, ECOM product page) and on copies
 * with one planted defect each: leaked authoring labels, structure breaks,
 * missing or blank sections, unsourced proper nouns and a hero H1 that is not
 * inputs.seo.h1. Also pins the retired meta-description length rule as
 * passing, and spawns the CLI against a temp project root.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, describe, expect, test } from 'bun:test';
import * as yaml from 'js-yaml';
import { checkWritingPages, readWritingPagesInput, type WritingPageFinding, type WritingPagesInput } from '../../skills/test-verify/scripts/check-writing-pages';

const FIXTURES: string = path.join(import.meta.dir, 'fixtures', 'check-writing-pages');
const SCRIPT: string = path.join(import.meta.dir, '..', '..', 'skills', 'test-verify', 'scripts', 'check-writing-pages.ts');
const PROHIBITIONS: string = path.join(import.meta.dir, '..', '..', 'skills', '_shared', 'constants', 'render-ready-prohibitions.json');
const PREFIXES: string[] = (JSON.parse(fs.readFileSync(PROHIBITIONS, 'utf8')) as { authoring_label_prefixes: string[] }).authoring_label_prefixes;
const FIXTURE_NAMES = ['lbw', 'nbw', 'ecom'] as const;
type FixtureName = typeof FIXTURE_NAMES[number];

type ManifestUnit = { unit_id: string; path: string; spec_path: string; route: string };
type Fixture = { input: WritingPagesInput; unit: ManifestUnit; pageFile: string; specFile: string; evidenceDir: string };

const tmpRoots: string[] = [];

function tempDir(prefix: string): string {
  const dir: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  tmpRoots.push(dir);
  return dir;
}

// Copies a fixture to target and rewrites the manifest's __FIXTURE__ token to rootRef.
function placeFixture(name: FixtureName, target: string, rootRef: string): void {
  fs.cpSync(path.join(FIXTURES, name), target, { recursive: true });
  const manifest: string = path.join(target, 'pages', 'manifest.yaml');
  fs.writeFileSync(manifest, fs.readFileSync(manifest, 'utf8').replaceAll('__FIXTURE__', rootRef));
}

function fixture(name: FixtureName): Fixture {
  const root: string = tempDir(`check-writing-pages-${name}-`);
  placeFixture(name, root, root);
  const manifestPath: string = path.join(root, 'pages', 'manifest.yaml');
  const unit: ManifestUnit = (yaml.load(fs.readFileSync(manifestPath, 'utf8')) as { units: ManifestUnit[] }).units[0];
  return {
    input: { contentRoot: path.join(root, 'pages'), manifestPath, properNounEvidencePath: path.join(root, 'business') },
    unit,
    pageFile: path.join(root, 'pages', unit.path),
    specFile: unit.spec_path,
    evidenceDir: path.join(root, 'business'),
  };
}

function editFile(file: string, edit: (source: string) => string): void {
  const before: string = fs.readFileSync(file, 'utf8');
  const after: string = edit(before);
  expect(after, 'planted edit changed ' + file).not.toBe(before);
  fs.writeFileSync(file, after);
}

const checksOf = (findings: WritingPageFinding[]): string[] => findings.map((finding) => `${finding.check}/${finding.kind}`);

afterAll(() => {
  for (const dir of tmpRoots) fs.rmSync(dir, { recursive: true, force: true });
});

describe('passing fixtures', () => {
  for (const name of FIXTURE_NAMES) {
    test(`${name} returns no findings`, () => {
      expect(checkWritingPages(fixture(name).input)).toEqual([]);
    });
  }
});

describe('authoring-label-leak', () => {
  for (const name of FIXTURE_NAMES) {
    for (const prefix of PREFIXES) {
      test(`${name}: "${prefix}" in a heading is one violation`, () => {
        const fx: Fixture = fixture(name);
        editFile(fx.pageFile, (page) => page.replace(/^## /m, `## ${prefix} `));
        expect(checkWritingPages(fx.input)).toEqual([
          expect.objectContaining({ page: fx.unit.path, unit_id: fx.unit.unit_id, check: 'authoring-label-leak', kind: 'violations' }),
        ]);
      });
    }
  }

  test('lbw: a prefix in markdown anchor text is one violation', () => {
    const fx: Fixture = fixture('lbw');
    editFile(fx.pageFile, (page) => page.replace('[Book a cleaning](/contact/)', `[${PREFIXES[0]} Book a cleaning](/contact/)`));
    expect(checkWritingPages(fx.input)).toEqual([
      expect.objectContaining({ page: fx.unit.path, check: 'authoring-label-leak', kind: 'violations' }),
    ]);
  });
});

describe('retired rules stay retired', () => {
  test('a 175-character meta description passes', () => {
    const fx: Fixture = fixture('lbw');
    const description: string = 'Gentle teeth cleaning in Summit, NJ. '.repeat(5).slice(0, 175);
    expect([...description].length).toBe(175);
    editFile(fx.specFile, (spec) => spec.replace(/^ {4}description: .*$/m, `    description: "${description}"`));
    expect(checkWritingPages(fx.input)).toEqual([]);
  });
});

// writers-write-the-spec-sections criterion 4 (G1): the H1 in a hero or hero-* first
// section is inputs.seo.h1 verbatim. The retired taxonomy-particle case (a slug-derived
// H1 passed) flips on purpose: a slug-derived H1 differs from inputs.seo.h1.
describe('hero H1 against inputs.seo.h1', () => {
  const heroFinding = (fx: Fixture): ReturnType<typeof expect.objectContaining> =>
    expect.objectContaining({ page: fx.unit.path, unit_id: fx.unit.unit_id, check: 'structure', kind: 'violations' });

  // Renames the hero section id in both the spec list and the page marker.
  const renameHero = (fx: Fixture, id: string): void => {
    editFile(fx.specFile, (spec) => spec.replace(/^    - hero$/m, `    - ${id}`));
    editFile(fx.pageFile, (page) => page.replace('<!-- section: hero -->', `<!-- section: ${id} -->`));
  };

  test('a slug-derived H1 that differs from inputs.seo.h1 is one structure finding', () => {
    const fx: Fixture = fixture('lbw');
    expect(fx.unit.route).toBe('/services/teeth-cleaning/');
    editFile(fx.pageFile, (page) => page.replace('# Teeth Cleaning in Summit, NJ', '# Services Teeth Cleaning'));
    expect(checkWritingPages(fx.input)).toEqual([heroFinding(fx)]);
  });

  for (const id of ['hero-centered', 'hero-minimal'] as const) {
    test(`a ${id} first section whose H1 equals inputs.seo.h1 passes`, () => {
      const fx: Fixture = fixture('nbw');
      renameHero(fx, id);
      expect(checkWritingPages(fx.input)).toEqual([]);
    });

    test(`a ${id} first section whose H1 differs from inputs.seo.h1 is one structure finding`, () => {
      const fx: Fixture = fixture('nbw');
      renameHero(fx, id);
      editFile(fx.pageFile, (page) => page.replace('# Inventory Forecasting for Distributors', '# Forecasting for Distributors'));
      expect(checkWritingPages(fx.input)).toEqual([heroFinding(fx)]);
    });

    test(`a ${id} first section with no # H1 is one structure finding`, () => {
      const fx: Fixture = fixture('nbw');
      renameHero(fx, id);
      editFile(fx.pageFile, (page) => page.replace('# Inventory Forecasting for Distributors\n', ''));
      expect(checkWritingPages(fx.input)).toEqual([heroFinding(fx)]);
    });
  }

  test('a hero-minimal spec with no inputs.seo.h1 is one structure finding and never throws', () => {
    const fx: Fixture = fixture('ecom');
    renameHero(fx, 'hero-minimal');
    editFile(fx.specFile, (spec) => spec.replace(/^    h1: .*\n/m, ''));
    expect(checkWritingPages(fx.input)).toEqual([heroFinding(fx)]);
  });

  test('a non-string inputs.seo.h1 is one structure finding and never throws', () => {
    const fx: Fixture = fixture('ecom');
    editFile(fx.specFile, (spec) => spec.replace(/^    h1: .*$/m, '    h1: 404'));
    expect(checkWritingPages(fx.input)).toEqual([heroFinding(fx)]);
  });

  test('a spec with no inputs.seo block is one structure finding and never throws', () => {
    const fx: Fixture = fixture('lbw');
    editFile(fx.specFile, (spec) => spec.replace(/^  seo:\n(?:    .*\n)+/m, ''));
    expect(checkWritingPages(fx.input)).toEqual([heroFinding(fx)]);
  });

  test('a page whose spec has no hero first section is unaffected by H1 or inputs.seo.h1', () => {
    const fx: Fixture = fixture('nbw');
    renameHero(fx, 'overview');
    editFile(fx.specFile, (spec) => spec.replace(/^    h1: .*\n/m, ''));
    editFile(fx.pageFile, (page) => page.replace('# Inventory Forecasting for Distributors', '# Some Other Title'));
    expect(checkWritingPages(fx.input)).toEqual([]);
  });

  test('a missing hero marker stays one section-missing finding with no H1 finding', () => {
    const fx: Fixture = fixture('lbw');
    renameHero(fx, 'hero-centered');
    editFile(fx.pageFile, (page) => page.replace('<!-- section: hero-centered -->\n', ''));
    expect(checkWritingPages(fx.input)).toEqual([
      expect.objectContaining({ page: fx.unit.path, check: 'section-missing', kind: 'missing_sections', detail: 'hero-centered: no section marker' }),
    ]);
  });
});

describe('structure and section coverage', () => {
  test('missing METADATA delimiter is a structure violation', () => {
    const fx: Fixture = fixture('lbw');
    editFile(fx.pageFile, (page) => page.replace('<!-- METADATA -->\n', ''));
    expect(checksOf(checkWritingPages(fx.input))).toContain('structure/violations');
  });

  test('a spec section with no marker is section-missing', () => {
    const fx: Fixture = fixture('nbw');
    editFile(fx.pageFile, (page) => page.replace('<!-- section: results -->\n', ''));
    expect(checkWritingPages(fx.input)).toContainEqual(
      expect.objectContaining({ page: fx.unit.path, check: 'section-missing', kind: 'missing_sections' }),
    );
  });

  test('markers out of spec order are a structure violation', () => {
    const fx: Fixture = fixture('ecom');
    editFile(fx.pageFile, (page) => {
      const care: string = page.slice(page.indexOf('<!-- section: care -->'), page.indexOf('<!-- section: faq -->'));
      const faq: string = page.slice(page.indexOf('<!-- section: faq -->'), page.indexOf('<!-- section: cta -->'));
      return page.replace(care + faq, faq + care);
    });
    expect(checksOf(checkWritingPages(fx.input))).toContain('structure/violations');
  });

  for (const unitType of ['service-page', 'custom-page', 'core-homepage'] as const) {
    test(`inputs.sections: null on a ${unitType} unit throws MISSING_INPUT`, () => {
      const fx: Fixture = fixture('lbw');
      editFile(fx.specFile, (spec) =>
        spec
          .replace('unit_type: service-page', `unit_type: ${unitType}`)
          .replace(/^  sections:\n(?:    - .*\n)+/m, '  sections: null\n'),
      );
      expect(() => checkWritingPages(fx.input)).toThrow(/MISSING_INPUT/);
    });
  }

  test('a frontmatter route that differs from the manifest is a structure violation', () => {
    const fx: Fixture = fixture('lbw');
    editFile(fx.pageFile, (page) => page.replace('route: "/services/teeth-cleaning/"', 'route: "/services/cleaning/"'));
    expect(checksOf(checkWritingPages(fx.input))).toContain('structure/violations');
  });

  test('a section with only blank lines is section-missing', () => {
    const fx: Fixture = fixture('ecom');
    editFile(fx.pageFile, (page) => page.replace(/(<!-- section: care -->\n)[\s\S]*?(<!-- section: faq -->)/, '$1\n\n\n$2'));
    expect(checkWritingPages(fx.input)).toContainEqual(
      expect.objectContaining({ page: fx.unit.path, check: 'section-missing', kind: 'missing_sections' }),
    );
  });

  // review-edit-guards criterion 1: a section holding only its heading is
  // blank too; the writer check passes that shape today (issue #808).
  test('a section holding only its heading is blank and section-missing', () => {
    const fx: Fixture = fixture('ecom');
    editFile(fx.pageFile, (page) =>
      page.replace(/(<!-- section: care -->\n## Caring for Linen\n)[\s\S]*?(<!-- section: faq -->)/, '$1\n$2'),
    );
    expect(checkWritingPages(fx.input)).toContainEqual(
      expect.objectContaining({ page: fx.unit.path, check: 'section-missing', kind: 'missing_sections', detail: 'care: section is blank' }),
    );
  });

  test('a heading-only section stays blank with --- lines, end markers and comments inside', () => {
    const fx: Fixture = fixture('ecom');
    editFile(fx.pageFile, (page) =>
      page.replace(
        /(<!-- section: care -->\n## Caring for Linen\n)[\s\S]*?(<!-- section: faq -->)/,
        '$1\n---\n<!-- /section -->\n<!-- trimmed during review --><!-- a\nspanning comment -->\n---\n$2',
      ),
    );
    expect(checkWritingPages(fx.input)).toContainEqual(
      expect.objectContaining({ page: fx.unit.path, check: 'section-missing', kind: 'missing_sections', detail: 'care: section is blank' }),
    );
  });

  test('body text after the heading keeps the section non-blank', () => {
    const fx: Fixture = fixture('ecom');
    editFile(fx.pageFile, (page) =>
      page.replace(/(<!-- section: care -->\n## Caring for Linen\n)[\s\S]*?(<!-- section: faq -->)/, '$1\nWash cold, dry flat.\n$2'),
    );
    expect(checkWritingPages(fx.input)).toEqual([]);
  });
});

describe('proper-noun-source', () => {
  test('an authored page naming a person with no evidence record fails, then passes once the record exists', () => {
    const fx: Fixture = fixture('lbw');
    const teamFile: string = path.join(fx.evidenceDir, 'team.md');
    const team: string = fs.readFileSync(teamFile, 'utf8');
    fs.writeFileSync(teamFile, '# Dr. Alan Reyes, MD\n\n- display_name: Dr. Alan Reyes, MD\n- credentials: MD\n');
    const findings: WritingPageFinding[] = checkWritingPages(fx.input);
    expect(findings.length).toBeGreaterThan(0);
    expect(findings.every((finding) => finding.check === 'proper-noun-source' && finding.kind === 'violations' && finding.page === fx.unit.path)).toBe(true);
    fs.writeFileSync(teamFile, team);
    expect(checkWritingPages(fx.input)).toEqual([]);
  });

  test('a first-person possessive own-business affiliation is not an unsourced candidate', () => {
    const fx: Fixture = fixture('lbw');
    // '## Book at Our Summit Clinic' headings are self-reference; the affiliation
    // pattern's trigger word must not turn the writer's own premises into an
    // unsourced third-party affiliation (observed on the website-happy recapture).
    editFile(fx.pageFile, (page) => page.replace(/^## /m, '## Book at Our Summit Clinic\n\nCall us at Our Summit Clinic.\n\n## '));
    expect(checkWritingPages(fx.input)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Landing branch: the copy-verify gate consumes write-draft-landing-copy
// handoffs (outputs.deliverable_dir, no write-content manifest) and reads the
// deliverable through the landing census. Defect copies are labelled synthetic.
// ---------------------------------------------------------------------------

const LANDING_RECORDED: string = path.join(
  import.meta.dir,
  'fixtures',
  'client-voice-spine',
  'landing',
  'happy',
  'artifacts',
  'workspaces',
  'landing-pages',
  'deliverables',
  'writing',
  'landing-page-copy',
  'month-end-close-review',
);

type LandingFixture = {
  input: WritingPagesInput;
  copyDir: string;
  pageFile: string;
  writeHandoffPath: string;
  gateHandoffPath: string;
  evidenceDir: string;
};

// Copies the recorded happy landing deliverable into a temp root and writes the
// write-draft-landing-copy and copy-verify handoffs the gate actually sees.
function landingFixture(): LandingFixture {
  const root: string = tempDir('check-writing-pages-landing-');
  const copyDir: string = path.join(root, '.spec', 'copy');
  fs.cpSync(LANDING_RECORDED, copyDir, { recursive: true });
  const evidenceDir: string = path.join(root, '.spec', 'business');
  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(
    path.join(evidenceDir, 'info.md'),
    '# Priya Raman\n\n- display_name: Priya Raman\n- affiliations: Ledgerline\n',
  );
  const writeHandoffPath: string = path.join(root, '.spec', 'write.json');
  fs.writeFileSync(writeHandoffPath, JSON.stringify({
    $schema: 'handoff-v1',
    skill: 'write-draft-landing-copy',
    inputs: { voc_research_path: path.join(evidenceDir, 'info.md') },
    outputs: { deliverable_dir: copyDir + '/' },
  }));
  const gateHandoffPath: string = path.join(root, '.spec', 'gate.json');
  fs.writeFileSync(gateHandoffPath, JSON.stringify({
    $schema: 'handoff-v1',
    inputs: { phase_handoff_path: writeHandoffPath, proper_noun_evidence_path: evidenceDir },
  }));
  return {
    input: readWritingPagesInput(gateHandoffPath),
    copyDir,
    pageFile: path.join(copyDir, 'landing-page.md'),
    writeHandoffPath,
    gateHandoffPath,
    evidenceDir,
  };
}

describe('landing copy-verify input', () => {
  test('the recorded happy landing deliverable returns no findings', () => {
    const fx: LandingFixture = landingFixture();
    expect(checkWritingPages(fx.input)).toEqual([]);
  });

  test('missing prep/section-sequence.md is a finding naming the file, never an input error or manifest fallback', () => {
    const fx: LandingFixture = landingFixture();
    fs.rmSync(path.join(fx.copyDir, 'prep', 'section-sequence.md'));
    const findings: WritingPageFinding[] = checkWritingPages(fx.input);
    expect(findings).toContainEqual(
      expect.objectContaining({ page: 'prep/section-sequence.md', check: 'section-missing', kind: 'missing_sections' }),
    );
  });

  test('a blank section body is section-missing naming page and section', () => {
    const fx: LandingFixture = landingFixture();
    editFile(fx.pageFile, (page) =>
      page.replace(/(## Problem Section\n)[\s\S]*?(\n## Solution Section)/, '$1\n$2'),
    );
    const findings: WritingPageFinding[] = checkWritingPages(fx.input);
    expect(findings).toContainEqual(
      expect.objectContaining({ page: 'landing-page.md', check: 'section-missing', kind: 'missing_sections' }),
    );
    expect(JSON.stringify(findings)).toMatch(/Problem/);
  });

  test('landing sections out of the census sequence order fail with a page and section finding', () => {
    const fx: LandingFixture = landingFixture();
    editFile(fx.pageFile, (page) => page.replace(
      /(## Problem Section\n[\s\S]*?)(## Solution Section\n[\s\S]*?)(?=## Benefits Section)/,
      '$2$1',
    ));
    expect(checkWritingPages(fx.input)).toContainEqual(expect.objectContaining({
      page: 'landing-page.md',
      section: 'Solution',
      producer: 'write-draft-landing-copy',
      check: 'structure',
      kind: 'violations',
    }));
  });

  test('a missing required legal page is a finding naming the file', () => {
    const fx: LandingFixture = landingFixture();
    fs.rmSync(path.join(fx.copyDir, 'disclaimer.md'));
    const findings: WritingPageFinding[] = checkWritingPages(fx.input);
    expect(findings).toContainEqual(
      expect.objectContaining({ page: 'disclaimer.md', check: 'section-missing', kind: 'missing_sections' }),
    );
  });

  test('every landing finding names page, section and producer write-draft-landing-copy, with no unit_id', () => {
    const fx: LandingFixture = landingFixture();
    fs.rmSync(path.join(fx.copyDir, 'disclaimer.md'));
    editFile(fx.pageFile, (page) =>
      page.replace(/(## Problem Section\n)[\s\S]*?(\n## Solution Section)/, '$1\n$2'),
    );
    const findings: WritingPageFinding[] = checkWritingPages(fx.input);
    expect(findings.length).toBeGreaterThanOrEqual(2);
    for (const finding of findings) {
      expect(finding.page.length).toBeGreaterThan(0);
      expect(finding).toEqual(expect.objectContaining({ section: expect.any(String) }));
      expect(finding).toEqual(expect.objectContaining({ producer: 'write-draft-landing-copy' }));
      expect(finding).not.toHaveProperty('unit_id');
    }
  });

  test('an authored landing page naming a person with no evidence record fails', () => {
    const fx: LandingFixture = landingFixture();
    editFile(fx.pageFile, (page) => page.replace('Priya Raman, owner, Ledgerline', 'Dr. Miriam Cole, PhD'));
    const findings: WritingPageFinding[] = checkWritingPages(fx.input);
    expect(findings.length).toBeGreaterThan(0);
    expect(
      findings.some((finding) => finding.check === 'proper-noun-source' && finding.kind === 'violations' && finding.page === 'landing-page.md'),
    ).toBe(true);
  });

  test('missing native evidence on a page with named proof is a proper-noun finding, not an input error', () => {
    const fx: LandingFixture = landingFixture();
    editFile(fx.pageFile, (page) => page.replace('Priya Raman, owner, Ledgerline', 'Dr. Miriam Cole, PhD'));
    fs.rmSync(fx.evidenceDir, { recursive: true, force: true });
    const findings: WritingPageFinding[] = checkWritingPages(fx.input);
    expect(findings.length).toBeGreaterThan(0);
    expect(findings.every((finding) => finding.check === 'proper-noun-source' || finding.check === 'section-missing')).toBe(true);
  });
});

describe('CLI', () => {
  test('prints findings and exits 0, 1 or 2 against a temp project root', () => {
    const root: string = tempDir('check-writing-pages-cli-');
    placeFixture('lbw', path.join(root, '.spec', 'fixture'), '/.spec/fixture');
    fs.writeFileSync(path.join(root, '.spec', 'write.json'), JSON.stringify({
      $schema: 'handoff-v1',
      inputs: { manifest_path: '/.spec/fixture/pages/manifest.yaml', output_path: '/.spec/fixture/pages/' },
    }));
    const gate: string = path.join(root, '.spec', 'gate.json');
    fs.writeFileSync(gate, JSON.stringify({
      $schema: 'handoff-v1',
      inputs: { phase_handoff_path: '/.spec/write.json', proper_noun_evidence_path: '/.spec/fixture/business/' },
    }));
    const env: Record<string, string> = Object.fromEntries(
      Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined && entry[0] !== 'TAMDOMA_TEST_SPEC_ROOT'),
    );
    const run = (args: string[]): { code: number; stdout: string; stderr: string } => {
      const result = Bun.spawnSync(['bun', SCRIPT, ...args], { cwd: root, env: { ...env, CLAUDE_PROJECT_DIR: root } });
      return { code: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
    };

    const clean = run([gate]);
    expect(clean.code, clean.stderr).toBe(0);
    expect(JSON.parse(clean.stdout)).toEqual({ findings: [] });

    fs.writeFileSync(path.join(root, '.spec', 'write.json'), JSON.stringify({
      $schema: 'handoff-v1',
      inputs: { output_path: '/.spec/fixture/pages/' },
    }));
    const derived = run([gate]);
    expect(derived.code, derived.stderr).toBe(0);
    expect(JSON.parse(derived.stdout)).toEqual({ findings: [] });

    const manifest: string = path.join(root, '.spec', 'fixture', 'pages', 'manifest.yaml');
    fs.renameSync(manifest, manifest + '.saved');
    const missingManifest = run([gate]);
    expect(missingManifest.code).toBe(2);
    expect(missingManifest.stderr).toContain(manifest);
    fs.renameSync(manifest + '.saved', manifest);

    const pageFile: string = path.join(root, '.spec', 'fixture', 'pages', 'service-pages', 'teeth-cleaning.md');
    const specFile: string = path.join(root, '.spec', 'fixture', 'unit-specs', 'teeth-cleaning.yaml');
    editFile(pageFile, (page) => page.replace(/^## /m, `## ${PREFIXES[0]} `));
    const dirty = run([gate]);
    expect(dirty.code, dirty.stderr).toBe(1);
    expect((JSON.parse(dirty.stdout) as { findings: WritingPageFinding[] }).findings).toEqual([
      expect.objectContaining({ page: 'service-pages/teeth-cleaning.md', check: 'authoring-label-leak', kind: 'violations' }),
    ]);

    const gateFindings = (exitCode: number, scenario: string): WritingPageFinding[] => {
      const result = run([gate]);
      expect(result.code, `${scenario}: ${result.stderr}`).toBe(exitCode);
      return (JSON.parse(result.stdout) as { findings: WritingPageFinding[] }).findings;
    };
    const h1Finding = expect.objectContaining({ page: 'service-pages/teeth-cleaning.md', check: 'structure', kind: 'violations' });
    const removeH1 = (spec: string): string => spec.replace(/^    h1: .*\n/m, '');
    const specWithH1: string = fs.readFileSync(specFile, 'utf8');

    editFile(pageFile, (page) => page.replace(`## ${PREFIXES[0]} `, '## '));
    editFile(specFile, removeH1);
    expect(gateFindings(1, 'hero without inputs.seo.h1')).toEqual([h1Finding]);

    const centeredSpec: string = specWithH1.replace(/^    - hero$/m, '    - hero-centered');
    editFile(pageFile, (page) => page.replace('<!-- section: hero -->', '<!-- section: hero-centered -->'));
    editFile(specFile, () => centeredSpec);
    expect(gateFindings(0, 'hero-centered with equal H1')).toEqual([]);

    editFile(specFile, removeH1);
    expect(gateFindings(1, 'hero-centered without inputs.seo.h1')).toEqual([h1Finding]);

    editFile(specFile, () => centeredSpec);
    editFile(pageFile, (page) => page.replace('# Teeth Cleaning in Summit, NJ', '# Services Teeth Cleaning'));
    expect(gateFindings(1, 'hero-centered with different H1')).toEqual([h1Finding]);

    editFile(pageFile, (page) => page.replace('<!-- section: hero-centered -->', '<!-- section: overview -->'));
    editFile(specFile, (spec) => spec.replace(/^    - hero-centered$/m, '    - overview'));
    expect(gateFindings(0, 'non-hero section with different H1')).toEqual([]);

    expect(run([]).code).toBe(2);
    const missing: string = path.join(root, '.spec', 'missing.json');
    const unreadable = run([missing]);
    expect(unreadable.code).toBe(2);
    expect(unreadable.stderr).toContain(missing);
  });
});

// ---------------------------------------------------------------------------
// Carried page reviews: the spec's inputs.reviews quotes and reviewer text are
// left out of the proper-noun scan, through the CLI on a temp project root.
// Every reviewer, quote and studio name here is synthetic.
// ---------------------------------------------------------------------------

describe('carried page reviews', () => {
  const REVIEW = {
    reviewer: 'Dr. Omar Vance',
    stars: 5,
    quote: 'Dr. Lena Park at Harbor Light Studio made my cleaning painless.',
    source: 'https://maps.example.test/review/ddd444',
  };
  const LEGACY_REVIEW = {
    reviewer: REVIEW.reviewer,
    stars: REVIEW.stars,
    quote: REVIEW.quote,
    age: 'a month ago',
    topic: 'cleaning',
  };
  const QUOTED = `"${REVIEW.quote}" says ${REVIEW.reviewer}.`;
  const OUTSIDE = 'Ask for Dr. Lena Park at Harbor Light Studio when you book.';

  type Cli = { code: number; stdout: string; stderr: string };

  // lbw placed under a temp project root, with the Dr. Maya Stone line replaced by the carried quote.
  function reviewSite(options: { reviews: boolean | 'legacy'; evidence: 'none' | 'lacking'; outside: boolean }): { run: () => Cli; outsideLine: number } {
    const root: string = tempDir('check-writing-pages-reviews-');
    const fixtureRoot: string = path.join(root, '.spec', 'fixture');
    placeFixture('lbw', fixtureRoot, '/.spec/fixture');
    const pageFile: string = path.join(fixtureRoot, 'pages', 'service-pages', 'teeth-cleaning.md');
    editFile(pageFile, (page) => page.replace('Dr. Maya Stone, DDS checks every patient after the hygienist finishes.', QUOTED));
    if (options.outside) editFile(pageFile, (page) => page.replace('You see the same hygienist each time.', `You see the same hygienist each time.\n\n${OUTSIDE}`));
    if (options.evidence === 'none') fs.rmSync(path.join(fixtureRoot, 'business', 'team.md'));
    if (options.reviews) {
      const specFile: string = path.join(fixtureRoot, 'unit-specs', 'teeth-cleaning.yaml');
      const spec = yaml.load(fs.readFileSync(specFile, 'utf8')) as { inputs: Record<string, unknown> };
      const review = options.reviews === 'legacy' ? LEGACY_REVIEW : REVIEW;
      fs.writeFileSync(specFile, yaml.dump({ ...spec, inputs: { ...spec.inputs, reviews: [review] } }, { lineWidth: -1 }));
    }
    fs.writeFileSync(path.join(root, '.spec', 'write.json'), JSON.stringify({
      $schema: 'handoff-v1',
      inputs: { manifest_path: '/.spec/fixture/pages/manifest.yaml', output_path: '/.spec/fixture/pages/' },
    }));
    const gate: string = path.join(root, '.spec', 'gate.json');
    fs.writeFileSync(gate, JSON.stringify({
      $schema: 'handoff-v1',
      inputs: { phase_handoff_path: '/.spec/write.json', proper_noun_evidence_path: '/.spec/fixture/business/' },
    }));
    const env: Record<string, string> = Object.fromEntries(
      Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined && entry[0] !== 'TAMDOMA_TEST_SPEC_ROOT'),
    );
    const outsideLine: number = fs.readFileSync(pageFile, 'utf8').split('\n').indexOf(OUTSIDE) + 1;
    return {
      outsideLine,
      run: (): Cli => {
        const result = Bun.spawnSync(['bun', SCRIPT, gate], { cwd: root, env: { ...env, CLAUDE_PROJECT_DIR: root, TAMDOMA_TEST_SPEC_ROOT: path.join(root, '.spec') } });
        return { code: result.exitCode, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
      },
    };
  }

  const detailsOf = (cli: Cli): string[] =>
    [...new Set((JSON.parse(cli.stdout) as { findings: WritingPageFinding[] }).findings.map((finding) => `${finding.check} ${finding.detail}`))].sort();

  test('names only inside the carried quote and reviewer pass with no evidence records and no MISSING_INPUT stop', () => {
    const cli = reviewSite({ reviews: true, evidence: 'none', outside: false }).run();
    // ValidatorHalt('MISSING_INPUT') prints only its message: "...proper-noun evidence path not found" or "No proper-noun evidence records".
    expect(cli.stderr).not.toMatch(/proper-noun evidence/i);
    expect(cli.code, cli.stderr).toBe(0);
    expect(JSON.parse(cli.stdout)).toEqual({ findings: [] });
  });

  test('the same surfaces outside the carried text get proper-noun-source findings when the evidence lacks them', () => {
    const fx = reviewSite({ reviews: true, evidence: 'lacking', outside: true });
    expect(fx.outsideLine).toBeGreaterThan(0);
    const cli = fx.run();
    expect(cli.code, cli.stderr).toBe(1);
    expect(detailsOf(cli)).toEqual([
      `proper-noun-source line ${fx.outsideLine}: affiliation: Harbor Light Studio`,
      `proper-noun-source line ${fx.outsideLine}: person: Dr. Lena Park`,
    ]);
  });

  test('a spec with no inputs.reviews key is scanned whole', () => {
    const cli = reviewSite({ reviews: false, evidence: 'lacking', outside: false }).run();
    expect(cli.code, cli.stderr).toBe(1);
    const details: string = detailsOf(cli).join('\n');
    expect(details).toContain('person: Dr. Lena Park');
    expect(details).toContain('affiliation: Harbor Light Studio');
    expect(details).toContain('person: Dr. Omar Vance');
  });

  test('a spec with older review rows is scanned without halting on their shape', () => {
    const cli = reviewSite({ reviews: 'legacy', evidence: 'lacking', outside: false }).run();
    expect(cli.code, cli.stderr).toBe(1);
    const details: string = detailsOf(cli).join('\n');
    expect(details).toContain('person: Dr. Lena Park');
    expect(details).toContain('person: Dr. Omar Vance');
  });
});
