import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// The checker still exercises the legacy blocks-era page-data shape; the
// corpus moved out of recordings/ with the extraction stage and now lives
// as committed fixtures under extracted-entries/ (page-data + the dispatch
// manifest and log the check gates on).
const ROOT: string = resolve(import.meta.dir, '../../..');
const FAMILY: string = join(import.meta.dir, 'fixtures/composition-spine');
const EXTRACTED_ENTRIES: string = join(FAMILY, 'extracted-entries');
const COMPOSITION: string = join(FAMILY, 'recordings/stage-2/output/templates/service.json');

interface RecordedPage {
  'service-body': {
    blocks: { heading: string; content: string }[];
  };
}

interface TemplateComposition {
  contentArea: {
    sections: { content_mapping: string | string[] }[];
  };
}

function checkEntries(data: string, composition: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    join(ROOT, '.claude/skills/dev-build-astro/scripts/check-extracted-entries.js'),
    '--data', data,
    '--writer', join(FAMILY, 'family/content'),
    '--writer-manifest', join(FAMILY, 'family/content/manifest.yaml'),
    '--composition', composition,
    '--component-map', join(FAMILY, 'family/component-library/_component-map.json'),
    '--component-root', join(FAMILY, 'family/component-library'),
    '--manifest', join(EXTRACTED_ENTRIES, 'manifest.json'),
    '--log', join(EXTRACTED_ENTRIES, 'log.md'),
    '--asset-root', join(FAMILY, 'family'),
    '--ia', join(FAMILY, 'family/ia/architecture.md'),
  ], { cwd: ROOT, encoding: 'utf8' });
}

function withLandingFixture(run: (root: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'extracted-landing-'));
  try {
    cpSync(join(ROOT, '.claude/skills/dev-build-astro/test/check-extracted-entries/landing-full'), root, { recursive: true });
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function checkLanding(root: string): SpawnSyncReturns<string> {
  return spawnSync('bun', [
    join(ROOT, '.claude/skills/dev-build-astro/scripts/check-extracted-entries.js'),
    '--data', 'data', '--writer', 'writer', '--writer-manifest', 'writer-manifest.yaml',
    '--composition', 'composition',
    '--component-map', 'deliverables/design/components/landing/_component-map.json',
    '--component-root', root, '--manifest', 'manifest.yaml', '--log', 'log.md',
    '--asset-root', root, '--secondary', 'secondary.txt', '--ia', 'ia.md',
  ], { cwd: root, encoding: 'utf8' });
}

test('array URL fields resolve page routes rather than media files', () => {
  withLandingFixture((root: string): void => {
    const file: string = join(root, 'data/landing.json');
    const page: { sections: { hero: { cards?: { title: string; url: string }[] } } } =
      JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({
      ...page,
      sections: {
        ...page.sections,
        hero: { ...page.sections.hero, cards: [{ title: 'Go', url: '/landing/' }] },
      },
    }));
    const result: SpawnSyncReturns<string> = checkLanding(root);
    expect(result.stderr).toBe('');
    expect(result.stdout).toBe('');
    expect(result.status).toBe(0);
  });
});

test('secondary pages require the metadata consumed by their prose layout', () => {
  withLandingFixture((root: string): void => {
    const file: string = join(root, 'data/privacy-policy.json');
    const page: { content: string } = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({ content: page.content }));
    const result: SpawnSyncReturns<string> = checkLanding(root);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('privacy-policy  props-misfit meta.title');
  });
});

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

test('source-backed blocks must fit the actual array Props', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extracted-props-'));
  try {
    cpSync(join(EXTRACTED_ENTRIES, 'page-data/services'), root, { recursive: true });
    const file: string = join(root, 'plumbing.json');
    const page: RecordedPage = JSON.parse(readFileSync(file, 'utf8')) as RecordedPage;
    writeFileSync(file, JSON.stringify({
      ...page,
      'service-body': {
        ...page['service-body'],
        blocks: Object.fromEntries(page['service-body'].blocks.map((block, index) => [index, block])),
      },
    }));
    const result: SpawnSyncReturns<string> = checkEntries(root, COMPOSITION);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('plumbing service-body props-misfit blocks');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a source paragraph cannot be certified by a truncated substring', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extracted-truncation-'));
  try {
    cpSync(join(EXTRACTED_ENTRIES, 'page-data/services'), root, { recursive: true });
    const file: string = join(root, 'plumbing.json');
    const page: RecordedPage = JSON.parse(readFileSync(file, 'utf8')) as RecordedPage;
    writeFileSync(file, JSON.stringify({
      ...page,
      'service-body': {
        ...page['service-body'],
        blocks: page['service-body'].blocks.map((block, index) =>
          index === 0 ? { ...block, content: 'Spine Plumbing' } : block),
      },
    }));
    const result: SpawnSyncReturns<string> = checkEntries(root, COMPOSITION);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('EVIDENCE plumbing service-body unbound-unit');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('CUSTOM entries are read from the documented sections envelope', () => {
  const root: string = mkdtempSync(join(tmpdir(), 'extracted-custom-'));
  try {
    const data: string = join(root, 'data');
    cpSync(join(EXTRACTED_ENTRIES, 'page-data/services'), data, { recursive: true });
    for (const slug of ['plumbing', 'drain-cleaning']) {
      const file: string = join(data, slug + '.json');
      const page: RecordedPage = JSON.parse(readFileSync(file, 'utf8')) as RecordedPage;
      writeFileSync(file, JSON.stringify({ sections: page }));
    }
    const template: TemplateComposition = JSON.parse(readFileSync(COMPOSITION, 'utf8')) as TemplateComposition;
    const composition: string = join(root, 'composition.json');
    writeFileSync(composition, JSON.stringify({
      $schema: 'composition-v1',
      sections: template.contentArea.sections.map(({ content_mapping, ...section }) => ({
        ...section,
        content_source: content_mapping,
      })),
    }));
    const result: SpawnSyncReturns<string> = checkEntries(data, composition);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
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
        '--data', join(extraction, 'data/page.json'), '--writer', join(extraction, 'writer'),
        '--writer-manifest', join(extraction, 'writer-manifest.yaml'),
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
