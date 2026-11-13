import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, mock, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import provision from '../formspark/commands/provision';
import type { Problem } from '../formspark/input';
import { loadReceipt, saveReceipt } from '../formspark/receipt';
import type { ReceiptEntry } from '../formspark/receipt';
import { sha256Hex } from '../formspark/settings';

const WS_ID = 'ws-1';
const SPAM_WORDS = 'spam-words-fixture';
const RECIPIENTS = ['a@example.com'];
const FORM_NAME = 'Acme - Website - Contact Form';

const originalFetch = globalThis.fetch;
const tempDirs: string[] = [];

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
    formCount?: () => Response;
    getForm?: (id: string) => Response;
    create?: (body: Record<string, unknown>) => Response;
    patch?: (id: string, body: Record<string, unknown>) => Response;
  } = {}
): ApiCall[] {
  const calls: ApiCall[] = [];
  const forms = overrides.forms ?? new Map<string, Record<string, unknown>>();
  let createdSeq = 0;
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
    formCount: overrides.formCount ?? (() => jsonResponse(200, { data: [], hasMore: false, nextCursor: null })),
    getForm: overrides.getForm ?? ((id: string) => {
      const form = forms.get(id);
      return form
        ? jsonResponse(200, form)
        : jsonResponse(404, { status: 404, code: 'not_found', detail: 'no such form' });
    }),
    create: overrides.create ?? ((body: Record<string, unknown>) => {
      createdSeq += 1;
      const id = `form-new-${createdSeq}`;
      forms.set(id, formBack(id, String(body.workspaceId), {
        name: body.name,
        notificationEmails: body.notificationEmails,
        customSpamWords: body.customSpamWords
      }));
      return jsonResponse(201, { id, workspaceId: body.workspaceId });
    }),
    patch: overrides.patch ?? ((id: string) => {
      const form = forms.get(id);
      if (form) form.spamProtection = 'BOTPOISON';
      return jsonResponse(200, { id });
    })
  };
  globalThis.fetch = mock((input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);
    const method = init?.method ?? 'GET';
    // client.listAll currently emits a doubled /public/v1 (mismatch reported); the strip is prefix-repeat tolerant.
    const pathname = url.pathname.replace(/^(\/public\/v1)+/, '');
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : undefined;
    calls.push({ method, pathname, url, body });
    const formMatch = /^\/forms\/(.+)$/.exec(pathname);
    let response: Response;
    if (method === 'GET' && pathname === '/me') response = handlers.me();
    else if (method === 'GET' && pathname === '/workspaces') response = handlers.workspaces();
    else if (method === 'GET' && pathname === '/forms') response = handlers.formCount();
    else if (method === 'POST' && pathname === '/forms') response = handlers.create(body ?? {});
    else if (method === 'GET' && formMatch) response = handlers.getForm(formMatch[1]!);
    else if (method === 'PATCH' && formMatch) response = handlers.patch(formMatch[1]!, body ?? {});
    else response = jsonResponse(404, { status: 404, code: 'not_found', detail: `unstubbed ${method} ${pathname}` });
    return Promise.resolve(response);
  }) as typeof fetch;
  return calls;
}

function makeRepo(): string {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'formspark-provision-test-'));
  tempDirs.push(repo);
  const lib = path.join(repo, '.claude', 'skills', '_shared', 'libraries', 'formspark');
  fs.mkdirSync(lib, { recursive: true });
  fs.writeFileSync(path.join(lib, 'spam-words.txt'), SPAM_WORDS);
  fs.mkdirSync(path.join(repo, '.temp', 'integrations', 'formspark'), { recursive: true });
  return repo;
}

function makeCtx(
  repo: string,
  args: Record<string, string | boolean> = {},
  envValues?: Record<string, string>
): IntegrationContext {
  return {
    integration: 'formspark',
    profile: 'prod',
    args: { input: 'input.json', 'agent-acknowledged-write': 'true', ...args },
    artifactDir: path.join(repo, '.temp', 'integrations', 'formspark'),
    apiKey: 'token-secret-xyz',
    apiKeyEnv: 'FORMSPARK_TOKEN',
    envValues: envValues ?? {
      FORMSPARK_TOKEN: 'token-secret-xyz',
      FORMSPARK_WORKSPACE_ID: WS_ID,
      BOTPOISON_PUBLIC_KEY: 'pk-test'
    },
    settings: {
      base_url: 'https://api.formspark.io/public/v1',
      workspace_id_env: 'FORMSPARK_WORKSPACE_ID',
      botpoison_public_key_env: 'BOTPOISON_PUBLIC_KEY'
    },
    missingCredentialEnv: null,
    config: { integration: 'formspark', status: 'active' }
  };
}

