import { provisionRepository } from "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-offer-join-u7/.claude/skills/dev-cf-workers-deploy/scripts/libraries/repo-provision";

const result = await provisionRepository({
  owner: "Tamdoma",
  name: "emdash-offer-join-u7",
  project_root: process.argv[2] as string,
  production_branch: "main",
  github_token: process.env["TAMDOMA_GITHUB_REPO_TOKEN"] as string,
  dry_run: false,
  policy: { mode: "create-then-read-id", visibility: "private" },
});
console.log(JSON.stringify(result));
