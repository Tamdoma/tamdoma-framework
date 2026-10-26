import { afterAll, describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import {
  assertIdentityPoolFits,
  generatePersona,
  selectEditorialIdentity,
  type EditorialIdentity,
  type Persona,
  type PersonaHandoff
} from '../scripts/generate-persona';
import { skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';

const skillDir = '.claude/skills/arch-define-entity';
const tempRoot = mkdtempSync(join(tmpdir(), 'arch-define-entity-'));
const tempDir = join(tempRoot, 'identity-tests');

afterAll(() => {
  rmSync(tempRoot, { recursive: true, force: true });
});
const poolPath = join(skillDir, 'data', 'editorial-identities.json');
const IDENTITY_TEXT_FIELDS = ['site_reason', 'topic_focus', 'research_method', 'voice'] as const;

interface IdentityPoolFile {
  _schema_version: string;
  records: EditorialIdentity[];
}

function loadPool(): IdentityPoolFile {
  return JSON.parse(readFileSync(poolPath, 'utf8')) as IdentityPoolFile;
}

function baseHandoff(slug: string, overrides: Partial<PersonaHandoff['inputs']> = {}): PersonaHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      niche: 'roof repair',
      geography: 'Denver',
      site_type: 'partner_business',
      seed: 'identity-seed',
      archetype_blacklist: [],
      identity_blacklist: [],
      pool_paths: skillPoolPaths('roof repair', { city: 'Denver', region: 'CO', country: 'US' }),
      ...overrides
    },
    outputs: {
      persona_path: join(tempDir, slug + '.persona.json'),
      log_path: join(tempDir, slug + '.log.json')
    }
  };
}

const validPersona: Persona = {
  _schema_version: '1.1.0',
  persona_id: '0123456789abcdef',
  business_name: 'Front Range Roof Notes',
  brand_archetype: 'editorial',
  temperament: 'neutral',
  tone_of_voice: 'Explains roof repair decisions in plain terms, names trade-offs, and keeps each claim tied to a source.',
  writing_instructions: 'Open with the reader question, present evidence from the research method, state the recommendation plainly, and close with the questions worth asking next before signing anything.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 },
    formality: 3,
    signature_transitions: ['to start', 'in practice', 'the trade-off is', 'worth noting', 'by contrast', 'in short', 'case in point'],
    banned_transitions: ['rest assured', 'look no further', 'best in class', 'second to none', 'peace of mind', 'top notch', 'world class'],
    sensory_preference: 'visual',
    clause_depth_target: 2
  },
  editorial_identity: {
    identity_id: 'ed-03',
    site_reason: 'This site exists to compare options on total cost and staying power instead of headline price.',
    topic_focus: 'Side-by-side comparisons of options, fee structures, and what each choice commits you to over time.',
    research_method: 'Reads published fee schedules, agreement terms, and consumer complaint records, then tallies the trade-offs.',
    voice: 'A skeptical comparer that names trade-offs plainly.'
  }
};

const BANNED_PATTERNS: Array<{ name: string; pattern: RegExp }> = [
  { name: 'digits', pattern: /[0-9]/ },
  { name: 'credentials', pattern: /\b(certified|certification|licensed|license|licensing|insured|bonded|credential|credentials|degree|phd|md|rn|pe|cpa|journeyman|master electrician|master plumber)\b/i },
  { name: 'treatment', pattern: /\b(treat|treats|treated|treating|treatment|diagnose|diagnoses|diagnosed|diagnosing|diagnosis|cure|cures|cured|curing|heal|heals|healed|healing|prescribe|prescribes|prescribed|prescribing|prescription|patient|patients|clinic|clinics|clinical)\b/i },
  { name: 'staffing', pattern: /\b(staff|staffed|staffing|team|teams|crew|crews|writer|writers|reporter|reporters|correspondent|correspondents|newsroom|newsrooms|editors?|employees?|headcount)\b/i },
  { name: 'dates-and-headcounts', pattern: /\b(years?|decades?|months?|days?|century|founded|established|since|january|february|march|april|may|june|july|august|september|october|november|december)\b/i }
];

