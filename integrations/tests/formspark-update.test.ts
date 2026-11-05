import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, mock, test } from 'bun:test';
import yaml from 'js-yaml';
import { runIntegrationCli } from '../_runner';
import type { Problem } from '../formspark/input';
import { loadReceipt, receiptPath } from '../formspark/receipt';
import type { ReceiptEntry } from '../formspark/receipt';
import { sha256Hex } from '../formspark/settings';
import { intentDir, intentPath } from '../formspark/update-run';
import type { UpdateIntent } from '../formspark/update-run';
import { parseUpdateChange } from '../formspark/update-input';

const WS_ID = 'ws-1';
const SPAM_WORDS = 'spam-words-fixture';
const RECIPIENTS = ['a@example.com'];
const FORM_NAME = 'Acme - Website - Contact Form';
const FORM_ID = 'form-1';
const KEY = 'site/contact';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];
const REAL_INTEGRATIONS = path.resolve(import.meta.dir, '..');

interface ApiCall {
  method: string;
  pathname: string;
  url: URL;
  body: Record<string, unknown> | undefined;
}

function jsonResponse(status: number, payload: unknown): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

function formBack(id: string, workspaceId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id,
    workspaceId,
    name: FORM_NAME,
    notificationEmails: [...RECIPIENTS],
    customSpamWords: SPAM_WORDS,
    automaticSpamFilter: true,
    customHoneypot: null,
    emailThreading: true,
    spamProtection: null,
    ...overrides
  };
}

function stubApi(
  overrides: {
    forms?: Map<string, Record<string, unknown>>;
    me?: () => Response;
    workspaces?: () => Response;
    getForm?: (id: string) => Response;
    patch?: (id: string, body: Record<string, unknown>) => Response;
  } = {}
): ApiCall[] {
  const calls: ApiCall[] = [];
  const forms = overrides.forms ?? new Map<string, Record<string, unknown>>();
  const handlers = {
    me: overrides.me ?? (() => jsonResponse(200, {
      scopes: ['workspaces:read', 'forms:read', 'forms:write'],
      expiresAt: null
    })),
    workspaces: overrides.workspaces ?? (() => jsonResponse(200, {
      data: [{ id: WS_ID, name: 'Agency', plan: 'BUNDLE_50000', submissionsQuota: 49764 }],
      hasMore: false,
      nextCursor: null
    })),
    getForm: overrides.getForm ?? ((id: string) => {
      const form = forms.get(id);
      return form
        ? jsonResponse(200, form)
        : jsonResponse(404, { status: 404, code: 'not_found', detail: 'no such form' });
    }),
    patch: overrides.patch ?? ((id: string, body: Record<string, unknown>) => {
      const form = forms.get(id);
      if (form) Object.assign(form, body);
      return jsonResponse(200, { id });
    })
  };
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
    const method = init?.method ?? 'GET';
    const pathname = url.pathname.replace(/^(\/public\/v1)+/, '');
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : undefined;
    calls.push({ method, pathname, url, body });
    const formMatch = /^\/forms\/(.+)$/.exec(pathname);
    let response: Response;
    if (method === 'GET' && pathname === '/me') response = handlers.me();
    else if (method === 'GET' && pathname === '/workspaces') response = handlers.workspaces();
    else if (method === 'GET' && formMatch) response = handlers.getForm(formMatch[1]!);
    else if (method === 'PATCH' && formMatch) response = handlers.patch(formMatch[1]!, body ?? {});
    else response = jsonResponse(404, { status: 404, code: 'not_found', detail: `unstubbed ${method} ${pathname}` });
    return Promise.resolve(response);
  }) as typeof fetch;
  return calls;
}

function copyTree(source: string, target: string): void {
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    if (entry.name.endsWith('.test.ts')) continue;
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) {
      copyTree(from, to);
    } else {
      fs.copyFileSync(from, to);
    }
  }
}

