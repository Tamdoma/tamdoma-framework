import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { validateIntegrationConfig } from '../_internal/config';
import { loadRegistry } from '../_internal/registry';
import { resolveIntegrationProfile } from '../_internal/http-runner/profile';
import lens from '../lens/index';
import { assertWriteGuard, resolveArtifactDir, runIntegrationCli } from '../_runner';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];

beforeEach(() => {
  globalThis.fetch = originalFetch;
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const tempDir of tempDirs.splice(0)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-integrations-'));
  tempDirs.push(tempDir);
  return tempDir;
}

interface TestIntegrationOptions {
  commands?: string[];
  degradedCommands?: string[];
  artifactScopedCommands?: string[];
  includeResolveArtifactId?: boolean;
  writeCommandsSource?: string;
}

function createIntegrationRepo({
  commands = ['doctor', 'pull', 'resolve'],
  degradedCommands,
  artifactScopedCommands,
  includeResolveArtifactId = false,
  writeCommandsSource = '[]'
}: TestIntegrationOptions = {}): string {
  const repoRoot = makeTempDir();
  const integrationDir = path.join(repoRoot, 'integrations', 'demo');
  fs.mkdirSync(integrationDir, { recursive: true });

  fs.writeFileSync(
    path.join(integrationDir, 'config.yaml'),
    `integration: demo
kind: http-runner
status: active

profiles:
  local:
    base_url: https://demo.example.com
    credentials:
      api_key_env: DEMO_API_KEY

agent_api:
  base_path: /agent
  required_scopes:
    - demo.read

app: {}
`
  );

  const commandEntries = commands.map((command) => `    ${command}: handler`).join(',\n');
  const degradedSource = degradedCommands ? `,\n  degradedCommands: ${JSON.stringify(degradedCommands)}` : '';
  const artifactScopedSource = artifactScopedCommands
    ? `,\n  artifactScopedCommands: ${JSON.stringify(artifactScopedCommands)}`
    : '';
  const resolveArtifactIdSource = includeResolveArtifactId ? `,\n  resolveArtifactId: () => 'artifact_123'` : '';

  fs.writeFileSync(
    path.join(integrationDir, 'index.ts'),
    `const handler = async (ctx) => ({
  ok: true,
  integration: ctx.integration,
  profile: ctx.profile,
  apiKey: ctx.apiKey,
  agentToken: ctx.agentToken ?? null,
  artifactDir: ctx.artifactDir
});

export default {
  integration: 'demo',
  commands: {
${commandEntries}
  },
  writeCommands: ${writeCommandsSource}${degradedSource}${artifactScopedSource},
  buildExchangePayload: () => ({ ok: true })${resolveArtifactIdSource}
};
`
  );

  return repoRoot;
}

describe('integration config validation', () => {
  test('names missing integration field', () => {
    expect(() =>
      validateIntegrationConfig({
        status: 'active',
        profiles: {},
        agent_api: { base_path: '/agent', required_scopes: ['annotations.read'] },
        app: {}
      })
    ).toThrow('integration');
  });

  test('rejects missing kind field', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        profiles: {
          local: {
            base_url: 'http://127.0.0.1:8787',
            credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' }
          }
        },
        agent_api: { base_path: '/agent', required_scopes: ['annotations.read'] },
        app: {}
      })
    ).toThrow('kind');
  });

  test('names invalid status field', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        kind: 'http-runner',
        status: 'broken',
        profiles: {
          local: {
            base_url: 'http://127.0.0.1:8787',
            credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' }
          }
        },
        agent_api: { base_path: '/agent', required_scopes: ['annotations.read'] },
        app: {}
      })
    ).toThrow('status');
  });

  test('names missing profiles field', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        kind: 'http-runner',
        status: 'active',
        agent_api: { base_path: '/agent', required_scopes: ['annotations.read'] },
        app: {}
      })
    ).toThrow('profiles');
  });

  test('names missing agent_api field', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        kind: 'http-runner',
        status: 'active',
        profiles: {
          local: {
            base_url: 'http://127.0.0.1:8787',
            credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' }
          }
        },
        app: {}
      })
    ).toThrow('agent_api');
  });
});

describe('profile resolution', () => {
  test('prefers CLI profile over env profile over default local', () => {
    const config = validateIntegrationConfig({
      integration: 'lens',
      kind: 'http-runner',
      status: 'active',
      profiles: {
        local: {
          base_url: 'http://127.0.0.1:8787',
          credentials: { api_key_env: 'LOCAL_KEY' }
        },
        prod: {
          base_url: 'https://lens.example.com',
          credentials: { api_key_env: 'PROD_KEY' }
        }
      },
      agent_api: { base_path: '/agent', required_scopes: ['annotations.read'] },
      app: {}
    });

    const fromCli = resolveIntegrationProfile({
      repoRoot: makeTempDir(),
      config,
      args: { profile: 'prod' },
      ambientEnv: { LOCAL_KEY: 'local', PROD_KEY: 'prod', TAMDOMA_PROFILE: 'local' }
    });
    expect(fromCli.name).toBe('prod');
    expect(fromCli.apiKey).toBe('prod');

    const fromEnv = resolveIntegrationProfile({
      repoRoot: makeTempDir(),
      config,
      args: {},
      ambientEnv: { LOCAL_KEY: 'local', PROD_KEY: 'prod', TAMDOMA_PROFILE: 'prod' }
    });
    expect(fromEnv.name).toBe('prod');

    const fromDefault = resolveIntegrationProfile({
      repoRoot: makeTempDir(),
      config,
      args: {},
      ambientEnv: { LOCAL_KEY: 'local', PROD_KEY: 'prod' }
    });
    expect(fromDefault.name).toBe('local');
  });
});