function validForm(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    key: 'site/contact',
    owner: 'site',
    where: 'Website',
    what: 'Contact Form',
    recipients: [...RECIPIENTS],
    ...overrides
  };
}

function writeInput(repo: string, forms: unknown[], client = 'Acme', file = 'input.json'): string {
  fs.writeFileSync(path.join(repo, file), JSON.stringify({ client, forms }));
  return file;
}

function receiptEntry(overrides: Partial<ReceiptEntry> = {}): ReceiptEntry {
  return {
    key: 'site/contact',
    owner: 'site',
    name: FORM_NAME,
    form_id: 'form-1',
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

function writeReceipt(repo: string, entries: ReceiptEntry[]): void {
  saveReceipt(repo, { schema: 'formspark-receipt-v1', entries });
}

function problemTypes(result: Record<string, unknown>): string[] {
  return (result.problems as Problem[]).map((problem) => problem.type);
}

function postCalls(calls: ApiCall[]): ApiCall[] {
  return calls.filter((call) => call.method === 'POST');
}

function patchCalls(calls: ApiCall[]): ApiCall[] {
  return calls.filter((call) => call.method === 'PATCH');
}

function formCountCalls(calls: ApiCall[]): ApiCall[] {
  return calls.filter((call) => call.method === 'GET' && call.pathname === '/forms');
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('fatal inputs (criterion 1)', () => {
  test('missing --input flag throws and makes no API calls', async () => {
    const repo = makeRepo();
    const calls = stubApi();
    await expect(provision(makeCtx(repo, { input: true }))).rejects.toThrow(/input/i);
    expect(calls).toHaveLength(0);
  });

  test('unreadable input path throws', async () => {
    const repo = makeRepo();
    const calls = stubApi();
    await expect(provision(makeCtx(repo, { input: 'does-not-exist.json' }))).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });

  test.each([
    ['invalid JSON', 'this is not json'],
    ['non-object JSON', '"a string"'],
    ['missing client', JSON.stringify({ forms: [] })],
    ['non-array forms', JSON.stringify({ client: 'Acme', forms: 'nope' })]
  ])('throws for %s', async (_label, content) => {
    const repo = makeRepo();
    fs.writeFileSync(path.join(repo, 'input.json'), content);
    const calls = stubApi();
    await expect(provision(makeCtx(repo))).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });
});

describe('problem aggregation before any POST (criterion 2)', () => {
  test('collects every input problem class and makes zero POSTs', async () => {
    const repo = makeRepo();
    writeInput(repo, [
      validForm({ key: 'Bad Key' }),
      validForm({ key: 'site/dup' }),
      validForm({ key: 'site/dup' }),
      validForm({ key: 'offer/slug/lead', owner: 'site' }),
      validForm({ key: 'site/empty-name', where: '   ' }),
      validForm({ key: 'site/long-name', where: 'x'.repeat(70), what: 'y'.repeat(70) }),
      validForm({ key: 'site/bad-recipient', recipients: ['nope'] }),
      validForm({ key: 'site/no-recipient', recipients: [] })
    ]);
    const calls = stubApi();
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(false);
    expect(result.status).toBe('action-needed');
    expect(problemTypes(result)).toEqual(expect.arrayContaining([
      'invalid-key',
      'duplicate-key',
      'invalid-owner',
      'empty-name-part',
      'name-too-long',
      'invalid-recipient',
      'empty-recipients'
    ]));
    expect(postCalls(calls)).toHaveLength(0);
    expect(patchCalls(calls)).toHaveLength(0);
  });

  test('workspace problems are collected and stop the run before any POST', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    const cases: Array<[string, () => Response, string]> = [
      ['workspace-not-found', () => jsonResponse(200, { data: [{ id: 'ws-other', plan: 'BUNDLE_50000', submissionsQuota: 5 }], hasMore: false, nextCursor: null }), 'workspace-not-found'],
      ['workspace-free', () => jsonResponse(200, { data: [{ id: WS_ID, plan: 'FREE', submissionsQuota: 5 }], hasMore: false, nextCursor: null }), 'workspace-free'],
      ['workspace-no-quota', () => jsonResponse(200, { data: [{ id: WS_ID, plan: 'BUNDLE_50000', submissionsQuota: 0 }], hasMore: false, nextCursor: null }), 'workspace-no-quota']
    ];
    for (const [_label, responder, expected] of cases) {
      const calls = stubApi({ workspaces: responder });
      const result = await provision(makeCtx(repo));
      expect(problemTypes(result)).toEqual([expected]);
      expect(result.ok).toBe(false);
      expect(postCalls(calls)).toHaveLength(0);
    }
  });

  test('missing token scopes are a problem, not a crash', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    const calls = stubApi({
      me: () => jsonResponse(200, { scopes: ['forms:read'], expiresAt: null })
    });
    const result = await provision(makeCtx(repo));
    expect(problemTypes(result)).toEqual(['missing-scope', 'missing-scope']);
    const details = (result.problems as Problem[]).map((problem) => problem.detail).join(' ');
    expect(details).toContain('workspaces:read');
    expect(details).toContain('forms:write');
    expect(postCalls(calls)).toHaveLength(0);
  });

  test.each([
    ['FORMSPARK_WORKSPACE_ID', { FORMSPARK_TOKEN: 't', BOTPOISON_PUBLIC_KEY: 'pk' }],
    ['BOTPOISON_PUBLIC_KEY', { FORMSPARK_TOKEN: 't', FORMSPARK_WORKSPACE_ID: WS_ID }]
  ])('missing %s throws a config error naming the env var', async (name, envValues) => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    const calls = stubApi();
    await expect(provision(makeCtx(repo, {}, envValues))).rejects.toThrow(`Missing required env var: ${name}`);
    expect(calls).toHaveLength(0);
  });
});