function makeRepo(): string {
  const repo: string = fs.mkdtempSync(path.join(os.tmpdir(), 'formspark-update-test-'));
  tempDirs.push(repo);
  fs.symlinkSync(path.join(REAL_INTEGRATIONS, '..', 'node_modules'), path.join(repo, 'node_modules'), 'dir');
  copyTree(path.join(REAL_INTEGRATIONS, '_internal'), path.join(repo, 'integrations', '_internal'));
  copyTree(path.join(REAL_INTEGRATIONS, 'formspark'), path.join(repo, 'integrations', 'formspark'));
  fs.copyFileSync(path.join(REAL_INTEGRATIONS, '_runner.ts'), path.join(repo, 'integrations', '_runner.ts'));
  const lib = path.join(repo, '.claude', 'skills', '_shared', 'libraries', 'formspark');
  fs.mkdirSync(lib, { recursive: true });
  fs.writeFileSync(path.join(lib, 'spam-words.txt'), SPAM_WORDS);
  fs.writeFileSync(
    path.join(repo, '.env'),
    `FORMSPARK_TOKEN=token-secret-xyz\nFORMSPARK_WORKSPACE_ID=${WS_ID}\nBOTPOISON_PUBLIC_KEY=pk-test\n`
  );
  fs.mkdirSync(path.join(repo, '.temp', 'integrations', 'formspark'), { recursive: true });
  return repo;
}

function receiptEntry(overrides: Partial<ReceiptEntry> = {}): ReceiptEntry {
  return {
    key: KEY,
    owner: 'site',
    name: FORM_NAME,
    form_id: FORM_ID,
    workspace_id: WS_ID,
    protection: 'pending',
    intent_at: '2026-10-10T00:00:00.000Z',
    botpoison_public_key: 'pk-test',
    recipients_confirmation: 'unknown',
    applied: {
      notification_emails: [...RECIPIENTS],
      custom_spam_words_sha256: sha256Hex(SPAM_WORDS),
      automatic_spam_filter: true,
      custom_honeypot: null,
      email_threading: true
    },
    ...overrides
  };
}

function writeEntryYaml(repo: string, entries: ReceiptEntry[]): void {
  const receipt = { schema: 'formspark-receipt-v1', entries };
  const file = receiptPath(repo);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, yaml.dump(receipt));
}

function run(repo: string, args: Record<string, string | boolean>): Promise<Record<string, unknown>> {
  const argv = ['formspark', 'update'];
  for (const [flag, value] of Object.entries(args)) {
    argv.push(`--${flag}`);
    if (value !== true) argv.push(String(value));
  }
  return runIntegrationCli(argv, { cwd: repo, ambientEnv: {} }) as Promise<Record<string, unknown>>;
}

function updateArgs(repo: string, change: Record<string, unknown>, extra: Record<string, string | boolean> = {}): Record<string, string | boolean> {
  return { key: KEY, change: JSON.stringify(change), 'agent-acknowledged-write': 'true', ...extra };
}

function writeIntent(repo: string, intent: UpdateIntent): void {
  fs.mkdirSync(intentDir(repo), { recursive: true });
  fs.writeFileSync(intentPath(repo, KEY), yaml.dump(intent));
}

function makeIntent(overrides: Partial<UpdateIntent> = {}): UpdateIntent {
  return {
    schema: 'formspark-update-intent-v1',
    key: KEY,
    form_id: FORM_ID,
    workspace_id: WS_ID,
    name: FORM_NAME,
    prior: {
      notification_emails: [...RECIPIENTS],
      custom_spam_words_sha256: sha256Hex(SPAM_WORDS),
      automatic_spam_filter: true,
      custom_honeypot: null,
      email_threading: true
    },
    change: { email_threading: false },
    created_at: '2026-10-18T00:00:00.000Z',
    ...overrides
  };
}

function problemTypes(result: Record<string, unknown>): string[] {
  return (result.problems as Problem[]).map((problem) => problem.type);
}

function patchCalls(calls: ApiCall[]): ApiCall[] {
  return calls.filter((call) => call.method === 'PATCH');
}

