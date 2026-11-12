import * as fs from 'node:fs';
import * as path from 'node:path';
import { walkFiles } from './util';
import { DROP_BASENAMES, EVIDENCE_BASENAMES } from './archive';
import { frameworkSkillNames, type Records, type Row } from './inventory';

export type Owner = 'agency' | 'client' | 'unknown';

export interface Answers {
  site: string;
  includeDist: boolean;
  footerCredit: string;
  rows: Record<string, string>;
  owners: Record<string, Owner>;
  media: { copy: boolean; include: string[]; prefixes: Record<string, string> };
  extraTerms: string[];
}

export interface Hit {
  file: string;
  term: string;
}

// Files the script generates; their content (inventory rows name secrets such
// as form ids) is known, so they are never scanned.
const GENERATED = new Set(['DEPLOY.md', 'INVENTORY.md']);

const ACTION_LITERALS: Record<string, (row: Row) => string> = {
  form: (row) => row.literal,
  service: (row) => row.literal,
  storage: (row) => row.literal,
  domain: (row) => row.literal,
  env: (row) => row.literal,
  host: (row) => row.literal,
};

export const rowLiteral = (row: Row): string => row.literal;

export const actionFor = (answers: Answers, key: string): string | null => answers.rows[key] ?? null;

export const disconnectRows = (records: Records, answers: Answers): Row[] =>
  records.rows.filter((row) => {
    const action = answers.rows[row.key];
    return action === 'disconnect' || action === 'remove';
  });

const botpoisonDisconnected = (records: Records, answers: Answers): boolean =>
  disconnectRows(records, answers).some((row) => /botpoison/i.test(row.key));

export interface ScanTerms {
  terms: string[];
  basenameTerms: Set<string>;
  cspCandidates: string[]; // origins of disconnect/remove rows (conditional CSP removal)
  mediaOrigins: string[];  // localized media origins (unconditional CSP removal)
}

// droppedBasenames: named-drop basenames only (env files, symlinks,
// drop-list entries) — generic non-allowlisted names never become terms.
export const buildScanTerms = (
  records: Records,
  answers: Answers | null,
  droppedBasenames: string[],
  footerCredit: string | null,
  mediaOrigins: string[],
): ScanTerms => {
  const terms = new Set<string>();
  terms.add('.spec/');
  for (const name of frameworkSkillNames()) terms.add(name);
  terms.add('Reference: libraries/');
  terms.add('Reference: subroutines/');
  for (const origin of records.lensOrigins) {
    try {
      terms.add(new URL(origin).hostname);
    } catch { /* literal kept */ }
    terms.add(origin);
  }
  for (const host of records.accountHosts) terms.add(host);
  const basenameTerms = new Set<string>();
  for (const base of [...droppedBasenames, ...DROP_BASENAMES]) {
    if (EVIDENCE_BASENAMES.has(base)) continue;
    basenameTerms.add(base);
    // Dropped basenames are content terms too: hooks in kept files
    // (astro.config.mjs requires, wrangler mains) must show as hits.
    terms.add(base);
  }
  const cspCandidates: string[] = [];
  if (answers !== null) {
    for (const row of disconnectRows(records, answers)) {
      const literal = ACTION_LITERALS[row.key.split(':')[0]]?.(row) ?? row.literal;
      if (literal !== '') terms.add(literal);
      if (row.key.startsWith('service:') || row.key.startsWith('host:') || row.key.startsWith('form:')) {
        try {
          const origin = row.key.startsWith('form:') ? new URL(row.literal.startsWith('http') ? row.literal : row.key.slice(5)).origin : new URL(row.literal).origin;
          cspCandidates.push(origin);
        } catch { /* not a URL row */ }
      }
    }
    if (botpoisonDisconnected(records, answers)) {
      terms.add('botpoison');
      terms.add('api.botpoison.com');
      terms.add('unpkg.com/@botpoison/');
      terms.add('data-botpoison-public-key');
    }
    for (const extra of answers.extraTerms) terms.add(extra);
  }
  if (footerCredit !== null && footerCredit !== '') terms.add(footerCredit);
  for (const origin of mediaOrigins) terms.add(origin);
  return {
    terms: [...terms].filter((term) => term !== '').sort(),
    basenameTerms,
    cspCandidates,
    mediaOrigins,
  };
};

// Content substring search over kept files plus a dropped-basename filename
// check. Returns sorted hits.
export const scanTree = (root: string, terms: ScanTerms): Hit[] => {
  const hits: Hit[] = [];
  for (const rel of walkFiles(root)) {
    if (GENERATED.has(rel)) continue;
    const base = path.posix.basename(rel);
    if (terms.basenameTerms.has(base)) hits.push({ file: rel, term: 'name ' + base });
    const text = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const term of terms.terms) {
      if (text.includes(term)) hits.push({ file: rel, term });
    }
  }
  hits.sort((a, b) => a.file.localeCompare(b.file) || a.term.localeCompare(b.term));
  return hits;
};
