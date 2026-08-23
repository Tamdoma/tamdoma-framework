import * as fs from 'node:fs';
import * as path from 'node:path';
import { jsonObject, stringArray } from './json-values.ts';

export function resolvedKnipFiles(effectiveKnip: string, scriptsDir: string): string[] {
  const knip = jsonObject(fs.readFileSync(effectiveKnip, 'utf8'), 'effective knip');
  const patterns = [
    ...stringArray(knip.entry, 'effective knip entry'),
    ...stringArray(knip.project, 'effective knip project')
  ];
  const ignore = ['**/node_modules/**', ...stringArray(knip.ignore, 'effective knip ignore')];
  return [
    ...new Set(
      fs
        .globSync(patterns, { cwd: scriptsDir })
        .map((file) => file.replace(/\\/g, '/'))
        .filter((file) => !ignore.some((pattern) => path.matchesGlob(file, pattern)))
        .map((file) => path.resolve(scriptsDir, file))
    )
  ].sort();
}
