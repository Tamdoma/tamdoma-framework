import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import type { Problem } from './input';

export interface FormCreateFields {
  name: string;
  workspaceId: string;
  notificationEmails: string[];
  customSpamWords: string;
  automaticSpamFilter: true;
  customHoneypot: null;
  emailThreading: true;
}

export interface AppliedSettings {
  notification_emails: string[];
  custom_spam_words_sha256: string;
  automatic_spam_filter: boolean;
  custom_honeypot: null;
  email_threading: boolean;
}

export function loadSpamWords(repoRoot: string): string {
  // The API stores the payload trimmed (proof: read-back sha256 of the raw
  // file never matches; of the stripped body it does), so the library
  // normalizes once at load: create payload, recorded hash, and drift
  // compare all then agree.
  return fs.readFileSync(path.join(repoRoot, '.claude', 'skills', '_shared', 'libraries', 'formspark', 'spam-words.txt'), 'utf8').trim();
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function createPayload(name: string, workspaceId: string, recipients: string[], spamWords: string): FormCreateFields {
  return {
    name,
    workspaceId,
    notificationEmails: recipients,
    customSpamWords: spamWords,
    automaticSpamFilter: true,
    customHoneypot: null,
    emailThreading: true
  };
}

// Recipient lists compare as multisets of exact strings: same addresses the
// same number of times, in any order. `actual` is unknown because it comes
// from the provider; nothing is trimmed, folded or deduplicated, and the
// compare sorts copies so a stored list is never reordered.
export function sameRecipients(intended: readonly string[], actual: unknown): boolean {
  if (!Array.isArray(actual) || actual.length !== intended.length) return false;
  if (!actual.every((email) => typeof email === 'string')) return false;
  const left = [...intended].sort();
  const right = [...(actual as string[])].sort();
  return left.every((email, index) => email === right[index]);
}

export function toApplied(payload: FormCreateFields): AppliedSettings {
  return {
    notification_emails: [...payload.notificationEmails],
    custom_spam_words_sha256: sha256Hex(payload.customSpamWords),
    automatic_spam_filter: payload.automaticSpamFilter,
    custom_honeypot: payload.customHoneypot,
    email_threading: payload.emailThreading
  };
}

function drift(field: string, recorded: string, actual: string): Problem {
  return { type: 'settings-drift', detail: field + ': recorded ' + recorded + ', actual ' + actual };
}

export function diffApplied(applied: AppliedSettings, form: Record<string, unknown>): Problem[] {
  const problems: Problem[] = [];

  if ('notificationEmails' in form) {
    const actual = form.notificationEmails;
    if (!sameRecipients(applied.notification_emails, actual)) {
      problems.push(drift('notificationEmails', JSON.stringify(applied.notification_emails), JSON.stringify(actual)));
    }
  }

  if ('customSpamWords' in form) {
    const actual = form.customSpamWords;
    if (typeof actual !== 'string' || sha256Hex(actual) !== applied.custom_spam_words_sha256) {
      problems.push(drift('customSpamWords', applied.custom_spam_words_sha256, typeof actual === 'string' ? sha256Hex(actual) : JSON.stringify(actual)));
    }
  }

  if ('automaticSpamFilter' in form && form.automaticSpamFilter !== applied.automatic_spam_filter) {
    problems.push(drift('automaticSpamFilter', String(applied.automatic_spam_filter), String(form.automaticSpamFilter)));
  }

  if ('customHoneypot' in form && form.customHoneypot !== applied.custom_honeypot) {
    problems.push(drift('customHoneypot', String(applied.custom_honeypot), String(form.customHoneypot)));
  }

  if ('emailThreading' in form && form.emailThreading !== applied.email_threading) {
    problems.push(drift('emailThreading', String(applied.email_threading), String(form.emailThreading)));
  }

  return problems;
}