describe('recovery (criterion 3)', () => {
  test('a creating entry yields unresolved-create-intent naming key and intent_at, zero POSTs', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'creating', form_id: null, intent_at: '2026-10-10T01:02:03.000Z' })]);
    const calls = stubApi();
    const result = await provision(makeCtx(repo));

    expect(problemTypes(result)).toEqual(['unresolved-create-intent']);
    const problem = (result.problems as Problem[])[0]!;
    expect(problem.key).toBe('site/contact');
    expect(problem.detail).toContain('2026-10-10T01:02:03.000Z');
    expect(postCalls(calls)).toHaveLength(0);
    // the creating entry is never adopted or re-POSTed: no GET on its form either
    expect(calls.filter((call) => call.pathname === '/forms/form-1')).toHaveLength(0);
  });

  test('an unverified entry that matches moves to pending then ready', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'unverified' })]);
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID)]]) });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(true);
    expect(loadReceipt(repo).entries[0]?.protection).toBe('ready');
    expect(patchCalls(calls)).toHaveLength(1);
    expect(postCalls(calls)).toHaveLength(0);
  });

  test('an unverified entry that mismatches stays unverified with settings-drift', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'unverified' })]);
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID, { customSpamWords: 'different words' })]]) });
    const result = await provision(makeCtx(repo));

    expect(problemTypes(result)).toEqual(['settings-drift']);
    expect((result.problems as Problem[])[0]?.key).toBe('site/contact');
    expect(loadReceipt(repo).entries[0]?.protection).toBe('unverified');
    expect(postCalls(calls)).toHaveLength(0);
    expect(patchCalls(calls)).toHaveLength(0);
  });
});

describe('recorded entries (criteria 4 and 8)', () => {
  test('a pending entry with drifted read-back gets per-field settings-drift problems', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry()]);
    const drifted = formBack('form-1', 'ws-other', { automaticSpamFilter: false });
    const calls = stubApi({ forms: new Map([['form-1', drifted]]) });
    const result = await provision(makeCtx(repo));

    const problems = result.problems as Problem[];
    expect(problems).toHaveLength(2);
    expect(problems.every((problem) => problem.type === 'settings-drift' && problem.key === 'site/contact')).toBe(true);
    expect(problems.map((problem) => problem.detail).join(' ')).toContain('workspaceId');
    expect(problems.map((problem) => problem.detail).join(' ')).toContain('automaticSpamFilter');
    expect(loadReceipt(repo).entries[0]?.protection).toBe('pending');
    expect(postCalls(calls)).toHaveLength(0);
    expect(patchCalls(calls)).toHaveLength(0);
  });

  test('input recipients differing from applied.notification_emails produce an info entry only', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm({ recipients: ['b@example.com'] })]);
    writeReceipt(repo, [receiptEntry()]);
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID)]]) });
    const result = await provision(makeCtx(repo));

    expect(result.problems).toEqual([]);
    const info = result.info as Array<{ type: string; key?: string; detail: string }>;
    expect(info).toHaveLength(1);
    expect(info[0]?.key).toBe('site/contact');
    expect(info[0]?.detail).toContain('no re-apply');
    // the only PATCH is the spamProtection enable, never recipients
    expect(patchCalls(calls)).toHaveLength(1);
    expect(patchCalls(calls)[0]?.body).toEqual({ spamProtection: 'BOTPOISON' });
  });

  test('a ready entry that reads back BOTPOISON is not PATCHed', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'ready' })]);
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: 'BOTPOISON' })]]) });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(true);
    expect(result.status).toBe('ready');
    expect(patchCalls(calls)).toHaveLength(0);
    expect(postCalls(calls)).toHaveLength(0);
  });

  test('a ready entry that reads back non-BOTPOISON goes through the PATCH flow', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'ready' })]);
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: null })]]) });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(1);
    expect(patchCalls(calls)[0]?.body).toEqual({ spamProtection: 'BOTPOISON' });
    expect(loadReceipt(repo).entries[0]?.protection).toBe('ready');
  });
});

