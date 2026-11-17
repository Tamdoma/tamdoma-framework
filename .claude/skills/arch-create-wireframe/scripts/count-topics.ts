// Writes counts.yaml: per read and topic, the usable pages on each side holding the topic, punished, inconclusive and not_offered.
// Usage: bun count-topics.ts --deliverables <dir> --project <name> --topics <topic-map.yaml> --business <dir> --route <local|national|ecommerce> [--defaults <json>]
import * as path from 'path';
import { isRoute, toYaml } from '../../arch-research-keywords/scripts/keyword-research';
import { EVIDENCE_FILES, countTopics, evidenceDir, offeredMatcher, readDefaults, readDigests, readParseList, readTopicMap, runEvidenceCli, writeEvidence } from './wireframe-evidence';

runEvidenceCli('count-topics', ['deliverables', 'project', 'topics', 'business', 'route'], ['defaults'], (args, usage) => {
  if (!isRoute(args.route)) return usage('--route must be local, national or ecommerce');
  const defaults = readDefaults(args.defaults);
  const dir = evidenceDir(args.deliverables, args.project);
  const list = readParseList(path.join(dir, EVIDENCE_FILES.parseList));
  const digests = readDigests(path.join(dir, EVIDENCE_FILES.digests));
  const counts = countTopics(args.topics, list, digests, readTopicMap(args.topics), offeredMatcher(args.business, args.route), defaults);
  writeEvidence(dir, { [EVIDENCE_FILES.counts]: toYaml(counts) });
  return [`COUNTS ${counts.reads.reduce((sum: number, read) => sum + read.topics.length, 0)} topics over ${counts.reads.length} reads: ${dir}`];
});