function seededRepo(overrides: Record<string, unknown> = {}): { repo: string; calls: ApiCall[] } {
  const repo = makeRepo();
  writeEntryYaml(repo, [receiptEntry(overrides as Partial<ReceiptEntry>)]);
  const calls = stubApi({ forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID)]]) });
  return { repo, calls };
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('registered command (criterion 1)', () => {
  test('update without the write acknowledgement is rejected', async () => {
    const { repo } = seededRepo();
    await expect(
      run(repo, { key: KEY, change: JSON.stringify({ emailThreading: false }) })
    ).rejects.toThrow(/agent-acknowledged-write/);
  });

  test.each([
    ['emailThreading', { emailThreading: false }, { email_threading: false }],
    ['automaticSpamFilter', { automaticSpamFilter: false }, { automatic_spam_filter: false }],
    ['notificationEmails', { notificationEmails: ['b@example.com', 'c@example.com'] }, { notification_emails: ['b@example.com', 'c@example.com'] }]
  ])('%s is the only field PATCHed and lands mapped in the receipt', async (field, change, appliedPart) => {
    const { repo, calls } = seededRepo();
    const result = await run(repo, updateArgs(repo, change));

    expect(result.ok).toBe(true);
    const patches = patchCalls(calls);
    expect(patches).toHaveLength(1);
    expect(patches[0]?.pathname).toBe(`/forms/${FORM_ID}`);
    expect(Object.keys(patches[0]?.body ?? {})).toEqual([field]);

    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.applied).toMatchObject(appliedPart);
    expect(entry.name).toBe(FORM_NAME);
    expect(entry.protection).toBe('pending');
  });

  test('customSpamWords is trimmed, PATCHed and stored as its sha256', async () => {
    const { repo, calls } = seededRepo();
    const result = await run(repo, updateArgs(repo, { customSpamWords: '  new spam words  ' }));

    expect(result.ok).toBe(true);
    const patches = patchCalls(calls);
    expect(patches).toHaveLength(1);
    expect(patches[0]?.body).toEqual({ customSpamWords: 'new spam words' });
    expect(loadReceipt(repo).entries[0]!.applied.custom_spam_words_sha256).toBe(sha256Hex('new spam words'));
  });
});

describe('input validation (criterion 2)', () => {
  test.each([
    ['name', { name: 'New name' }],
    ['customHoneypot', { customHoneypot: 'trap' }],
    ['spamProtection', { spamProtection: 'BOTPOISON' }],
    ['workspaceId', { workspaceId: 'ws-other' }],
    ['an unknown field', { bogusField: true }],
    ['null spam words', { customSpamWords: null }],
    ['empty spam words', { customSpamWords: '' }],
    ['whitespace spam words', { customSpamWords: '   ' }],
    ['empty recipient list', { notificationEmails: [] }],
    ['an implausible recipient', { notificationEmails: ['not-an-email'] }],
    ['spam words over the provider limit', { customSpamWords: 'x'.repeat(2561) }],
    ['over 100 recipients', { notificationEmails: Array.from({ length: 101 }, (_v, i) => `r${i}@example.com`) }]
  ])('a change with %s fails before any request', async (_label, change) => {
    const { repo, calls } = seededRepo();
    const result = await run(repo, updateArgs(repo, change));

    expect(result.ok).toBe(false);
    expect(problemTypes(result).length).toBeGreaterThan(0);
    expect(calls).toHaveLength(0);
  });

  test('an unknown form key fails before any request', async () => {
    const { repo, calls } = seededRepo();
    const result = await run(repo, updateArgs(repo, { emailThreading: false }, { key: 'site/missing' }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toEqual(['unknown-key']);
    expect(calls).toHaveLength(0);
  });
});

describe('identity check (criterion 3)', () => {
  test('a receipt outside the configured workspace is refused even when both workspaces are visible', async () => {
    const repo: string = makeRepo();
    writeEntryYaml(repo, [receiptEntry({ workspace_id: 'ws-other' })]);
    const before: string = fs.readFileSync(receiptPath(repo), 'utf8');
    const calls: ApiCall[] = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, 'ws-other')]]),
      workspaces: () => jsonResponse(200, {
        data: [{ id: WS_ID }, { id: 'ws-other' }], hasMore: false, nextCursor: null
      })
    });
    const result: Record<string, unknown> = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toContain('identity-mismatch');
    expect(calls.map((call: ApiCall) => call.method)).toEqual(['GET', 'GET', 'GET']);
    expect(fs.readFileSync(receiptPath(repo), 'utf8')).toBe(before);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test.each([
    ['a missing token scope', {
      me: () => jsonResponse(200, { scopes: ['forms:read'], expiresAt: null })
    }],
    ['an invisible workspace', {
      workspaces: () => jsonResponse(200, { data: [{ id: 'ws-other', plan: 'BUNDLE_50000', submissionsQuota: 5 }], hasMore: false, nextCursor: null })
    }],
    ['a workspace id mismatch', { formOverride: { workspaceId: 'ws-other' } }],
    ['a form name mismatch', { formOverride: { name: 'Other form' } }],
    ['a 404 form', { noForm: true }]
  ])('%s stops after the read-only checks with no PATCH and no receipt change', async (_label, variant) => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    const forms = new Map<string, Record<string, unknown>>();
    if (!(variant as { noForm?: boolean }).noForm) {
      forms.set(FORM_ID, formBack(FORM_ID, WS_ID, (variant as { formOverride?: Record<string, unknown> }).formOverride ?? {}));
    }
    const calls = stubApi({
      forms,
      me: (variant as { me?: () => Response }).me,
      workspaces: (variant as { workspaces?: () => Response }).workspaces
    });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result).length).toBeGreaterThan(0);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]).toEqual(receiptEntry());
  });

  test('an incomplete create receipt fails before any PATCH', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry({ protection: 'creating', form_id: null })]);
    const calls = stubApi({ forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID)]]) });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result).length).toBeGreaterThan(0);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]!.protection).toBe('creating');
  });
});

