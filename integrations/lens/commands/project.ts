import type { IntegrationCommand } from '../../_internal/types';
import { lensRequestJson } from '../shared';

const project: IntegrationCommand = async (ctx) => {
  const payload = await lensRequestJson<{
    project: {
      id: string;
      name: string;
      primaryHost: string | null;
      openCount: number;
      annotationsUpdatedAt: number | null;
    };
  }>(ctx, 'GET', '/project');

  return {
    ok: true,
    action: 'project',
    project: payload.project
  };
};

export default project;
