// G7c live proof for formspark-settings-update criterion 7.
// Run: bun --env-file=<formspark-proof>/.env g7c-update-proof.ts <repoRoot>
// <repoRoot> is the leaf worktree checkout whose code and receipt live under
// test. Prints names, statuses and field values only, never the token.
//
// One disposable form per pass: create -> seed receipt from verified
// read-back -> real `update` command changing emailThreading only ->
// read-back -> DELETE + GET 404 + list absence. An unknown POST outcome never
// creates again: the form is found by its unique pre-checked name in a fully
// paginated list.

import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { createHash } from 'node:crypto';

const repoRoot = process.argv[2];
if (!repoRoot || !fs.existsSync(path.join(repoRoot, 'integrations', '_runner.ts'))) {
  throw new Error('usage: bun g7c-update-proof.ts <repoRoot of the leaf checkout>');
}
const token = process.env.FORMSPARK_TOKEN ?? '';
const workspaceId = process.env.FORMSPARK_WORKSPACE_ID ?? '';
if (token === '' || workspaceId === '') throw new Error('FORMSPARK_TOKEN or FORMSPARK_WORKSPACE_ID missing');

const api = 'https://api.formspark.io/public/v1';
const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const KEY = 'proof/g7c';
const receiptFile = path.join(repoRoot, '.spec', 'shared', 'business', 'integrations', 'formspark.yaml');
const intentDir = path.join(repoRoot, '.spec', 'shared', 'business', 'integrations', 'formspark-update-intents');
const intentFile = path.join(intentDir, `${KEY.replace(/\//g, '__')}.yaml`);

const sha256Hex = (value: string): string => createHash('sha256').update(value).digest('hex');
const log = (step: string, data: Record<string, unknown>): void => {
  console.log(JSON.stringify({ step, ...data }));
};

