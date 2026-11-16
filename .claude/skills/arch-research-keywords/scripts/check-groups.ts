// Checks the model's term groups against the plan and the candidates, and the local route's provider map.
//
// Usage: bun check-groups.ts --plan <file> --candidates <file> --groups <file>
// Exit 0 printing `ok`. Exit 1 `check-groups: GROUPS_INVALID: <term or key>: <detail>`. Exit 2 on bad usage.
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import { checkGroups, readCandidates, readPlan, readYamlFile, runCli } from './keyword-research';

if (import.meta.main) {
  runCli('check-groups', ['plan', 'candidates', 'groups'] as const, [] as const, (args) => {
    checkGroups(
      readPlan(resolveRepoPathField(args.plan)),
      readCandidates(resolveRepoPathField(args.candidates)).terms,
      readYamlFile(resolveRepoPathField(args.groups))
    );
    return ['ok'];
  });
}
