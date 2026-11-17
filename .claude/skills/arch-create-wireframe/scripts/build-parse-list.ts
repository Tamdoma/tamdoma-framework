// Writes parse-list.yaml and content-parsing-tasks.json for the reads a page plan names; prints one line per omitted rank.
// Usage: bun build-parse-list.ts --plan <page-plan.yaml> --competition <reads run dir> --marks <competitors.yaml> --deliverables <dir> --project <name> [--defaults <json>]
import { toYaml } from '../../arch-research-keywords/scripts/keyword-research';
import { EVIDENCE_FILES, buildParseList, evidenceDir, readDefaults, runEvidenceCli, writeEvidence } from './wireframe-evidence';

runEvidenceCli('build-parse-list', ['plan', 'competition', 'marks', 'deliverables', 'project'], ['defaults'], (args) => {
  const defaults = readDefaults(args.defaults);
  const { list, omitted, notParsed } = buildParseList(args.plan, args.competition, args.marks, defaults);
  const dir = evidenceDir(args.deliverables, args.project);
  writeEvidence(dir, {
    [EVIDENCE_FILES.parseList]: toYaml(list),
    [EVIDENCE_FILES.tasks]: `${JSON.stringify(list.pages.map((page) => ({ url: page.url })), null, 2)}\n`
  });
  return [
    ...omitted.map((ref) => `OMITTED ${ref.read} position ${ref.position} ${ref.url}`),
    ...notParsed.map((read: string) => `NOT_PARSED ${read} failed`),
    `PARSE_LIST ${list.reads.length} reads, ${list.index.length} references, ${list.pages.length} pages: ${dir}`
  ];
});
