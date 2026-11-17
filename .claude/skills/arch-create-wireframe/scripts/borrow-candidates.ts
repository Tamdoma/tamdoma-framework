// Finalize: lists the borrowed-ban candidates the finalize model picks from (AM3), one line per captcha-skipped or unread
// page and topic punished on an own-read page of the same stem: `BORROW_CANDIDATE <route> <topic> <banning>/<read pages> <reads>`.
// Runs after count-topics.ts. Operator overrides are applied at assembly, which refuses a pick of an operator topic.
// Usage: bun borrow-candidates.ts --evidence <E> [--defaults <json>]
import * as path from 'path';
import { readRouteFacts } from '../../_shared/libraries/wireframe/wireframe';
import { EVIDENCE_FILES, readCountsFile, readDefaults } from './wireframe-evidence';
import { type BorrowCandidate, borrowCandidates, runWireframeCli } from './wireframe-scripts';

runWireframeCli('borrow-candidates', ['evidence'], ['defaults'], (args) => {
  readDefaults(args.defaults);
  const pages = readRouteFacts(path.join(args.evidence, 'route-facts.yaml')).pages;
  const counts = readCountsFile(path.join(args.evidence, EVIDENCE_FILES.counts));
  const candidates = borrowCandidates(pages, counts, () => new Set<string>());
  return [
    ...candidates.map((entry: BorrowCandidate) => `BORROW_CANDIDATE ${entry.route} ${entry.topic} ${entry.banning_pages}/${entry.read_pages} ${entry.reads.join(',')}`),
    `BORROW_CANDIDATES ${candidates.length}: ${args.evidence}`
  ];
});
