import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import { validateIntegrationConfig } from '../_internal/config';
import { loadRegistry } from '../_internal/registry';
import { resolveIntegrationProfile } from '../_internal/profiles';
import { assertWriteAcknowledgement, resolveArtifactDir, runIntegrationCli } from '../_runner';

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
  declaredCommands?: string[];
  includeAuth?: boolean;
  includeProfiles?: boolean;
  artifactScopedCommands?: string[];
  credentialTolerantCommands?: string[];
  includeResolveArtifactId?: boolean;
  includeExchangePayload?: boolean;
  writeCommandsSource?: string;
  authExtraLines?: string[];
}

function createIntegrationRepo({
  commands = ['doctor', 'pull'],
  declaredCommands,
  includeAuth = false,
  includeProfiles = true,
  artifactScopedCommands,
  credentialTolerantCommands,
  includeResolveArtifactId = false,
  includeExchangePayload = includeAuth,
  writeCommandsSource = '[]',
  authExtraLines = []
}: TestIntegrationOptions = {}): string {
  const repoRoot = makeTempDir();
  const integrationDir = path.join(repoRoot, 'integrations', 'demo');
  fs.mkdirSync(integrationDir, { recursive: true });

  const declared = declaredCommands ?? commands;
  const configLines = ['integration: demo', 'status: active', ''];
  if (includeProfiles) {
    configLines.push('profiles:', '  local:', '    credentials:', '      api_key_env: DEMO_API_KEY', '');
  }
  if (includeAuth) {
    configLines.push(
      'auth:',
      '  base_path: /agent',
      '  required_scopes:',
      '    - demo.read',
      '  base_urls:',
      '    local: https://demo.example.com',
      ...authExtraLines,
      ''
    );
  }
  if (declared.length > 0) {
    configLines.push('commands:', ...declared.map((command) => `  - ${command}`), '');
  }
  fs.writeFileSync(path.join(integrationDir, 'config.yaml'), `${configLines.join('\n')}\n`);

  const commandEntries = commands.map((command) => `    ${command}: handler`).join(',\n');
  const artifactScopedSource = artifactScopedCommands
    ? `,\n  artifactScopedCommands: ${JSON.stringify(artifactScopedCommands)}`
    : '';
  const credentialTolerantSource = credentialTolerantCommands
    ? `,\n  credentialTolerantCommands: ${JSON.stringify(credentialTolerantCommands)}`
    : '';
  const resolveArtifactIdSource = includeResolveArtifactId ? `,\n  resolveArtifactId: () => 'artifact_123'` : '';
  const exchangePayloadSource = includeExchangePayload ? `,\n  buildExchangePayload: () => ({ ok: true })` : '';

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
  writeCommands: ${writeCommandsSource}${artifactScopedSource}${credentialTolerantSource}${exchangePayloadSource}${resolveArtifactIdSource}
};
`
  );

  return repoRoot;
}

function createConfigOnlyRepo(): string {
  const repoRoot = makeTempDir();
  const integrationDir = path.join(repoRoot, 'integrations', 'demo');
  fs.mkdirSync(integrationDir, { recursive: true });
  fs.writeFileSync(
    path.join(integrationDir, 'config.yaml'),
    `integration: demo
status: active

cli:
  package: demo
  binary: demo
  pinned_version: "1.0.0"
  setup_doc: SETUP.md
