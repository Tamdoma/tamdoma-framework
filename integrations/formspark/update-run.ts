import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import type { ValidateFunction } from 'ajv';
import * as yaml from 'js-yaml';
import type { IntegrationCommandResult, IntegrationContext } from '../_internal/types';
import { createClient, FormsparkApiError } from './client';
import type { Problem } from './input';
import { record, requiredEnv, sameStrings, scopeProblems } from './provision-run';
import { loadReceipt, saveReceipt, upsertEntry } from './receipt';
import type { ReceiptApplied, ReceiptEntry } from './receipt';
import { diffApplied, sha256Hex } from './settings';
import { parseUpdateChange } from './update-input';
import type { UpdateChange } from './update-input';

// Run order (plan D4, normative):
//   parse --key/--change -> receipt key lookup -> pending-intent conflict
//   -> GET /me scopes -> GET /workspaces membership -> GET /forms/{id}
//   identity (id, workspace, name) -> completeness -> all-problems stop
//   -> reconcile-by-GET or save intent -> PATCH delta -> read-back
//   -> save mapped applied -> remove intent. Unrelated drift is reported
//   as info and never adopted.

const INTENDED = ['notificationEmails', 'customSpamWords', 'automaticSpamFilter', 'emailThreading'] as const;
const INTENDED_FIELDS = new Set<string>(INTENDED);

export interface UpdateIntent {
  schema: 'formspark-update-intent-v1';
  key: string;
  form_id: string;
  workspace_id: string;
  name: string;
  prior: ReceiptApplied;
  change: Partial<Omit<ReceiptApplied, 'custom_honeypot'>>;
  created_at: string;
}

const APPLIED_PROPERTIES = {
  notification_emails: { type: 'array', minItems: 1, maxItems: 100, items: { type: 'string', minLength: 1 } },
  custom_spam_words_sha256: { type: 'string', pattern: '^[a-f0-9]{64}$' },
  automatic_spam_filter: { type: 'boolean' },
  custom_honeypot: { type: 'null' },
  email_threading: { type: 'boolean' }
} as const;
const intentValidator: Ajv = new Ajv();
const validateIntent: ValidateFunction<UpdateIntent> = intentValidator.compile<UpdateIntent>({
  type: 'object',
  additionalProperties: false,
  required: ['schema', 'key', 'form_id', 'workspace_id', 'name', 'prior', 'change', 'created_at'],
  properties: {
    schema: { const: 'formspark-update-intent-v1' },
    key: { type: 'string', minLength: 1 },
    form_id: { type: 'string', minLength: 1 },
    workspace_id: { type: 'string', minLength: 1 },
    name: { type: 'string', minLength: 1 },
    created_at: { type: 'string', minLength: 1 },
    prior: {
      type: 'object',
      additionalProperties: false,
      required: Object.keys(APPLIED_PROPERTIES),
      properties: APPLIED_PROPERTIES
    },
    change: {
      type: 'object',
      additionalProperties: false,
      minProperties: 1,
      properties: {
        notification_emails: APPLIED_PROPERTIES.notification_emails,
        custom_spam_words_sha256: APPLIED_PROPERTIES.custom_spam_words_sha256,
        automatic_spam_filter: APPLIED_PROPERTIES.automatic_spam_filter,
        email_threading: APPLIED_PROPERTIES.email_threading
      }
    }
  }
});

export function intentDir(repoRoot: string): string {
  return path.join(repoRoot, '.spec', 'shared', 'business', 'integrations', 'formspark-update-intents');
}

export function intentPath(repoRoot: string, key: string): string {
  return path.join(intentDir(repoRoot), `${key.replace(/\//g, '__')}.yaml`);
}

export function loadUpdateIntent(repoRoot: string, key: string): UpdateIntent | null {
  const file = intentPath(repoRoot, key);
  if (!fs.existsSync(file)) return null;
  const parsed: unknown = yaml.load(fs.readFileSync(file, 'utf8'));
  if (!validateIntent(parsed)) {
    throw new TypeError(`formspark invalid update intent at ${file}: ${intentValidator.errorsText(validateIntent.errors)}`);
  }
  if (parsed.key !== key) {
    throw new Error(`formspark update intent at ${file} binds key ${JSON.stringify(parsed.key)}, not ${JSON.stringify(key)}`);
  }
  return parsed;
}