interface ApiResult { status: number; json: unknown }
const call = async (method: string, p: string, body?: object): Promise<ApiResult> => {
  const res = await fetch(`${api}${p}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await res.text();
  return { status: res.status, json: text === '' ? null : JSON.parse(text) };
};

interface FormRow { id: string; name: string }
const listForms = async (): Promise<FormRow[]> => {
  const rows: FormRow[] = [];
  let cursor: string | null = null;
  for (;;) {
    const q = new URLSearchParams({ workspaceId, limit: '100' });
    if (cursor) q.set('startingAfter', cursor);
    const r = await call('GET', `/forms?${q}`);
    if (r.status !== 200) throw new Error(`list ${r.status} ${JSON.stringify(r.json)}`);
    const env = r.json as { data?: FormRow[]; hasMore?: boolean; nextCursor?: string };
    rows.push(...(env.data ?? []));
    if (env.hasMore !== true) return rows;
    if (!env.nextCursor) throw new Error('list reported hasMore without nextCursor');
    cursor = env.nextCursor;
  }
};

const me = await call('GET', '/me');
log('me', { status: me.status, scopes: (me.json as { scopes?: string[] }).scopes ?? null });
const before = await listForms();
const name = Array.from({ length: 9 }, (_v, i) => `akrogon-proof-${today}-${i + 1}`)
  .find((candidate) => !before.some((f) => f.name === candidate));
if (!name) throw new Error('no free akrogon-proof-* name today');
log('name-precheck', { count_before: before.length, name, present: false });

const cleanupState = (): void => {
  if (fs.existsSync(intentFile)) fs.rmSync(intentFile);
  if (fs.existsSync(receiptFile)) {
    const parsed = yaml.load(fs.readFileSync(receiptFile, 'utf8')) as { schema: string; entries: Array<{ key: string }> };
    parsed.entries = parsed.entries.filter((entry) => entry.key !== KEY);
    fs.writeFileSync(receiptFile, yaml.dump(parsed));
  }
};

let id: string | null = null;
let createUnknown = false;
try {
  let created: ApiResult | undefined;
  try {
    created = await call('POST', '/forms', { name, workspaceId });
  } catch (error) {
    // Unknown POST outcome: never create again — find the form by its unique
    // pre-checked name in the fully paginated list.
    createUnknown = true;
    const listed = await listForms();
    const found = listed.filter((f) => f.name === name);
    if (found.length !== 1) {
      throw new Error(`unknown POST outcome and ${found.length} forms named ${name}; not safe to proceed`, { cause: error });
    }
    id = found[0]!.id;
    log('create-resolved-by-name', { id });
  }
  if (id === null && created !== undefined) {
    // A definite response, not an unknown outcome.
    log('create', { status: created.status });
    if (created.status !== 201) throw new Error(`create ${created.status} ${JSON.stringify(created.json)}`);
    id = (created.json as { id: string }).id;
  }

  const g1 = await call('GET', `/forms/${id}`);
  if (g1.status !== 200) throw new Error(`get-created ${g1.status}`);
  const form = g1.json as Record<string, unknown>;
  log('get-before', {
    status: g1.status,
    name: form.name,
    emailThreading: form.emailThreading,
    automaticSpamFilter: form.automaticSpamFilter,
    notificationEmails: form.notificationEmails,
    customHoneypot: form.customHoneypot,
    spamProtection: form.spamProtection
  });
  if (form.name !== name || form.workspaceId !== workspaceId) {
    throw new Error('created form failed the identity check; keeping it for evidence');
  }

  // Seed an isolated receipt from the verified read-back.
  fs.mkdirSync(path.dirname(receiptFile), { recursive: true });
  const receipt = fs.existsSync(receiptFile)
    ? (yaml.load(fs.readFileSync(receiptFile, 'utf8')) as { schema: string; entries: unknown[] })
    : { schema: 'formspark-receipt-v1', entries: [] };
  receipt.entries.push({
    key: KEY,
    owner: 'proof',
    name,
    form_id: id,
    workspace_id: workspaceId,
    protection: 'pending',
    intent_at: new Date().toISOString(),
    botpoison_public_key: process.env.BOTPOISON_PUBLIC_KEY ?? 'unprovisioned',
    recipients_confirmation: 'unknown',
    applied: {
      notification_emails: Array.isArray(form.notificationEmails) ? form.notificationEmails : [],
      custom_spam_words_sha256: typeof form.customSpamWords === 'string' ? sha256Hex(form.customSpamWords) : sha256Hex(''),
      automatic_spam_filter: form.automaticSpamFilter === true,
      custom_honeypot: null,
      email_threading: form.emailThreading === true
    }
  });
  fs.writeFileSync(receiptFile, yaml.dump(receipt));
  log('receipt-seeded', { key: KEY, form_id: id });

  const update = Bun.spawn({
    cmd: ['bun', 'integrations/_runner.ts', 'formspark', 'update',
      '--key', KEY,
      '--change', JSON.stringify({ emailThreading: false }),
      '--agent-acknowledged-write', 'true'],
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe'
  });
  const exitCode = await update.exited;
  const stdout = await new Response(update.stdout).text();
  const stderr = await new Response(update.stderr).text();
  log('update', { exit: exitCode, stdout: stdout.slice(0, 2000), stderr: stderr.slice(0, 500) });
  if (exitCode !== 0) throw new Error(`update exited ${exitCode}`);

  const g2 = await call('GET', `/forms/${id}`);
  const after = g2.json as Record<string, unknown>;
  log('get-after', {
    status: g2.status,
    emailThreading: after.emailThreading,
    automaticSpamFilter: after.automaticSpamFilter,
    notificationEmails: after.notificationEmails,
    name: after.name,
    spamProtection: after.spamProtection
  });
  const checks = {
    emailThreading_changed: after.emailThreading === false,
    name_unchanged: after.name === name,
    workspace_unchanged: after.workspaceId === workspaceId,
    recipients_unchanged: JSON.stringify(after.notificationEmails) === JSON.stringify(form.notificationEmails),
    protection_unchanged: after.spamProtection === (form.spamProtection ?? null)
  };
  log('assertions', checks);
  if (!Object.values(checks).every(Boolean)) throw new Error(`post-update assertions failed: ${JSON.stringify(checks)}`);
} finally {
  if (id !== null) {
    const del = await call('DELETE', `/forms/${id}`);
    const g3 = await call('GET', `/forms/${id}`);
    const after = await listForms();
    const absent = g3.status === 404 && !after.some((f) => f.id === id);
    log('cleanup', { delete: del.status, get_after_delete: g3.status, count_after: after.length, absent });
    if (!absent) {
      console.error(JSON.stringify({ blocker: 'absence not confirmed', form_id: id, name, created_unknown_post: createUnknown }));
      process.exitCode = 1;
    }
  }
  cleanupState();
}
