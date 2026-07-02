import type { IntegrationCommand } from '../../_internal/types';
import { getLensProjectId, lensProjectRoute, lensRequestJson, parseLensProject } from '../shared';
import type { LensProjectResponse } from '../shared';

const project: IntegrationCommand = async (ctx) => {
  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const payload = await lensRequestJson<{ project: LensProjectResponse }>(
    ctx,
    'GET',
    lensProjectRoute(projectId)
  );

  return {
    ok: true,
    action: 'project',
    project: parseLensProject(payload.project)
  };
};

export default project;
