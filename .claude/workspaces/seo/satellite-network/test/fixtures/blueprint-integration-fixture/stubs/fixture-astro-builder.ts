export function buildFixtureSite(siteId: string): { siteId: string; output: string } {
  return { siteId, output: `07-build/${siteId}/dist` };
}
