import { describeHttpError } from '../errors';
import type { ExchangePayloadBuilderInput, HttpRunnerIntegrationConfig } from '../types';

interface ExchangeSessionOptions {
  baseUrl: string;
  basePath: string;
  apiKey: string;
  scopes: string[];
  appConfig: Record<string, unknown>;
  profile: string;
  envValues: Record<string, string>;
  config: HttpRunnerIntegrationConfig;
  buildExchangePayload: (input: ExchangePayloadBuilderInput) => Record<string, unknown>;
}

export async function exchangeAgentSession({
  baseUrl,
  basePath,
  apiKey,
  scopes,
  appConfig,
  profile,
  envValues,
  config,
  buildExchangePayload
}: ExchangeSessionOptions): Promise<{ agentToken: string; grantedScopes: string[]; payload: Record<string, unknown> }> {
  const payload = buildExchangePayload({
    apiKey,
    scopes,
    appConfig,
    profile,
    envValues,
    config
  });

  const response = await fetch(`${baseUrl}${basePath}/session/exchange`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Session exchange failed: ${await describeHttpError(response)}`);
  }

  const data = (await response.json()) as Record<string, unknown>;
  if (typeof data.agentToken !== 'string' || data.agentToken.trim() === '') {
    throw new Error('Session exchange failed: missing agentToken in response');
  }

  const grantedScopes = Array.isArray(data.grantedScopes)
    ? data.grantedScopes.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '')
    : [];

  return {
    agentToken: data.agentToken,
    grantedScopes,
    payload
  };
}
