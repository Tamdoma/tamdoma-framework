import fs from 'node:fs';
import path from 'node:path';
import type { IntegrationCommandResult, IntegrationContext } from '../_internal/types';
import { createClient, FormsparkApiError } from './client';
import type { FormsparkClient } from './client';
import { parseProvisionInput } from './input';
import type { ParsedProvisionInput, Problem, ProvisionFormInput } from './input';
import { loadReceipt, saveReceipt, upsertEntry } from './receipt';
import type { Receipt, ReceiptEntry } from './receipt';
import { createPayload, diffApplied, loadSpamWords, sameRecipients, toApplied } from './settings';
import type { FormCreateFields } from './settings';

// Run order (design D4, normative):
//   validate -> GET /me (scopes workspaces:read, forms:read, forms:write)
//   -> GET /workspaces (FORMSPARK_WORKSPACE_ID present, plan not FREE, submissionsQuota > 0)
//   -> split recorded/missing -> recovery + drift reads
//   -> room check (only when missing > 0) -> all-problems stop
//   -> create loop -> PATCH/GET protection loop -> result.
// Any problem stops the run before the create and protection loops (design step 5, C2).

const FORM_LIMIT = 100;
export const QUOTA_FLOOR = 5000;
export const FORM_CEILING = 90;
export const REQUIRED_SCOPES = ['workspaces:read', 'forms:read', 'forms:write'] as const;

interface ProvisionAction {
  type: string;
  key: string;
  name: string;
  form_id: string;
  instruction: string;
}

interface KeyOutcome {
  key: string;
  name: string | null;
  form_id: string | null;
  protection: ReceiptEntry['protection'] | 'missing';
  notes: string[];
}

interface ProvisionArtifact {
  ran_at: string;
  workspace_id: string;
  problems: Problem[];
  actions: ProvisionAction[];
  info: Problem[];
  outcomes: KeyOutcome[];
  errors: Array<Record<string, unknown>>;
}

export function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readProvisionInput(repoRoot: string, ctx: IntegrationContext): ParsedProvisionInput {
  const flag = ctx.args.input;
  if (typeof flag !== 'string' || flag.trim() === '') {
    throw new Error('provision requires --input <path to provision input JSON>');
  }
  const file = path.resolve(repoRoot, flag);
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(
      `provision input at ${file} is not readable JSON: ${error instanceof Error ? error.message : String(error)}`
    );
  }
  // Structural input errors are fatal (bad build config); field-level errors are problems.
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)
      || typeof (raw as Record<string, unknown>).client !== 'string'
      || !Array.isArray((raw as Record<string, unknown>).forms)) {
    throw new Error(
      `provision input at ${file} must be a JSON object { client: string, forms: [...] }`
    );
  }
  return parseProvisionInput(JSON.stringify(raw));
}

export function requiredEnv(ctx: IntegrationContext, setting: string): string {
  const envName = ctx.settings[setting];
  if (typeof envName !== 'string' || envName === '') {
    throw new Error(`formspark config is missing settings.${setting}`);
  }
  const value = ctx.envValues[envName];
  if (value === undefined || value === '') {
    throw new Error(`Missing required env var: ${envName}`);
  }
  return value;
}

function driftProblems(
  entry: ReceiptEntry,
  form: Record<string, unknown>,
  expectedWorkspaceId: string
): Problem[] {
  const problems: Problem[] = [];
  if ('workspaceId' in form && form.workspaceId !== expectedWorkspaceId) {
    problems.push({
      type: 'settings-drift',
      key: entry.key,
      detail: `workspaceId: recorded ${expectedWorkspaceId}, actual ${String(form.workspaceId)}`
    });
  }
  return problems.concat(diffApplied(entry.applied, form).map((problem) => ({ ...problem, key: entry.key })));
}

export function scopeProblems(me: Record<string, unknown>): Problem[] {
  const scopes = Array.isArray(me.scopes) ? me.scopes : [];
  const missing = REQUIRED_SCOPES.filter((scope) => !scopes.includes(scope));
  return missing.map((scope) => ({
    type: 'missing-scope',
    detail: `token lacks required scope ${scope}`
  }));
}

