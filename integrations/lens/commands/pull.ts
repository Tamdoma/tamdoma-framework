import type { IntegrationCommand } from '../../_internal/types';
import {
  getLensProjectId,
  lensClientImages,
  lensProjectRoute,
  lensRequestJson,
  parseLensAnnotation,
  parseLensProject,
  writeLensArtifacts
} from '../shared';
import type { LensAnnotationResponse, LensProjectResponse } from '../shared';

const pull: IntegrationCommand = async (ctx) => {
  const status = typeof ctx.args.status === 'string' ? ctx.args.status : 'open';
  const url = typeof ctx.args.url === 'string' ? ctx.args.url : null;
  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);

  const projectPayload = await lensRequestJson<{ project: LensProjectResponse }>(
    ctx,
    'GET',
    lensProjectRoute(projectId)
  );
  const project = parseLensProject(projectPayload.project);

  const params = new URLSearchParams({ status });
  if (url) params.set('url', url);

  const annotationsPayload = await lensRequestJson<{ annotations: LensAnnotationResponse[] }>(
    ctx,
    'GET',
    lensProjectRoute(projectId, `/annotations?${params.toString()}`)
  );
  const annotations = annotationsPayload.annotations.map(parseLensAnnotation);
  const clientImages = annotations.flatMap((annotation) => {
    const entry = lensClientImages(annotation);
    return entry === null ? [] : [entry];
  });

  const pulledAtMs = Date.now();
  const artifact = await writeLensArtifacts({
    artifactDir: ctx.artifactDir,
    profile: ctx.profile,
    pulledAtMs,
    project,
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
    project,
    count: annotations.length,
    clientImages,
    pulledAt: artifact.pulledAtIso,
    output: {
      json: artifact.jsonPath,
      markdown: artifact.markdownPath
    }
  };
};

export default pull;
