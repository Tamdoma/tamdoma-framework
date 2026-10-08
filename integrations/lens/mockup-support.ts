export interface LensSchemaBody {
  name: string;
  apiVersion: string;
  openapi: string;
  mockupContentTypes: Record<string, string>;
  limits: {
    mockupMaxFileBytes: number;
  };
}

export class LensSchemaDiscoveryError extends Error {
  readonly url: string;
  readonly status: number | null;
  readonly snippet: string;

  constructor(url: string, status: number | null, snippet: string) {
    super(`GET ${url} -> ${status ?? 'unreachable'}: ${snippet}; support unknown, repair access`);
    this.name = 'LensSchemaDiscoveryError';
    this.url = url;
    this.status = status;
    this.snippet = snippet;
  }
}

export async function fetchLensSchema(baseUrl: string, basePath: string): Promise<LensSchemaBody> {
  const url = `${baseUrl}${basePath}/schema`;
  let response: Response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new LensSchemaDiscoveryError(url, null, error instanceof Error ? error.message.slice(0, 200) : 'fetch failed');
  }
  const text = await response.text();
  if (!response.ok) {
    throw new LensSchemaDiscoveryError(url, response.status, text.slice(0, 200));
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new LensSchemaDiscoveryError(url, response.status, text.slice(0, 200));
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new LensSchemaDiscoveryError(url, response.status, text.slice(0, 200));
  }
  const body = parsed as Record<string, unknown>;
  if (typeof body.name !== 'string' || typeof body.apiVersion !== 'string' || typeof body.openapi !== 'string') {
    throw new LensSchemaDiscoveryError(url, response.status, text.slice(0, 200));
  }
  if (!body.mockupContentTypes || typeof body.mockupContentTypes !== 'object' || Array.isArray(body.mockupContentTypes)) {
    throw new LensSchemaDiscoveryError(url, response.status, text.slice(0, 200));
  }
  if (Object.values(body.mockupContentTypes).some((mime: unknown): boolean => typeof mime !== 'string')) {
    throw new LensSchemaDiscoveryError(url, response.status, text.slice(0, 200));
  }
  const limits = body.limits as Record<string, unknown> | undefined;
  if (!limits || typeof limits !== 'object' || Array.isArray(limits) ||
      typeof limits.mockupMaxFileBytes !== 'number' || !Number.isFinite(limits.mockupMaxFileBytes)) {
    throw new LensSchemaDiscoveryError(url, response.status, text.slice(0, 200));
  }
  return parsed as LensSchemaBody;
}

export interface MockupSupportGap {
  kind: 'type' | 'limit';
  detail: string;
}

export function checkMockupSupport(
  copyTypes: Record<string, string>,
  copyLimit: number,
  schema: LensSchemaBody
): MockupSupportGap[] {
  const gaps: MockupSupportGap[] = [];
  for (const [ext, mime] of Object.entries(copyTypes)) {
    if (!(ext in schema.mockupContentTypes) || schema.mockupContentTypes[ext] !== mime) {
      gaps.push({ kind: 'type', detail: `Lens lacks mockup type "${ext}" (copy needs ${mime}); deploy Lens first` });
    }
  }
  if (schema.limits.mockupMaxFileBytes < copyLimit) {
    gaps.push({
      kind: 'limit',
      detail: `Lens mockup limit ${schema.limits.mockupMaxFileBytes} below copy ${copyLimit}; deploy Lens first`
    });
  }
  return gaps;
}

export function formatSupportGaps(gaps: readonly MockupSupportGap[]): string {
  return gaps.map((gap) => gap.detail).join('; ');
}
