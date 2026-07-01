#!/usr/bin/env bun

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { ChangelogHalt, haltCodes } from './lib/halt-codes';
import { readHandoff, resolveWorkspaceRoot, type HandoffEnvelope } from './lib/types';

interface DeployYaml {
  worker?: {
    canonical_host?: string;
  };
}

export function deriveCanonicalDomain(handoff: HandoffEnvelope): string | undefined {
  const workspaceRoot = resolveWorkspaceRoot(handoff.inputs.workspace_root);
  const deployHosts = deriveFromDeployConfig(workspaceRoot);
  if (deployHosts.length === 1) return deployHosts[0];
  if (deployHosts.length > 1) {
    const explicitHost = normalizeHost(handoff.inputs.canonical_domain);
    if (explicitHost !== undefined) return explicitHost;
    throw new ChangelogHalt(haltCodes.canonicalDomainAmbiguous, deployHosts.join(','));
  }
  return deriveFromSiteEnv(workspaceRoot) || normalizeHost(handoff.inputs.canonical_domain);
}

function deriveFromDeployConfig(workspaceRoot: string): string[] {
  const workspacesRoot = join(workspaceRoot, '.spec', 'workspaces');
  if (!existsSync(workspacesRoot)) return [];
  const hosts: string[] = [];
  for (const workspace of readdirSync(workspacesRoot).sort((left, right) => left.localeCompare(right))) {
    const deployPath = join(workspacesRoot, workspace, 'infrastructure', 'deploy.yaml');
    if (!existsSync(deployPath)) continue;
    const document = load(readFileSync(deployPath, 'utf8')) as DeployYaml;
    const host = normalizeHost(document.worker?.canonical_host);
    if (host !== undefined) hosts.push(host);
  }
  return Array.from(new Set(hosts)).sort((left, right) => left.localeCompare(right));
}

function deriveFromSiteEnv(workspaceRoot: string): string | undefined {
  for (const envPath of ['.env.production', '.env']) {
    const absolutePath = join(workspaceRoot, envPath);
    if (!existsSync(absolutePath)) continue;
    const siteLine = readFileSync(absolutePath, 'utf8').split(/\r?\n/).find((line) => line.startsWith('SITE='));
    if (siteLine !== undefined) return normalizeHost(siteLine.slice('SITE='.length).trim());
  }
  return undefined;
}

function normalizeHost(value: string | undefined): string | undefined {
  if (value === undefined || value.length === 0) return undefined;
  const withProtocol = value.startsWith('http://') || value.startsWith('https://') ? value : `https://${value}`;
  return new URL(withProtocol).host;
}

if (import.meta.main) {
  console.log(JSON.stringify({ canonical_domain: deriveCanonicalDomain(readHandoff(Bun.argv[2] || '')) || null }));
}
