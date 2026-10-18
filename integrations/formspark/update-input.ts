import type { Problem } from './input';

// Writable subset (brief): the four provider-writable fields mapped onto
// receipt applied settings. Everything else, including name, workspaceId,
// customHoneypot, spamProtection and unknown keys, is rejected before any
// request.
export interface UpdateChange {
  notificationEmails?: string[];
  customSpamWords?: string;
  automaticSpamFilter?: boolean;
  emailThreading?: boolean;
}

export interface ParsedUpdateChange {
  change: UpdateChange | null;
  problems: Problem[];
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_RECIPIENTS = 100;
const MAX_SPAM_WORDS = 2560;
const WRITABLE = new Set(['notificationEmails', 'customSpamWords', 'automaticSpamFilter', 'emailThreading']);

export function parseUpdateChange(rawJson: string): ParsedUpdateChange {
  const problems: Problem[] = [];
  const fail = (type: string, detail: string): ParsedUpdateChange => ({
    change: null,
    problems: problems.concat({ type, detail })
  });

  let raw: unknown = null;
  try {
    raw = JSON.parse(rawJson);
  } catch {
    return fail('invalid-input', '--change must be a JSON object of writable fields');
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fail('invalid-input', '--change must be a JSON object of writable fields');
  }

  const record = raw as Record<string, unknown>;
  const keys = Object.keys(record);
  for (const key of keys) {
    if (!WRITABLE.has(key)) {
      problems.push({ type: 'unsupported-field', detail: `field "${key}" is not writable through update` });
    }
  }
  if (keys.length === 0) {
    problems.push({ type: 'empty-change', detail: '--change must set at least one writable field' });
  }
  if (problems.length > 0) return { change: null, problems };

  const change: UpdateChange = {};
  if ('notificationEmails' in record) {
    const recipients = record.notificationEmails;
    if (!Array.isArray(recipients) || recipients.length === 0) {
      problems.push({ type: 'invalid-field', detail: 'notificationEmails must be a non-empty string array' });
    } else if (recipients.length > MAX_RECIPIENTS) {
      problems.push({ type: 'invalid-field', detail: `notificationEmails holds ${recipients.length} entries; the provider limit is ${MAX_RECIPIENTS}` });
    } else {
      const invalid = recipients.filter((recipient) => typeof recipient !== 'string' || !EMAIL.test(recipient.trim()));
      if (invalid.length > 0) {
        problems.push({ type: 'invalid-field', detail: `notificationEmails holds an implausible recipient ${JSON.stringify(invalid[0])}` });
      } else {
        change.notificationEmails = (recipients as string[]).map((recipient) => recipient.trim());
      }
    }
  }
  if ('customSpamWords' in record) {
    const words = record.customSpamWords;
    if (typeof words !== 'string' || words.trim() === '') {
      problems.push({ type: 'invalid-field', detail: 'customSpamWords must be a non-empty string; clearing spam words is not supported' });
    } else {
      const trimmed = words.trim();
      if (trimmed.length > MAX_SPAM_WORDS) {
        problems.push({ type: 'invalid-field', detail: `customSpamWords is ${trimmed.length} chars; the provider limit is ${MAX_SPAM_WORDS}` });
      } else {
        change.customSpamWords = trimmed;
      }
    }
  }
  for (const field of ['automaticSpamFilter', 'emailThreading'] as const) {
    if (field in record) {
      if (typeof record[field] !== 'boolean') {
        problems.push({ type: 'invalid-field', detail: `${field} must be a boolean` });
      } else {
        change[field] = record[field] as boolean;
      }
    }
  }

  return problems.length > 0 ? { change: null, problems } : { change, problems: [] };
}
