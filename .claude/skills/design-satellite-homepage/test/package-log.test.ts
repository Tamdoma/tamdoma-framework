import { expect, test } from 'bun:test';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dump, load } from 'js-yaml';
import { evaluateAttempt, type UnitOutcome } from '../../_shared/scripts/unit-outcomes';

const SUBROUTINES: string = join(import.meta.dir, '..', 'subroutines');
const PACKAGE: string = join(import.meta.dir, '../../../workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1');

interface LogTemplate {
  skill: string;
  result: string;
  coverage: string;
  units: { unit_id: string; result: string; outputs: string[]; findings: string[] }[];
}

test('the instructed design and repair logs complete with every package file fingerprinted', (): void => {
  const root: string = mkdtempSync(join(tmpdir(), 'site-package-log-'));
  try {
    for (const relative of ['units/site-design.md', 'repairs/site-design-repair.md']) {
      const scenario: string = join(root, relative.replaceAll('/', '-'));
      const packageDir: string = join(scenario, 'site-design');
      mkdirSync(scenario);
      cpSync(PACKAGE, packageDir, { recursive: true });
      const files: string[] = readdirSync(packageDir, { recursive: true })
        .map((path: string): string => join(packageDir, path))
        .filter((path: string): boolean => statSync(path).isFile())
        .sort();
      const manifestPath: string = join(scenario, 'manifest.yaml');
      const packageManifest: string = join(packageDir, 'manifest.json');
      // Q1: the manifest unit path is output_dir-relative. '.' keeps the
      // output dir at the manifest's own directory, and the declared path
      // names the package manifest under it.
      writeFileSync(manifestPath, dump({
        blueprint: 'satellite-network-v2',
        output_dir: '.',
        units: [{ unit_id: 'site-1', unit_type: 'site', path: 'site-design/manifest.json', status: 'pending' }],
      }));
      const handoffPath: string = join(scenario, 'handoff.json');
      writeFileSync(handoffPath, JSON.stringify({
        id: 'site-design-log-1',
        skill: 'design-satellite-homepage',
        inputs: { manifest_path: manifestPath },
        work: { items: [{ unit_id: 'site-1', unit_type: 'site', path: packageManifest }] },
      }));
      const instructions: string = readFileSync(join(SUBROUTINES, relative), 'utf8');
      const template: string = instructions.split('```yaml\n---\n')[1].split('\n---\n```')[0];
      const log: LogTemplate = load(template) as LogTemplate;
      const outputs: string[] = log.units[0].outputs.flatMap((path: string): string[] =>
        path === '<design dir path>/<declared file path>'
          ? files.filter((file: string): boolean => file !== packageManifest)
          : [path.replace('<design dir path>', packageDir)]
      );
      const logPath: string = join(scenario, 'log.md');
      writeFileSync(logPath, '---\n' + dump({
        ...log,
        units: [{ ...log.units[0], unit_id: 'site-1', outputs }],
      }) + '---\n');
      const outcome: UnitOutcome = evaluateAttempt(handoffPath, logPath)[0];
      expect(outcome.disposition).toBe('complete');
      expect(Object.keys(outcome.artifact_revision).sort()).toEqual(files);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
