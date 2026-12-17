// Cuts the saved keyword-ideas answers to the per-area cap and lists the volume reads still needed.
//
// Usage: bun cut-ideas.ts --plan <file> --answers <dir> --out <dir>
// Writes <out>/candidates.yaml {terms} and <out>/volume-tasks.json ([] when no search-volume call is needed).
// A homepage_only plan writes terms: [] and volume tasks for the region phrases only.
// Prints `candidates: N` and `volume tasks: N`.
// Exit 1 `cut-ideas: ANSWER_MISSING: ...` when a planned ideas task has no saved answer. Exit 2 on bad usage.
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { cutIdeas, readAnswers, readPlan, readSettings, runCli, toYaml, writeAtomic } from './keyword-research';

if (import.meta.main) {
  runCli('cut-ideas', ['plan', 'answers', 'out'] as const, [] as const, (args) => {
    const plan = readPlan(resolveRepoPathField(args.plan));
    const answers = plan.homepage_only === true ? [] : readAnswers(path.resolve(resolveRepoPathField(args.answers)), plan);
    const cut = cutIdeas(plan, answers, readSettings());
    const out = path.resolve(resolveRepoPathField(args.out));
    writeAtomic(path.join(out, 'candidates.yaml'), toYaml(cut.candidates));
    writeAtomic(path.join(out, 'volume-tasks.json'), `${JSON.stringify(cut.volumeTasks, null, 2)}\n`);
    return [`candidates: ${cut.candidates.terms.length}`, `volume tasks: ${cut.volumeTasks.length}`];
  });
}