describe('room check (criterion 5)', () => {
  test('zero missing keys skips the form count even when the workspace is full', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'ready' })]);
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: 'BOTPOISON' })]]) });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(true);
    expect(formCountCalls(calls)).toHaveLength(0);
  });

  test('count + missing over 100 produces form-cap and zero POSTs', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm(), validForm({ key: 'site/lead', what: 'Lead' })]);
    const calls = stubApi({
      formCount: () => jsonResponse(200, {
        data: Array.from({ length: 100 }, (_v, index) => ({ id: `existing-${index}` })),
        hasMore: false,
        nextCursor: null
      })
    });
    const result = await provision(makeCtx(repo));

    expect(problemTypes(result)).toEqual(['form-cap']);
    expect((result.problems as Problem[])[0]?.detail).toContain('100');
    expect(postCalls(calls)).toHaveLength(0);
    expect(patchCalls(calls)).toHaveLength(0);
  });

  test.each<[number, string[], number]>([
    [88, [], 1],
    [89, ['workspace-near-form-cap'], 1],
    [99, ['workspace-near-form-cap'], 1],
    [100, [], 0]
  ])('existing %s + 1 missing vs the near-cap note and form-cap', async (existing, infoTypes, posts) => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    const calls = stubApi({
      formCount: () => jsonResponse(200, {
        data: Array.from({ length: existing }, (_v, index) => ({ id: `existing-${index}` })),
        hasMore: false,
        nextCursor: null
      })
    });
    const result = await provision(makeCtx(repo));

    expect((result.info as Problem[]).map((entry) => entry.type)).toEqual(infoTypes);
    const nearCap = (result.info as Problem[]).find((entry) => entry.type === 'workspace-near-form-cap');
    if (nearCap) {
      expect(nearCap.key).toBe(WS_ID);
      expect(nearCap.detail).toContain(WS_ID);
      expect(nearCap.detail).toContain(String(existing + 1));
      expect(nearCap.detail).toContain('100');
    }
    expect(problemTypes(result)).toEqual(existing + 1 > 100 ? ['form-cap'] : []);
    expect(postCalls(calls)).toHaveLength(posts);
    expect(formCountCalls(calls)).toHaveLength(1);
  });
});

describe('allowance floor info (criteria 4 and 11)', () => {
  test('a non-FREE configured workspace below the 5000-submission floor gets a workspace-low-quota info entry', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'ready' })]);
    const calls = stubApi({
      workspaces: () => jsonResponse(200, {
        data: [{ id: WS_ID, name: 'Agency', plan: 'BUNDLE_50000', submissionsQuota: 4999 }],
        hasMore: false,
        nextCursor: null
      }),
      forms: new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: 'BOTPOISON' })]])
    });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(true);
    expect(result.status).toBe('ready');
    expect(result.problems).toEqual([]);
    const info = result.info as Problem[];
    expect(info.map((entry) => entry.type)).toEqual(['workspace-low-quota']);
    expect(info[0]?.key).toBe(WS_ID);
    expect(info[0]?.detail).toContain(WS_ID);
    expect(info[0]?.detail).toContain('BUNDLE_50000');
    expect(info[0]?.detail).toContain('4999');
    // no API call beyond today's reads: /me, /workspaces, one recorded-form GET
    expect(calls.map((call) => `${call.method} ${call.pathname}`)).toEqual([
      'GET /me',
      'GET /workspaces',
      'GET /forms/form-1'
    ]);
  });

  test('exactly 5000 remaining and a FREE workspace produce no low-quota info', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'ready' })]);
    const cases: Array<[string, () => Response, string[]]> = [
      ['5000', () => jsonResponse(200, { data: [{ id: WS_ID, plan: 'BUNDLE_50000', submissionsQuota: 5000 }], hasMore: false, nextCursor: null }), []],
      ['FREE', () => jsonResponse(200, { data: [{ id: WS_ID, plan: 'FREE', submissionsQuota: 4000 }], hasMore: false, nextCursor: null }), ['workspace-free']]
    ];
    for (const [_label, responder, expectedProblems] of cases) {
      stubApi({
        workspaces: responder,
        forms: new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: 'BOTPOISON' })]])
      });
      const result = await provision(makeCtx(repo));
      expect((result.info as Problem[]).filter((entry) => entry.type === 'workspace-low-quota')).toEqual([]);
      expect(problemTypes(result)).toEqual(expectedProblems);
    }
  });
});

