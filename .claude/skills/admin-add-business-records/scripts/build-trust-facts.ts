// Builds facts/trust.yaml from an operator confirmation of trust candidates, keeping only confirmed ones.
//
// Usage: bun build-trust-facts.ts --confirm <trust-confirmation.yaml> --business <dir>
// Input: candidates: [{fact: licences|insurance|guarantees|pricing_stance|disclosures, text, page_types?, source, confirmed: true|false}]
// page_types is given only on disclosures.
// Exit 0 printing the record YAML on stdout and one summary line per candidate on stderr. Writes no file.
// Exit 1 with nothing on stdout when facts/trust.yaml exists (RECORD_EXISTS), a candidate is invalid or has no
// boolean confirmed (INPUT_INVALID), nothing is confirmed (NOTHING_CONFIRMED), or the built record fails the
// shared trust check. Exit 2 on bad usage.
import { readFileSync } from 'fs';
import { parseArgs } from 'util';
import { dump } from 'js-yaml';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';
import {
  BusinessFactsError,
  TRUST_FILE,
  factsFileExists,
  isRecord,
  isText,
  loadYaml,
  parseTrustFacts,
  type Yaml,
  type YamlRecord
} from './business-facts';

const FACTS = ['licences', 'insurance', 'guarantees', 'pricing_stance', 'disclosures'] as const;
type Fact = (typeof FACTS)[number];
type Candidate = { fact: Fact; text: string; page_types: Yaml; source: string; confirmed: boolean };

class BuildError extends Error {
  constructor(readonly code: 'RECORD_EXISTS' | 'INPUT_INVALID' | 'NOTHING_CONFIRMED', readonly detail: string) {
    super(`${code}: ${detail}`);
  }
}

const isFact = (value: Yaml): value is Fact => typeof value === 'string' && (FACTS as readonly string[]).includes(value);

function text(row: YamlRecord, name: string, where: string): string {
  const value = row[name];
  if (!isText(value)) throw new BuildError('INPUT_INVALID', `${where}.${name} is missing or blank`);
  return value;
}

function parseCandidate(row: Yaml, index: number): Candidate {
  const where = `candidates[${index}]`;
  if (!isRecord(row)) throw new BuildError('INPUT_INVALID', `${where} must be a mapping`);
  if (!isFact(row.fact)) throw new BuildError('INPUT_INVALID', `${where}.fact must be one of ${FACTS.join('|')}`);
  if (typeof row.confirmed !== 'boolean') throw new BuildError('INPUT_INVALID', `${where}.confirmed must be true or false`);
  if (row.fact !== 'disclosures' && row.page_types !== undefined) throw new BuildError('INPUT_INVALID', `${where}.page_types is allowed only on disclosures`);
  return { fact: row.fact, text: text(row, 'text', where), page_types: row.page_types, source: text(row, 'source', where), confirmed: row.confirmed };
}

export function buildTrustFacts(confirmFile: string, businessDir: string): { record: YamlRecord; candidates: Candidate[] } {
  if (factsFileExists(businessDir, TRUST_FILE)) throw new BuildError('RECORD_EXISTS', TRUST_FILE);
  const input = loadYaml(readFileSync(confirmFile, 'utf8'), confirmFile);
  if (!isRecord(input) || !Array.isArray(input.candidates)) throw new BuildError('INPUT_INVALID', `${confirmFile}: candidates must be a list`);
  const candidates = input.candidates.map(parseCandidate);
  const kept = candidates.filter((candidate: Candidate) => candidate.confirmed);
  if (kept.length === 0) throw new BuildError('NOTHING_CONFIRMED', `${confirmFile}: no candidate is confirmed`);
  const of = (fact: Fact): Candidate[] => kept.filter((candidate: Candidate) => candidate.fact === fact);
  const stances = of('pricing_stance');
  if (stances.length > 1) throw new BuildError('INPUT_INVALID', `pricing_stance: ${stances.length} stances are confirmed; confirm one`);
  const texts = (fact: Fact): YamlRecord => {
    const found = of(fact);
    return found.length === 0 ? {} : { [fact]: found.map((candidate: Candidate) => candidate.text) };
  };
  const disclosures = of('disclosures');
  const built: YamlRecord = {
    ...texts('licences'),
    ...texts('insurance'),
    ...texts('guarantees'),
    ...(stances.length === 0 ? {} : { pricing_stance: stances[0].text }),
    ...(disclosures.length === 0 ? {} : { disclosures: disclosures.map((candidate: Candidate) => ({ text: candidate.text, page_types: candidate.page_types })) })
  };
  parseTrustFacts(built);
  return { record: built, candidates };
}

const summary = (candidate: Candidate): string =>
  `build-trust-facts: ${candidate.confirmed ? 'saved' : 'left out (unconfirmed)'}: ${candidate.fact}: "${candidate.text}" (source: ${candidate.source})`;

function usage(message: string): never {
  console.error(`build-trust-facts: usage: ${message}; expected --confirm <trust-confirmation.yaml> --business <dir>`);
  process.exit(2);
}

const OPTIONS = {
  confirm: { type: 'string' },
  business: { type: 'string' }
} as const;

function cliArgs(): ReturnType<typeof parseArgs<{ options: typeof OPTIONS; strict: true }>>['values'] {
  try {
    return parseArgs({ options: OPTIONS, strict: true }).values;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return usage(error.message);
  }
}

if (import.meta.main) {
  const { confirm, business } = cliArgs();
  if (confirm === undefined || business === undefined) usage('missing argument');
  try {
    const { record, candidates } = buildTrustFacts(resolveRepoPathField(confirm), resolveRepoPathField(business));
    console.error(candidates.map(summary).join('\n'));
    process.stdout.write(dump(record));
  } catch (error) {
    if (!(error instanceof BusinessFactsError || error instanceof BuildError)) throw error;
    console.error(`build-trust-facts: ${error.message}`);
    process.exit(1);
  }
}
