// Clears a CAPTCHA stop: moves <run>/stop.yaml to <run>/stops/<at>.yaml when present.
//
// Usage: bun clear-stop.ts --run <dir>
// Prints `kind: <kind>` from reads-plan.yaml and `cleared: <stops path or none>`. Exit 2 on bad usage.
import { existsSync, mkdirSync, renameSync } from 'fs';
import * as path from 'path';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { readPlan, readStop, runReadsCli, stopFile } from './competition-reads';

if (import.meta.main) {
  runReadsCli('clear-stop', ['run'] as const, (args) => {
    const run = resolveRepoPathField(args.run);
    const plan = readPlan(run);
    const target = existsSync(stopFile(run)) ? path.join(run, 'stops', `${readStop(run).at.replaceAll(':', '-')}.yaml`) : null;
    if (target !== null) {
      mkdirSync(path.dirname(target), { recursive: true });
      renameSync(stopFile(run), target);
    }
    return [`kind: ${plan.kind}`, `cleared: ${target ?? 'none'}`];
  });
}