`
  );
  return repoRoot;
}

describe('integration config validation', () => {
  test('names missing integration field', () => {
    expect(() =>
      validateIntegrationConfig({
        status: 'active'
      })
    ).toThrow('integration');
  });

  test('rejects unknown root fields including the deleted kind taxonomy', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        kind: 'http-runner',
        status: 'active'
      })
    ).toThrow('Invalid config field "kind": unknown root field');
  });

  test('names invalid status field', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'broken'
      })
    ).toThrow('status');
  });

  test('rejects auth without declared profiles', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        auth: { base_path: '/agent', required_scopes: ['annotations.read'], base_urls: {} }
      })
    ).toThrow('Invalid config field "auth": requires declared profiles');
  });

  test('rejects auth base_urls keys that are not declared profiles', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        profiles: {
          local: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' } }
        },
        auth: {
          base_path: '/agent',
          required_scopes: ['annotations.read'],
          base_urls: { local: 'http://127.0.0.1:8787', staging: 'https://staging.example.com' }
        }
      })
    ).toThrow('"staging" is not a declared profile');
  });

  test('rejects declared profiles without an auth base URL', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        profiles: {
          local: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' } },
          prod: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_PROD' } }
        },
        auth: {
          base_path: '/agent',
          required_scopes: ['annotations.read'],
          base_urls: { local: 'http://127.0.0.1:8787' }
        }
      })
    ).toThrow('missing base URL for profile "prod"');
  });

  test('requires doctor whenever commands are declared', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        commands: ['pull']
      })
    ).toThrow('must declare "doctor"');
  });

  test('rejects an empty auth.exchange_path', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        profiles: {
          local: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' } }
        },
        auth: {
          base_path: '/v1',
          required_scopes: ['annotations.read'],
          base_urls: { local: 'http://127.0.0.1:8787' },
          exchange_path: '  '
        }
      })
    ).toThrow('Invalid config field "auth.exchange_path": expected non-empty string');
  });

  test('rejects an auth.exchange_path without a leading slash', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        profiles: {
          local: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' } }
        },
        auth: {
          base_path: '/v1',
          required_scopes: ['annotations.read'],
          base_urls: { local: 'http://127.0.0.1:8787' },
          exchange_path: 'auth/token'
        }
      })
    ).toThrow('Invalid config field "auth.exchange_path": expected leading slash');
  });

  test('rejects an empty auth.token_field', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        profiles: {
          local: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' } }
        },
        auth: {
          base_path: '/v1',
          required_scopes: ['annotations.read'],
          base_urls: { local: 'http://127.0.0.1:8787' },
          token_field: ''
        }
      })
    ).toThrow('Invalid config field "auth.token_field": expected non-empty string');
  });

  test('preserves configured auth.exchange_path and auth.token_field', () => {
    const config = validateIntegrationConfig({
      integration: 'lens',
      status: 'active',
      profiles: {
        local: { credentials: { api_key_env: 'LENS_PROJECT_API_KEY_LOCAL' } }
      },
      auth: {
        base_path: '/v1',
        required_scopes: ['annotations.read'],
        base_urls: { local: 'http://127.0.0.1:8787' },
        exchange_path: '/auth/token',
        token_field: 'token'
      }
    });

    expect(config.auth).toMatchObject({ exchange_path: '/auth/token', token_field: 'token' });
  });

  test('rejects a non-object settings bucket', () => {
    expect(() =>
      validateIntegrationConfig({
        integration: 'lens',
        status: 'active',
        settings: 'nope'
      })
    ).toThrow('settings');
  });
});

describe('profile resolution', () => {
  test('prefers CLI profile over env profile over default local', () => {
    const config = validateIntegrationConfig({
      integration: 'lens',
      status: 'active',
      profiles: {
        local: { credentials: { api_key_env: 'LOCAL_KEY' } },
        prod: { credentials: { api_key_env: 'PROD_KEY' } }
      }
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

  test('defaults to the sole declared profile when neither flag nor env selects one', () => {
    const config = validateIntegrationConfig({
      integration: 'lens',
      status: 'active',
      profiles: {
        prod: { credentials: { api_key_env: 'PROD_KEY' } }
      }
    });

    const resolved = resolveIntegrationProfile({
      repoRoot: makeTempDir(),
      config,
      args: {},
      ambientEnv: { PROD_KEY: 'prod' }
    });
    expect(resolved.name).toBe('prod');
    expect(resolved.apiKey).toBe('prod');
  });

  test('rejects integrations that do not declare profiles', () => {
    const config = validateIntegrationConfig({
      integration: 'lens',
      status: 'active'
    });

    expect(() =>
      resolveIntegrationProfile({
        repoRoot: makeTempDir(),
        config,
        args: {},
        ambientEnv: {}
      })
    ).toThrow('Integration "lens" does not declare profiles');
  });
});

describe('runner guardrails', () => {
  test('blocks write commands without explicit confirmation', () => {
    expect(() => assertWriteAcknowledgement('resolve', {}, ['resolve'])).toThrow('--agent-acknowledged-write true');
    expect(() => assertWriteAcknowledgement('resolve', { 'agent-acknowledged-write': 'true' }, ['resolve'])).not.toThrow();
  });

  test('normalizes pull artifact directory under .temp/integrations/<app>/<artifact-id>', async () => {
    const repoRoot = makeTempDir();
    const artifactDir = await resolveArtifactDir(repoRoot, 'lens', true, () => 'proj_123');

    expect(artifactDir).toBe(path.join(repoRoot, '.temp', 'integrations', 'lens', 'proj_123'));
  });

  test('keeps base artifact directory for commands that are not artifact-scoped', async () => {
    const repoRoot = makeTempDir();
    const artifactDir = await resolveArtifactDir(repoRoot, 'lens', false, () => 'proj_123');

    expect(artifactDir).toBe(path.join(repoRoot, '.temp', 'integrations', 'lens'));
  });

  test('rejects unknown commands before running the integration', async () => {
    const repoRoot = createIntegrationRepo();

    await expect(runIntegrationCli(['demo', 'missing'], { cwd: repoRoot, ambientEnv: {} })).rejects.toThrow(
      'Unknown command "missing" for integration "demo"'
    );
  });

  test('runs doctor credential-tolerant when the credential env is missing', async () => {
    const repoRoot = createIntegrationRepo();

    const result = await runIntegrationCli(['demo', 'doctor'], { cwd: repoRoot, ambientEnv: {} });

    expect(result).toMatchObject({
      ok: true,
      apiKey: null,
      agentToken: null,
      artifactDir: path.join(repoRoot, '.temp', 'integrations', 'demo')
    });
  });

  test('requires credentials for every non-doctor command on profile-declaring integrations', async () => {
    const repoRoot = createIntegrationRepo();

    await expect(runIntegrationCli(['demo', 'pull'], { cwd: repoRoot, ambientEnv: {} })).rejects.toThrow(
      'Missing required credential env var: DEMO_API_KEY'
    );
  });

  test('skips session exchange for integrations without auth even when credentials exist', async () => {
    const repoRoot = createIntegrationRepo();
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

  test('runs session exchange for auth-declaring integrations on non-doctor commands', async () => {
    const repoRoot = createIntegrationRepo({ includeAuth: true });
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      return Promise.resolve(
        new Response(JSON.stringify({ agentToken: 'agent-token', grantedScopes: ['demo.read'] }), { status: 200 })
      );
    }) as typeof fetch;

    const result = await runIntegrationCli(['demo', 'pull'], {
      cwd: repoRoot,
      ambientEnv: { DEMO_API_KEY: 'secret' }
    });

    expect(result).toMatchObject({
      ok: true,
      apiKey: 'secret',
      agentToken: 'agent-token'
    });
    expect(requests).toEqual(['https://demo.example.com/agent/session/exchange']);
  });

  test('uses configured exchange_path and token_field for session exchange', async () => {
    const repoRoot = createIntegrationRepo({
      includeAuth: true,
      authExtraLines: ['  exchange_path: /auth/token', '  token_field: token']
    });
    const requests: string[] = [];
    globalThis.fetch = mock((input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      requests.push(url);
      return Promise.resolve(
        new Response(JSON.stringify({ token: 'scoped-token', grantedScopes: ['demo.read'] }), { status: 200 })
      );
    }) as typeof fetch;

    const result = await runIntegrationCli(['demo', 'pull'], {
      cwd: repoRoot,
      ambientEnv: { DEMO_API_KEY: 'secret' }
    });

    expect(result).toMatchObject({
      ok: true,
      agentToken: 'scoped-token'
    });
    expect(requests).toEqual(['https://demo.example.com/agent/auth/token']);
  });

  test('names the configured token field when the exchange response omits it', async () => {
    const repoRoot = createIntegrationRepo({
      includeAuth: true,
      authExtraLines: ['  exchange_path: /auth/token', '  token_field: token']
    });
    globalThis.fetch = mock(() =>
      Promise.resolve(
        new Response(JSON.stringify({ agentToken: 'wrong-field', grantedScopes: [] }), { status: 200 })
      )
    ) as typeof fetch;

    await expect(
      runIntegrationCli(['demo', 'pull'], { cwd: repoRoot, ambientEnv: { DEMO_API_KEY: 'secret' } })
    ).rejects.toThrow('Session exchange failed: missing "token" in response');
  });

  test('never runs session exchange for doctor even on auth-declaring integrations with credentials', async () => {
    const repoRoot = createIntegrationRepo({ includeAuth: true });
    globalThis.fetch = mock(() => {
      throw new Error('runner-managed session exchange should be skipped for doctor');
    }) as typeof fetch;

    const result = await runIntegrationCli(['demo', 'doctor'], {
      cwd: repoRoot,
      ambientEnv: { DEMO_API_KEY: 'secret' }
    });

    expect(result).toMatchObject({
      ok: true,
      apiKey: 'secret',
      agentToken: null
    });
  });

  test('runs declared credential-tolerant commands when the credential env is missing', async () => {
    const repoRoot = createIntegrationRepo({ credentialTolerantCommands: ['pull'] });

    const result = await runIntegrationCli(['demo', 'pull'], { cwd: repoRoot, ambientEnv: {} });

    expect(result).toMatchObject({
      ok: true,
      apiKey: null,
      agentToken: null
    });
  });

  test('skips the runner-managed exchange for credential-tolerant commands on auth-declaring integrations', async () => {
    const repoRoot = createIntegrationRepo({ includeAuth: true, credentialTolerantCommands: ['pull'] });
    globalThis.fetch = mock(() => {
      throw new Error('runner-managed session exchange should be skipped for credential-tolerant commands');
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

  test('still requires credentials for commands outside credentialTolerantCommands', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['doctor', 'pull', 'mint'],
      credentialTolerantCommands: ['mint']
    });

    await expect(runIntegrationCli(['demo', 'pull'], { cwd: repoRoot, ambientEnv: {} })).rejects.toThrow(
      'Missing required credential env var: DEMO_API_KEY'
    );
  });

  test('rejects config-only integrations before command lookup', async () => {
    const repoRoot = createConfigOnlyRepo();

    await expect(runIntegrationCli(['demo', 'doctor'], { cwd: repoRoot, ambientEnv: {} })).rejects.toThrow(
      'Integration "demo" does not expose runner commands'
    );
  });
});

describe('runner cli exit mapping', () => {
  test('exits 1 when a command result is ok false and 0 when ok true', () => {
    // The mapping lives in _runner.ts's import.meta.main block, observable only
    // in a real subprocess; in-process runIntegrationCli never touches it.
    const checkoutRoot = process.cwd();
    const writeRepo = (resultSource: string): string => {
      const repoRoot = makeTempDir();
      const integrationDir = path.join(repoRoot, 'integrations', 'demo');
      fs.mkdirSync(integrationDir, { recursive: true });
      fs.writeFileSync(
        path.join(integrationDir, 'config.yaml'),
        'integration: demo\nstatus: active\n\ncommands:\n  - doctor\n  - pull\n'
      );
      fs.writeFileSync(
        path.join(integrationDir, 'index.ts'),
        `export default {\n  integration: 'demo',\n  commands: {\n    doctor: async () => ({ ok: true, action: 'doctor' }),\n    pull: async () => (${resultSource})\n  },\n  writeCommands: []\n};\n`
      );
      return repoRoot;
    };

    const failingRepo = writeRepo('{ ok: false, action: \'pull\', problem: \'crawl failed\' }');
    const failing = spawnSync(
      process.execPath,
      [path.join(checkoutRoot, 'integrations', '_runner.ts'), 'demo', 'pull'],
      { cwd: failingRepo, encoding: 'utf8', env: { ...process.env } }
    );
    expect(failing.error, `runner subprocess failed to spawn: ${failing.stderr}`).toBeUndefined();
    expect(failing.stderr).toBe('');
    expect(failing.stdout).toContain('"ok": false');
    expect(failing.status).toBe(1);

    const passingRepo = writeRepo('{ ok: true, action: \'pull\' }');
    const passing = spawnSync(
      process.execPath,
      [path.join(checkoutRoot, 'integrations', '_runner.ts'), 'demo', 'pull'],
      { cwd: passingRepo, encoding: 'utf8', env: { ...process.env } }
    );
    expect(passing.error, `runner subprocess failed to spawn: ${passing.stderr}`).toBeUndefined();
    expect(passing.stdout).toContain('"ok": true');
    expect(passing.status).toBe(0);
  });
});

describe('integration registry validation', () => {
  test('accepts valid artifactScopedCommands entries', async () => {
    const repoRoot = createIntegrationRepo({
      artifactScopedCommands: ['pull']
    });

    const registry = await loadRegistry(repoRoot);
    expect(registry.demo?.module?.artifactScopedCommands).toEqual(['pull']);
  });

  test('rejects artifactScopedCommands entries that are not declared commands', async () => {
    const repoRoot = createIntegrationRepo({
      artifactScopedCommands: ['missing']
    });

    await expect(loadRegistry(repoRoot)).rejects.toThrow(
      'module.artifactScopedCommands contains unknown command "missing"'
    );
  });

  test('accepts valid credentialTolerantCommands entries', async () => {
    const repoRoot = createIntegrationRepo({
      credentialTolerantCommands: ['pull']
    });

    const registry = await loadRegistry(repoRoot);
    expect(registry.demo?.module?.credentialTolerantCommands).toEqual(['pull']);
  });

  test('rejects credentialTolerantCommands entries that are not declared commands', async () => {
    const repoRoot = createIntegrationRepo({
      credentialTolerantCommands: ['missing']
    });

    await expect(loadRegistry(repoRoot)).rejects.toThrow(
      'module.credentialTolerantCommands contains unknown command "missing"'
    );
  });

  test('rejects modules whose commands do not exactly match the declared config commands', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['doctor', 'pull'],
      declaredCommands: ['doctor', 'pull', 'resolve']
    });

    await expect(loadRegistry(repoRoot)).rejects.toThrow('must exactly match declared config commands');
  });

  test('rejects modules exporting commands the config does not declare', async () => {
    const repoRoot = createIntegrationRepo({
      commands: ['doctor', 'pull', 'extra'],
      declaredCommands: ['doctor', 'pull']
    });

    await expect(loadRegistry(repoRoot)).rejects.toThrow('must exactly match declared config commands');
  });

  test('registers config-only integrations with a null module', async () => {
    const repoRoot = createConfigOnlyRepo();

    const registry = await loadRegistry(repoRoot);
    expect(registry.demo?.module).toBeNull();
    expect(registry.demo?.config).toMatchObject({ integration: 'demo', status: 'active' });
  });

  test('requires buildExchangePayload for auth-declaring integrations', async () => {
    const repoRoot = createIntegrationRepo({ includeAuth: true, includeExchangePayload: false });

    await expect(loadRegistry(repoRoot)).rejects.toThrow(
      'module.buildExchangePayload must be a function for auth-declaring integrations'
    );
  });

  test('rejects buildExchangePayload stubs on integrations without auth', async () => {
    const repoRoot = createIntegrationRepo({ includeExchangePayload: true });

    await expect(loadRegistry(repoRoot)).rejects.toThrow(
      'module.buildExchangePayload requires a declared auth block'
    );
  });

  test('preserves existing writeCommands validation behavior', async () => {
    const repoRoot = createIntegrationRepo({
      writeCommandsSource: "['']"
    });

    await expect(loadRegistry(repoRoot)).rejects.toThrow('module.writeCommands must be a string array');
  });
});
