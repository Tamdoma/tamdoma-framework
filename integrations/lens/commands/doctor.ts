import { exchangeAgentSession } from '../../_internal/auth';
import type { IntegrationCommand } from '../../_internal/types';
import { buildLensExchangePayload, lensRequestJson } from '../shared';

const doctor: IntegrationCommand = async (ctx) => {
  const steps: Array<{ name: string; ok: boolean; detail: string }> = [];

  steps.push({
    name: 'config',
    ok: true,
    detail: 'Config loaded and schema-valid.'
  });

  const envOk = Boolean(ctx.apiKey);
  steps.push({
    name: 'env',
    ok: envOk,
    detail: envOk
      ? 'Required credential env vars resolved.'
      : `Missing required credential env var: ${ctx.missingCredentialEnv ?? ctx.apiKeyEnv}`
  });

  let schemaOk = false;
  try {
    const schema = await lensRequestJson<{ name: string; apiVersion: string; openapi: string }>(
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
      detail: error instanceof Error ? error.message : 'Schema request failed.'
    });
  }

  if (!ctx.apiKey) {
    steps.push({
      name: 'session',
      ok: false,
      detail: 'Session exchange skipped because credentials are missing.'
    });
  } else {
    try {
      const exchange = await exchangeAgentSession({
        baseUrl: ctx.baseUrl!,
        basePath: ctx.basePath!,
        apiKey: ctx.apiKey,
        scopes: ctx.requiredScopes!,
        settings: ctx.settings,
        profile: ctx.profile,
        envValues: ctx.envValues,
        config: ctx.config,
        buildExchangePayload: buildLensExchangePayload
      });
      steps.push({
        name: 'session',
        ok: true,
        detail: `Session exchange succeeded with scopes: ${exchange.grantedScopes.join(', ') || 'none'}.`
      });
    } catch (error) {
      steps.push({
        name: 'session',
        ok: false,
        detail: error instanceof Error ? error.message : 'Session exchange failed.'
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
