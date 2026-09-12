import fs from 'node:fs/promises';
import path from 'node:path';
import type { IntegrationCommand } from '../../_internal/types';
import { exchangePartnerSession, portalRequestJson } from '../shared';
import { PortalInputError } from './input';

interface ModuleListResponse {
  modules: Array<{ externalRef?: string }>;
}

async function readExpectedRefs(rawPath: string): Promise<string[]> {
  const refsPath = path.resolve(rawPath);
  let text: string;
  try {
    text = await fs.readFile(refsPath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new PortalInputError('PORTAL_INPUT_UNREADABLE', `Cannot read --expected-refs file "${refsPath}": ${message}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new PortalInputError('PORTAL_INPUT_INVALID_JSON', `--expected-refs file "${refsPath}" is not valid JSON: ${message}`);
  }
  if (!Array.isArray(parsed) || parsed.some((entry) => typeof entry !== 'string')) {
    throw new PortalInputError('PORTAL_INPUT_INVALID_JSON', `--expected-refs file "${refsPath}" must be a JSON array of strings`);
  }
  return parsed;
}

const listModules: IntegrationCommand = async (ctx) => {
  const exchange = await exchangePartnerSession(ctx, ['catalog.read']);
  const body = await portalRequestJson<ModuleListResponse>(
    { baseUrl: ctx.baseUrl, basePath: ctx.basePath, agentToken: exchange.token },
    'GET',
    '/modules'
  );

  const expectedRefsArg = typeof ctx.args['expected-refs'] === 'string' ? ctx.args['expected-refs'].trim() : '';
  if (!expectedRefsArg) {
    return { ok: true, modules: body.modules };
  }

  const expectedRefs = await readExpectedRefs(expectedRefsArg);
  const presentRefs = new Set(
    body.modules.map((entry) => entry.externalRef).filter((ref): ref is string => typeof ref === 'string')
  );
  const findings = expectedRefs
    .filter((externalRef) => !presentRefs.has(externalRef))
    .map((externalRef) => ({
      severity: 'WARN',
      code: 'MODULE_REF_UNMATCHED',
      externalRef,
      message: `Expected module ref "${externalRef}" is absent from the portal module catalog`
    }));
  return { ok: true, modules: body.modules, findings };
};

export default listModules;