describe('editorial identity pool', () => {
  rmSync(tempDir, { recursive: true, force: true });
  mkdirSync(tempDir, { recursive: true });

  test('pool_file_shape_uc1', () => {
    const pool = loadPool();
    expect(pool._schema_version).toBe('1.0.0');
    expect(pool.records).toHaveLength(20);
    const ids = pool.records.map((record) => record.identity_id);
    expect(new Set(ids).size).toBe(20);
    const expectedIds = Array.from({ length: 20 }, (_unused, index) => 'ed-' + String(index + 1).padStart(2, '0'));
    expect([...ids].sort()).toEqual(expectedIds);
    for (const record of pool.records) {
      expect(record.identity_id).toMatch(/^ed-[0-9]{2}$/);
      for (const field of IDENTITY_TEXT_FIELDS) {
        expect(typeof record[field]).toBe('string');
        expect(record[field].trim().length).toBeGreaterThan(0);
      }
    }
  });

  test('pool_content_ban_uc2', () => {
    const hits: Array<{ identity_id: string; field: string; rule: string; text: string }> = [];
    for (const record of loadPool().records) {
      for (const field of IDENTITY_TEXT_FIELDS) {
        for (const rule of BANNED_PATTERNS) {
          if (rule.pattern.test(record[field])) {
            hits.push({ identity_id: record.identity_id, field, rule: rule.name, text: record[field] });
          }
        }
      }
    }
    expect(hits).toEqual([]);
  });

  test('persona_schema_1_1_0_roundtrip_uc3', () => {
    const schema = JSON.parse(readFileSync(join(skillDir, 'data/persona.schema.json'), 'utf8')) as { properties: { _schema_version: { const: string } } };
    expect(schema.properties._schema_version.const).toBe('1.1.0');
    const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema as object);
    expect(validate(validPersona)).toBe(true);
    const missing = JSON.parse(JSON.stringify(validPersona)) as Record<string, unknown>;
    delete missing.editorial_identity;
    expect(validate(missing)).toBe(false);
  });

  test('select_editorial_identity_deterministic_and_excludes_blacklist_uc6', () => {
    const records = loadPool().records;
    const seed = 'seed-value';
    const first = selectEditorialIdentity(records, [], seed);
    const second = selectEditorialIdentity(records, [], seed);
    expect(second).toEqual(first);
    const excluded = selectEditorialIdentity(records, [first.identity_id], seed);
    expect(excluded.identity_id).not.toBe(first.identity_id);
    const blacklistOrderA = selectEditorialIdentity(records, ['ed-01', 'ed-02'], seed);
    const blacklistOrderB = selectEditorialIdentity(records, ['ed-02', 'ed-01'], seed);
    expect(blacklistOrderB).toEqual(blacklistOrderA);
    const full = selectEditorialIdentity(records, records.filter((record) => record.identity_id !== first.identity_id).map((record) => record.identity_id), seed);
    expect(full.identity_id).toBe(first.identity_id);
  });

  test('identity_pool_exhausted_halt_message_uc6', () => {
    const records = loadPool().records;
    const allIds = records.map((record) => record.identity_id);
    const error = captureError(() => selectEditorialIdentity(records, allIds, 'seed-value'));
    expect(error.code).toBe('identity_pool_exhausted');
    expect(error.message).toContain(String(records.length));
    expect(error.message).toContain(String(allIds.length + 1));
    const fitError = captureError(() => assertIdentityPoolFits(20, 25));
    expect(fitError.code).toBe('identity_pool_exhausted');
    expect(fitError.message).toContain('20');
    expect(fitError.message).toContain('25');
    expect(() => assertIdentityPoolFits(20, 20)).not.toThrow();
  });

  // identity-topic-rewrite criterion 2: pinned draws must survive a pure text
  // rewrite of the pool records. Expected ids were computed on the base-commit
  // pool (identity-seed/[] -> ed-16, identity-seed + ed-01..03 -> ed-14,
  // baseHandoff + medical spa/medspa-seed -> ed-13).
  test('selection_ids_pinned_across_rewrite', () => {
    const records = loadPool().records;
    expect(records).toHaveLength(20);
    expect(records.map((record) => record.identity_id)).toEqual(
      Array.from({ length: 20 }, (_unused, index) => 'ed-' + String(index + 1).padStart(2, '0'))
    );
    expect(selectEditorialIdentity(records, [], 'identity-seed').identity_id).toBe('ed-16');
    expect(selectEditorialIdentity(records, ['ed-01', 'ed-02', 'ed-03'], 'identity-seed').identity_id).toBe('ed-14');
    const medSpa = baseHandoff('identity-medspa', { niche: 'medical spa', seed: 'medspa-seed' });
    generatePersona(medSpa);
    const medSpaPersona = JSON.parse(readFileSync(medSpa.outputs.persona_path, 'utf8')) as Persona;
    expect(medSpaPersona.editorial_identity.identity_id).toBe('ed-13');
  });

  test('generate_persona_writes_identity_and_rejects_bad_blacklist_uc4', () => {
    const handoff = baseHandoff('identity-write');
    generatePersona(handoff);
    const persona = JSON.parse(readFileSync(handoff.outputs.persona_path, 'utf8')) as Persona;
    expect(persona.editorial_identity.identity_id).toMatch(/^ed-[0-9]{2}$/);
    for (const field of IDENTITY_TEXT_FIELDS) {
      expect(persona.editorial_identity[field].trim().length).toBeGreaterThan(0);
    }
    const second = baseHandoff('identity-write-second');
    generatePersona(second);
    const personaTwo = JSON.parse(readFileSync(second.outputs.persona_path, 'utf8')) as Persona;
    expect(personaTwo.editorial_identity).toEqual(persona.editorial_identity);
    expect(() => generatePersona(baseHandoff('identity-unknown', { identity_blacklist: ['ed-99'] }))).toThrow(/invalid_identity_blacklist/);
    expect(() => generatePersona(baseHandoff('identity-malformed', { identity_blacklist: ['bogus'] }))).toThrow(/invalid_identity_blacklist/);
  });
});

function captureError(run: () => void): { code: string; message: string } {
  try {
    run();
  } catch (error) {
    return JSON.parse((error as Error).message) as { code: string; message: string };
  }
  throw new Error('expected halt');
}

// editorial-direction criterion 5: site_reason frames differ at the source.
// "This site exists" is the recorded repeated opening; the pool's first
// three normalized words must never repeat so two sites cannot open alike.
describe('site_reason frames', () => {
  test('no record opens with "This site" and no two share their first three words', () => {
    const records = loadPool().records;
    const firstWords = new Map<string, string>();
    const collisions: string[] = [];
    for (const record of records) {
      expect(record.site_reason, record.identity_id).not.toMatch(/^this site\b/i);
      const key = record.site_reason
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .trim()
        .split(/\s+/)
        .slice(0, 3)
        .join(' ');
      if (firstWords.has(key)) collisions.push(key + ' (' + firstWords.get(key) + ' vs ' + record.identity_id + ')');
      else firstWords.set(key, record.identity_id);
    }
    expect(collisions).toEqual([]);
  });
});
