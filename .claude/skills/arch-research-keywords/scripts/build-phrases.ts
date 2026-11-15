// Builds phrases.yaml from the plan, the checked groups and every saved DataForSEO answer.
//
// Usage: bun build-phrases.ts --plan <file> --candidates <file> --groups <file> --answers <dir> --out <dir>
// Writes <out>/phrases.yaml atomically and prints the unfit, refused region and unresolved town lines.
// Exit 1 `build-phrases: <CODE>: <detail>` (GROUPS_INVALID, ANSWER_MISSING). Exit 2 on bad usage.
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { buildPhrases, checkGroups, noteLines, readAnswers, readCandidates, readPlan, readSettings, readYamlFile, runCli, toYaml, volumeMap, writeAtomic } from './keyword-research';

if (import.meta.main) {
  runCli('build-phrases', ['plan', 'candidates', 'groups', 'answers', 'out'] as const, [] as const, (args) => {
    const plan = readPlan(resolveRepoPathField(args.plan));
    const groups = checkGroups(plan, readCandidates(resolveRepoPathField(args.candidates)).terms, readYamlFile(resolveRepoPathField(args.groups)));
    const phrases = buildPhrases(plan, groups, volumeMap(readAnswers(resolveRepoPathField(args.answers))), readSettings());
    writeAtomic(path.join(resolveRepoPathField(args.out), 'phrases.yaml'), toYaml(phrases));
    return [`homepage: ${phrases.homepage.term}`, `pages: ${phrases.pages.length}`, ...noteLines(plan, groups)];
  });
}