describe('create loop (criterion 6)', () => {
  test('a missing key runs creating → POST → unverified → GET → pending → ready', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    const calls = stubApi();
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(true);
    expect(result.status).toBe('ready');
    expect(result.entries).toEqual([
      { key: 'site/contact', name: FORM_NAME, form_id: 'form-new-1', protection: 'ready' }
    ]);

    const post = postCalls(calls);
    expect(post).toHaveLength(1);
    expect(post[0]?.body).toMatchObject({
      name: FORM_NAME,
      workspaceId: WS_ID,
      notificationEmails: RECIPIENTS,
      customSpamWords: SPAM_WORDS,
      automaticSpamFilter: true,
      customHoneypot: null,
      emailThreading: true
    });
    expect(patchCalls(calls)).toHaveLength(1);

    const countCall = formCountCalls(calls)[0]!;
    expect(countCall.url.searchParams.get('workspaceId')).toBe(WS_ID);
    expect(countCall.url.searchParams.get('limit')).toBe('100');
    expect(calls.indexOf(countCall)).toBeLessThan(calls.indexOf(post[0]!));

    const entry = loadReceipt(repo).entries[0]!;
    expect(entry).toMatchObject({
      key: 'site/contact',
      owner: 'site',
      name: FORM_NAME,
      form_id: 'form-new-1',
      workspace_id: WS_ID,
      protection: 'ready',
      botpoison_public_key: 'pk-test',
      recipients_confirmation: 'unknown'
    });
    expect(entry.applied).toEqual({
      notification_emails: RECIPIENTS,
      custom_spam_words_sha256: sha256Hex(SPAM_WORDS),
      automatic_spam_filter: true,
      custom_honeypot: null,
      email_threading: true
    });
    expect(entry.intent_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  test('a read-back workspaceId mismatch on create is settings-drift and stays unverified', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    const forms = new Map<string, Record<string, unknown>>();
    const calls = stubApi({
      forms,
      create: (body) => {
        forms.set('form-wrong-ws', formBack('form-wrong-ws', 'ws-other', { name: body.name }));
        return jsonResponse(201, { id: 'form-wrong-ws', workspaceId: 'ws-other' });
      }
    });
    const result = await provision(makeCtx(repo));

    expect(problemTypes(result)).toEqual(['settings-drift']);
    expect((result.problems as Problem[])[0]?.detail).toContain('workspaceId');
    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.protection).toBe('unverified');
    expect(entry.form_id).toBe('form-wrong-ws');
    expect(patchCalls(calls)).toHaveLength(0);
    expect(postCalls(calls)).toHaveLength(1);
  });

  test('a POST with unknown outcome leaves the entry creating and the run throws', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    const calls = stubApi({
      create: () => jsonResponse(500, { status: 500, code: 'internal_error', detail: 'boom' })
    });
    await expect(provision(makeCtx(repo))).rejects.toThrow(/formspark/i);

    expect(postCalls(calls)).toHaveLength(1);
    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.protection).toBe('creating');
    expect(entry.form_id).toBeNull();
    expect(entry.intent_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe('protection loop (criterion 7)', () => {
  test('PATCH 400 produces a botpoison-paste action and keeps the entry pending', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry()]);
    const calls = stubApi({
      forms: new Map([['form-1', formBack('form-1', WS_ID)]]),
      patch: () => jsonResponse(400, {
        status: 400,
        code: 'validation_error',
        detail: 'spamProtection: BOTPOISON requires its secret key, which is set in the dashboard'
      })
    });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(false);
    expect(result.status).toBe('action-needed');
    expect(result.problems).toEqual([]);
    expect(result.actions).toEqual([{
      type: 'botpoison-paste',
      key: 'site/contact',
      name: FORM_NAME,
      form_id: 'form-1',
      instruction: "paste the client's Botpoison secret in this form's spam protection settings"
    }]);
    expect(loadReceipt(repo).entries[0]?.protection).toBe('pending');
    expect(patchCalls(calls)).toHaveLength(1);
  });

  test('a non-400 PATCH error rethrows and leaves the entry pending', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry()]);
    stubApi({
      forms: new Map([['form-1', formBack('form-1', WS_ID)]]),
      patch: () => jsonResponse(500, { status: 500, code: 'internal_error', detail: 'boom' })
    });
    await expect(provision(makeCtx(repo))).rejects.toThrow(/formspark/i);
    expect(loadReceipt(repo).entries[0]?.protection).toBe('pending');
  });

  test('PATCH 200 without BOTPOISON read-back keeps the entry pending with no action', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry()]);
    const calls = stubApi({
      forms: new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: null })]]),
      patch: () => jsonResponse(200, { id: 'form-1' })
    });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(false);
    expect(result.actions).toEqual([]);
    expect(result.problems).toEqual([]);
    expect(loadReceipt(repo).entries[0]?.protection).toBe('pending');
    expect(patchCalls(calls)).toHaveLength(1);
  });
});

