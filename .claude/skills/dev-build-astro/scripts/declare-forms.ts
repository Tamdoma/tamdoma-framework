#!/usr/bin/env bun
/**
 * declare-forms.ts — single writer of forms.yaml, built from the provision
 * key map instead of agent-collected entries.
 *
 * Usage:
 *   bun declare-forms.ts --workspace-root <dir> --form-keys <form-keys.yaml>
 *       --repo-root <dir> [--offer-slug <slug>]
 *
 * Writes <workspace-root>/deliverables/development/forms/forms.yaml
 * (forms-config-v1) with one entry per (form key, route) of form-keys.yaml.
 * The run owns every entry of its scope — owner `site`, or `offer/<slug>` with
 * --offer-slug — plus every entry whose form_key it declares; those are
 * replaced, so a removed or renamed form leaves nothing behind. Other scopes'
 * entries stay. With --offer-slug, the offer's form_entries in offers.yaml
 * become the offer's keys. Every check runs before the first write.
 * Prints {formsPath, entries} JSON.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import yaml from 'js-yaml';
import { loadReceipt, type Receipt } from '../../../../integrations/formspark/receipt';
import { routeKey } from '../../_shared/scripts/route-key';
import { formsKeyEnvFor } from './reserve-offer';

export const RECEIPT_REF = '/.spec/shared/business/integrations/formspark.yaml';
const FORMS_REL = join('deliverables', 'development', 'forms', 'forms.yaml');
const OFFERS_REL = join('deliverables', 'development', 'offers.yaml');
const OFFER_OWNER = /^offer\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

export interface FormKeyRow {
  key: string;
  owner: string;
  form_id: string;
  botpoison_public_key: string;
  file_upload_field?: string;
  routes: string[];
}

export interface FormEntry {
  provider: 'formspark';
  form_id: string;
  form_key: string;
  name: string;
  owner: string;
  action: string;
  source: string;
  source_ref: string;
  spam_protection: 'botpoison';
  thank_you_path?: string;
  key_env?: string;
  file_upload_field?: string;
}

interface OffersDoc {
  offers: Array<{ slug: string; form_entries: string[] }>;
}

export class DeclareFormsError extends Error {
  constructor(code: string, detail: string) {
    super(`${code}: ${detail}`);
    this.name = 'DeclareFormsError';
  }
}

export function parseFormKeys(text: string, file: string): FormKeyRow[] {
  const doc = yaml.load(text) as { $schema?: string; forms?: FormKeyRow[] } | null;
  if (doc === null || doc.$schema !== 'form-keys-v1' || !Array.isArray(doc.forms)) {
    throw new DeclareFormsError('FORM_KEYS_INVALID', `${file} is not a form-keys-v1 document with a forms list`);
  }
  for (const row of doc.forms) {
    if (!row.key || !row.owner || !row.form_id || !Array.isArray(row.routes)) {
      throw new DeclareFormsError('FORM_KEYS_INVALID', `${file} row ${JSON.stringify(row.key)} lacks key, owner, form_id or routes`);
    }
  }
  return doc.forms;
}

const offerSlugOf = (owner: string): string | null => OFFER_OWNER.exec(owner)?.[1] ?? null;

function readyName(receipt: Receipt, row: FormKeyRow): string {
  const entry = receipt.entries.find((candidate) => candidate.key === row.key);
  if (entry === undefined || entry.protection !== 'ready' || entry.form_id !== row.form_id
    || entry.owner !== row.owner || !entry.workspace_id) {
    throw new DeclareFormsError(
      'RECEIPT_ENTRY_NOT_READY',
      `${row.key}: receipt entry ${entry === undefined ? 'missing' : JSON.stringify({ form_id: entry.form_id, owner: entry.owner, protection: entry.protection, workspace_id: entry.workspace_id })}, form-keys has form_id ${row.form_id} owner ${row.owner}`,
    );
  }
  return entry.name;
}

/** Pure: the entries one form-keys row declares, one per distinct route key. */
export function entriesFor(row: FormKeyRow, name: string): FormEntry[] {
  const slug = offerSlugOf(row.owner);
  const routes = [...new Set(row.routes.map(routeKey))];
  return routes.map((route) => ({
    provider: 'formspark',
    form_id: row.form_id,
    form_key: row.key,
    name,
    owner: row.owner,
    action: `https://submit-form.com/${row.form_id}`,
    source: route,
    source_ref: RECEIPT_REF,
    spam_protection: 'botpoison',
    ...(slug === null ? {} : { thank_you_path: `/${slug}/thank-you`, key_env: formsKeyEnvFor(slug) }),
    ...(row.file_upload_field === undefined ? {} : { file_upload_field: row.file_upload_field }),
  }));
}