describe('unrelated drift (criteria 4 and 6)', () => {
  test.each([false, true])('receipt-equal fields remain untouched when remote settings drift (other change: %j)', async (changeThreading: boolean) => {
    const repo: string = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    const before: string = fs.readFileSync(receiptPath(repo), 'utf8');
    const calls: ApiCall[] = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { notificationEmails: ['dashboard@example.com'] })]])
    });
    const change: Record<string, string[] | boolean> = changeThreading
      ? { notificationEmails: RECIPIENTS, emailThreading: false }
      : { notificationEmails: RECIPIENTS };
    const result: Record<string, unknown> = await run(repo, updateArgs(repo, change));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls).map((call: ApiCall) => call.body)).toEqual(changeThreading ? [{ emailThreading: false }] : []);
    expect((result.info as Problem[]).some((problem: Problem) => problem.type === 'settings-drift')).toBe(true);
    expect(loadReceipt(repo).entries[0]!.applied.notification_emails).toEqual(RECIPIENTS);
    if (!changeThreading) expect(fs.readFileSync(receiptPath(repo), 'utf8')).toBe(before);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test('a drifted unrelated field is reported, never adopted, never PATCHed', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { notificationEmails: ['outsider@example.com'] })]])
    });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(patchCalls(calls)).toHaveLength(1);
    expect(patchCalls(calls)[0]?.body).toEqual({ emailThreading: false });
    const info = result.info as Array<{ type: string; detail: string }>;
    expect(info.some((item) => item.detail.includes('notificationEmails'))).toBe(true);
    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.applied.notification_emails).toEqual(RECIPIENTS);
    expect(entry.applied.email_threading).toBe(false);
  });

  test('drift on a reconciling run is reported and left alone', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    writeIntent(repo, makeIntent());
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, {
        notificationEmails: ['outsider@example.com'],
        emailThreading: false
      })]])
    });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(0);
    const info = result.info as Array<{ type: string; detail: string }>;
    expect(info.some((item) => item.detail.includes('notificationEmails'))).toBe(true);
    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.applied.notification_emails).toEqual(RECIPIENTS);
    expect(entry.applied.email_threading).toBe(false);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test('spamProtection, name and workspace binding are unchanged after an update', async () => {
    const { repo, calls } = seededRepo();
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(true);
    const patched = patchCalls(calls)[0]?.body ?? {};
    expect(patched).not.toHaveProperty('spamProtection');
    expect(patched).not.toHaveProperty('name');
    expect(patched).not.toHaveProperty('workspaceId');
    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.name).toBe(FORM_NAME);
    expect(entry.workspace_id).toBe(WS_ID);
    expect(entry.form_id).toBe(FORM_ID);
    expect(entry.botpoison_public_key).toBe('pk-test');
  });
});

