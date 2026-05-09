import { DeploymentRun } from "../../../scripts/libraries/contracts";

type ProjectRecord = {
  name?: string;
};

export const ensureProject = async (run: DeploymentRun): Promise<void> => {
  if (run.dryRun) return;
  const projects = await run.wrangler.json<ProjectRecord[] | { result?: ProjectRecord[] }>(["pages", "project", "list", "--json"], "connectors/wrangler-project");
  const projectList = Array.isArray(projects) ? projects : projects.result ?? [];
  if (projectList.some((project) => project.name === run.projectName)) return;
  await run.wrangler.text(["pages", "project", "create", run.projectName, "--production-branch", "main"], "connectors/wrangler-project", "PROJECT_CREATE_FAILED");
};