function saveIntent(repoRoot: string, intent: UpdateIntent): void {
  const file = intentPath(repoRoot, intent.key);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tempFile = `${file}.tmp-${process.pid}-${crypto.randomBytes(6).toString('hex')}`;
  fs.writeFileSync(tempFile, yaml.dump(intent));
  fs.renameSync(tempFile, file);
}

function removeIntent(repoRoot: string, key: string): void {
  const file = intentPath(repoRoot, key);
  if (fs.existsSync(file)) fs.rmSync(file);
}

// The change recorded in the intent uses receipt field names; spam words are
// kept as their sha256 so the intent never carries the raw list.
const APPLIED_KEYS = ['notification_emails', 'custom_spam_words_sha256', 'automatic_spam_filter', 'custom_honeypot', 'email_threading'] as const;

type AppliedKey = (typeof APPLIED_KEYS)[number];

function toIntentChange(change: UpdateChange): Partial<ReceiptApplied> {
  const out: Partial<ReceiptApplied> = {};
  if (change.notificationEmails !== undefined) out.notification_emails = [...change.notificationEmails];
  if (change.customSpamWords !== undefined) out.custom_spam_words_sha256 = sha256Hex(change.customSpamWords);
  if (change.automaticSpamFilter !== undefined) out.automatic_spam_filter = change.automaticSpamFilter;
  if (change.emailThreading !== undefined) out.email_threading = change.emailThreading;
  return out;
}

function sameIntentChange(a: Partial<ReceiptApplied>, b: Partial<ReceiptApplied>): boolean {
  for (const key of APPLIED_KEYS) {
    const left = a[key];
    const right = b[key];
    if (left === undefined && right === undefined) continue;
    if (key === 'notification_emails') {
      if (!Array.isArray(left) || !Array.isArray(right) || !sameStrings(left, right)) return false;
    } else if (left !== right) {
      return false;
    }
  }
  return true;
}

function appliedMatches(applied: ReceiptApplied, intent: Partial<ReceiptApplied>): boolean {
  for (const key of APPLIED_KEYS) {
    const value = intent[key];
    if (value === undefined) continue;
    if (key === 'notification_emails') {
      if (!Array.isArray(value) || !sameStrings(applied.notification_emails, value)) return false;
    } else if (applied[key as AppliedKey] !== value) {
      return false;
    }
  }
  return true;
}

// Which intended fields the remote form fails to match, reported with the
// recorded-vs-actual detail so drift and reconcile diagnostics share a shape.
function remoteMismatches(intent: Partial<ReceiptApplied>, form: Record<string, unknown>): string[] {
  const misses: string[] = [];
  if (intent.notification_emails !== undefined) {
    const actual = form.notificationEmails;
    if (!Array.isArray(actual) || !sameStrings(intent.notification_emails, actual as string[])) {
      misses.push('notificationEmails');
    }
  }
  if (intent.custom_spam_words_sha256 !== undefined) {
    const actual = form.customSpamWords;
    if (typeof actual !== 'string' || sha256Hex(actual) !== intent.custom_spam_words_sha256) {
      misses.push('customSpamWords');
    }
  }
  if (intent.automatic_spam_filter !== undefined && form.automaticSpamFilter !== intent.automatic_spam_filter) {
    misses.push('automaticSpamFilter');
  }
  if (intent.email_threading !== undefined && form.emailThreading !== intent.email_threading) {
    misses.push('emailThreading');
  }
  return misses;
}

function patchBody(change: UpdateChange, misses: string[]): Record<string, unknown> {
  const missed = new Set(misses);
  const body: Record<string, unknown> = {};
  if (change.notificationEmails !== undefined && missed.has('notificationEmails')) {
    body.notificationEmails = [...change.notificationEmails];
  }
  if (change.customSpamWords !== undefined && missed.has('customSpamWords')) {
    body.customSpamWords = change.customSpamWords;
  }
  if (change.automaticSpamFilter !== undefined && missed.has('automaticSpamFilter')) {
    body.automaticSpamFilter = change.automaticSpamFilter;
  }
  if (change.emailThreading !== undefined && missed.has('emailThreading')) {
    body.emailThreading = change.emailThreading;
  }
  return body;
}

