export interface ProvisionFormInput {
  key: string;
  owner: string;
  where: string;
  what: string;
  recipients: string[];
}

export interface ProvisionInput {
  client: string;
  forms: ProvisionFormInput[];
}

export interface Problem {
  type: string;
  key?: string;
  detail: string;
}

export interface ParsedProvisionInput {
  input: ProvisionInput;
  problems: Problem[];
  names: Map<string, string>;
}

const KEY_SEGMENT = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MAX = 128;

export function buildFormName(client: string, where: string, what: string): { name: string | null; problem: Problem | null } {
  const parts = [
    ['client', client],
    ['where', where],
    ['what', what]
  ] as const;
  const trimmed = parts.map(([, value]) => value.trim());
  const emptyIndex = trimmed.findIndex((value) => value === '');
  if (emptyIndex !== -1) {
    const part = parts[emptyIndex]?.[0] ?? 'unknown';
    return { name: null, problem: { type: 'empty-name-part', detail: 'name part "' + part + '" is empty' } };
  }
  const name = trimmed.join(' - ');
  if (name.length > NAME_MAX) {
    return {
      name: null,
      problem: { type: 'name-too-long', detail: 'form name is ' + name.length + ' chars, limit is ' + NAME_MAX }
    };
  }
  return { name, problem: null };
}

function expectedOwner(segments: string[]): string | null {
  if (segments[0] === 'site' && segments.length === 2) return 'site';
  if (segments[0] === 'offer' && segments.length === 3) return segments.slice(0, 2).join('/');
  return null;
}

function isWellFormedKey(key: string): boolean {
  const segments = key.split('/');
  return expectedOwner(segments) !== null && segments.every((segment) => KEY_SEGMENT.test(segment));
}

function recipientProblems(key: string, recipients: unknown): Problem[] {
  if (!Array.isArray(recipients) || recipients.length === 0) {
    return [{ type: 'empty-recipients', key, detail: 'form "' + key + '" needs at least one recipient' }];
  }
  const problems: Problem[] = [];
  for (const recipient of recipients) {
    if (typeof recipient !== 'string' || !EMAIL.test(recipient.trim())) {
      problems.push({ type: 'invalid-recipient', key, detail: 'recipient ' + JSON.stringify(recipient) + ' is not a plausible email' });
    }
  }
  return problems;
}

export function parseProvisionInput(rawJson: string): ParsedProvisionInput {
  const problems: Problem[] = [];
  const names = new Map<string, string>();
  const input: ProvisionInput = { client: '', forms: [] };

  let raw: unknown = null;
  try {
    raw = JSON.parse(rawJson);
  } catch {
    raw = null;
  }
  const invalidInput = (): ParsedProvisionInput => ({
    input,
    problems: [{ type: 'invalid-input', detail: 'expected JSON object { client: string, forms: [...] }' }],
    names
  });
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return invalidInput();
  const record = raw as Record<string, unknown>;
  if (typeof record.client !== 'string' || !Array.isArray(record.forms)) return invalidInput();
  input.client = record.client;

  const seen = new Set<string>();
  for (const entry of record.forms) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      problems.push({ type: 'invalid-input', detail: 'every forms entry must be an object' });
      continue;
    }
    const form = entry as Record<string, unknown>;
    const key = typeof form.key === 'string' ? form.key : '';
    const owner = typeof form.owner === 'string' ? form.owner : '';
    const where = typeof form.where === 'string' ? form.where : '';
    const what = typeof form.what === 'string' ? form.what : '';
    const recipients = Array.isArray(form.recipients)
      ? form.recipients.map((recipient) => (typeof recipient === 'string' ? recipient.trim() : ''))
      : [];
    input.forms.push({ key, owner, where, what, recipients });

    const before = problems.length;
    const keyOk = isWellFormedKey(key) && !seen.has(key);
    if (!isWellFormedKey(key)) {
      problems.push({
        type: 'invalid-key',
        key,
        detail: 'key "' + key + '" must be site/<purpose> or offer/<slug>/<purpose>, lowercase hyphenated segments'
      });
    } else if (seen.has(key)) {
      problems.push({ type: 'duplicate-key', key, detail: 'key "' + key + '" is declared more than once' });
    } else {
      seen.add(key);
    }
    if (keyOk) {
      const expected = expectedOwner(key.split('/'));
      if (owner !== expected) {
        problems.push({ type: 'invalid-owner', key, detail: 'owner "' + owner + '" must equal "' + expected + '" for key "' + key + '"' });
      }
    }
    const built = buildFormName(input.client, where, what);
    if (built.problem !== null) {
      problems.push({ ...built.problem, key });
    }
    problems.push(...recipientProblems(key, form.recipients));
    if (problems.length === before && built.name !== null) {
      names.set(key, built.name);
    }
  }

  return { input, problems, names };
}
