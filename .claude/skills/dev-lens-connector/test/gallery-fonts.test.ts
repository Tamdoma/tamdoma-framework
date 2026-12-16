import { expect, test } from 'bun:test';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'node-html-parser';
import { parseFontDeliveryNote, type FontEntry, type FontNote } from '../../_shared/scripts/check-font-delivery';
import { generateGalleryHtml, parsePresentation, type GalleryPresentation } from '../scripts/generate-gallery';

const repo: string = process.cwd();
const skill: string = join(repo, '.claude/skills/dev-lens-connector');
const variants: string[] = ['variant-01-classic.html', 'variant-02-luxury.html'];
const presentation: GalleryPresentation = parsePresentation(
  JSON.parse(readFileSync(join(skill, 'fixtures/gallery/presentation.json'), 'utf8')),
  variants
);

function withFixture(run: (root: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'gallery-fonts-'));
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function runScript(script: string, args: string[]): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [join(repo, script), ...args], { encoding: 'utf8' });
}

test('gallery loads the recorded Google font stylesheet and rejects a missing delivery URL', (): void => {
  const recorded: string = readFileSync(join(repo, '.claude/workflow/scripts/recordings/variant-count-proofs/cases/mini-blueprint/plan/variant-03-counter-and-trade.html'), 'utf8');
  const note: FontNote = parseFontDeliveryNote(parse(recorded).querySelector('script#font-delivery')!.text, 'recorded variant');
  const google: FontEntry = note.fonts.find((entry: FontEntry): boolean => entry.source === 'google')!;
  const input: GalleryPresentation = parsePresentation({
    brand_tokens: { ...presentation.brand_tokens, font_family: `${google.family}, sans-serif` },
    font_delivery: note
  }, variants);
  const html: string = generateGalleryHtml(variants, 'Gallery', 1, input);
  expect(html).toContain(`@import url("${google.embed_url}");`);
  expect(html).not.toMatch(/<script\b/i);
  withFixture((root: string): void => {
    writeFileSync(join(root, 'index.html'), html);
    writeFileSync(join(root, '_font-delivery.json'), JSON.stringify(note));
    expect(runScript('.claude/skills/_shared/scripts/check-font-delivery.ts', ['--dir', root]).status).toBe(0);
    writeFileSync(join(root, '_font-delivery.json'), JSON.stringify({
      ...note,
      fonts: note.fonts.map((entry: FontEntry): FontEntry => entry.source === 'google' ? { ...entry, embed_url: null } : entry)
    }));
    const missing: SpawnSyncReturns<string> = runScript('.claude/skills/_shared/scripts/check-font-delivery.ts', ['--dir', root]);
    expect(missing.status).toBe(1);
    expect(missing.stdout).toContain('FONT_INPUT_MISSING');
    expect(missing.stdout).toContain(google.family);
  });
});

test('a system-font loop publish clears the previous gallery delivery note', (): void => {
  withFixture((root: string): void => {
    const source: string = join(root, 'variants');
    const staged: string = join(root, 'staged');
    const input: string = join(root, 'presentation.json');
    cpSync(join(skill, 'fixtures/gallery/variants'), source, { recursive: true });
    writeFileSync(join(source, '_variant-assignments.yaml'), 'variants:\n' + variants.map((file: string): string => `  - {path: ${file}}\n`).join(''));
    cpSync(join(skill, 'fixtures/gallery/presentation.json'), input);
    const generate: string = '.claude/skills/dev-lens-connector/scripts/generate-gallery.ts';
    expect(runScript(generate, ['--variants-dir', source, '--title', 'Gallery', '--round', '1', '--presentation', input]).status).toBe(0);
    expect(existsSync(join(source, '_font-delivery.json'))).toBe(true);
    cpSync(join(source, variants[0]), join(source, 'final.html'));
    const state: string = join(root, 'state.md');
    writeFileSync(state, `---\nselected_artifact_path: ${variants[0]}\n---\n`);
    writeFileSync(input, JSON.stringify({
      brand_tokens: { ...presentation.brand_tokens, font_family: 'ui-sans-serif, system-ui, sans-serif' }
    }));
    expect(runScript(generate, ['--variants-dir', source, '--title', 'Gallery', '--round', '2', '--state', state, '--presentation', input]).status).toBe(0);
    expect(runScript('.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts', ['--variants-dir', source, '--round', '2', '--state', state, '--out', staged]).status).toBe(0);
    expect(runScript('.claude/skills/_shared/scripts/check-font-delivery.ts', ['--dir', staged]).status).toBe(0);
    expect(existsSync(join(source, '_font-delivery.json'))).toBe(false);
    expect(existsSync(join(staged, '_font-delivery.json'))).toBe(false);
  });
});

test('an Arial gallery system stack needs no font note and uncovered brand families still fail', (): void => {
  withFixture((root: string): void => {
    const html: string = generateGalleryHtml(variants, 'Gallery', 1, {
      brand_tokens: { ...presentation.brand_tokens, font_family: 'Arial, sans-serif' }
    });
    writeFileSync(join(root, 'index.html'), html);
    expect(runScript('.claude/skills/_shared/scripts/check-font-delivery.ts', ['--dir', root]).status).toBe(0);
    writeFileSync(join(root, 'index.html'), generateGalleryHtml(variants, 'Gallery', 1, {
      brand_tokens: { ...presentation.brand_tokens, font_family: 'Fixture Sans, Arial, sans-serif' }
    }));
    const missing: SpawnSyncReturns<string> = runScript('.claude/skills/_shared/scripts/check-font-delivery.ts', ['--dir', root]);
    expect(missing.status).toBe(1);
    expect(missing.stdout).toContain('FONT_INPUT_MISSING family=Fixture Sans');
    expect(missing.stdout).not.toContain('family=Arial');
  });
});