/** Pure: existing entries minus the ones this run owns, plus this run's entries. */
export function mergeEntries(existing: FormEntry[], declared: FormEntry[], scopeOwner: string): FormEntry[] {
  const keys = new Set(declared.map((entry) => entry.form_key));
  return [...existing.filter((entry) => entry.owner !== scopeOwner && !keys.has(entry.form_key)), ...declared];
}

function writeAtomic(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, text);
  renameSync(`${file}.tmp`, file);
}

function reservedOffers(offersPath: string, slug: string): OffersDoc {
  if (!existsSync(offersPath)) {
    throw new DeclareFormsError('OFFER_NOT_RESERVED', `${slug}: ${offersPath} does not exist`);
  }
  const doc = yaml.load(readFileSync(offersPath, 'utf8')) as OffersDoc;
  if (!doc.offers.some((offer) => offer.slug === slug)) {
    throw new DeclareFormsError('OFFER_NOT_RESERVED', `${slug} has no entry in ${offersPath}`);
  }
  return doc;
}

export function declareForms(input: {
  workspaceRoot: string;
  formKeysPath: string;
  repoRoot: string;
  offerSlug: string | null;
  generated: string;
}): { formsPath: string; entries: number } {
  const rows = parseFormKeys(readFileSync(input.formKeysPath, 'utf8'), input.formKeysPath);
  const receipt = loadReceipt(input.repoRoot);
  const declared = rows.flatMap((row) => entriesFor(row, readyName(receipt, row)));
  const scopeOwner = input.offerSlug === null ? 'site' : `offer/${input.offerSlug}`;
  const offersPath = join(input.workspaceRoot, OFFERS_REL);
  const offersDoc = input.offerSlug === null ? null : reservedOffers(offersPath, input.offerSlug);

  const formsPath = join(input.workspaceRoot, FORMS_REL);
  const existing = existsSync(formsPath)
    ? ((yaml.load(readFileSync(formsPath, 'utf8')) as { forms: FormEntry[] | null }).forms ?? [])
    : [];
  const forms = mergeEntries(existing, declared, scopeOwner);
  writeAtomic(formsPath, yaml.dump({ $schema: 'forms-config-v1', generated: input.generated, forms }, { lineWidth: -1 }));

  if (offersDoc !== null) {
    const offerKeys = rows.filter((row) => row.owner === scopeOwner).map((row) => row.key);
    const offers = offersDoc.offers.map((offer) => (offer.slug === input.offerSlug ? { ...offer, form_entries: offerKeys } : offer));
    writeAtomic(offersPath, yaml.dump({ ...offersDoc, offers }, { lineWidth: -1 }));
  }
  return { formsPath, entries: declared.length };
}

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index >= 0 && index + 1 < args.length ? args[index + 1] : null;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const workspaceRoot = argValue(args, '--workspace-root');
  const formKeysPath = argValue(args, '--form-keys');
  const repoRoot = argValue(args, '--repo-root');
  const offerSlug = argValue(args, '--offer-slug');
  const missingOfferSlug = offerSlug === null && args.includes('--offer-slug');
  if (workspaceRoot === null || formKeysPath === null || repoRoot === null || missingOfferSlug) {
    console.error('usage: declare-forms.ts --workspace-root <dir> --form-keys <form-keys.yaml> --repo-root <dir> [--offer-slug <slug>]');
    process.exit(2);
  }
  const result = declareForms({
    workspaceRoot,
    formKeysPath,
    repoRoot,
    offerSlug,
    generated: new Date().toISOString().slice(0, 10),
  });
  console.log(JSON.stringify(result));
}
