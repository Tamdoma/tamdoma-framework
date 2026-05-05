import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import {
  BRAND_ARCHETYPES,
  TEMPERAMENTS,
  generatePersona,
  type BlacklistCell,
  type Persona,
  type PersonaHandoff,
  type SiteType
} from '../scripts/generate-persona';

const skillDir = '.claude/skills/arch-define-entity';
const tempDir = '.temp/arch-define-entity/tests';
const siteTypes: SiteType[] = ['fake_business', 'review_or_comparison', 'info_or_blog'];

interface RunResult {
  persona: Persona;
  raw: string;
}

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function baseHandoff(slug: string, overrides: Partial<PersonaHandoff['inputs']> = {}): PersonaHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      niche: 'roof repair',
      geography: 'Denver',
      site_type: 'fake_business',
      seed: 'base-seed',
      archetype_blacklist: [],
      ...overrides
    },
    outputs: {
      persona_path: join(tempDir, `${slug}.persona.json`),
      log_path: join(tempDir, `${slug}.log.json`)
    }
  };
}

function runPersona(slug: string, overrides: Partial<PersonaHandoff['inputs']> = {}): RunResult {
  const handoff = baseHandoff(slug, overrides);
  generatePersona(handoff);
  return {
    persona: JSON.parse(readFileSync(handoff.outputs.persona_path, 'utf8')) as Persona,
    raw: readFileSync(handoff.outputs.persona_path, 'utf8')
  };
}

function allCells(): BlacklistCell[] {
  return BRAND_ARCHETYPES.flatMap((brand_archetype) => TEMPERAMENTS.map((temperament) => ({
    brand_archetype,
    temperament
  })));
}

function walkStrings(value: object | string[] | string, found: string[]): void {
  if (typeof value === 'string') {
    found.push(value);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry) => walkStrings(entry as object | string[] | string, found));
    return;
  }
  Object.values(value).forEach((entry) => walkStrings(entry as object | string[] | string, found));
}

