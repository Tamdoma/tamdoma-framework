// Cuts the saved keyword-ideas answers to the per-area cap and lists the volume reads still needed.
//
// Usage: bun cut-ideas.ts --plan <file> --answers <dir> --out <dir>
// Writes <out>/candidates.yaml {terms}, <out>/volume-tasks.json ([] when no search-volume call is needed) and
// <out>/geo-volume-tasks-<n>.json (at most geo_tasks_per_call main-term tasks each, one per resolved geo-area code).
// Prints `candidates: N`, `volume tasks: N`, then one `bun run integration dataforseo search-volume ...` command per geo file.
// Exit 1 `cut-ideas: ANSWER_MISSING: ...` when a planned ideas task has no saved answer. Exit 2 on bad usage.
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { type TaskFile, cutIdeas, geoTaskFiles, readAnswers, readPlan, readSettings, runCli, toYaml, writeAtomic } from './keyword-research';

if (import.meta.main) {
  runCli('cut-ideas', ['plan', 'answers', 'out'] as const, [] as const, (args) => {
    const plan = readPlan(resolveRepoPathField(args.plan));
    const settings = readSettings();
    const answers = path.resolve(resolveRepoPathField(args.answers));
    const cut = cutIdeas(plan, readAnswers(answers), settings);
    const out = path.resolve(resolveRepoPathField(args.out));
    const geoFiles = geoTaskFiles(plan, settings);
    writeAtomic(path.join(out, 'candidates.yaml'), toYaml(cut.candidates));
    writeAtomic(path.join(out, 'volume-tasks.json'), `${JSON.stringify(cut.volumeTasks, null, 2)}\n`);
    for (const file of geoFiles) writeAtomic(path.join(out, file.name), `${JSON.stringify(file.tasks, null, 2)}\n`);
    return [
      `candidates: ${cut.candidates.terms.length}`,
      `volume tasks: ${cut.volumeTasks.length}`,
      ...geoFiles.map(
        (file: TaskFile) =>
          `bun run integration dataforseo search-volume --input "${path.join(out, file.name)}" --out "${answers}" --max-cost ${settings.max_cost_usd_per_call.value}`
      )
    ];
  });
}