describe('result contract (criteria 9, 10, 12)', () => {
  test('full ready result shape, recipients_confirmation_unknown only for transitioned entries', async () => {
    const repo = makeRepo();
    writeInput(repo, [
      validForm(),
      validForm({ key: 'site/lead', what: 'Lead', recipients: ['c@example.com'] })
    ]);
    // site/contact is already recorded ready; site/lead is created this run.
    writeReceipt(repo, [receiptEntry({ protection: 'ready' })]);
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: 'BOTPOISON' })]]) });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(true);
    expect(result.status).toBe('ready');
    expect(result.entries).toEqual([
      { key: 'site/contact', name: FORM_NAME, form_id: 'form-1', protection: 'ready' },
      { key: 'site/lead', name: 'Acme - Website - Lead', form_id: 'form-new-1', protection: 'ready' }
    ]);
    expect(result.actions).toEqual([]);
    expect(result.problems).toEqual([]);
    expect(result.info).toEqual([]);
    expect(result.recipients_confirmation_unknown).toEqual([
      { key: 'site/lead', recipients: ['c@example.com'] }
    ]);
    // already-ready entries are not re-POSTed and not PATCHed
    expect(postCalls(calls)).toHaveLength(1);
    expect(patchCalls(calls)).toHaveLength(1);
    expect(patchCalls(calls)[0]?.pathname).toBe('/forms/form-new-1');

    const artifactPath = path.join(repo, String(result.artifact));
    expect(String(result.artifact)).toContain('.temp');
    expect(fs.existsSync(artifactPath)).toBe(true);
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8')) as Record<string, unknown>;
    expect(artifact.workspace_id).toBe(WS_ID);
    expect(artifact.problems).toEqual([]);
    expect(Array.isArray(artifact.outcomes)).toBe(true);
  });

  test('recipients_confirmation_unknown covers entries still pending at run end', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry()]);
    stubApi({
      forms: new Map([['form-1', formBack('form-1', WS_ID)]]),
      patch: () => jsonResponse(400, { status: 400, code: 'validation_error', detail: 'needs the secret key' })
    });
    const result = await provision(makeCtx(repo));

    expect(result.recipients_confirmation_unknown).toEqual([
      { key: 'site/contact', recipients: RECIPIENTS }
    ]);
  });

  test('stdout result never carries token, botpoison key or spam-word text', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    stubApi();
    const result = await provision(makeCtx(repo));
    const printed = JSON.stringify(result);
    expect(printed).not.toContain('token-secret-xyz');
    expect(printed).not.toContain('pk-test');
    expect(printed).not.toContain(SPAM_WORDS);
    expect(printed).not.toContain('custom_spam_words_sha256');
  });
});

