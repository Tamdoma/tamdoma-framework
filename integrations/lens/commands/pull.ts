import type { IntegrationCommand } from '../../_internal/types';
import {
  LENS_ANNOTATIONS_PAGE_CAP,
  LensPullError,
  getLensProjectId,
  lensClientImages,
  lensProjectRoute,
  lensRequestJson,
  parseLensAnnotation,
  parseLensProject,
  writeLensArtifacts
} from '../shared';
import type { LensAnnotation, LensAnnotationResponse, LensProject, LensProjectResponse } from '../shared';

type ListStatus = 'open' | 'resolved';

const pull: IntegrationCommand = async (ctx) => {
  const requestedStatus = typeof ctx.args.status === 'string' ? ctx.args.status : null;
  if (requestedStatus !== null && requestedStatus !== 'open' && requestedStatus !== 'resolved') {
    throw new LensPullError({
      code: 'LENS_PULL_INVALID_STATUS',
      message: `Invalid --status "${requestedStatus}": expected "open", "resolved", or no --status`,
      invalidStatus: requestedStatus
    });
  }
  const url = typeof ctx.args.url === 'string' ? ctx.args.url : null;
  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);

  const fetchProject = async (): Promise<LensProject> => {
    const projectPayload = await lensRequestJson<{ project: LensProjectResponse }>(
      ctx,
      'GET',
      lensProjectRoute(projectId)
    );
    return parseLensProject(projectPayload.project);
  };

  const fetchAnnotations = async (status: ListStatus): Promise<LensAnnotation[]> => {
    const params = new URLSearchParams({ status });
    if (url) params.set('url', url);

    const annotationsPayload = await lensRequestJson<{ annotations: LensAnnotationResponse[] }>(
      ctx,
      'GET',
      lensProjectRoute(projectId, `/annotations?${params.toString()}`)
    );
    if (annotationsPayload.annotations.length >= LENS_ANNOTATIONS_PAGE_CAP) {
      throw new LensPullError({
        code: 'LENS_PULL_PAGE_CAP',
        message: `Lens annotations list for status "${status}" returned ${annotationsPayload.annotations.length} rows, the Lens page cap (${LENS_ANNOTATIONS_PAGE_CAP}); the list may be truncated`,
        listStatus: status,
        cap: LENS_ANNOTATIONS_PAGE_CAP
      });
    }
    return annotationsPayload.annotations.map(parseLensAnnotation);
  };

  const project = await fetchProject();

  let annotations: LensAnnotation[];
  let filtersStatus: string;
  if (requestedStatus === null) {
    const open = await fetchAnnotations('open');
    const resolved = await fetchAnnotations('resolved');
    const secondProject = await fetchProject();
    if (secondProject.annotationsUpdatedAt !== project.annotationsUpdatedAt) {
      throw new LensPullError({
        code: 'LENS_PULL_STAMP_MISMATCH',
        message: `Project annotations_updated_at changed during pull: ${project.annotationsUpdatedAt} != ${secondProject.annotationsUpdatedAt}`,
        annotationsUpdatedAtFirst: project.annotationsUpdatedAt,
        annotationsUpdatedAtSecond: secondProject.annotationsUpdatedAt
      });
    }
    annotations = [...open, ...resolved];
    filtersStatus = 'all';
  } else {
    annotations = await fetchAnnotations(requestedStatus);
    filtersStatus = requestedStatus;
  }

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
      status: filtersStatus,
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
