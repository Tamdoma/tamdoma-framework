export interface DeployInvocation {
  siteId: string;
  distPath: string;
}

export function recordDeploy(invocation: DeployInvocation): DeployInvocation {
  return invocation;
}
