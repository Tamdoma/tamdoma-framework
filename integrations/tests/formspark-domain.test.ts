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

  test('reports a joined name longer than 128 chars', () => {
    const where = 'w'.repeat(64);
    const what = 'x'.repeat(64);
    const result = buildFormName('Acme', where, what);
    expect(result.name).toBeNull();
    expect(result.problem?.type).toBe('name-too-long');
    expect(result.problem?.detail).toContain('128');
  });

  test('accepts a joined name of exactly 128 chars', () => {
    const client = 'c'.repeat(60);
    const where = 'w'.repeat(60);
    const what = 'xx'; // 60 + 4 + 60 + 4 = 128
    const result = buildFormName(client, where, what);
    expect(result.problem).toBeNull();
    expect(result.name).toHaveLength(128);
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

  test.each([
    ['not-json', '{not json'],
    ['non-object', '"a string"'],
    ['missing client', JSON.stringify({ forms: [] })],
    ['non-array forms', JSON.stringify({ client: 'Acme', forms: 'nope' })]
  ])('reports a single invalid-input for %s', (_label, raw) => {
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

  test.each([
    ['uppercase', 'Site/contact'],
    ['trailing slash', 'site/contact/'],
    ['empty offer slug', 'offer//lead'],
    ['extra segment', 'site/contact/extra'],
    ['leading hyphen segment', 'site/-lead'],
    ['uppercase offer segment', 'offer/Spring/lead'],
    ['unknown prefix', 'page/contact']
  ])('reports invalid-key for %s', (_label, key) => {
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

  test.each([
    ['site key with offer owner', 'site/contact', 'offer/spring-sale'],
    ['offer key with site owner', 'offer/spring-sale/lead', 'site'],
    ['offer key with wrong slug', 'offer/spring-sale/lead', 'offer/winter-sale']
  ])('reports invalid-owner for %s', (_label, key, owner) => {
    const parsed = parseProvisionInput(inputJson([validForm({ key, owner })]));
    expect(problemTypes(parsed.problems)).toEqual(['invalid-owner']);
    expect(parsed.problems[0]?.key).toBe(key);
    expect(parsed.names.size).toBe(0);
  });

  test('reports empty-name-part through parse with the form key attached', () => {
    const parsed = parseProvisionInput(inputJson([validForm({ where: '  ' })]));
    expect(problemTypes(parsed.problems)).toEqual(['empty-name-part']);
    expect(parsed.problems[0]?.key).toBe('site/contact');
    expect(parsed.names.size).toBe(0);
  });

  test('reports name-too-long through parse', () => {
    const parsed = parseProvisionInput(inputJson([validForm({ what: 'x'.repeat(200) })], 'c'.repeat(10)));
    expect(problemTypes(parsed.problems)).toEqual(['name-too-long']);
    expect(parsed.names.size).toBe(0);
  });

  test('reports empty-recipients for a missing or empty list', () => {
    const missing = parseProvisionInput(inputJson([validForm({ recipients: [] })]));
    expect(problemTypes(missing.problems)).toEqual(['empty-recipients']);
    expect(missing.problems[0]?.key).toBe('site/contact');

    const absent = parseProvisionInput(
      JSON.stringify({
        client: 'Acme',
        forms: [{ key: 'site/contact', owner: 'site', where: 'Website', what: 'Contact' }]
      })
    );
    expect(problemTypes(absent.problems)).toEqual(['empty-recipients']);
  });

  test.each([
    ['no at sign', 'leadexample.com'],
    ['no domain', 'lead@'],
    ['no tld', 'lead@localhost'],
    ['spaces', 'lead @example.com'],
    ['not a string', 42]
  ])('reports invalid-recipient for %s', (_label, recipient) => {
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
  test('returns the library content normalized for provider storage', () => {
    expect(loadSpamWords(REPO_ROOT)).toBe(fs.readFileSync(SPAM_WORDS_PATH, 'utf8').trim());
  });
});

test('created receipt hash matches the provider-normalized spam words on rerun', () => {
  const payload: FormCreateFields = createPayload('Acme - Website - Contact', 'ws-1', ['a@example.com'], loadSpamWords(REPO_ROOT));
  const providerSpamWords: string = fs.readFileSync(SPAM_WORDS_PATH, 'utf8').trim();
  const applied: AppliedSettings = toApplied(payload);
  expect(applied.custom_spam_words_sha256).toBe(sha256Hex(providerSpamWords));
  expect(diffApplied(applied, { ...payload, customSpamWords: providerSpamWords })).toEqual([]);
});

describe('sha256Hex', () => {
  test('matches node:crypto sha256', () => {
    const value = 'spam,words,here';
    expect(sha256Hex(value)).toBe(createHash('sha256').update(value).digest('hex'));
  });
});

describe('createPayload', () => {
  test('builds the create body with every agency field', () => {
    const payload = createPayload('Acme - Website - Contact', 'ws-1', ['a@example.com', 'b@example.com'], 'words');
    expect(payload).toEqual({
      name: 'Acme - Website - Contact',
      workspaceId: 'ws-1',
      notificationEmails: ['a@example.com', 'b@example.com'],
      customSpamWords: 'words',
      automaticSpamFilter: true,
      customHoneypot: null,
      emailThreading: true
    });
  });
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
  test('records the sha of the exact sent spam string', () => {
    const payload: FormCreateFields = createPayload('n', 'w', ['a@example.com'], 'spam words body');
    const applied = toApplied(payload);
    expect(applied).toEqual({
      notification_emails: ['a@example.com'],
      custom_spam_words_sha256: sha256Hex('spam words body'),
      automatic_spam_filter: true,
      custom_honeypot: null,
      email_threading: true
    });
  });
});

describe('diffApplied', () => {
  test('returns no problems when every field matches', () => {
    expect(diffApplied(appliedFixture(), formFixture())).toEqual([]);
  });

  test('notification email order does not matter', () => {
    expect(diffApplied(
      appliedFixture(),
      formFixture({ notificationEmails: ['b@example.com', 'a@example.com'] })
    )).toEqual([]);
  });

  test('customSpamWords compares via sha256 of the string field', () => {
    const problems = diffApplied(appliedFixture(), formFixture({ customSpamWords: 'different words' }));
    expect(problemTypes(problems)).toEqual(['settings-drift']);
    expect(problems[0]?.detail).toContain('customSpamWords');
    expect(problems[0]?.detail).not.toContain('different words');
  });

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

  test.each([
    ['a shorter list', ['a@example.com']],
    ['a longer list', ['a@example.com', 'b@example.com', 'c@example.com']],
    ['a changed address', ['a@example.com', 'z@example.com']],
    ['a different duplicate count', ['a@example.com', 'a@example.com', 'b@example.com']],
    ['a non-string element', ['a@example.com', 7]],
    ['a scalar string', 'a@example.com,b@example.com'],
    ['a non-array', null]
  ])('an actual of %s is unequal', (_label, actual) => {
    expect(sameRecipients(['a@example.com', 'b@example.com'], actual)).toBe(false);
  });

  test('the compare never reorders its input lists', () => {
    const intended = ['b@example.com', 'a@example.com'];
    const actual = ['a@example.com', 'b@example.com'];
    expect(sameRecipients(intended, actual)).toBe(true);
    expect(intended).toEqual(['b@example.com', 'a@example.com']);
    expect(actual).toEqual(['a@example.com', 'b@example.com']);
  });
});
