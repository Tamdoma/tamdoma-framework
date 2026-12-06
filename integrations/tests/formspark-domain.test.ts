import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { describe, expect, test } from 'bun:test';
import { buildFormName, parseProvisionInput } from '../formspark/input';
import type { Problem } from '../formspark/input';
import { createPayload, diffApplied, loadSpamWords, sameRecipients, sha256Hex, toApplied } from '../formspark/settings';
import type { AppliedSettings, FormCreateFields } from '../formspark/settings';

const REPO_ROOT = process.cwd();
const SPAM_WORDS_PATH = path.join(REPO_ROOT, '.claude', 'skills', '_shared', 'libraries', 'formspark', 'spam-words.txt');

function validForm(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    key: 'site/contact',
    owner: 'site',
    where: 'Website',
    what: 'Contact form',
    recipients: ['lead@example.com'],
    ...overrides
  };
}

function inputJson(forms: unknown[], client: unknown = 'Acme'): string {
  return JSON.stringify({ client, forms });
}

function problemTypes(problems: Problem[]): string[] {
  return problems.map((problem) => problem.type);
}

describe('buildFormName', () => {
  test('joins trimmed parts with " - "', () => {
    expect(buildFormName(' Acme ', ' Website ', ' Contact ')).toEqual({
      name: 'Acme - Website - Contact',
      problem: null
    });
  });

  test('reports an empty part once for a single problem', () => {
    const result = buildFormName('Acme', '   ', 'Contact');
    expect(result.name).toBeNull();
    expect(result.problem).not.toBeNull();
    expect(result.problem?.type).toBe('empty-name-part');
    expect(result.problem?.detail).toContain('where');
  });
});

describe('parseProvisionInput', () => {
  test('parses a valid input and names every form', () => {
    const parsed = parseProvisionInput(
      inputJson([validForm(), validForm({ key: 'offer/spring-sale/lead', owner: 'offer/spring-sale', what: 'Lead' })])
    );
    expect(parsed.problems).toEqual([]);
    expect(parsed.input.client).toBe('Acme');
    expect(parsed.input.forms).toHaveLength(2);
    expect(parsed.names.get('site/contact')).toBe('Acme - Website - Contact form');
    expect(parsed.names.get('offer/spring-sale/lead')).toBe('Acme - Website - Lead');
  });
('reports a single invalid-input for %s', (_label, raw) => {
    const parsed = parseProvisionInput(raw);
    expect(problemTypes(parsed.problems)).toEqual(['invalid-input']);
    expect(parsed.names.size).toBe(0);
  });

  test('reports a single invalid-input for a non-object form entry', () => {
    const parsed = parseProvisionInput(inputJson([validForm(), 'bogus', validForm({ key: 'site/lead' })]));
    expect(problemTypes(parsed.problems)).toEqual(['invalid-input']);
    expect(parsed.names.get('site/contact')).toBe('Acme - Website - Contact form');
    expect(parsed.names.get('site/lead')).toBe('Acme - Website - Contact form');
  });
('reports invalid-key for %s', (_label, key) => {
    const parsed = parseProvisionInput(inputJson([validForm({ key })]));
    expect(problemTypes(parsed.problems)).toEqual(['invalid-key']);
    expect(parsed.problems[0]?.key).toBe(key);
    expect(parsed.names.size).toBe(0);
  });

  test('reports duplicate-key on the later occurrence only', () => {
    const parsed = parseProvisionInput(inputJson([validForm(), validForm({ what: 'Duplicate' })]));
    expect(problemTypes(parsed.problems)).toEqual(['duplicate-key']);
    expect(parsed.problems[0]?.key).toBe('site/contact');
    expect(parsed.names.size).toBe(1);
  });
('reports invalid-owner for %s', (_label, key, owner) => {
    const parsed = parseProvisionInput(inputJson([validForm({ key, owner })]));
    expect(problemTypes(parsed.problems)).toEqual(['invalid-owner']);
    expect(parsed.problems[0]?.key).toBe(key);
    expect(parsed.names.size).toBe(0);
  });

  test('reports name-too-long through parse', () => {
    const parsed = parseProvisionInput(inputJson([validForm({ what: 'x'.repeat(200) })], 'c'.repeat(10)));
    expect(problemTypes(parsed.problems)).toEqual(['name-too-long']);
    expect(parsed.names.size).toBe(0);
  });
('reports invalid-recipient for %s', (_label, recipient) => {
    const parsed = parseProvisionInput(inputJson([validForm({ recipients: [recipient] })]));
    expect(problemTypes(parsed.problems)).toEqual(['invalid-recipient']);
    expect(parsed.problems[0]?.key).toBe('site/contact');
    expect(parsed.names.size).toBe(0);
  });

  test('collects problems from several forms in one pass', () => {
    const parsed = parseProvisionInput(
      inputJson([
        validForm({ key: 'bad key' }),
        validForm({ key: 'site/ok', owner: 'site' }),
        validForm({ key: 'site/ok', owner: 'site' }),
        validForm({ key: 'offer/sale/x', owner: 'offer/sale', recipients: ['nope'] })
      ])
    );
    expect(problemTypes(parsed.problems)).toEqual([
      'invalid-key',
      'duplicate-key',
      'invalid-recipient'
    ]);
    expect(parsed.names.get('site/ok')).toBe('Acme - Website - Contact form');
  });
});

