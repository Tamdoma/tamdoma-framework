import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// The checker survives only in census mode: every invocation copies the
// migrated landing-full corpus case (landing_copy census layout) and plants
// regression data into it. The composition-spine writer-manifest invocations
// are gone with the website lane; the corpus carries their regressions where
// they stay reachable (see the leaf's per-test migration table).
const ROOT: string = resolve(import.meta.dir, '../../..');
const LANDING_FULL: string = join(
  ROOT, '.claude/skills/dev-build-astro/test/check-extracted-entries/landing-full');

function withLandingFixture(run: (root: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'extracted-landing-'));
  try {
    cpSync(LANDING_FULL, root, { recursive: true });
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function checkLanding(root: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    join(ROOT, '.claude/skills/dev-build-astro/scripts/check-extracted-entries.js'),
    '--data', 'data', '--writer', 'landing_copy',
    '--landing-census', 'landing_copy', '--offer-slug', 'offer-a',
    '--composition', 'composition',
    '--component-map', 'deliverables/design/components/landing/_component-map.json',
    '--component-root', root, '--manifest', 'manifest.yaml', '--log', 'log.md',
    '--asset-root', root, '--ia', 'ia.md',
  ], { cwd: root, encoding: 'utf8' });
}

test('required gallery images cannot have blank media targets', () => {
  withLandingFixture((root: string): void => {
    const file: string = join(root, 'data/landing.json');
    const page: { sections: { gallery: { images: { src: string }[] } } } =
      JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({
      ...page,
      sections: {
        ...page.sections,
        gallery: { ...page.sections.gallery, images: page.sections.gallery.images.map(
          (image: { src: string }): { src: string } => ({ ...image, src: '' })),
        },
      },
    }));
    const result: SpawnSyncReturns<string> = checkLanding(root);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('gallery unresolved-ref images[0].src=');
  });
});

test('canonical published SectionImage targets and aliases resolve without checking metadata as paths', () => {
  withLandingFixture((root: string): void => {
    const file: string = join(root, 'data/landing.json');
    const page: { sections: { gallery: { images: { slot: string; alt: string; source: string }[] } } } =
      JSON.parse(readFileSync(file, 'utf8'));
    const image: { slot: string; src: string; alt: string; source: string; treatment: { objectFit: string } } = {
      slot: page.sections.gallery.images[0].slot,
      src: '/media/photos/ledgerline-desk.png',
      alt: page.sections.gallery.images[0].alt,
      source: page.sections.gallery.images[0].source,
      treatment: { objectFit: 'cover' },
    };
    const asset: string = join(root, 'public/media/photos/ledgerline-desk.png');
    mkdirSync(join(root, 'public/media/photos'), { recursive: true });
    cpSync(join(root, 'public/photos/ledgerline-desk.png'), asset);
    writeFileSync(file, JSON.stringify({
      ...page,
      sections: {
        ...page.sections,
        gallery: { ...page.sections.gallery, images: [image], image },
      },
    }));
    const valid: SpawnSyncReturns<string> = checkLanding(root);
    expect(valid.stderr).toBe('');
    expect(valid.stdout).toBe('');
    expect(valid.status).toBe(0);
    rmSync(asset);
    const missing: SpawnSyncReturns<string> = checkLanding(root);
    expect(missing.stderr).toBe('');
    expect(missing.status).toBe(1);
    expect(missing.stdout).toContain('unresolved-ref images[0].src=');
  });
});

test('source-backed array props misfit when the extractor writes an object-keyed record', () => {
  withLandingFixture((root: string): void => {
    const file: string = join(root, 'data/landing.json');
    const page: { sections: { benefits: { items: { title: string; description: string }[] } } } =
      JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({
      ...page,
      sections: {
        ...page.sections,
        benefits: {
          ...page.sections.benefits,
          items: Object.fromEntries(page.sections.benefits.items.map((item, index) => [index, item])),
        },
      },
    }));
    const result: SpawnSyncReturns<string> = checkLanding(root);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('props-misfit items');
  });
});

