import fs from 'node:fs/promises';
import path from 'node:path';
import { describeHttpError } from '../_internal/errors';
import type { ExchangePayloadBuilderInput, IntegrationContext, ResolveArtifactIdInput } from '../_internal/types';

type AnnotationStatus = 'open' | 'resolved';

interface LensAnnotation {
  id: string;
  pageUrl: string;
  pageTitle: string | null;
  targetType: 'text' | 'element';
  target: Record<string, unknown>;
  comment: string;
  status: AnnotationStatus;
  createdAt: number;
  updatedAt: number;
  resolvedAt: number | null;
}

interface LensProject {
  id: string;
  name: string;
  primaryHost: string | null;
  openCount: number;
  annotationsUpdatedAt: number | null;
}

function normalizePath(basePath: string, suffix: string): string {
  const left = basePath.replace(/\/+$/, '');
  const right = suffix.startsWith('/') ? suffix : `/${suffix}`;
  return `${left}${right}`;
}

function getProjectIdEnvName(profile: string, appConfig: Record<string, unknown>): string {
  const raw = appConfig.project_id_env;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim();
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const value = (raw as Record<string, unknown>)[profile];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  throw new Error(`Lens app config is missing app.project_id_env for profile "${profile}"`);
}

export function getLensProjectId(profile: string, appConfig: Record<string, unknown>, envValues: Record<string, string>): string {
  const envName = getProjectIdEnvName(profile, appConfig);
  const value = envValues[envName];
  if (!value || !value.trim()) {
    throw new Error(`Missing required Lens project id env var: ${envName}`);
  }
  return value.trim();
}

export function resolveLensArtifactId(input: ResolveArtifactIdInput): string {
  return getLensProjectId(input.profile, input.appConfig, input.envValues);
}

export function buildLensExchangePayload(input: ExchangePayloadBuilderInput): Record<string, unknown> {
  return {
    projectId: getLensProjectId(input.profile, input.appConfig, input.envValues),
    projectApiKey: input.apiKey,
    requestedScopes: input.scopes,
    ttlSec: 900
  };
}

export async function lensRequestJson<T>(
  ctx: Pick<IntegrationContext, 'baseUrl' | 'basePath' | 'agentToken'>,
  method: string,
  route: string,
  body?: Record<string, unknown>
): Promise<T> {
  const headers: Record<string, string> = {};
  if (ctx.agentToken) {
    headers.authorization = `Bearer ${ctx.agentToken}`;
  }
  if (body) {
    headers['content-type'] = 'application/json';
  }

  const response = await fetch(`${ctx.baseUrl}${normalizePath(ctx.basePath, route)}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    throw new Error(await describeHttpError(response));
  }

  return response.json() as Promise<T>;
}

function formatTargetSummary(targetType: string, target: Record<string, unknown>): string {
  if (targetType === 'text' && typeof target.quote === 'string' && target.quote.trim()) {
    return target.quote.trim();
  }
  if (targetType === 'element' && typeof target.selector === 'string' && target.selector.trim()) {
    return target.selector.trim();
  }
  if (typeof target.text === 'string' && target.text.trim()) {
    return target.text.trim();
  }
  return 'No target summary available';
}

function groupAnnotations(annotations: LensAnnotation[]): Map<string, LensAnnotation[]> {
  const grouped = new Map<string, LensAnnotation[]>();
  for (const annotation of annotations) {
    const bucket = grouped.get(annotation.pageUrl) ?? [];
    bucket.push(annotation);
    grouped.set(annotation.pageUrl, bucket);
  }
  for (const entries of grouped.values()) {
    entries.sort((left, right) => {
      if (left.status !== right.status) {
        return left.status === 'open' ? -1 : 1;
      }
      return right.updatedAt - left.updatedAt;
    });
  }
  return grouped;
}

export function buildLensMarkdown(params: {
  profile: string;
  pulledAtIso: string;
  project: LensProject;
  filters: { status: string; url: string | null };
  annotations: LensAnnotation[];
}): string {
  const lines: string[] = [
    '# Lens Annotation Snapshot',
    '',
    `- Project: ${params.project.name} (${params.project.id})`,
    `- Profile: ${params.profile}`,
    `- Pulled at: ${params.pulledAtIso}`,
    `- Status filter: ${params.filters.status}`,
    `- URL filter: ${params.filters.url ?? 'none'}`,
    ''
  ];

  const groups = groupAnnotations(params.annotations);
  for (const [pageUrl, annotations] of groups.entries()) {
    lines.push(`## ${pageUrl}`);
    lines.push('');
    for (const annotation of annotations) {
      lines.push(`### ${annotation.id}`);
      lines.push(`- Status: ${annotation.status}`);
      lines.push(`- Target: ${formatTargetSummary(annotation.targetType, annotation.target)}`);
      lines.push(`- Comment: ${annotation.comment}`);
      lines.push(`- Created: ${new Date(annotation.createdAt).toISOString()}`);
      lines.push(`- Updated: ${new Date(annotation.updatedAt).toISOString()}`);
      if (annotation.resolvedAt) {
        lines.push(`- Resolved: ${new Date(annotation.resolvedAt).toISOString()}`);
      }
      lines.push('');
    }
  }

  if (params.annotations.length === 0) {
    lines.push('No annotations matched the current filters.');
  }

  return lines.join('\n');
}

export async function writeLensArtifacts(params: {
  artifactDir: string;
  profile: string;
  pulledAtMs: number;
  project: LensProject;
  filters: { status: string; url: string | null };
  annotations: LensAnnotation[];
  source: { apiBaseUrl: string };
}): Promise<{ jsonPath: string; markdownPath: string; pulledAtIso: string }> {
  const pulledAtIso = new Date(params.pulledAtMs).toISOString();
  const snapshot = {
    pulledAtMs: params.pulledAtMs,
    pulledAtIso,
    profile: params.profile,
    source: params.source,
    project: params.project,
    filters: params.filters,
    annotations: params.annotations
  };

  await fs.mkdir(params.artifactDir, { recursive: true });
  const jsonPath = path.join(params.artifactDir, 'annotations.latest.json');
  const markdownPath = path.join(params.artifactDir, 'annotations.latest.md');

  await fs.writeFile(jsonPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  await fs.writeFile(
    markdownPath,
    `${buildLensMarkdown({
      profile: params.profile,
      pulledAtIso,
      project: params.project,
      filters: params.filters,
      annotations: params.annotations
    })}\n`,
    'utf8'
  );

  return { jsonPath, markdownPath, pulledAtIso };
}