describe('interrupted runs (criterion 5)', () => {
  test.each([
    { form_id: 'form-original' },
    { workspace_id: 'ws-original' },
    { name: 'Original form' }
  ])('a pending intent with a different receipt identity is preserved: %j', async (identity) => {
    const repo: string = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    writeIntent(repo, makeIntent(identity));
    const beforeReceipt: string = fs.readFileSync(receiptPath(repo), 'utf8');
    const beforeIntent: string = fs.readFileSync(intentPath(repo, KEY), 'utf8');
    const calls: ApiCall[] = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { emailThreading: false })]])
    });
    const result: Record<string, unknown> = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toContain('intent-identity-mismatch');
    expect(patchCalls(calls)).toHaveLength(0);
    expect(fs.readFileSync(receiptPath(repo), 'utf8')).toBe(beforeReceipt);
    expect(fs.readFileSync(intentPath(repo, KEY), 'utf8')).toBe(beforeIntent);
  });

  test.each([
    { prior: undefined },
    { prior: {} },
    { change: undefined },
    { change: {} },
    { change: { email_threading: 'false' } },
    { change: { custom_honeypot: null } }
  ])('a malformed pending intent is rejected without changing local or remote state: %j', async (malformed) => {
    const repo: string = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    fs.mkdirSync(intentDir(repo), { recursive: true });
    fs.writeFileSync(intentPath(repo, KEY), yaml.dump({ ...makeIntent(), ...malformed }));
    const beforeReceipt: string = fs.readFileSync(receiptPath(repo), 'utf8');
    const beforeIntent: string = fs.readFileSync(intentPath(repo, KEY), 'utf8');
    const calls: ApiCall[] = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { emailThreading: false })]])
    });

    await expect(run(repo, updateArgs(repo, { emailThreading: false }))).rejects.toThrow(TypeError);
    expect(calls).toHaveLength(0);
    expect(fs.readFileSync(receiptPath(repo), 'utf8')).toBe(beforeReceipt);
    expect(fs.readFileSync(intentPath(repo, KEY), 'utf8')).toBe(beforeIntent);
  });

  test('a run stopped after PATCH and before the receipt save reconciles by GET without a second PATCH', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]); // receipt still holds the pre-update values
    writeIntent(repo, makeIntent());        // PATCH landed remotely, save never happened
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { emailThreading: false })]])
    });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]!.applied.email_threading).toBe(false);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test('a run stopped after the receipt save and before intent removal retires the intent without a PATCH', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry({ applied: { ...receiptEntry().applied, email_threading: false } })]);
    writeIntent(repo, makeIntent());
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { emailThreading: false })]])
    });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]!.applied.email_threading).toBe(false);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test('a different change while an intent is pending is refused and the intent is kept', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    writeIntent(repo, makeIntent());
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { emailThreading: false })]])
    });
    const result = await run(repo, updateArgs(repo, { automaticSpamFilter: false }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toEqual(['intent-conflict']);
    expect(calls).toHaveLength(0);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(true);
  });

  test('an unexpected remote state on reconcile stops and is not adopted', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    writeIntent(repo, makeIntent());
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { emailThreading: true })]])
    });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result).length).toBeGreaterThan(0);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]!.applied.email_threading).toBe(true);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(true);
  });
});