test('a source paragraph cannot be certified by a truncated substring', () => {
  withLandingFixture((root: string): void => {
    const file: string = join(root, 'data/landing.json');
    const page: { sections: { 'social-proof': { body: string } } } =
      JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({
      ...page,
      sections: {
        ...page.sections,
        'social-proof': { ...page.sections['social-proof'],
          body: 'Ledgerline is a remote bookkeeping service for restaurants only.' },
      },
    }));
    const result: SpawnSyncReturns<string> = checkLanding(root);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('EVIDENCE');
    expect(result.stdout).toContain('unbound-unit social-proof#paragraph-1');
  });
});

test('finalize CLIs validate coverage choice records before accepting evidence (B F2)', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'coverage-choice-'));
  const extraction: string = join(root, 'extraction');
  const composition: string = join(root, 'composition');
  const choices: string = join(root, 'choices.md');
  try {
    cpSync(join(ROOT, '.claude/skills/dev-build-astro/test/check-extracted-entries/fail-dropped-block'),
      extraction, { recursive: true });
    cpSync(join(ROOT, '.claude/skills/design-create-compositions/test/action-check-fixtures'),
      composition, { recursive: true });
    const candidate: string = join(composition, 'cases/action-literal-nonlink');
    const candidatePath: string = join(candidate, 'composition.json');
    const data: { sections: { binding: { props: { heading: { literal: string } } } }[] } =
      JSON.parse(readFileSync(candidatePath, 'utf8'));
    data.sections[0].binding.props.heading = { literal: 'Get a quote' };
    writeFileSync(candidatePath, JSON.stringify(data));
    const commands: readonly (readonly string[])[] = [
      [join(ROOT, '.claude/skills/dev-build-astro/scripts/check-extracted-entries.js'),
        '--data', join(extraction, 'data/page.json'), '--writer', join(extraction, 'landing_copy'),
        '--landing-census', join(extraction, 'landing_copy'), '--offer-slug', 'offer-a',
        '--composition', join(extraction, 'composition.json'),
        '--component-map', join(extraction, 'component-map.json'),
        '--component-root', extraction, '--manifest', join(extraction, 'manifest.yaml'),
        '--log', join(extraction, 'log.md'), '--asset-root', extraction,
        '--ia', join(extraction, 'ia.md')],
      [join(ROOT, '.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js'),
        candidatePath, join(candidate, 'writer'), join(candidate, 'component-map.json'),
        composition, '-', '--component-root', candidate],
    ];
    for (const args of commands) {
      const initial: SpawnSyncReturns<string> = spawnSync('bun', [...args], { cwd: ROOT, encoding: 'utf8' });
      expect(initial.status, initial.stderr + initial.stdout).toBe(0);
      const evidence: string[][] = initial.stdout.split('\n')
        .filter((line: string): boolean => line.startsWith('EVIDENCE '))
        .map((line: string): string[] => line.split(' '));
      expect(evidence.length).toBeGreaterThan(0);
      const page: string = evidence[0][1];
      const targets: string = evidence.map((parts: string[]): string => parts[4]).join(',');
      const valid: string = 'EVIDENCE-CHOICE ' + page +
        ' choice=kept reason=The source is represented in separate values. evidence=' + targets;
      const records: readonly { text: string; status: number }[] = [
        { text: '', status: 1 },
        { text: valid.replace('choice=kept', 'choice=invalid'), status: 1 },
        { text: valid.replace('The source is represented in separate values.', ''), status: 1 },
        { text: valid.replace('evidence=' + targets, 'evidence=absent#paragraph-1'), status: 1 },
        { text: valid, status: 0 },
      ];
      for (const record of records) {
        writeFileSync(choices, '# Finalize log\n\n' + record.text + '\n');
        const result: SpawnSyncReturns<string> = spawnSync('bun', [...args, '--coverage-log', choices],
          { cwd: ROOT, encoding: 'utf8' });
        expect(result.status, result.stderr + result.stdout).toBe(record.status);
        if (record.status === 1) expect(result.stderr).toContain('INVALID_COVERAGE_CHOICE');
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