function workspaceProblems(workspaces: unknown[], workspaceId: string): Problem[] {
  const workspace = workspaces.map(record).find((candidate) => candidate.id === workspaceId);
  if (!workspace) {
    return [{
      type: 'workspace-not-found',
      detail: `workspace ${workspaceId} is not visible to this token; set FORMSPARK_WORKSPACE_ID to a member workspace`
    }];
  }
  const problems: Problem[] = [];
  if (workspace.plan === 'FREE') {
    problems.push({
      type: 'workspace-free',
      detail: `workspace ${workspaceId} is on the FREE plan; upgrade it in the Formspark dashboard`
    });
  }
  const quota = workspace.submissionsQuota;
  if (typeof quota !== 'number' || quota <= 0) {
    problems.push({
      type: 'workspace-no-quota',
      detail: `workspace ${workspaceId} has no submissions quota; buy a submissions bundle in the Formspark dashboard`
    });
  }
  return problems;
}

async function enableProtection(
  client: FormsparkClient,
  entry: ReceiptEntry,
  actions: ProvisionAction[]
): Promise<void> {
  try {
    await client.patch(`/forms/${entry.form_id}`, { spamProtection: 'BOTPOISON' });
  } catch (error) {
    // A 400 means the dashboard paste has not happened yet: the form stays pending
    // and the operator gets the paste step. Any other failure is fatal.
    if (!(error instanceof FormsparkApiError) || error.status !== 400) throw error;
    actions.push({
      type: 'botpoison-paste',
      key: entry.key,
      name: entry.name,
      form_id: entry.form_id!,
      instruction: "paste the client's Botpoison secret in this form's spam protection settings"
    });
    return;
  }
  const readBack = record(await client.get(`/forms/${entry.form_id}`));
  if (readBack.spamProtection === 'BOTPOISON') {
    entry.protection = 'ready';
  }
}