describe('key sync', () => {
  test('ready entry with old key records env key with no POST/PATCH', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'ready', botpoison_public_key: 'pk-old' })]);
    const envValues = { FORMSPARK_TOKEN: 'token-secret-xyz', FORMSPARK_WORKSPACE_ID: WS_ID, BOTPOISON_PUBLIC_KEY: 'pk-new' };
    const forms = new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: 'BOTPOISON' })]]);
    const calls = stubApi({ forms });
    const result = await provision(makeCtx(repo, {}, envValues));

    expect(result.ok).toBe(true);
    expect(result.status).toBe('ready');
    expect(result.entries).toEqual([
      { key: 'site/contact', name: FORM_NAME, form_id: 'form-1', protection: 'ready' }
    ]);
    expect(result.problems).toEqual([]);
    expect(result.actions).toEqual([]);
    expect(postCalls(calls)).toHaveLength(0);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]?.botpoison_public_key).toBe('pk-new');

    // a further rerun stays ready with the same key
    const rerun = await provision(makeCtx(repo, {}, envValues));
    expect(rerun.ok).toBe(true);
    expect(rerun.status).toBe('ready');
    expect(loadReceipt(repo).entries[0]?.botpoison_public_key).toBe('pk-new');
    expect(postCalls(calls)).toHaveLength(0);
    expect(patchCalls(calls)).toHaveLength(0);
  });

  test('pending entry refreshed before PATCH 400 paste action', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ botpoison_public_key: 'pk-old' })]);
    const envValues = { FORMSPARK_TOKEN: 'token-secret-xyz', FORMSPARK_WORKSPACE_ID: WS_ID, BOTPOISON_PUBLIC_KEY: 'pk-new' };
    const calls = stubApi({
      forms: new Map([['form-1', formBack('form-1', WS_ID)]]),
      patch: () => jsonResponse(400, {
        status: 400,
        code: 'validation_error',
        detail: 'spamProtection: BOTPOISON requires its secret key, which is set in the dashboard'
      })
    });
    const result = await provision(makeCtx(repo, {}, envValues));

    expect(result.ok).toBe(false);
    expect(result.status).toBe('action-needed');
    expect(result.actions).toEqual([{
      type: 'botpoison-paste',
      key: 'site/contact',
      name: FORM_NAME,
      form_id: 'form-1',
      instruction: "paste the client's Botpoison secret in this form's spam protection settings"
    }]);
    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.protection).toBe('pending');
    expect(entry.botpoison_public_key).toBe('pk-new');
    expect(patchCalls(calls)).toHaveLength(1);
  });

  test('pending entry becomes ready with env key', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ botpoison_public_key: 'pk-old' })]);
    const envValues = { FORMSPARK_TOKEN: 'token-secret-xyz', FORMSPARK_WORKSPACE_ID: WS_ID, BOTPOISON_PUBLIC_KEY: 'pk-new' };
    stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID)]]) });
    const result = await provision(makeCtx(repo, {}, envValues));

    expect(result.ok).toBe(true);
    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.protection).toBe('ready');
    expect(entry.botpoison_public_key).toBe('pk-new');
  });

  test('ready non-BOTPOISON demotion keeps env key', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'ready', botpoison_public_key: 'pk-old' })]);
    const envValues = { FORMSPARK_TOKEN: 'token-secret-xyz', FORMSPARK_WORKSPACE_ID: WS_ID, BOTPOISON_PUBLIC_KEY: 'pk-new' };
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID, { spamProtection: null })]]) });
    const result = await provision(makeCtx(repo, {}, envValues));

    expect(result.ok).toBe(true);
    expect(patchCalls(calls)).toHaveLength(1);
    expect(patchCalls(calls)[0]?.body).toEqual({ spamProtection: 'BOTPOISON' });
    const entry = loadReceipt(repo).entries[0]!;
    expect(entry.protection).toBe('ready');
    expect(entry.botpoison_public_key).toBe('pk-new');
  });

  test('problem gate blocks key refresh on input problems', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm({ key: 'Bad Key' })]);
    writeReceipt(repo, [receiptEntry({ key: 'site/other', form_id: 'form-9', protection: 'ready', botpoison_public_key: 'pk-old' })]);
    const envValues = { FORMSPARK_TOKEN: 'token-secret-xyz', FORMSPARK_WORKSPACE_ID: WS_ID, BOTPOISON_PUBLIC_KEY: 'pk-new' };
    const calls = stubApi({ forms: new Map([['form-9', formBack('form-9', WS_ID)]]) });
    const result = await provision(makeCtx(repo, {}, envValues));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toEqual(['invalid-key']);
    expect(postCalls(calls)).toHaveLength(0);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]?.botpoison_public_key).toBe('pk-old');
  });

  test('problem gate blocks key refresh on recorded-entry drift', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry({ protection: 'pending', botpoison_public_key: 'pk-old' })]);
    const envValues = { FORMSPARK_TOKEN: 'token-secret-xyz', FORMSPARK_WORKSPACE_ID: WS_ID, BOTPOISON_PUBLIC_KEY: 'pk-new' };
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', 'ws-other')]]) });
    const result = await provision(makeCtx(repo, {}, envValues));

    expect(result.ok).toBe(false);
    expect(problemTypes(result)).toEqual(['settings-drift']);
    expect(postCalls(calls)).toHaveLength(0);
    expect(patchCalls(calls)).toHaveLength(0);
    expect(loadReceipt(repo).entries[0]?.botpoison_public_key).toBe('pk-old');
  });

  test('unnamed entries keep key; named entry fields preserved', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    const named = receiptEntry({
      protection: 'ready',
      owner: 'site-owner-x',
      name: 'Acme - Website - Contact Form',
      form_id: 'form-1',
      intent_at: '2026-10-11T04:05:06.000Z',
      botpoison_public_key: 'pk-old'
    });
    const unnamed = receiptEntry({ key: 'site/other', form_id: 'form-9', protection: 'ready', botpoison_public_key: 'pk-keep' });
    writeReceipt(repo, [named, unnamed]);
    const envValues = { FORMSPARK_TOKEN: 'token-secret-xyz', FORMSPARK_WORKSPACE_ID: WS_ID, BOTPOISON_PUBLIC_KEY: 'pk-new' };
    const calls = stubApi({
      forms: new Map([
        ['form-1', formBack('form-1', WS_ID, { spamProtection: 'BOTPOISON' })],
        ['form-9', formBack('form-9', WS_ID)]
      ])
    });
    const result = await provision(makeCtx(repo, {}, envValues));

    expect(result.ok).toBe(true);
    const entries = loadReceipt(repo).entries;
    const refreshed = entries.find((entry) => entry.key === 'site/contact')!;
    const untouched = entries.find((entry) => entry.key === 'site/other')!;
    expect(untouched.botpoison_public_key).toBe('pk-keep');
    expect(calls.filter((call) => call.pathname === '/forms/form-9')).toHaveLength(0);
    expect(refreshed.botpoison_public_key).toBe('pk-new');
    expect(refreshed).toMatchObject({
      key: 'site/contact',
      owner: 'site-owner-x',
      name: FORM_NAME,
      form_id: 'form-1',
      workspace_id: WS_ID,
      protection: 'ready',
      intent_at: '2026-10-11T04:05:06.000Z',
      recipients_confirmation: 'unknown',
      applied: {
        notification_emails: RECIPIENTS,
        custom_spam_words_sha256: sha256Hex(SPAM_WORDS),
        automatic_spam_filter: true,
        custom_honeypot: null,
        email_threading: true
      }
    });
  });

  test('result carries neither old nor env key', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm(), validForm({ key: 'site/lead', what: 'Lead' })]);
    writeReceipt(repo, [receiptEntry({ botpoison_public_key: 'pk-old' })]);
    const envValues = { FORMSPARK_TOKEN: 'token-secret-xyz', FORMSPARK_WORKSPACE_ID: WS_ID, BOTPOISON_PUBLIC_KEY: 'pk-new' };
    stubApi({
      forms: new Map([['form-1', formBack('form-1', WS_ID)]]),
      patch: () => jsonResponse(400, {
        status: 400,
        code: 'validation_error',
        detail: 'spamProtection: BOTPOISON requires its secret key, which is set in the dashboard'
      })
    });
    const result = await provision(makeCtx(repo, {}, envValues));
    const printed = JSON.stringify(result);
    expect(printed).not.toContain('pk-old');
    expect(printed).not.toContain('pk-new');
  });
});

