import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import {
  type Receipt,
  type ReceiptEntry,
  loadReceipt,
  receiptPath,
  repoRootFromContext,
  saveReceipt,
  upsertEntry
} from '../formspark/receipt';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'formspark-receipt-test-'));
  tempDirs.push(tempDir);
  return tempDir;
}

function makeEntry(overrides: Partial<ReceiptEntry> = {}): ReceiptEntry {
  return {
    key: 'client-a',
    owner: 'operator',
    name: 'Contact form',
    form_id: 'form-1',
    workspace_id: 'ws-1',
    protection: 'ready',
    intent_at: '2026-10-10T00:00:00.000Z',
    botpoison_public_key: 'pk-1',
    recipients_confirmation: 'unknown',
    applied: {
      notification_emails: ['a@example.com'],
      custom_spam_words_sha256: 'abc123',
      automatic_spam_filter: true,
      custom_honeypot: null,
      email_threading: true
    },
    ...overrides
  };
}

function makeContext(artifactDir: string): IntegrationContext {
  return {
    integration: 'formspark',
    profile: 'prod',
    args: {},
    artifactDir,
    apiKey: 'token',
    envValues: {},
    settings: {},
    missingCredentialEnv: null,
    config: { integration: 'formspark', status: 'planned' }
  };
}

afterEach(() => {
  for (const tempDir of tempDirs.splice(0)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('receiptPath', () => {
  test('points at .spec/shared/business/integrations/formspark.yaml', () => {
    expect(receiptPath('/repo')).toBe(path.join('/repo', '.spec/shared/business/integrations/formspark.yaml'));
  });
});

describe('loadReceipt', () => {
  test('returns an empty receipt when the file does not exist', () => {
    const repoRoot = makeTempDir();
    expect(loadReceipt(repoRoot)).toEqual({ schema: 'formspark-receipt-v1', entries: [] });
  });

  test('throws when the schema marker is wrong', () => {
    const repoRoot = makeTempDir();
    const file = receiptPath(repoRoot);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'schema: something-else\nentries: []\n');
    expect(() => loadReceipt(repoRoot)).toThrow(/schema/);
  });

  test('throws when entries is not an array', () => {
    const repoRoot = makeTempDir();
    const file = receiptPath(repoRoot);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'schema: formspark-receipt-v1\nentries: not-a-list\n');
    expect(() => loadReceipt(repoRoot)).toThrow(/entries/);
  });
});

describe('saveReceipt', () => {
  test('round-trips a receipt and creates the integrations dir', () => {
    const repoRoot = makeTempDir();
    const receipt: Receipt = {
      schema: 'formspark-receipt-v1',
      entries: [makeEntry(), makeEntry({ key: 'client-b', form_id: 'form-2', name: 'Lead form' })]
    };

    saveReceipt(repoRoot, receipt);

    expect(fs.existsSync(receiptPath(repoRoot))).toBe(true);
    expect(loadReceipt(repoRoot)).toEqual(receipt);
  });

  test('a second entry survives an unrelated save', () => {
    const repoRoot = makeTempDir();
    saveReceipt(repoRoot, { schema: 'formspark-receipt-v1', entries: [makeEntry({ key: 'client-a' })] });

    const loaded = loadReceipt(repoRoot);
    upsertEntry(loaded, makeEntry({ key: 'client-b', form_id: 'form-2', protection: 'pending' }));
    saveReceipt(repoRoot, loaded);

    const reloaded = loadReceipt(repoRoot);
    expect(reloaded.entries.map((entry) => entry.key)).toEqual(['client-a', 'client-b']);
    expect(reloaded.entries[0]).toEqual(makeEntry({ key: 'client-a' }));
    expect(reloaded.entries[1]?.protection).toBe('pending');
  });

  test('does not leave temp files behind', () => {
    const repoRoot = makeTempDir();
    saveReceipt(repoRoot, { schema: 'formspark-receipt-v1', entries: [] });
    const dir = path.dirname(receiptPath(repoRoot));
    expect(fs.readdirSync(dir)).toEqual(['formspark.yaml']);
  });
});

describe('upsertEntry', () => {
  test('appends a new key', () => {
    const receipt: Receipt = { schema: 'formspark-receipt-v1', entries: [] };
    upsertEntry(receipt, makeEntry({ key: 'client-a' }));
    expect(receipt.entries).toEqual([makeEntry({ key: 'client-a' })]);
  });

  test('replaces an existing key in place', () => {
    const receipt: Receipt = {
      schema: 'formspark-receipt-v1',
      entries: [makeEntry({ key: 'client-a' }), makeEntry({ key: 'client-b', form_id: 'form-2' })]
    };
    upsertEntry(receipt, makeEntry({ key: 'client-a', protection: 'pending' }));

    expect(receipt.entries.map((entry) => entry.key)).toEqual(['client-a', 'client-b']);
    expect(receipt.entries[0]?.protection).toBe('pending');
    expect(receipt.entries[1]?.form_id).toBe('form-2');
  });
});

describe('protection states', () => {
  test('a creating entry without form_id or intent_at round-trips', () => {
    const repoRoot = makeTempDir();
    const entry = makeEntry({ form_id: null, intent_at: '', protection: 'creating' });
    saveReceipt(repoRoot, { schema: 'formspark-receipt-v1', entries: [entry] });
    expect(loadReceipt(repoRoot).entries[0]).toEqual(entry);
  });

  test('an unverified entry round-trips', () => {
    const repoRoot = makeTempDir();
    const entry = makeEntry({ protection: 'unverified' });
    saveReceipt(repoRoot, { schema: 'formspark-receipt-v1', entries: [entry] });
    expect(loadReceipt(repoRoot).entries[0]).toEqual(entry);
  });
});

describe('repoRootFromContext', () => {
  test('resolves three levels up from .temp/integrations/<slug>', () => {
    const ctx = makeContext(path.join('/repo', '.temp', 'integrations', 'formspark'));
    expect(repoRootFromContext(ctx)).toBe(path.resolve('/repo'));
  });
});
