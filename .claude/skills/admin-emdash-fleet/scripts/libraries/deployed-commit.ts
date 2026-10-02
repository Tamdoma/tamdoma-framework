import { fleetHalt } from "./halt";

export type Build = {
  build_uuid: string;
  build_outcome: string | null;
  build_trigger_metadata: { commit_hash: string | null };
  running_on: string | null;
  stopped_on: string | null;
};

export type Deployment = { id: string; created_on: string; versions: Array<{ version_id: string; percentage: number }> };

export type DeployedCommit = { commit: string; build_id: string };

const unverified = (message: string, context: Record<string, string> = {}): never =>
  fleetHalt("DEPLOYED_COMMIT_UNVERIFIED", message, context);

const millis = (iso: string | null): number => (iso === null ? Number.NEGATIVE_INFINITY : Date.parse(iso));

const newest = <T>(items: T[], startedAt: (item: T) => number): T | undefined =>
  items.reduce<T | undefined>((best, item) => (best === undefined || startedAt(item) > startedAt(best) ? item : best), undefined);

export const newestDeployment = (deployments: Deployment[]): Deployment =>
  newest(deployments, (deployment) => millis(deployment.created_on)) ?? unverified("worker has no deployments");

export const servingVersionId = (deployment: Deployment): string => {
  const serving = deployment.versions.filter(({ percentage }) => percentage === 100);
  return serving.length === 1
    ? serving[0].version_id
    : unverified(`newest deployment ${deployment.id} does not serve exactly one version at 100%`, { deployment_id: deployment.id, version_count: String(deployment.versions.length) });
};

export const resolveDeployedCommit = (builds: Build[], deployments: Deployment[]): DeployedCommit => {
  const build =
    newest(
      builds.filter((candidate) => candidate.build_outcome === "success"),
      (candidate) => millis(candidate.running_on),
    ) ?? unverified("no successful Build");
  const buildId = build.build_uuid;
  const commit = build.build_trigger_metadata.commit_hash ?? unverified("newest successful Build has no commit_hash", { build_id: buildId });
  const deployment = newestDeployment(deployments);
  const created = millis(deployment.created_on);
  if (build.running_on === null || build.stopped_on === null || created < millis(build.running_on) || created > millis(build.stopped_on)) {
    return unverified("newest deployment is outside the newest successful Build's run window", {
      build_id: buildId,
      deployment_id: deployment.id,
      deployment_created_on: deployment.created_on,
      running_on: build.running_on ?? "null",
      stopped_on: build.stopped_on ?? "null",
    });
  }
  return { commit, build_id: buildId };
};
