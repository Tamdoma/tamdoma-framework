import * as fs from 'fs';
import * as path from 'path';
import { repoRoot } from './paths';

export const CANONICAL_BROWSER_CORE_ENTRYPOINT = '$(git rev-parse --show-toplevel)/.claude/browser-core/scripts/browser-core.mjs';

export interface BrowserDefaultChainStep {
  filePath: string;
  evidence: string;
}

export interface BrowserDefaultChainResult {
  flow: string;
  adapterPath: string;
  steps: BrowserDefaultChainStep[];
}

const LANDING_BLUEPRINT = '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md';
const PAGE_SPEED_SUBROUTINE = '.claude/skills/_shared/subroutines/validation/page-speed.md';
const CONNECTOR_DOC = '.claude/skills/_shared/subroutines/connectors/browser-automation.md';

function readNormalized(rootDir: string, repoRelativePath: string): string {
  return fs.readFileSync(path.join(rootDir, repoRelativePath), 'utf8').replace(/\r\n/g, '\n');
}

function assertContains(content: string, expected: string, filePath: string): void {
  if (!content.includes(expected)) {
    throw new Error(`${filePath} does not contain expected chain evidence: ${expected}`);
  }
}

function extractEntrypoint(connectorContent: string): string {
  const match = connectorContent.match(/\*\*Entrypoint \(both runtimes\):\*\*\s*`([^`]+)`/);
  if (!match) {
    throw new Error(`${CONNECTOR_DOC} is missing the runtime entrypoint line`);
  }
  return match[1];
}

function resolvePageSpeedConnectorChain(rootDir: string, flow: string, steps: BrowserDefaultChainStep[]): BrowserDefaultChainResult {
  const pageSpeedContent = readNormalized(rootDir, PAGE_SPEED_SUBROUTINE);
  assertContains(pageSpeedContent, 'Invoke subroutine: `connectors/browser-automation`', PAGE_SPEED_SUBROUTINE);
  if (steps[steps.length - 1]?.filePath !== PAGE_SPEED_SUBROUTINE) {
    steps.push({
      filePath: PAGE_SPEED_SUBROUTINE,
      evidence: 'Shared validation surface invokes connectors/browser-automation.',
    });
  }

  const connectorContent = readNormalized(rootDir, CONNECTOR_DOC);
  const adapterPath = extractEntrypoint(connectorContent);
  if (adapterPath !== CANONICAL_BROWSER_CORE_ENTRYPOINT) {
    throw new Error(`connector entrypoint mismatch: expected ${CANONICAL_BROWSER_CORE_ENTRYPOINT}, got ${adapterPath}`);
  }

  steps.push({
    filePath: CONNECTOR_DOC,
    evidence: `Connector runtime shape points at ${adapterPath}.`,
  });

  return { flow, adapterPath, steps };
}

function resolveLandingPagesFlow(rootDir: string): BrowserDefaultChainResult {
  const blueprintContent = readNormalized(rootDir, LANDING_BLUEPRINT);
  assertContains(blueprintContent, 'subroutines/validation/page-speed.md', LANDING_BLUEPRINT);

  return resolvePageSpeedConnectorChain(rootDir, 'landing-pages blueprint flow', [
    {
      filePath: LANDING_BLUEPRINT,
      evidence: 'Pre-deploy validation phase references validation/page-speed.',
    },
  ]);
}

function resolveDevelopmentCheckFlow(rootDir: string): BrowserDefaultChainResult {
  return resolvePageSpeedConnectorChain(rootDir, 'shared development-check flow', [
    {
      filePath: PAGE_SPEED_SUBROUTINE,
      evidence: 'Development-check validation surface begins at validation/page-speed.',
    },
  ]);
}

export function resolveBrowserDefaultChains(rootDir: string = repoRoot()): BrowserDefaultChainResult[] {
  return [resolveLandingPagesFlow(rootDir), resolveDevelopmentCheckFlow(rootDir)];
}