describe('recipient order', () => {
  test('input and remote recipients in another order produce no recipient-diff info and no drift', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm({ recipients: ['b@example.com', 'a@example.com'] })]);
    writeReceipt(repo, [receiptEntry({
      applied: { ...receiptEntry().applied, notification_emails: ['a@example.com', 'b@example.com'] }
    })]);
    const calls = stubApi({
      forms: new Map([['form-1', formBack('form-1', WS_ID, { notificationEmails: ['b@example.com', 'a@example.com'] })]])
    });
    const result = await provision(makeCtx(repo));

    expect(result.ok).toBe(true);
    expect(result.problems).toEqual([]);
    expect(result.info).toEqual([]);
    expect(postCalls(calls)).toHaveLength(0);
  });

  test('input recipients differing only in duplicate count still report recipient-diff', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm({ recipients: ['a@example.com', 'a@example.com'] })]);
    writeReceipt(repo, [receiptEntry({
      applied: { ...receiptEntry().applied, notification_emails: ['a@example.com'] }
    })]);
    const calls = stubApi({ forms: new Map([['form-1', formBack('form-1', WS_ID)]]) });
    const result = await provision(makeCtx(repo));

    expect(result.problems).toEqual([]);
    expect((result.info as Problem[]).map((problem) => problem.type)).toEqual(['recipient-diff']);
    expect(postCalls(calls)).toHaveLength(0);
  });

  test('a remote non-list notificationEmails still reports settings-drift', async () => {
    const repo = makeRepo();
    writeInput(repo, [validForm()]);
    writeReceipt(repo, [receiptEntry()]);
    const calls = stubApi({
      forms: new Map([['form-1', formBack('form-1', WS_ID, { notificationEmails: 'a@example.com' })]])
    });
    const result = await provision(makeCtx(repo));

    expect(problemTypes(result)).toEqual(['settings-drift']);
    expect((result.problems as Problem[])[0]?.detail).toContain('notificationEmails');
    expect(patchCalls(calls)).toHaveLength(0);
  });
});
