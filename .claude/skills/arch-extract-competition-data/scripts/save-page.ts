// Saves one results page of a planned read from the 4 javascript_tool outputs on stdin, one per line, then prints the wait-next command, which waits the settings pause.
//
// Usage: bun save-page.ts --run <dir> --read <id> --page 1|2 <<'RAW' ... RAW
// A {"b":1} line writes <run>/stop.yaml, saves nothing for that page, prints the STOP line and exits 3.
// A page-1 failure writes the failed read at once. Page 1 ok waits in <run>/pending/<id>.json; page 2 writes the read.
// A line whose checksum does not match what its page script printed saves nothing: exit 1 RAW_INVALID, so the reader pastes again.
// Exit 1 `save-page: <CODE>: <detail>` (READ_UNKNOWN, PENDING_MISSING, PENDING_INVALID, RAW_INVALID, NOT_MOBILE). Exit 2 on bad usage.
import { existsSync, mkdirSync, readFileSync, rmSync } from 'fs';
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { toYaml, writeAtomic } from '../../arch-research-keywords/scripts/keyword-research';
import {
  CompetitionReadsError,
  type LinkTitle,
  type PageOutcome,
  type PlannedRead,
  type ReadKind,
  type ReadOutcome,
  buildRead,
  nextCommand,
  nextStep,
  pageOutcome,
  pendingFile,
  plannedRead,
  readFile,
  readPlan,
  runReadsCli,
  stopFile
} from './competition-reads';

const writeFileIn = (file: string, content: string): void => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeAtomic(file, content);
};

function checked(outcome: PageOutcome, read: PlannedRead, page: 1 | 2): Exclude<PageOutcome, { type: 'mismatch' } | { type: 'desktop' }> {
  if (outcome.type === 'mismatch')
    throw new CompetitionReadsError('RAW_INVALID', `${read.id} page ${page}: checksum mismatch; paste the 4 javascript_tool outputs again unchanged`);
  if (outcome.type === 'desktop')
    throw new CompetitionReadsError('NOT_MOBILE', `${read.id} page ${page}: page width ${outcome.width ?? 'missing'}, not an iPhone 16 page; turn iPhone 16 emulation back on and rerun this read`);
  return outcome;
}

function pageTwoOutcome(run: string, kind: ReadKind, read: PlannedRead, raw: string): ReadOutcome | null {
  const pending = pendingFile(run, read.id);
  if (!existsSync(pending)) throw new CompetitionReadsError('PENDING_MISSING', `${pending}: page 1 of "${read.id}" is not saved`);
  const first = pageOutcome(kind, read.place, 1, readFileSync(pending, 'utf8'));
  if (first.type !== 'page') throw new CompetitionReadsError('PENDING_INVALID', `${pending}: page 1 of "${read.id}" does not parse as an ok page`);
  const second = checked(pageOutcome(kind, read.place, 2, raw), read, 2);
  if (second.type === 'blocked') return null;
  // Mobile page 2 repeats a few page-1 results; drop a page-2 link already on page 1 (link and title together) before positions are built.
  const seen = new Set(first.results.map(([link, title]: LinkTitle) => JSON.stringify([link, title])));
  return second.type === 'failed'
    ? { status: 'failed', failure: second.failure }
    : { status: 'ok', footer: first.footer, pages: [first.results, second.results.filter(([link, title]: LinkTitle) => !seen.has(JSON.stringify([link, title])))] };
}

if (import.meta.main) {
  runReadsCli('save-page', ['run', 'read', 'page'] as const, (args, usage) => {
    const page = args.page === '1' ? 1 : args.page === '2' ? 2 : usage('--page must be 1 or 2');
    const run = resolveRepoPathField(args.run);
    const plan = readPlan(run);
    const read = plannedRead(plan, args.read);
    const raw = readFileSync(0, 'utf8').trim();
    const at = new Date().toISOString();
    const first = page === 1 ? checked(pageOutcome(plan.kind, read.place, 1, raw), read, 1) : null;
    if (first?.type === 'page') writeFileIn(pendingFile(run, read.id), raw);
    const outcome: ReadOutcome | null = first === null ? pageTwoOutcome(run, plan.kind, read, raw) : first.type === 'failed' ? { status: 'failed', failure: first.failure } : null;
    const blocked = first === null ? outcome === null : first.type === 'blocked';
    if (blocked) {
      writeFileIn(stopFile(run), toYaml({ read: read.id, page, at }));
      console.log(nextStep(run));
      process.exit(3);
    }
    if (outcome !== null) {
      writeFileIn(readFile(run, read.id), toYaml(buildRead(read, plan.kind, outcome, at)));
      rmSync(pendingFile(run, read.id), { force: true });
    }
    return [nextCommand(run)];
  });
}
