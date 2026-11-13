import { describeError } from '../../_internal/errors';
import type { IntegrationCommand } from '../../_internal/types';
import { createClient } from '../client';
import type { Problem } from '../input';
import { FORM_CEILING, QUOTA_FLOOR } from '../provision-run';

const REQUIRED_SCOPES = ['workspaces:read', 'forms:read', 'forms:write'];

interface DoctorStep {
  name: string;
  ok: boolean;
  detail: string;
}

interface MePayload {
  scopes: string[];
  expiresAt: string | null;
}

interface WorkspaceEntry {
  id: string;
  plan: string;
  submissionsQuota: number;
}

function parseMe(raw: unknown): MePayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('GET /me returned a non-object payload');
  }
  const payload = raw as Record<string, unknown>;
  if (!Array.isArray(payload.scopes) || !payload.scopes.every((scope) => typeof scope === 'string')) {
    throw new Error('GET /me returned a non-array scopes field');
  }
  if (payload.expiresAt !== null && typeof payload.expiresAt !== 'string') {
    throw new Error('GET /me returned a non-string expiresAt field');
  }
  return { scopes: payload.scopes as string[], expiresAt: payload.expiresAt as string | null };
}

function parseWorkspace(raw: unknown): WorkspaceEntry {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('workspace entry is not an object');
  }
  const entry = raw as Record<string, unknown>;
  if (typeof entry.id !== 'string' || typeof entry.plan !== 'string' || typeof entry.submissionsQuota !== 'number') {
    throw new Error('workspace entry is missing id, plan or submissionsQuota');
  }
  return { id: entry.id, plan: entry.plan, submissionsQuota: entry.submissionsQuota };
}

