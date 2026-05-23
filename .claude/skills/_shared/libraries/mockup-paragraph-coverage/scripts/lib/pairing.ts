import { existsSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { CoverageHalt, type CoveragePair, type DesignMockupHandoff, type MockupMode, type WriterFile } from './types';

export function detectMockupMode(handoff: DesignMockupHandoff): MockupMode {
  const subroutines = handoff.subroutines ?? [];
  if (subroutines.includes('phases/whole-skill-page-mockups') || subroutines.includes('prep/page-planner')) return 'per-page-mockup';
  if (handoff.inputs.chosen_variant_path !== undefined && handoff.inputs.composition_maps_path !== undefined) return 'per-page-mockup';
  return 'variant-fan-out';
}

export function pairMockups(deliverableDir: string, writers: WriterFile[], mode: MockupMode): CoveragePair[] {
  const htmlFiles = readdirSync(deliverableDir)
    .filter((file) => file.endsWith('.html'))
    .map((file) => join(deliverableDir, file))
    .sort();

  if (mode === 'variant-fan-out') {
    for (const file of htmlFiles) {
      if (!/^variant-\d{2}-.*\.html$/.test(basename(file))) {
        throw new CoverageHalt('PAIRING_UNMATCHED_FILE', `${basename(file)} has no writer counterpart for variant fan-out mode`);
      }
    }
    return htmlFiles
      .map((file) => ({ mockup_file: file, writer_files: writers }));
  }

  const writerByPage = new Map(writers.map((writer) => [writer.page_id, writer]));
  return htmlFiles.map((file) => {
    const pageId = basename(file).replace(/\.html$/, '');
    const writer = writerByPage.get(pageId);
    if (writer === undefined) {
      throw new CoverageHalt('PAIRING_UNMATCHED_FILE', `${basename(file)} has no writer counterpart for per-page mockup mode`);
    }
    return { mockup_file: file, writer_files: [writer] };
  });
}

export function assertNoUnmatchedWriters(deliverableDir: string, writers: WriterFile[], mode: MockupMode): void {
  if (mode !== 'per-page-mockup') return;
  for (const writer of writers) {
    const htmlPath = join(deliverableDir, `${writer.page_id}.html`);
    if (!existsSync(htmlPath)) {
      throw new CoverageHalt('PAIRING_UNMATCHED_FILE', `${writer.file} has no mockup counterpart for per-page mockup mode`);
    }
  }
}
