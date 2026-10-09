import { existsSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { ActiveArtifact } from '../../../../scripts/active-set';
import { CoverageHalt, type CoveragePair, type DesignMockupHandoff, type MockupMode, type WriterFile } from './types';

const VARIANT_FILE = /^variant-\d+-.*\.html$/;

export function detectMockupMode(handoff: DesignMockupHandoff): MockupMode {
  const subroutines = handoff.subroutines ?? [];
  if (subroutines.includes('phases/whole-skill-page-mockups') || subroutines.includes('prep/page-planner')) return 'per-page-mockup';
  if (handoff.inputs.chosen_variant_path !== undefined && handoff.inputs.composition_maps_path !== undefined) return 'per-page-mockup';
  if (handoff.inputs.chosen_variant_path !== undefined && handoff.inputs.annotations_path !== undefined) return 'mockup-refine';
  return 'variant-fan-out';
}

export function pairMockups(deliverableDir: string, writers: WriterFile[], mode: MockupMode, pages?: string[], artifacts?: ActiveArtifact[]): CoveragePair[] {
  if (mode === 'mockup-refine') {
    const finalFile = join(deliverableDir, 'final.html');
    if (!existsSync(finalFile)) {
      throw new CoverageHalt('PAIRING_UNMATCHED_FILE', 'final.html is missing for mockup-refine mode');
    }
    return [{ mockup_file: finalFile, writer_files: writers }];
  }

  if (mode === 'variant-fan-out' && artifacts !== undefined) {
    return artifacts.map((artifact) => {
      const file = join(deliverableDir, artifact.path);
      const name = basename(file);
      if (artifact.missing) {
        throw new CoverageHalt('PAIRING_UNMATCHED_FILE', `${name} is a declared active-set artifact with no output file`);
      }
      if (artifact.provenance === 'planned' && !VARIANT_FILE.test(name)) {
        throw new CoverageHalt('PAIRING_UNMATCHED_FILE', `${name} has no writer counterpart for variant fan-out mode`);
      }
      return { mockup_file: file, writer_files: writers };
    });
  }

  const htmlFiles = readdirSync(deliverableDir)
    .filter((file) => file.endsWith('.html'))
    .map((file) => join(deliverableDir, file))
    .sort();

  if (mode === 'variant-fan-out') {
    for (const file of htmlFiles) {
      if (!VARIANT_FILE.test(basename(file))) {
        throw new CoverageHalt('PAIRING_UNMATCHED_FILE', `${basename(file)} has no writer counterpart for variant fan-out mode`);
      }
    }
    return htmlFiles
      .map((file) => ({ mockup_file: file, writer_files: writers }));
  }

  const writerByPage = new Map(writers.map((writer) => [writer.page_id, writer]));
  return htmlFiles.flatMap((file) => {
    const pageId = basename(file).replace(/\.html$/, '');
    if (pages !== undefined && !pages.includes(pageId)) return [];
    const writer = writerByPage.get(pageId);
    if (writer === undefined) {
      throw new CoverageHalt('PAIRING_UNMATCHED_FILE', `${basename(file)} has no writer counterpart for per-page mockup mode`);
    }
    return [{ mockup_file: file, writer_files: [writer] }];
  });
}

export function assertNoUnmatchedWriters(deliverableDir: string, writers: WriterFile[], mode: MockupMode, pages?: string[]): void {
  if (mode !== 'per-page-mockup') return;
  for (const writer of writers) {
    if (pages !== undefined && !pages.includes(writer.page_id)) continue;
    const htmlPath = join(deliverableDir, `${writer.page_id}.html`);
    if (!existsSync(htmlPath)) {
      throw new CoverageHalt('PAIRING_UNMATCHED_FILE', `${writer.file} has no mockup counterpart for per-page mockup mode`);
    }
  }
}
