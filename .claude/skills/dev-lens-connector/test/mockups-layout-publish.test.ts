import { expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { publishPages, type PublishPage } from '../scripts/stage-publish-set';

// Round-1 Lens staging under the one mockups layout: the flat mockups dir
// halts naming deliverables/design/mockups/<project>/; a project dir stages
// its planned designs.

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function withWorkspace(run: (workspace: string, state: string) => void): void {
  const root: string = mkdtempSync(join(tmpdir(), 'mockups-layout-publish-'));
  try {
    run(join(root, '.spec', 'workspaces', 'website'), join(root, 'missing-state.md'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('round 1 on the flat mockups dir halts naming deliverables/design/mockups/<project>/', (): void => {
  withWorkspace((workspace: string, state: string): void => {
    const flat: string = join(workspace, 'deliverables', 'design', 'mockups');
    write(join(flat, 'variant-01.html'), '<html><body>flat</body></html>');
    let message: string = '';
    try {
      publishPages(flat, 1, undefined, state);
    } catch (error: unknown) {
      if (!(error instanceof Error) || (error as Error & { code?: string }).code !== 'MOCKUPS_FLAT_DIR') throw error;
      message = error.message;
    }
    expect(message).toContain('deliverables/design/mockups/<project>/');
  });
});

test('round 1 in mockups/<project>/ stages the planned designs', (): void => {
  withWorkspace((workspace: string, state: string): void => {
    const project: string = join(workspace, 'deliverables', 'design', 'mockups', 'proj');
    write(join(project, 'variant-01.html'), '<html><body>project</body></html>');
    write(join(workspace, 'context', 'design', 'proj', 'unit-specs', '_variant-assignments.yaml'), 'variants:\n  - {id: variant-01, path: variant-01.html}\n');
    const pages: PublishPage[] = publishPages(project, 1, undefined, state);
    expect(pages.map((page: PublishPage): string => page.servedPath)).toEqual(['variant-01.html']);
  });
});
