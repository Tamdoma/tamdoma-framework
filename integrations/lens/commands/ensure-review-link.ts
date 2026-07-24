import type { IntegrationCommand } from '../../_internal/types';
import {
  LensHttpError,
  exchangeLensPartnerSession,
  getLensProjectId,
  lensProjectRoute,
  lensProvisioningRequestJson,
  writeLensCommandArtifact
} from '../shared';
import type { LensReviewLink } from '../shared';

function normalizeStartUrl(value: string): string {
  const url = new URL(value.trim());
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  return `${url.origin}${pathname}${url.search}`;
}

function selectSingleActiveReviewLink(reviewLinks: LensReviewLink[], normalizedTarget: string): LensReviewLink | undefined {
  const matches = reviewLinks.filter(
    (link) => link.status === 'active'
      && link.startUrl !== null
      && link.url !== null
      && normalizeStartUrl(link.startUrl) === normalizedTarget
  );
  if (matches.length > 1) {
    throw new Error(
      `REVIEW_LINK_DUPLICATE_MATCH: found ${matches.length} active Lens review links for normalized start URL ${normalizedTarget}; revoke duplicates before retrying`
    );
  }
  return matches[0];
}

const ensureReviewLink: IntegrationCommand = async (ctx) => {
  const startUrl = typeof ctx.args['start-url'] === 'string' ? ctx.args['start-url'].trim() : '';
  if (!startUrl) {
    throw new Error('ensure-review-link requires --start-url <url>');
  }
  const label = typeof ctx.args.label === 'string' ? ctx.args.label.trim() : '';

  const projectId = getLensProjectId(ctx.profile, ctx.settings, ctx.envValues);
  const agentToken = await exchangeLensPartnerSession(ctx, ['review-links.read', 'review-links.write']);
  const session = { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken };
  const route = lensProjectRoute(projectId, '/review-links');

  const normalizedTarget = normalizeStartUrl(startUrl);
  const listed = await lensProvisioningRequestJson<{ reviewLinks: LensReviewLink[] }>(session, 'GET', route);
  const match = selectSingleActiveReviewLink(listed.reviewLinks, normalizedTarget);

  if (match) {
    console.log(`Reusing active Lens review link ${match.id} for ${match.startUrl}: ${match.url}`);
    const result = {
      ok: true,
      action: 'ensure-review-link',
      created: false,
      projectId,
      reviewLinkId: match.id,
      url: match.url,
      startUrl: match.startUrl,
      label: match.label
    };
    const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-review-link', result);
    return { ...result, artifact: jsonPath };
  }

  let createdPayload: { reviewLinkId: string; url: string };
  try {
    createdPayload = await lensProvisioningRequestJson<{ reviewLinkId: string; url: string }>(
      session,
      'POST',
      route,
      { startUrl, ...(label ? { label } : {}) }
    );
  } catch (error) {
    if (error instanceof LensHttpError && error.code === 'START_URL_NOT_ALLOWED') {
      throw new Error(
        `${error.message} — the start URL must live inside one of the project's allowed hosts; run ensure-mockup-host, refresh-mockup-host, and ensure-domain first`
      );
    }
    throw error;
  }

  console.log(`Created Lens review link ${createdPayload.reviewLinkId} for ${startUrl}: ${createdPayload.url}`);
  const result = {
    ok: true,
    action: 'ensure-review-link',
    created: true,
    projectId,
    reviewLinkId: createdPayload.reviewLinkId,
    url: createdPayload.url,
    startUrl,
    label: label || null
  };
  const { jsonPath } = await writeLensCommandArtifact(ctx.artifactDir, 'ensure-review-link', result);
  return { ...result, artifact: jsonPath };
};

export default ensureReviewLink;