const doctor: IntegrationCommand = async (ctx) => {
  const steps: DoctorStep[] = [];
  const problems: Problem[] = [];
  const info: Problem[] = [];

  const workspaceIdEnv = typeof ctx.settings.workspace_id_env === 'string' ? ctx.settings.workspace_id_env : null;
  const botpoisonKeyEnv =
    typeof ctx.settings.botpoison_public_key_env === 'string' ? ctx.settings.botpoison_public_key_env : null;
  const missingSettings = [
    ['workspace_id_env', workspaceIdEnv],
    ['botpoison_public_key_env', botpoisonKeyEnv]
  ]
    .filter(([, value]) => value === null)
    .map(([name]) => name as string);
  for (const name of missingSettings) {
    problems.push({ type: 'missing-setting', detail: 'config.yaml is missing settings.' + name });
  }
  steps.push({
    name: 'config',
    ok: missingSettings.length === 0,
    detail:
      missingSettings.length === 0
        ? 'Config loaded and schema-valid.'
        : 'Missing config settings: ' + missingSettings.join(', ')
  });

  const tokenEnvName = ctx.apiKeyEnv ?? ctx.missingCredentialEnv ?? null;
  const missingEnvNames: string[] = [];
  if (tokenEnvName !== null && !ctx.envValues[tokenEnvName]?.trim()) {
    missingEnvNames.push(tokenEnvName);
  }
  for (const name of [workspaceIdEnv, botpoisonKeyEnv]) {
    if (name !== null && !ctx.envValues[name]?.trim()) {
      missingEnvNames.push(name);
    }
  }
  if (missingEnvNames.length > 0) {
    problems.push({ type: 'missing-env', detail: 'Missing required env vars: ' + missingEnvNames.join(', ') });
  }
  steps.push({
    name: 'env',
    ok: missingEnvNames.length === 0,
    detail:
      missingEnvNames.length === 0
        ? 'Required env vars resolved.'
        : 'Missing required env vars: ' + missingEnvNames.join(', ')
  });

  const client = ctx.apiKey?.trim() ? createClient(ctx) : null;
  let me: MePayload | null = null;
  let tokenStepOk = false;
  if (client === null) {
    steps.push({
      name: 'token',
      ok: false,
      detail: 'Skipped: ' + (tokenEnvName ?? 'the credential env var') + ' is missing.'
    });
  } else {
    try {
      me = parseMe(await client.get('/me'));
      const missingScopes = REQUIRED_SCOPES.filter((scope) => !me!.scopes.includes(scope));
      if (missingScopes.length > 0) {
        problems.push({
          type: 'missing-scope',
          detail: 'Token is missing scopes: ' + missingScopes.join(', ')
        });
      }
      const expired = me.expiresAt !== null && Date.parse(me.expiresAt) <= Date.now();
      if (expired) {
        problems.push({ type: 'token-expired', detail: 'Token expired at ' + me.expiresAt });
      }
      tokenStepOk = missingScopes.length === 0 && !expired;
      steps.push({
        name: 'token',
        ok: tokenStepOk,
        detail: tokenStepOk
          ? 'Token grants ' + REQUIRED_SCOPES.join(', ') + ' (expiresAt: ' + String(me.expiresAt) + ').'
          : 'Token check failed; see problems.'
      });
    } catch (error) {
      problems.push({ type: 'token-check-failed', detail: describeError(error) });
      steps.push({ name: 'token', ok: false, detail: describeError(error) });
    }
  }

  let workspaces: WorkspaceEntry[] = [];
  let workspacesStepOk = false;
  if (client === null) {
    steps.push({ name: 'workspaces', ok: false, detail: 'Skipped: no credential available.' });
  } else {
    try {
      workspaces = (await client.listAll('/workspaces')).map(parseWorkspace);
      workspacesStepOk = true;
      steps.push({
        name: 'workspaces',
        ok: true,
        detail: workspaces.length + ' workspace(s) visible to the token.'
      });
    } catch (error) {
      problems.push({ type: 'workspaces-check-failed', detail: describeError(error) });
      steps.push({ name: 'workspaces', ok: false, detail: describeError(error) });
    }
  }

  const workspaceId = workspaceIdEnv !== null ? ctx.envValues[workspaceIdEnv]?.trim() || null : null;

  // Per-workspace form counts: one listAll per non-FREE workspace. Runs whether
  // or not FORMSPARK_WORKSPACE_ID is set; a failed read on the configured
  // workspace is handed to the workspace step below (forms-check-failed),
  // anywhere else it is an info entry with formCount null.
  const formCounts = new Map<string, number | null>();
  let configuredFormsError: unknown = null;
  if (client !== null && workspacesStepOk) {
    for (const entry of workspaces) {
      if (entry.plan === 'FREE') continue;
      try {
        formCounts.set(
          entry.id,
          (await client.listAll('/forms?workspaceId=' + encodeURIComponent(entry.id))).length
        );
      } catch (error) {
        formCounts.set(entry.id, null);
        if (entry.id === workspaceId) {
          configuredFormsError = error;
        } else {
          info.push({
            type: 'workspace-forms-unread',
            key: entry.id,
            detail: 'workspace ' + entry.id + ': ' + describeError(error)
          });
        }
      }
    }
  }

  let workspace: { id: string; plan: string; submissionsQuota: number; formCount: number | null } | null = null;
  if (workspaceId === null || client === null || !workspacesStepOk) {
    steps.push({
      name: 'workspace',
      ok: false,
      detail:
        'Skipped: ' +
        (workspaceId === null
          ? (workspaceIdEnv ?? 'the workspace env var') + ' is missing.'
          : 'earlier checks failed.')
    });
  } else {
    const found = workspaces.find((entry) => entry.id === workspaceId);
    if (!found) {
      problems.push({
        type: 'workspace-not-found',
        detail: (workspaceIdEnv ?? 'FORMSPARK_WORKSPACE_ID') + ' is not among the workspaces visible to the token.'
      });
      steps.push({ name: 'workspace', ok: false, detail: 'Configured workspace is not visible to the token.' });
    } else {
      if (found.plan === 'FREE') {
        problems.push({ type: 'workspace-free', detail: 'Configured workspace is on the FREE plan.' });
      }
      if (found.submissionsQuota <= 0) {
        problems.push({ type: 'workspace-no-quota', detail: 'Configured workspace has no submissions quota.' });
      }
      const formCount = found.plan === 'FREE' ? null : (formCounts.get(found.id) ?? null);
      if (configuredFormsError !== null) {
        problems.push({ type: 'forms-check-failed', detail: describeError(configuredFormsError) });
      }
      workspace = { ...found, formCount };
      const ok = found.plan !== 'FREE' && found.submissionsQuota > 0 && formCount !== null;
      steps.push({
        name: 'workspace',
        ok,
        detail: ok
          ? 'Workspace is on a paid plan with quota ' + String(found.submissionsQuota) + '.'
          : 'Workspace check failed; see problems.'
      });
    }
  }

  for (const entry of workspaces) {
    if (entry.plan === 'FREE') continue;
    if (entry.submissionsQuota > 0 && entry.submissionsQuota < QUOTA_FLOOR) {
      info.push({
        type: 'workspace-low-quota',
        key: entry.id,
        detail:
          'workspace ' + entry.id + ' (plan ' + entry.plan + ') has ' + String(entry.submissionsQuota) +
          ' submissions remaining of ' + String(QUOTA_FLOOR) + ' minimum; buy a submissions bundle in the Formspark dashboard'
      });
    }
    const count = formCounts.get(entry.id);
    if (count !== null && count !== undefined && count >= FORM_CEILING) {
      info.push({
        type: 'workspace-near-form-cap',
        key: entry.id,
        detail:
          'workspace ' + entry.id + ' holds ' + String(count) + ' of 100 forms (cap warning at ' +
          String(FORM_CEILING) + '); create and upgrade a new workspace in the Formspark dashboard'
      });
    }
  }

  const ok = steps.every((step) => step.ok);
  const result: Record<string, unknown> = {
    ok,
    status: ok ? 'ready' : 'action-needed',
    steps,
    problems,
    info
  };
  if (me !== null) {
    result.token = { scopes: me.scopes, expiresAt: me.expiresAt };
  }
  if (workspacesStepOk) {
    result.workspaces = workspaces.map((entry) => ({
      ...entry,
      free: entry.plan === 'FREE',
      formCount: entry.plan === 'FREE' ? null : (formCounts.get(entry.id) ?? null)
    }));
  }
  result.workspace = workspace;
  return result;
};

export default doctor;
