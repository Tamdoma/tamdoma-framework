// Builds phrases.yaml from the plan, the checked groups and every saved DataForSEO answer.
//
// Usage: bun build-phrases.ts --plan <file> --candidates <file> --groups <file> --answers <dir> --out <dir>
// Writes <out>/phrases.yaml atomically: services by grouped volume, offices by total, office home and city pages,
// the plan's geo areas, pinned head terms from plan.pins, and on the local route one main keyword per service (main_keywords).
// A homepage_only plan reads neither candidates nor groups: services keep record order and record phrases with no volume.
// Prints the unfit lines and one `region pick:` line when market regions exist.
// Exit 1 `build-phrases: <CODE>: <detail>` (GROUPS_INVALID, ANSWER_MISSING naming volume-tasks.json, MAIN_KEYWORD_MISSING naming the
// service and its main_keyword pin). Exit 2 on bad usage.
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { buildPhrases, checkGroups, noteLines, readAnswers, readCandidates, readPlan, readSettings, regionPickLines, runCli, toYaml, volumeMap, writeAtomic } from './keyword-research';

if (import.meta.main) {
  runCli('build-phrases', ['plan', 'candidates', 'groups', 'answers', 'out'] as const, [] as const, (args) => {
    const plan = readPlan(resolveRepoPathField(args.plan));
    const groups = plan.homepage_only === true ? null : checkGroups(plan, readCandidates(resolveRepoPathField(args.candidates)).terms, resolveRepoPathField(args.groups));
    const volumes = volumeMap(plan.homepage_only === true && plan.regions.length === 0 ? [] : readAnswers(resolveRepoPathField(args.answers), plan));
    const phrases = buildPhrases(plan, groups, volumes, readSettings());
    writeAtomic(path.join(resolveRepoPathField(args.out), 'phrases.yaml'), toYaml(phrases));
    return [`homepage: ${phrases.homepage.term}`, `pages: ${phrases.pages.length}`, ...regionPickLines(plan, phrases, volumes), ...noteLines(groups)];
  });
}