describe('arch-define-entity deterministic core', () => {
  rmSync(tempDir, { recursive: true, force: true });
  mkdirSync(tempDir, { recursive: true });

  test('schema_validity_per_site_type', () => {
    const schema = JSON.parse(readFileSync(join(skillDir, 'data/persona.schema.json'), 'utf8')) as object;
    const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
    for (const site_type of siteTypes) {
      const { persona } = runPersona(`schema-${site_type}`, { site_type, seed: `schema-${site_type}` });
      expect(validate(persona)).toBe(true);
      expect(new Set(persona.voice_seed.signature_transitions).size).toBe(persona.voice_seed.signature_transitions.length);
      expect(new Set(persona.voice_seed.banned_transitions).size).toBe(persona.voice_seed.banned_transitions.length);
    }
  });

  test('byte_identical_rerun', () => {
    const first = runPersona('byte-first', { seed: 'byte-identical' });
    const second = runPersona('byte-second', { seed: 'byte-identical' });
    expect(second.raw).toBe(first.raw);
    const keyPositions = [
      '"_schema_version"',
      '"persona_id"',
      '"business_name"',
      '"brand_archetype"',
      '"temperament"',
      '"tone_of_voice"',
      '"writing_instructions"',
      '"voice_seed"'
    ].map((key) => first.raw.indexOf(key));
    expect(keyPositions).toEqual([...keyPositions].sort((left, right) => left - right));
  });

  test('cell_level_blacklist', () => {
    const warm = runPersona('family-warm', { seed: 'warm-3' }).persona;
    expect(warm.brand_archetype).toBe('family_owned');
    expect(warm.temperament).toBe('warm');
    const neutral = runPersona('family-neutral', {
      seed: 'neutral-8',
      archetype_blacklist: [{ brand_archetype: 'family_owned', temperament: 'warm' }]
    }).persona;
    expect(neutral.brand_archetype).toBe('family_owned');
    expect(neutral.temperament).toBe('neutral');
  });

  test('all_cells_exhausted_halt', () => {
    expect(() => generatePersona(baseHandoff('exhausted', { archetype_blacklist: allCells() }))).toThrow(/all_cells_blacklisted/);
  });

  test('invalid_handoff_missing_input', () => {
    expect(() => generatePersona({
      $schema: 'handoff-v1',
      inputs: {
        niche: 'roof repair',
        geography: 'Denver',
        site_type: 'fake_business',
        seed: 'missing-blacklist'
      },
      outputs: {
        persona_path: join(tempDir, 'invalid-input.persona.json'),
        log_path: join(tempDir, 'invalid-input.log.json')
      }
    })).toThrow(/invalid_handoff/);
  });

  test('invalid_handoff_missing_output', () => {
    expect(() => generatePersona({
      $schema: 'handoff-v1',
      inputs: {
        niche: 'roof repair',
        geography: 'Denver',
        site_type: 'fake_business',
        seed: 'missing-output',
        archetype_blacklist: []
      },
      outputs: {
        log_path: join(tempDir, 'invalid-output.log.json')
      }
    })).toThrow(/invalid_handoff/);
  });

  test('archetype_override_full_cell', () => {
    const persona = runPersona('override-full', {
      archetype_override: { brand_archetype: 'clinical', temperament: 'sharp' },
      archetype_blacklist: allCells()
    }).persona;
    expect(persona.brand_archetype).toBe('clinical');
    expect(persona.temperament).toBe('sharp');
  });

  test('archetype_override_partial', () => {
    const ecoCells = TEMPERAMENTS.map((temperament) => ({ brand_archetype: 'eco' as const, temperament }));
    const persona = runPersona('override-partial', {
      archetype_override: { brand_archetype: 'eco' },
      archetype_blacklist: ecoCells
    }).persona;
    expect(persona.brand_archetype).toBe('eco');
    expect(TEMPERAMENTS).toContain(persona.temperament);
  });

  test('harness_sweep', () => {
    const seen = new Set<string>();
    for (let index = 0; index < 10; index += 1) {
      const persona = runPersona(`sweep-${index}`, {
        site_type: siteTypes[index % siteTypes.length],
        seed: `sweep-${index}`,
        niche: `service line ${index}`,
        geography: `Metro ${index}`
      }).persona;
      seen.add(`${persona.brand_archetype}:${persona.temperament}`);
      const intersection = persona.voice_seed.signature_transitions.filter((phrase) => persona.voice_seed.banned_transitions.includes(phrase));
      expect(intersection).toEqual([]);
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });

  test('persona_id_derivation', () => {
    const handoff = baseHandoff('id-derivation', { seed: 'id-seed' });
    generatePersona(handoff);
    const persona = JSON.parse(readFileSync(handoff.outputs.persona_path, 'utf8')) as Persona;
    expect(persona.persona_id).toBe(sha256([
      handoff.inputs.niche,
      handoff.inputs.geography,
      handoff.inputs.site_type,
      handoff.inputs.seed,
      persona.brand_archetype,
      persona.temperament
    ].join('|')).slice(0, 16));
  });

  test('zero_llm_call_inspection', () => {
    const script = readFileSync(join(skillDir, 'scripts/generate-persona.ts'), 'utf8');
    expect(script).not.toMatch(/openai|anthropic|chat\.completions|messages\.create|generateText|streamText/i);
  });

  test('placeholder_scan', () => {
    const strings: string[] = [];
    const dataDir = join(skillDir, 'data');
    for (const file of readdirSync(dataDir, { recursive: true })) {
      const path = join(dataDir, String(file));
      if (path.endsWith('.json') && existsSync(path)) {
        walkStrings(JSON.parse(readFileSync(path, 'utf8')) as object, strings);
      }
    }
    expect(strings.filter((value) => /\btodo\b|\btbd\b|lorem ipsum|placeholder|\bxxx\b|\bfoo\b|\bbar\b|\bbaz\b/i.test(value))).toEqual([]);
  });
});