export async function runProvision(repoRoot: string, ctx: IntegrationContext): Promise<IntegrationCommandResult> {
  const artifact: ProvisionArtifact = {
    ran_at: new Date().toISOString(),
    workspace_id: '',
    problems: [],
    actions: [],
    info: [],
    outcomes: [],
    errors: []
  };
  const artifactPath = path.join(ctx.artifactDir, `provision-${artifact.ran_at.replace(/[:.]/g, '-')}-${process.pid}.json`);
  try {
    const parsed = readProvisionInput(repoRoot, ctx);
    const workspaceId = requiredEnv(ctx, 'workspace_id_env');
    const botpoisonKey = requiredEnv(ctx, 'botpoison_public_key_env');
    artifact.workspace_id = workspaceId;
    const client = createClient(ctx);
    const receipt = loadReceipt(repoRoot);
    const spamWords = loadSpamWords(repoRoot);
    const problems = artifact.problems;
    const actions = artifact.actions;
    const info = artifact.info;
    problems.push(...parsed.problems);

    const recorded = new Map<string, ReceiptEntry>(receipt.entries.map((entry) => [entry.key, entry]));
    const outcomeFor = (key: string): KeyOutcome => artifact.outcomes.find((outcome) => outcome.key === key)!;
    for (const form of parsed.input.forms) {
      const entry = recorded.get(form.key);
      artifact.outcomes.push({
        key: form.key,
        name: entry?.name ?? parsed.names.get(form.key) ?? null,
        form_id: entry?.form_id ?? null,
        protection: entry?.protection ?? 'missing',
        notes: []
      });
      // Input recipients vs applied.notification_emails is info only (form-settings D1 1a):
      // never a problem, never a PATCH. Re-apply is a separate operation.
      if (entry && !sameRecipients(form.recipients, entry.applied.notification_emails)) {
        info.push({
          type: 'recipient-diff',
          key: form.key,
          detail: `input recipients differ from recorded applied.notification_emails for "${form.key}"; no re-apply performed`
        });
      }
    }

    const me = record(await client.get('/me'));
    problems.push(...scopeProblems(me));
    const workspaces = await client.listAll('/workspaces');
    problems.push(...workspaceProblems(workspaces, workspaceId));
    const configuredWorkspace = workspaces.map(record).find((candidate) => candidate.id === workspaceId);
    const quota = configuredWorkspace?.submissionsQuota;
    if (
      configuredWorkspace !== undefined
      && configuredWorkspace.plan !== 'FREE'
      && typeof quota === 'number'
      && quota > 0
      && quota < QUOTA_FLOOR
    ) {
      info.push({
        type: 'workspace-low-quota',
        key: workspaceId,
        detail: `workspace ${workspaceId} (plan ${String(configuredWorkspace.plan)}) has ${quota} submissions remaining of ${QUOTA_FLOOR} minimum; buy a submissions bundle in the Formspark dashboard`
      });
    }

    // Recorded-entry verification: recovery of interrupted creates plus drift reads.
    // verifiedProtection remembers what the drift GET read back so already-BOTPOISON
    // ready entries skip the PATCH (criterion 8).
    const verifiedProtection = new Map<string, unknown>();
    for (const form of parsed.input.forms) {
      const entry = recorded.get(form.key);
      if (!entry) continue;
      const outcome = outcomeFor(form.key);
      if (entry.protection === 'creating') {
        problems.push({
          type: 'unresolved-create-intent',
          key: entry.key,
          detail: `create intent recorded at ${entry.intent_at} for "${entry.key}" but the POST outcome is unknown; inspect the workspace and repair the receipt`
        });
        outcome.notes.push('unresolved create intent; never re-POSTed');
        continue;
      }
      if (entry.form_id === null) {
        throw new Error(`receipt entry "${entry.key}" is ${entry.protection} without a form_id`);
      }
      const readBack = record(await client.get(`/forms/${entry.form_id}`));
      if (entry.protection === 'ready') {
        verifiedProtection.set(entry.key, readBack.spamProtection);
      }
      const drift = driftProblems(entry, readBack, entry.workspace_id);
      if (entry.protection === 'unverified') {
        if (drift.length === 0) {
          entry.protection = 'pending';
          saveReceipt(repoRoot, receipt);
          outcome.notes.push('unverified read-back matched; advanced to pending');
        } else {
          problems.push(...drift);
          outcome.notes.push('unverified read-back drifted; left unverified');
        }
      } else {
        problems.push(...drift);
      }
      outcome.form_id = entry.form_id;
      outcome.protection = entry.protection;
    }

    const missingForms = parsed.input.forms.filter((form) => !recorded.has(form.key));
    if (missingForms.length > 0) {
      const formCount = (await client.listAll(`/forms?workspaceId=${encodeURIComponent(workspaceId)}`)).length;
      if (formCount + missingForms.length > FORM_LIMIT) {
        problems.push({
          type: 'form-cap',
          detail: `workspace ${workspaceId} holds ${formCount} forms and ${missingForms.length} are missing; the limit is ${FORM_LIMIT}. Create and upgrade a new workspace in the Formspark dashboard, set FORMSPARK_WORKSPACE_ID to its id and rerun.`
        });
      }
      const totalAfter = formCount + missingForms.length;
      if (FORM_CEILING <= totalAfter && totalAfter <= FORM_LIMIT) {
        info.push({
          type: 'workspace-near-form-cap',
          key: workspaceId,
          detail: `workspace ${workspaceId} would hold ${totalAfter} of ${FORM_LIMIT} forms after this run (cap warning at ${FORM_CEILING}); create and upgrade a new workspace in the Formspark dashboard`
        });
      }
    }

    // All problems stop the run here, before any POST (design step 5).
    const madeReady = new Set<string>();
    if (problems.length === 0) {
      // Create loop (step 6): creating -> POST -> unverified -> GET -> pending.
      const creatable = missingForms.filter((form) => parsed.names.has(form.key));
      for (const form of creatable) {
        const name = parsed.names.get(form.key)!;
        const outcome = outcomeFor(form.key);
        const payload: FormCreateFields = createPayload(name, workspaceId, form.recipients, spamWords);
        const entry: ReceiptEntry = {
          key: form.key,
          owner: form.owner,
          name,
          form_id: null,
          workspace_id: workspaceId,
          protection: 'creating',
          intent_at: new Date().toISOString(),
          botpoison_public_key: botpoisonKey,
          recipients_confirmation: 'unknown',
          applied: toApplied(payload)
        };
        upsertEntry(receipt, entry);
        saveReceipt(repoRoot, receipt);
        recorded.set(form.key, entry);

        const created = record(await client.post('/forms', payload as unknown as Record<string, unknown>));
        const formId = created.id;
        if (typeof formId !== 'string' || formId === '') {
          throw new Error('formspark POST /forms returned no form id; run stopped with the entry left as "creating"');
        }
        entry.form_id = formId;
        entry.protection = 'unverified';
        outcome.form_id = formId;
        outcome.protection = 'unverified';
        saveReceipt(repoRoot, receipt);

        const readBack = record(await client.get(`/forms/${formId}`));
        // The created form must read back the target workspace (step 6) and every sent field.
        const drift = driftProblems(entry, readBack, workspaceId);
        if ('name' in readBack && readBack.name !== name) {
          drift.push({
            type: 'settings-drift',
            key: entry.key,
            detail: `name: sent ${JSON.stringify(name)}, read back ${JSON.stringify(readBack.name)}`
          });
        }
        if (drift.length === 0) {
          entry.protection = 'pending';
          outcome.protection = 'pending';
          saveReceipt(repoRoot, receipt);
          outcome.notes.push('created and verified');
        } else {
          problems.push(...drift);
          outcome.notes.push('created but read-back drifted; left unverified');
        }
      }

      // Key refresh (receipt-key-sync): the receipt key is a copy of the env key.
      // Sync every entry named in this run's input once, before the protection
      // loop's early continues, so ready-BOTPOISON and PATCH-400 pending entries
      // persist the new key; created entries already carry it.
      let keyRefreshed = false;
      for (const form of parsed.input.forms) {
        const entry = recorded.get(form.key);
        if (entry && entry.botpoison_public_key !== botpoisonKey) {
          entry.botpoison_public_key = botpoisonKey;
          keyRefreshed = true;
        }
      }
      if (keyRefreshed) saveReceipt(repoRoot, receipt);

      // Protection loop (step 7): every pending entry gets PATCH + GET; a 400 is the
      // missing dashboard paste and becomes an action (P6/P9/P16). A recorded ready
      // entry whose drift read-back showed non-BOTPOISON re-enters the same flow and
      // is demoted to pending first (criterion 8); BOTPOISON read-backs skip PATCH.
      for (const form of parsed.input.forms) {
        const entry = recorded.get(form.key);
        const outcome = outcomeFor(form.key);
        if (!entry) continue;
        if (entry.protection === 'ready') {
          if (verifiedProtection.get(entry.key) === 'BOTPOISON') continue;
          entry.protection = 'pending';
          saveReceipt(repoRoot, receipt);
          outcome.protection = 'pending';
          outcome.notes.push('ready entry read back non-BOTPOISON; demoted to pending');
        }
        if (entry.protection !== 'pending') continue;
        await enableProtection(client, entry, actions);
        if (entry.protection === 'ready') {
          saveReceipt(repoRoot, receipt);
          outcome.protection = 'ready';
          madeReady.add(entry.key);
        } else {
          outcome.notes.push('protection enable pending; see actions');
        }
        outcome.form_id = entry.form_id;
      }
    }

    for (const outcome of artifact.outcomes) {
      const entry = recorded.get(outcome.key);
      if (entry) {
        outcome.form_id = entry.form_id;
        outcome.protection = entry.protection;
      }
    }
    const entries = artifact.outcomes.map((outcome) => ({
      key: outcome.key,
      name: outcome.name,
      form_id: outcome.form_id,
      protection: outcome.protection === 'missing' ? null : outcome.protection
    }));
    const recipientsConfirmationUnknown = parsed.input.forms
      .map((form) => recorded.get(form.key))
      .filter((entry): entry is ReceiptEntry => entry !== undefined)
      .filter((entry) => entry.protection === 'pending' || madeReady.has(entry.key))
      .map((entry) => ({ key: entry.key, recipients: [...entry.applied.notification_emails] }));
    const ok = problems.length === 0
      && actions.length === 0
      && artifact.outcomes.every((outcome) => outcome.protection === 'ready');
    return {
      ok,
      status: ok ? 'ready' : 'action-needed',
      entries,
      actions,
      problems,
      info,
      recipients_confirmation_unknown: recipientsConfirmationUnknown,
      artifact: path.relative(repoRoot, artifactPath)
    };
  } catch (error) {
    artifact.errors.push(error instanceof FormsparkApiError
      ? { type: 'FormsparkApiError', method: error.method, path: error.path, status: error.status, code: error.code, body: error.body }
      : { type: 'Error', message: error instanceof Error ? error.message : String(error) });
    throw error;
  } finally {
    fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
    fs.writeFileSync(artifactPath, JSON.stringify(artifact, null, 2));
  }
}
