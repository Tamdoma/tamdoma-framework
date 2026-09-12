import { describeHttpError } from '../_internal/errors';
import type { ExchangePayloadBuilderInput, IntegrationCommand, IntegrationContext } from '../_internal/types';

export function buildPortalExchangePayload(input: ExchangePayloadBuilderInput): Record<string, unknown> {
  return {
    apiKey: input.apiKey,
    requestedScopes: input.scopes
  };
}

export class PortalApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly body: unknown;

  constructor(params: { code: string; status: number; message: string; body: unknown }) {
    super(params.message);
    this.name = 'PortalApiError';
    this.code = params.code;
    this.status = params.status;
    this.body = params.body;
  }
}

function normalizePath(basePath: string, suffix: string): string {
  const left = basePath.replace(/\/+$/, '');
  const right = suffix.startsWith('/') ? suffix : `/${suffix}`;
  return `${left}${right}`;
}

async function readPortalErrorCode(response: Response): Promise<{ code: string | null; payload: unknown }> {
  try {
    const payload = await response.clone().json();
    if (
      payload &&
      typeof payload === 'object' &&
      'error' in payload &&
      (payload as Record<string, unknown>).error &&
      typeof (payload as Record<string, unknown>).error === 'object'
    ) {
      const errorPayload = (payload as Record<string, unknown>).error as Record<string, unknown>;
      return { code: typeof errorPayload.code === 'string' ? errorPayload.code : null, payload };
    }
    return { code: null, payload };
  } catch {
    return { code: null, payload: null };
  }
}

export async function portalRequestJson<T>(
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

  const response = await fetch(`${ctx.baseUrl}${normalizePath(ctx.basePath!, route)}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const { code, payload } = await readPortalErrorCode(response);
    throw new PortalApiError({
      code: code ?? `HTTP_${response.status}`,
      status: response.status,
      message: await describeHttpError(response),
      body: payload
    });
  }

  return response.json() as Promise<T>;
}

export interface PortalExchangeResponse {
  token: string;
  kind: string;
  partnerId: string | null;
  clientId: string | null;
  grantedScopes: string[];
  expiresAt: string | null;
}

function parsePortalExchangeResponse(raw: unknown, tokenField: string): PortalExchangeResponse {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const token = data[tokenField];
  return {
    token: typeof token === 'string' ? token : '',
    kind: typeof data.kind === 'string' ? data.kind : '',
    partnerId: typeof data.partnerId === 'string' ? data.partnerId : null,
    clientId: typeof data.clientId === 'string' ? data.clientId : null,
    grantedScopes: Array.isArray(data.grantedScopes)
      ? data.grantedScopes.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '')
      : [],
    expiresAt: typeof data.expiresAt === 'string' ? data.expiresAt : null
  };
}

export async function exchangePortalSession(
  ctx: IntegrationContext,
  apiKey: string,
  scopes: string[]
): Promise<PortalExchangeResponse> {
  const exchangePath = ctx.config.auth?.exchange_path ?? '/auth/token';
  const tokenField = ctx.config.auth?.token_field ?? 'token';

  const payload = buildPortalExchangePayload({
    apiKey,
    scopes,
    settings: ctx.settings,
    profile: ctx.profile,
    envValues: ctx.envValues,
    config: ctx.config
  });

  const exchange = parsePortalExchangeResponse(
    await portalRequestJson<unknown>(ctx, 'POST', exchangePath, payload),
    tokenField
  );
  if (exchange.token.trim() === '') {
    throw new Error(`Session exchange failed: missing "${tokenField}" in response`);
  }
  return exchange;
}

export function portalCredentialEnvName(
  ctx: IntegrationContext,
  key: 'api_key_env' | 'partner_api_key_env'
): string {
  const raw = ctx.config.profiles?.[ctx.profile]?.credentials[key];
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new Error(`Portal config is missing profiles.${ctx.profile}.credentials.${key}`);
  }
  return raw.trim();
}

export class PortalKeyKindError extends Error {
  readonly code = 'PORTAL_KEY_KIND_MISMATCH';
  readonly expected: string;
  readonly received: string;

  constructor(expected: string, received: string) {
    super(`Portal key kind mismatch: expected "${expected}", received "${received || 'unknown'}"`);
    this.name = 'PortalKeyKindError';
    this.expected = expected;
    this.received = received;
  }
}

export function assertKeyKind(exchange: PortalExchangeResponse, expected: string): void {
  if (exchange.kind !== expected) {
    throw new PortalKeyKindError(expected, exchange.kind);
  }
}

export async function exchangePartnerSession(
  ctx: IntegrationContext,
  scopes: string[]
): Promise<PortalExchangeResponse> {
  const envName = portalCredentialEnvName(ctx, 'partner_api_key_env');
  const apiKey = ctx.envValues[envName];
  if (!apiKey || !apiKey.trim()) {
    throw new Error(`Missing required Portal partner key env var: ${envName}`);
  }
  const exchange = await exchangePortalSession(ctx, apiKey.trim(), scopes);
  assertKeyKind(exchange, 'partner');
  return exchange;
}

export class PortalCommandNotImplementedError extends Error {
  readonly code = 'PORTAL_COMMAND_NOT_IMPLEMENTED';

  constructor(command: string) {
    super(`Portal command "${command}" is not implemented yet`);
    this.name = 'PortalCommandNotImplementedError';
  }
}

export function notImplementedCommand(name: string): IntegrationCommand {
  return async () => {
    throw new PortalCommandNotImplementedError(name);
  };
}
