// Reads every evidence YAML present with its strict reader; parse-list.yaml is required.
// Usage: bun check-evidence.ts --deliverables <dir> --project <name>
import { existsSync } from 'fs';
import * as path from 'path';
import { EVIDENCE_FILES, evidenceDir, readCountsFile, readDigests, readParseList, readReadCounts, runEvidenceCli } from './wireframe-evidence';

const READERS: [string, (file: string) => unknown][] = [
  [EVIDENCE_FILES.digests, readDigests],
  [EVIDENCE_FILES.reads, readReadCounts],
  [EVIDENCE_FILES.counts, readCountsFile]
];

runEvidenceCli('check-evidence', ['deliverables', 'project'], [], (args) => {
  const dir = evidenceDir(args.deliverables, args.project);
  readParseList(path.join(dir, EVIDENCE_FILES.parseList));
  const present = READERS.filter(([name]) => existsSync(path.join(dir, name)));
  for (const [name, read] of present) read(path.join(dir, name));
  return [EVIDENCE_FILES.parseList, ...present.map(([name]) => name)].map((name: string) => `OK ${path.join(dir, name)}`);
});
