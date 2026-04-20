import type { IntegrationCommand } from '../../_internal/types';
import { lensRequestJson, writeLensArtifacts } from '../shared';

interface LensAnnotationsResponse {
  annotations: Array<{
    id: string;
    projectId: string;
    pageUrl: string;
    pageTitle: string | null;
    targetType: 'text' | 'element';
    target: Record<string, unknown>;
    comment: string;
    status: 'open' | 'resolved';
    createdAt: number;
    updatedAt: number;
    resolvedAt: number | null;
  }>;
  pageInfo: {
    nextCursor: string | null;
    limit: number;
  };
}

const pull: IntegrationCommand = async (ctx) => {
  const status = typeof ctx.args.status === 'string' ? ctx.args.status : 'open';
  const url = typeof ctx.args.url === 'string' ? ctx.args.url : null;

  const projectPayload = await lensRequestJson<{
    project: {
      id: string;
      name: string;
      primaryHost: string | null;
      openCount: number;
      annotationsUpdatedAt: number | null;
    };
  }>(ctx, 'GET', '/project');

  const annotations: LensAnnotationsResponse['annotations'] = [];
  let cursor: string | null = null;

  for (let page = 0; page < 200; page += 1) {
    const params = new URLSearchParams({
      status,
      limit: '200'
    });
    if (url) params.set('url', url);
    if (cursor) params.set('cursor', cursor);

    const payload = await lensRequestJson<LensAnnotationsResponse>(
      ctx,
      'GET',
      `/annotations?${params.toString()}`
    );
    annotations.push(...payload.annotations);
    cursor = payload.pageInfo.nextCursor;
    if (!cursor) break;
    if (page === 199) {
      throw new Error('Pagination guard triggered after 200 pages');
    }
  }

  const pulledAtMs = Date.now();
  const artifact = await writeLensArtifacts({
    artifactDir: ctx.artifactDir,
    profile: ctx.profile,
    pulledAtMs,
    project: projectPayload.project,
    filters: {
      status,
      url
    },
    annotations,
    source: {
      apiBaseUrl: ctx.baseUrl
    }
  });

  return {
    ok: true,
    action: 'pull',
    project: projectPayload.project,
    count: annotations.length,
    pulledAt: artifact.pulledAtIso,
    output: {
      json: artifact.jsonPath,
      markdown: artifact.markdownPath
    }
  };
};

export default pull;
