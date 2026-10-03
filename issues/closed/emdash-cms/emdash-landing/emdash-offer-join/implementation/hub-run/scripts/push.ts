// ad hoc: the join "operator push checkpoint" using the same primitives end-offer uses. Arg: <projectDir>
import { pushProductionBranch, resolveTransportRemote } from "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision";
const projectDir = process.argv[2] as string;
const remote = await resolveTransportRemote({ account: {}, owner: "Tamdoma", name: "emdash-offer-join-u7", project_root: projectDir, production_branch: "main" });
const pushed = await pushProductionBranch({ project_root: projectDir, production_branch: "main", remote, dry_run: false });
console.log(JSON.stringify({ remoteMode: remote.mode, pushed }));