describe('loadSpamWords', () => {
});

test('created receipt hash matches the provider-normalized spam words on rerun', () => {
  const payload: FormCreateFields = createPayload('Acme - Website - Contact', 'ws-1', ['a@example.com'], loadSpamWords(REPO_ROOT));
  const providerSpamWords: string = fs.readFileSync(SPAM_WORDS_PATH, 'utf8').trim();
  const applied: AppliedSettings = toApplied(payload);
  expect(applied.custom_spam_words_sha256).toBe(sha256Hex(providerSpamWords));
  expect(diffApplied(applied, { ...payload, customSpamWords: providerSpamWords })).toEqual([]);
});

describe('sha256Hex', () => {
});

describe('createPayload', () => {
});

function appliedFixture(overrides: Partial<AppliedSettings> = {}): AppliedSettings {
  return {
    notification_emails: ['a@example.com', 'b@example.com'],
    custom_spam_words_sha256: sha256Hex('the spam words'),
    automatic_spam_filter: true,
    custom_honeypot: null,
    email_threading: true,
    ...overrides
  };
}

function formFixture(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    notificationEmails: ['a@example.com', 'b@example.com'],
    customSpamWords: 'the spam words',
    automaticSpamFilter: true,
    customHoneypot: null,
    emailThreading: true,
    spamProtection: 'BOTPOISON',
    ...overrides
  };
}

describe('toApplied', () => {
});

describe('diffApplied', () => {

  test.each([
    ['automaticSpamFilter', { automaticSpamFilter: false }],
    ['emailThreading', { emailThreading: false }],
    ['customHoneypot', { customHoneypot: 'trap' }]
  ])('reports settings-drift for %s', (field, override) => {
    const problems = diffApplied(appliedFixture(), formFixture(override));
    expect(problemTypes(problems)).toEqual(['settings-drift']);
    expect(problems[0]?.detail).toContain(field);
  });

  test('a missing form field is ignored', () => {
    const form = formFixture();
    delete form.customSpamWords;
    delete form.automaticSpamFilter;
    delete form.emailThreading;
    delete form.customHoneypot;
    expect(diffApplied(appliedFixture(), form)).toEqual([]);
  });

  test('reports each drifted field', () => {
    const problems = diffApplied(
      appliedFixture(),
      formFixture({ notificationEmails: [], automaticSpamFilter: false, emailThreading: false })
    );
    expect(problemTypes(problems)).toEqual(['settings-drift', 'settings-drift', 'settings-drift']);
  });
});

describe('sameRecipients', () => {
  test('the same addresses in any order are equal', () => {
    expect(sameRecipients(['a@example.com', 'b@example.com'], ['b@example.com', 'a@example.com'])).toBe(true);
    expect(sameRecipients(['a@example.com'], ['a@example.com'])).toBe(true);
    expect(sameRecipients([], [])).toBe(true);
  });

  test('equal multiset with duplicates is still equal', () => {
    expect(sameRecipients(['a@example.com', 'a@example.com', 'b@example.com'], ['b@example.com', 'a@example.com', 'a@example.com'])).toBe(true);
  });
('an actual of %s is unequal', (_label, actual) => {
    expect(sameRecipients(['a@example.com', 'b@example.com'], actual)).toBe(false);
  });
});