describe('runner guardrails', () => {
  test('blocks write commands without explicit confirmation', () => {
    expect(() => assertWriteGuard('resolve', {}, ['resolve'])).toThrow('--confirmed-by-user true');
    expect(() => assertWriteGuard('resolve', { 'confirmed-by-user': 'true' }, ['resolve'])).not.toThrow();
  });

  test('normalizes pull artifact directory under .temp/integrations/<app>/<project-id>', async () => {
    const repoRoot = makeTempDir();
    const artifactDir = await resolveArtifactDir(repoRoot, 'lens', true, () =>
      lens.resolveArtifactId!({
        profile: 'local',
        envValues: { LENS_PROJECT_ID_LOCAL: 'proj_123' },
        appConfig: { project_id_env: { local: 'LENS_PROJECT_ID_LOCAL' } },
        config: validateIntegrationConfig({
          integration: 'lens',
          kind: 'http-runner',
          status: 'active',
          profiles: {
            local: {
              base_url: 'http://127.0.0.1:8787',
              credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' }
            }
          },
          agent_api: { base_path: '/agent', required_scopes: ['annotations.read'] },
          app: { project_id_env: { local: 'LENS_PROJECT_ID_LOCAL' } }
        })
      })
    );

    expect(artifactDir).toBe(path.join(repoRoot, '.temp', 'integrations', 'lens', 'proj_123'));
  });

  test('keeps base artifact directory for commands that are not artifact-scoped', async () => {
    const repoRoot = makeTempDir();
    const artifactDir = await resolveArtifactDir(repoRoot, 'lens', false, () => 'proj_123');

    expect(artifactDir).toBe(path.join(repoRoot, '.temp', 'integrations', 'lens'));
  });

  test('rejects unknown commands before running the integration', async () => {
    const repoRoot = createIntegrationRepo({ commands: ['pull'] });

    await expect(runIntegrationCli(['demo', 'missing'], { cwd: repoRoot, ambientEnv: {} })).rejects.toThrow(
      'Unknown command "missing" for integration "demo"'
    );
  });

  test('allows declared degraded commands to run without credentials', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['pull'],
      degradedCommands: ['pull']
    });

    const result = await runIntegrationCli(['demo', 'pull'], { cwd: repoRoot, ambientEnv: {} });

    expect(result).toMatchObject({
      ok: true,
      apiKey: null,
      agentToken: null,
      artifactDir: path.join(repoRoot, '.temp', 'integrations', 'demo')
    });
  });

  test('skips runner-managed session exchange for declared degraded commands even when credentials exist', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['pull'],
      degradedCommands: ['pull']
    });
    globalThis.fetch = mock(() => {
      throw new Error('runner-managed session exchange should be skipped');
    }) as typeof fetch;

    const result = await runIntegrationCli(['demo', 'pull'], {
      cwd: repoRoot,
      ambientEnv: { DEMO_API_KEY: 'secret' }
    });

    expect(result).toMatchObject({
      ok: true,
      apiKey: 'secret',
      agentToken: null
    });
  });

  test('requires credentials for commands not declared as degraded', async () => {
    const repoRoot = createIntegrationRepo({ commands: ['pull'] });

    await expect(runIntegrationCli(['demo', 'pull'], { cwd: repoRoot, ambientEnv: {} })).rejects.toThrow(
      'Missing required credential env var: DEMO_API_KEY'
    );
  });
});

describe('integration registry validation', () => {
  test('accepts valid degradedCommands entries', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['pull'],
      degradedCommands: ['pull']
    });

    const registry = await loadRegistry(repoRoot);
    expect(registry.demo?.degradedCommands).toEqual(['pull']);
  });

  test('accepts valid artifactScopedCommands entries', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['pull'],
      artifactScopedCommands: ['pull']
    });

    const registry = await loadRegistry(repoRoot);
    expect(registry.demo?.artifactScopedCommands).toEqual(['pull']);
  });

  test('rejects degradedCommands entries that are not declared commands', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['pull'],
      degradedCommands: ['missing']
    });

    await expect(loadRegistry(repoRoot)).rejects.toThrow('module.degradedCommands contains unknown command "missing"');
  });

  test('rejects artifactScopedCommands entries that are not declared commands', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['pull'],
      artifactScopedCommands: ['missing']
    });

    await expect(loadRegistry(repoRoot)).rejects.toThrow(
      'module.artifactScopedCommands contains unknown command "missing"'
    );
  });

  test('accepts modules without optional command arrays', async () => {
    const repoRoot = createIntegrationRepo({ commands: ['pull'] });

    const registry = await loadRegistry(repoRoot);
    expect(registry.demo?.degradedCommands).toBeUndefined();
    expect(registry.demo?.artifactScopedCommands).toBeUndefined();
  });

  test('preserves existing writeCommands validation behavior', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['pull'],
      writeCommandsSource: "['']"
    });

    await expect(loadRegistry(repoRoot)).rejects.toThrow('module.writeCommands must be a string array');
  });
});
