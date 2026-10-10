import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import type { IntegrationContext } from '../_internal/types';

export type ProtectionState = 'creating' | 'unverified' | 'pending' | 'ready';

export interface ReceiptApplied {
  notification_emails: string[];
  custom_spam_words_sha256: string;
  automatic_spam_filter: boolean;
  custom_honeypot: null;
  email_threading: boolean;
}

export interface ReceiptEntry {
  key: string;
  owner: string;
  name: string;
  form_id: string | null;
  workspace_id: string;
  protection: ProtectionState;
  intent_at: string;
  botpoison_public_key: string;
  recipients_confirmation: 'unknown';
  applied: ReceiptApplied;
}

export interface Receipt {
  schema: 'formspark-receipt-v1';
  entries: ReceiptEntry[];
}

export function receiptPath(repoRoot: string): string {
  return path.join(repoRoot, '.spec', 'shared', 'business', 'integrations', 'formspark.yaml');
}

export function repoRootFromContext(ctx: IntegrationContext): string {
  // ctx.artifactDir is <repoRoot>/.temp/integrations/<slug>; three levels up is the repo root.
  return path.resolve(ctx.artifactDir, '..', '..', '..');
}

function emptyReceipt(): Receipt {
  return { schema: 'formspark-receipt-v1', entries: [] };
}

export function loadReceipt(repoRoot: string): Receipt {
  const file = receiptPath(repoRoot);
  if (!fs.existsSync(file)) {
    return emptyReceipt();
  }

  // A corrupt receipt is fatal: never silently reset and lose recorded form IDs.
  const parsed = yaml.load(fs.readFileSync(file, 'utf8')) as unknown;
  if (!parsed || typeof parsed !== 'object' || (parsed as Record<string, unknown>).schema !== 'formspark-receipt-v1') {
    throw new Error(`formspark receipt at ${file} has an unexpected schema`);
  }
  if (!Array.isArray((parsed as Record<string, unknown>).entries)) {
    throw new Error(`formspark receipt at ${file} has a non-array entries field`);
  }
  return parsed as Receipt;
}

export function saveReceipt(repoRoot: string, receipt: Receipt): void {
  const file = receiptPath(repoRoot);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tempFile = `${file}.tmp-${process.pid}-${crypto.randomBytes(6).toString('hex')}`;
  fs.writeFileSync(tempFile, yaml.dump(receipt));
  fs.renameSync(tempFile, file);
}

export function upsertEntry(receipt: Receipt, entry: ReceiptEntry): void {
  const index = receipt.entries.findIndex((existing) => existing.key === entry.key);
  if (index === -1) {
    receipt.entries.push(entry);
  } else {
    receipt.entries[index] = entry;
  }
}