describe('recipient multiset order', () => {
  const TWO = ['a@example.com', 'b@example.com'];

  test('a PATCHed recipient change whose read-back reorders still reports success, saves the requested order and removes the intent', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    const forms = new Map([[FORM_ID, formBack(FORM_ID, WS_ID)]]);
    const calls = stubApi({
      forms,
      patch: (id, body) => {
        const form = forms.get(id);
        if (form) {
          Object.assign(form, body);
          // Formspark's observed behavior: applied but returned reversed.
          if (Array.isArray(form.notificationEmails)) form.notificationEmails.reverse();
        }
        return jsonResponse(200, { id });
      }
    });
    const result = await run(repo, updateArgs(repo, { notificationEmails: ['c@example.com', 'd@example.com'] }));

    expect(result.ok).toBe(true);
    expect(result.problems).toEqual([]);
    expect(patchCalls(calls)).toHaveLength(1);
    expect(loadReceipt(repo).entries[0]!.applied.notification_emails).toEqual(['c@example.com', 'd@example.com']);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test.each([
    ['the stored intent order', ['c@example.com', 'd@example.com'], ['c@example.com', 'd@example.com']],
    ['the remote order', ['d@example.com', 'c@example.com'], ['d@example.com', 'c@example.com']]
  ])('a pending intent already on the remote in another order reconciles with no PATCH when rerun in %s', async (_label, change, expected) => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    writeIntent(repo, makeIntent({
      change: { notification_emails: ['c@example.com', 'd@example.com'] }
    }));
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { notificationEmails: ['d@example.com', 'c@example.com'] })]])
    });
    const result = await run(repo, updateArgs(repo, { notificationEmails: change }));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]!.applied.notification_emails).toEqual(expected);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test('a run stopped after the receipt save, the receipt holding the intended recipients in another order than the intent, retires the intent with no PATCH and keeps the receipt order', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry({
      applied: { ...receiptEntry().applied, notification_emails: ['c@example.com', 'd@example.com'] }
    })]);
    writeIntent(repo, makeIntent({
      change: { notification_emails: ['d@example.com', 'c@example.com'] }
    }));
    const beforeReceipt = fs.readFileSync(receiptPath(repo), 'utf8');
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { notificationEmails: ['d@example.com', 'c@example.com'] })]])
    });
    const result = await run(repo, updateArgs(repo, { notificationEmails: ['d@example.com', 'c@example.com'] }));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(fs.readFileSync(receiptPath(repo), 'utf8')).toBe(beforeReceipt);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test('a change that only reorders the recorded recipients sends no PATCH and writes no intent', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry({
      applied: { ...receiptEntry().applied, notification_emails: TWO }
    })]);
    const beforeReceipt = fs.readFileSync(receiptPath(repo), 'utf8');
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { notificationEmails: [...TWO].reverse() })]])
    });
    const result = await run(repo, updateArgs(repo, { notificationEmails: [...TWO].reverse() }));

    expect(result.ok).toBe(true);
    expect(problemTypes(result)).toEqual([]);
    expect((result.info as Problem[]).map((problem) => problem.type)).toEqual(['already-applied']);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
    expect(fs.readFileSync(receiptPath(repo), 'utf8')).toBe(beforeReceipt);
  });

  test('a reordered remote recipient list reports no settings drift beside a real change', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry({
      applied: { ...receiptEntry().applied, notification_emails: TWO }
    })]);
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, { notificationEmails: [...TWO].reverse() })]])
    });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(1);
    expect(patchCalls(calls)[0]?.body).toEqual({ emailThreading: false });
    expect((result.info as Problem[]).map((problem) => problem.type)).toEqual([]);
  });

  test('a reconciling run reports no drift for a remote holding the recipients in another order', async () => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry({
      applied: { ...receiptEntry().applied, notification_emails: TWO }
    })]);
    writeIntent(repo, makeIntent({
      prior: { ...receiptEntry().applied, notification_emails: [...TWO] }
    }));
    const calls = stubApi({
      forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID, {
        notificationEmails: [...TWO].reverse(),
        emailThreading: false
      })]])
    });
    const result = await run(repo, updateArgs(repo, { emailThreading: false }));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(0);
    expect((result.info as Problem[]).map((problem) => problem.type)).toEqual(['intent-reconciled']);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test.each([
    ['an added address', ['a@example.com', 'b@example.com', 'e@example.com']],
    ['a removed address', ['a@example.com']],
    ['a changed address', ['a@example.com', 'z@example.com']],
    ['a changed duplicate count', ['a@example.com', 'a@example.com', 'b@example.com']]
  ])('a request that changes recipients by %s still sends a PATCH and lands the new list', async (_label, recipients) => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry({
      applied: { ...receiptEntry().applied, notification_emails: TWO }
    })]);
    const calls = stubApi({ forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID)]]) });
    const result = await run(repo, updateArgs(repo, { notificationEmails: recipients }));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(1);
    expect(patchCalls(calls)[0]?.body).toEqual({ notificationEmails: recipients });
    expect(loadReceipt(repo).entries[0]!.applied.notification_emails).toEqual(recipients);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(false);
  });

  test.each([
    ['a changed address', ['x@example.com', 'd@example.com']],
    ['a changed duplicate count', ['c@example.com', 'c@example.com', 'd@example.com']]
  ])('a rerun requesting different recipients while an intent pends is refused: %s', async (_label, recipients) => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    writeIntent(repo, makeIntent({
      change: { notification_emails: ['c@example.com', 'd@example.com'] }
    }));
    const beforeIntent = fs.readFileSync(intentPath(repo, KEY), 'utf8');
    const calls = stubApi({ forms: new Map([[FORM_ID, formBack(FORM_ID, WS_ID)]]) });
    const result = await run(repo, updateArgs(repo, { notificationEmails: recipients }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toEqual(['intent-conflict']);
    expect(calls).toHaveLength(0);
    expect(fs.readFileSync(intentPath(repo, KEY), 'utf8')).toBe(beforeIntent);
  });

  test.each([
    ['different addresses', ['c@example.com', 'e@example.com']],
    ['a different duplicate count', ['c@example.com', 'c@example.com', 'd@example.com']]
  ])('a read-back with %s still reports unexpected-remote-state and keeps the intent', async (_label, readBack) => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    const forms = new Map([[FORM_ID, formBack(FORM_ID, WS_ID)]]);
    const calls = stubApi({
      forms,
      patch: (id, body) => {
        const form = forms.get(id);
        if (form) {
          Object.assign(form, body);
          form.notificationEmails = readBack;
        }
        return jsonResponse(200, { id });
      }
    });
    const result = await run(repo, updateArgs(repo, { notificationEmails: ['c@example.com', 'd@example.com'] }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toEqual(['unexpected-remote-state']);
    expect(patchCalls(calls)).toHaveLength(1);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(true);
    expect(loadReceipt(repo).entries[0]!.applied.notification_emails).toEqual(RECIPIENTS);
  });

  test.each([
    ['a scalar string', 'c@example.com,d@example.com'],
    ['a numeric element', ['c@example.com', 7]],
    ['null', null]
  ])('a remote notificationEmails of %s still reports a read-back mismatch', async (_label, remoteValue) => {
    const repo = makeRepo();
    writeEntryYaml(repo, [receiptEntry()]);
    const forms = new Map([[FORM_ID, formBack(FORM_ID, WS_ID)]]);
    const calls = stubApi({
      forms,
      patch: (id, body) => {
        const form = forms.get(id);
        if (form) {
          Object.assign(form, body);
          form.notificationEmails = remoteValue;
        }
        return jsonResponse(200, { id });
      }
    });
    const result = await run(repo, updateArgs(repo, { notificationEmails: ['c@example.com', 'd@example.com'] }));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toEqual(['unexpected-remote-state']);
    expect(patchCalls(calls)).toHaveLength(1);
    expect(fs.existsSync(intentPath(repo, KEY))).toBe(true);
  });
});

describe('parseUpdateChange', () => {
  test('normalizes a valid partial change and rejects the protected fields', () => {
    const parsed = parseUpdateChange(JSON.stringify({ emailThreading: false }));
    expect(parsed.problems).toEqual([]);
    expect(parsed.change).toEqual({ emailThreading: false });

    const protectedChange = parseUpdateChange(JSON.stringify({ spamProtection: 'BOTPOISON' }));
    expect(protectedChange.problems.length).toBeGreaterThan(0);
    expect(protectedChange.change).toBeNull();
  });
});
