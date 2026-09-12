import { describeError } from '../../_internal/errors';
import type { IntegrationCommand } from '../../_internal/types';
import {
  assertKeyKind,
  exchangePartnerSession,
  exchangePortalSession,
  portalCredentialEnvName,
  portalRequestJson
} from '../shared';

const PARTNER_SESSION_SCOPES = ['info-requests.write', 'catalog.read', 'vault.read'];

const doctor: IntegrationCommand = async (ctx) => {
  const steps: Array<{ name: string; ok: boolean; detail: string }> = [];

  steps.push({
    name: 'config',
    ok: true,
    detail: 'Config loaded and schema-valid.'
  });

  const missingEnvNames: string[] = [];
  const envErrors: string[] = [];
  let partnerEnvName: string | null = null;
  try {
    const clientEnvName = portalCredentialEnvName(ctx, 'api_key_env');
    if (!ctx.envValues[clientEnvName]?.trim()) missingEnvNames.push(clientEnvName);
  } catch (error) {
    envErrors.push(describeError(error));
  }
  try {
    partnerEnvName = portalCredentialEnvName(ctx, 'partner_api_key_env');
    if (!ctx.envValues[partnerEnvName]?.trim()) missingEnvNames.push(partnerEnvName);
  } catch (error) {
    envErrors.push(describeError(error));
  }
  const envOk = missingEnvNames.length === 0 && envErrors.length === 0;
  steps.push({
    name: 'env',
    ok: envOk,
    detail: envOk
      ? 'Required credential env vars resolved.'
      : [
          ...(missingEnvNames.length > 0
            ? [`Missing required credential env vars: ${missingEnvNames.join(', ')}`]
            : []),
          ...envErrors
        ].join(' ')
  });

  let schemaOk = false;
  try {
    const schema = await portalRequestJson<{ name: string; apiVersion: string; openapi: string }>(
      { baseUrl: ctx.baseUrl, basePath: ctx.basePath },
      'GET',
      '/schema'
    );
    schemaOk = true;
    steps.push({
      name: 'schema',
      ok: true,
      detail: `GET ${ctx.basePath}/schema responded with apiVersion ${schema.apiVersion} (OpenAPI at ${schema.openapi}).`
    });
  } catch (error) {
    steps.push({
      name: 'schema',
      ok: false,
      detail: describeError(error)
    });
  }

  if (!ctx.apiKey) {
    steps.push({
      name: 'client-session',
      ok: false,
      detail: 'Client session exchange skipped because the client credential is missing.'
    });
  } else {
    try {
      const exchange = await exchangePortalSession(ctx, ctx.apiKey, ctx.requiredScopes!);
      assertKeyKind(exchange, 'client');
      steps.push({
        name: 'client-session',
        ok: true,
        detail: `Client session exchange succeeded with scopes: ${exchange.grantedScopes.join(', ') || 'none'} (clientId: ${exchange.clientId ?? 'none'}).`
      });
    } catch (error) {
      steps.push({
        name: 'client-session',
        ok: false,
        detail: describeError(error)
      });
    }
  }

  const partnerKey = partnerEnvName ? ctx.envValues[partnerEnvName]?.trim() : undefined;
  if (!partnerKey) {
    steps.push({
      name: 'partner-session',
      ok: false,
      detail: `Partner session exchange skipped because ${partnerEnvName ?? 'the partner credential env var'} is missing.`
    });
  } else {
    try {
      const exchange = await exchangePartnerSession(ctx, PARTNER_SESSION_SCOPES);
      steps.push({
        name: 'partner-session',
        ok: true,
        detail: `Partner session exchange succeeded with scopes: ${exchange.grantedScopes.join(', ') || 'none'} (partnerId: ${exchange.partnerId ?? 'none'}).`
      });
    } catch (error) {
      steps.push({
        name: 'partner-session',
        ok: false,
        detail: describeError(error)
      });
    }
  }

  return {
    ok: steps.every((step) => step.ok),
    action: 'doctor',
    integration: ctx.integration,
    profile: ctx.profile,
    schemaChecked: schemaOk,
    steps
  };
};

export default doctor;
