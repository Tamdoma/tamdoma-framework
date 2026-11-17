// Writes digests.yaml (what the model reads: opaque page ids, no rank) and reads.yaml (usable pages per read and side)
// from the saved content-parsing responses beside the parse list; prints one THIN line per thin read.
// Usage: bun build-digests.ts --deliverables <dir> --project <name> [--defaults <json>]
import * as path from 'path';
import { toYaml } from '../../arch-research-keywords/scripts/keyword-research';
import { EVIDENCE_FILES, digestPages, evidenceDir, readCounts, readDefaults, readParseList, runEvidenceCli, writeEvidence } from './wireframe-evidence';

runEvidenceCli('build-digests', ['deliverables', 'project'], ['defaults'], (args) => {
  const defaults = readDefaults(args.defaults);
  const dir = evidenceDir(args.deliverables, args.project);
  const list = readParseList(path.join(dir, EVIDENCE_FILES.parseList));
  const digests = digestPages(dir, list, defaults);
  const reads = readCounts(list, digests, defaults);
  writeEvidence(dir, { [EVIDENCE_FILES.digests]: toYaml({ digests }), [EVIDENCE_FILES.reads]: toYaml({ reads }) });
  const min = defaults.thin_min_usable_page1.value;
  return [
    ...reads.filter((read) => read.thin).map((read) => `THIN ${read.read} ${read.usable_page1} usable page-1 pages, below ${min}`),
    `DIGESTS ${digests.length} pages, ${digests.filter((digest) => digest.usable).length} usable: ${dir}`
  ];
});