// Drift report over fields outside the requested change, which the update
// never adopts. Targeted fields are governed by the update itself.
function unrelatedDrift(entry: ReceiptEntry, change: UpdateChange, form: Record<string, unknown>): Problem[] {
  const masked: Record<string, unknown> = { ...form };
  for (const key of Object.keys(change)) {
    if (INTENDED_FIELDS.has(key)) delete masked[key];
  }
  return diffApplied(entry.applied, masked).map((problem) => ({ ...problem, key: entry.key }));
}

interface UpdateArtifact {
  ran_at: string;
  key: string;
  problems: Problem[];
  info: Problem[];
  errors: Array<Record<string, unknown>>;
}

export async function runUpdate(repoRoot: string, ctx: IntegrationContext): Promise<IntegrationCommandResult> {
  const artifact: UpdateArtifact = {
    ran_at: new Date().toISOString(),
    key: '',
    problems: [],
    info: [],
    errors: []
  };
  const artifactPath = path.join(ctx.artifactDir, `update-${artifact.ran_at.replace(/[:.]/g, '-')}-${process.pid}.json`);
  const problems = artifact.problems;
  const info = artifact.info;
  const result = (ok: boolean): IntegrationCommandResult => ({
    ok,
    status: ok ? 'ready' : 'action-needed',
    key: artifact.key,
    actions: [],
    problems,
    info,
    artifact: path.relative(repoRoot, artifactPath)
  });
  try {
    const key = typeof ctx.args.key === 'string' ? ctx.args.key.trim() : '';
    const rawChange = ctx.args.change;
    if (key === '') {
      throw new Error('update requires --key <receipt form key>');
    }
    if (typeof rawChange !== 'string' || rawChange.trim() === '') {
      throw new Error('update requires --change <JSON partial change>');
    }
    artifact.key = key;
    const parsed = parseUpdateChange(rawChange);
    problems.push(...parsed.problems);

    const receipt = loadReceipt(repoRoot);
    const entry = receipt.entries.find((candidate) => candidate.key === key);
    if (!entry) {
      problems.push({ type: 'unknown-key', key, detail: `no receipt entry for key "${key}"` });
    }

    // A pending intent either matches the normalized request (reconcile) or
    // refuses it outright before any request; it is never overwritten.
    let reconcile: UpdateIntent | null = null;
    if (entry && parsed.change !== null) {
      const pending = loadUpdateIntent(repoRoot, key);
      if (pending !== null) {
        const requested = toIntentChange(parsed.change);
        if (!sameIntentChange(pending.change, requested)) {
          problems.push({
            type: 'intent-conflict',
            key,
            detail: `a pending update intent recorded at ${pending.created_at} holds a different change; refusing to overwrite it`
          });
        } else {
          reconcile = pending;
        }
      }
    }

    if (problems.length === 0 && entry) {
      // Read-only identity checks before any write or receipt change.
      const workspaceId = requiredEnv(ctx, 'workspace_id_env');
      const client = createClient(ctx);
      const me = record(await client.get('/me'));
      problems.push(...scopeProblems(me));
      const workspaces = await client.listAll('/workspaces');
      if (workspaceId !== entry.workspace_id) {
        problems.push({
          type: 'identity-mismatch',
          key,
          detail: `workspaceId: configured ${JSON.stringify(workspaceId)}, recorded ${JSON.stringify(entry.workspace_id)}`
        });
      }
      const visible = workspaces.map(record).find((workspace) => workspace.id === workspaceId);
      if (!visible) {
        problems.push({
          type: 'workspace-not-found',
          key,
          detail: `workspace ${workspaceId} is not visible to this token; set FORMSPARK_WORKSPACE_ID to a member workspace`
        });
      }
      let form: Record<string, unknown> | null = null;
      if (entry.form_id === null) {
        problems.push({ type: 'incomplete-receipt', key, detail: `receipt entry "${key}" has no form_id` });
      } else {
        try {
          form = record(await client.get(`/forms/${entry.form_id}`));
        } catch (error) {
          if (!(error instanceof FormsparkApiError) || error.status !== 404) throw error;
          problems.push({ type: 'form-not-found', key, detail: `GET /forms/${entry.form_id} returned 404` });
        }
      }
      if (entry.protection === 'creating') {
        problems.push({
          type: 'incomplete-receipt',
          key,
          detail: `receipt entry "${key}" is protection "creating"; the create intent must be resolved first`
        });
      }
      if (form !== null) {
        if ('id' in form && form.id !== entry.form_id) {
          problems.push({ type: 'identity-mismatch', key, detail: `id: recorded ${JSON.stringify(entry.form_id)}, actual ${JSON.stringify(form.id)}` });
        }
        if ('workspaceId' in form && form.workspaceId !== entry.workspace_id) {
          problems.push({ type: 'identity-mismatch', key, detail: `workspaceId: recorded ${JSON.stringify(entry.workspace_id)}, actual ${JSON.stringify(form.workspaceId)}` });
        }
        if ('name' in form && form.name !== entry.name) {
          problems.push({ type: 'identity-mismatch', key, detail: `name: recorded ${JSON.stringify(entry.name)}, actual ${JSON.stringify(form.name)}` });
        }
      }

      if (problems.length === 0 && form !== null && parsed.change !== null) {
        const intentChange = toIntentChange(parsed.change);
        if (reconcile !== null) {
          // Interrupted run. The receipt and remote must hold only states the
          // intent itself records; anything else stops with a diagnostic.
          if (reconcile.form_id !== entry.form_id || reconcile.workspace_id !== entry.workspace_id || reconcile.name !== entry.name) {
            problems.push({
              type: 'intent-identity-mismatch',
              key,
              detail: 'receipt identity does not match the pending update intent; intent and receipt left unchanged'
            });
          } else if (!appliedMatches(entry.applied, reconcile.prior) && !appliedMatches(entry.applied, { ...reconcile.prior, ...reconcile.change })) {
            problems.push({
              type: 'unexpected-receipt-state',
              key,
              detail: `receipt applied settings match neither the pending intent's prior nor its intended state`
            });
          } else {
            const misses = remoteMismatches(intentChange, form);
            const receiptAtIntended = appliedMatches(entry.applied, intentChange);
            if (receiptAtIntended) {
              // Saved receipt, intent removal interrupted: retire it.
              removeIntent(repoRoot, key);
              info.push({ type: 'intent-retired', key, detail: 'receipt already held the intended values; intent removed without a PATCH' });
            } else if (misses.length === 0) {
              // PATCH landed, receipt save interrupted: save the mapped fields.
              Object.assign(entry.applied, intentChange);
              saveReceipt(repoRoot, receipt);
              removeIntent(repoRoot, key);
              info.push({ type: 'intent-reconciled', key, detail: 'remote already held the intended values; receipt saved, intent removed' });
            } else {
              problems.push({
                type: 'unexpected-remote-state',
                key,
                detail: `pending intent expects ${misses.join(', ')} but the remote form does not hold the intended values`
              });
            }
            if (problems.length === 0) {
              info.push(...diffApplied(entry.applied, form).map((problem) => ({ ...problem, key })));
            }
          }
        } else {
          const misses = remoteMismatches(intentChange, form);
          info.push(...unrelatedDrift(entry, parsed.change, form));
          if (misses.length > 0) {
            const intent: UpdateIntent = {
              schema: 'formspark-update-intent-v1',
              key,
              form_id: entry.form_id!,
              workspace_id: entry.workspace_id,
              name: entry.name,
              prior: { ...entry.applied, notification_emails: [...entry.applied.notification_emails] },
              change: intentChange,
              created_at: new Date().toISOString()
            };
            saveIntent(repoRoot, intent);
            const body = patchBody(parsed.change, misses);
            await client.patch(`/forms/${entry.form_id}`, body);
            const readBack = record(await client.get(`/forms/${entry.form_id}`));
            const readBackMisses = remoteMismatches(intentChange, readBack);
            if (readBackMisses.length === 0) {
              Object.assign(entry.applied, intentChange);
              saveReceipt(repoRoot, receipt);
              removeIntent(repoRoot, key);
            } else {
              problems.push({
                type: 'unexpected-remote-state',
                key,
                detail: `read-back after PATCH does not hold the intended values for ${readBackMisses.join(', ')}; intent kept for reconciliation`
              });
            }
          } else {
            if (!appliedMatches(entry.applied, intentChange)) {
              // Remote already holds the change; the receipt is what lags.
              Object.assign(entry.applied, intentChange);
              saveReceipt(repoRoot, receipt);
            }
            info.push({ type: 'already-applied', key, detail: 'remote already held the requested values; no PATCH sent' });
          }
        }
      }
    }

    return result(problems.length === 0);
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
