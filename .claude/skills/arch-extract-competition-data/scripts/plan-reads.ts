// Plans the Google reads for one run from phrases.yaml.
//
// Usage: bun plan-reads.ts --phrases <file> --kind city|area --run <dir>
// Creates <run>/reads/, writes <run>/reads-plan.yaml atomically and never touches saved reads.
// Prints the counts, one `to-read <id>` line per planned read without a saved file and one `unread <id> <reason>` line each
// (service_limit, hub_term).
// Exit 1 `plan-reads: <CODE>: <detail>` (ROUTE_MISMATCH, PAGE_UNPLACED, COUNTRY_UNKNOWN). Exit 2 on bad usage.
import { mkdirSync } from 'fs';
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { readPhrases, readSettings, toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import { KINDS, type ReadKind, isSaved, planFile, planReads, refuseOtherLanguage, runReadsCli } from './competition-reads';

const isKind = (value: string): value is ReadKind => (KINDS as readonly string[]).includes(value);

if (import.meta.main) {
  runReadsCli('plan-reads', ['phrases', 'kind', 'run'] as const, (args, usage) => {
    const kind = isKind(args.kind) ? args.kind : usage(`--kind must be one of ${KINDS.join('|')}`);
    const run = resolveRepoPathField(args.run);
    const plan = planReads(readPhrases(resolveRepoPathField(args.phrases)), kind, readSettings());
    refuseOtherLanguage(run, plan);
    mkdirSync(path.join(run, 'reads'), { recursive: true });
    writeAtomic(planFile(run), toYaml(plan));
    const toRead = plan.reads.filter((read) => !isSaved(run, read.id));
    return [
      `planned ${plan.reads.length} saved ${plan.reads.length - toRead.length} to-read ${toRead.length} unread ${plan.unread.length}`,
      ...toRead.map((read) => `to-read ${read.id}`),
      ...plan.unread.map((read) => `unread ${read.id} ${read.reason}`)
    ];
  });
}
