import { afterAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resetRepoRootCache } from '../../_shared/libraries/repo-paths';
import {
  BRAND_ARCHETYPES,
  TEMPERAMENTS,
  generatePersona,
  legacyBrandArchetypes,
  personaSchemaValidator,
  siteTypeEligibility,
  type BlacklistCell,
  type BrandArchetype,
  type Persona,
  type PersonaHandoff
} from '../scripts/generate-persona';
import type { SiteType } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';

const skillDir = '.claude/skills/arch-define-entity';
let runRoot: string | null = null;
const savedEnv: Record<string, string | undefined> = {};

function ensureRunRoot(): string {
  if (runRoot === null) {
    runRoot = mkdtempSync(join(tmpdir(), 'arch-define-entity-'));
    for (const name of ['CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT']) savedEnv[name] = process.env[name];
    process.env.CLAUDE_PROJECT_DIR = runRoot;
    process.env.TAMDOMA_TEST_SPEC_ROOT = join(runRoot, '.spec');
    resetRepoRootCache();
  }
  return runRoot;
}

afterAll(() => {
  for (const [name, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  resetRepoRootCache();
  if (runRoot !== null) rmSync(runRoot, { recursive: true, force: true });
});

function tempDir(): string {
  return join(ensureRunRoot(), '.temp', 'arch-define-entity', 'tests');
}
const siteTypes: SiteType[] = ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa'];
const legacySiteTypes: SiteType[] = ['partner_business', 'review_or_comparison', 'info_or_blog'];
const legacyRegressionExpected: Record<string, { brand_archetype: string; temperament: string; persona_id: string }> = {
  'partner_business:0': { brand_archetype: 'pragmatic', temperament: 'sharp', persona_id: 'e79f833f7066f16e' },
  'partner_business:1': { brand_archetype: 'luxury', temperament: 'warm', persona_id: '52b0f428a401bb00' },
  'partner_business:2': { brand_archetype: 'disruptor', temperament: 'neutral', persona_id: 'afcc0c95f4853bd2' },
  'partner_business:3': { brand_archetype: 'pragmatic', temperament: 'warm', persona_id: 'd9064c0f4f048b3d' },
  'partner_business:4': { brand_archetype: 'clinical', temperament: 'warm', persona_id: 'f991bb1a8fc292b5' },
  'partner_business:5': { brand_archetype: 'luxury', temperament: 'warm', persona_id: '91e2d50f821e1410' },
  'partner_business:6': { brand_archetype: 'eco', temperament: 'sharp', persona_id: 'f1484df1a7b40127' },
  'partner_business:7': { brand_archetype: 'family_owned', temperament: 'warm', persona_id: '4689af58b9e358af' },
  'partner_business:8': { brand_archetype: 'disruptor', temperament: 'neutral', persona_id: '50a2a872a52580b7' },
  'partner_business:9': { brand_archetype: 'clinical', temperament: 'neutral', persona_id: '41878175d7e9e80a' },
  'review_or_comparison:0': { brand_archetype: 'family_owned', temperament: 'neutral', persona_id: '9da69ac9fbef034e' },
  'review_or_comparison:1': { brand_archetype: 'disruptor', temperament: 'neutral', persona_id: '2ca528191dd67531' },
  'review_or_comparison:2': { brand_archetype: 'local_expert', temperament: 'warm', persona_id: '3edbe22fa2c501fa' },
  'review_or_comparison:3': { brand_archetype: 'family_owned', temperament: 'sharp', persona_id: '8c2830df704c625e' },
  'review_or_comparison:4': { brand_archetype: 'luxury', temperament: 'sharp', persona_id: 'ce397d0f7bc9b423' },
  'review_or_comparison:5': { brand_archetype: 'local_expert', temperament: 'sharp', persona_id: 'f0361643a29e9ea9' },
  'review_or_comparison:6': { brand_archetype: 'pragmatic', temperament: 'warm', persona_id: '87e7d463b2791302' },
  'review_or_comparison:7': { brand_archetype: 'family_owned', temperament: 'sharp', persona_id: '3828d6855c06453a' },
  'review_or_comparison:8': { brand_archetype: 'family_owned', temperament: 'warm', persona_id: '13841672714ed36f' },
  'review_or_comparison:9': { brand_archetype: 'local_expert', temperament: 'neutral', persona_id: '9a36086f776e6ea3' },
  'info_or_blog:0': { brand_archetype: 'family_owned', temperament: 'warm', persona_id: '750c550cd54ab626' },
  'info_or_blog:1': { brand_archetype: 'luxury', temperament: 'sharp', persona_id: '05e190f395e0eb93' },
  'info_or_blog:2': { brand_archetype: 'clinical', temperament: 'sharp', persona_id: '63c1e79f7053d3e9' },
  'info_or_blog:3': { brand_archetype: 'editorial', temperament: 'sharp', persona_id: 'fa99dc92c0ce8826' },
  'info_or_blog:4': { brand_archetype: 'local_expert', temperament: 'neutral', persona_id: 'b0cf7b66ce19cb63' },
  'info_or_blog:5': { brand_archetype: 'pragmatic', temperament: 'neutral', persona_id: '4d31fee1c07fb41a' },
  'info_or_blog:6': { brand_archetype: 'local_expert', temperament: 'sharp', persona_id: '8de82800d555545a' },
  'info_or_blog:7': { brand_archetype: 'pragmatic', temperament: 'neutral', persona_id: 'ca197eee9cddf20b' },
  'info_or_blog:8': { brand_archetype: 'eco', temperament: 'neutral', persona_id: 'ac11b28068c2de9a' },
  'info_or_blog:9': { brand_archetype: 'local_expert', temperament: 'warm', persona_id: '0805babdd343d137' }
};

interface RunResult {
  persona: Persona;
  raw: string;
}


function baseHandoff(slug: string, overrides: Partial<PersonaHandoff['inputs']> = {}): PersonaHandoff {
  return {
    $schema: 'handoff-v1',
    inputs: {
      niche: 'roof repair',
      geography: 'Denver',
      site_type: 'partner_business',
      seed: 'base-seed',
      archetype_blacklist: [],
      identity_blacklist: [],
      pool_paths: skillPoolPaths('roof repair', { city: 'Denver', region: 'CO', country: 'US' }),
      ...overrides
    },
    outputs: {
      persona_path: join(tempDir(), `${slug}.persona.json`),
      log_path: join(tempDir(), `${slug}.log.json`)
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

interface PoolEntry {
  phrase: string;
  archetype_affinity: BrandArchetype[];
}

const qaBrandArchetypes: BrandArchetype[] = ['master_practitioner', 'patient_teacher', 'field_veteran', 'methodical_diagnostician'];

describe('arch-define-entity deterministic core', () => {
  rmSync(tempDir(), { recursive: true, force: true });
  mkdirSync(tempDir(), { recursive: true });

  test('byte_identical_rerun', () => {
    const first = runPersona('byte-first', { seed: 'byte-identical' });
    const second = runPersona('byte-second', { seed: 'byte-identical' });
    expect(second.raw).toBe(first.raw);
    expect(first.persona.editorial_identity.identity_id).toMatch(/^ed-[0-9]{2}$/);
    expect(second.persona.editorial_identity).toEqual(first.persona.editorial_identity);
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

  test('legacy_site_type_regression_matrix_30', () => {
    const legacyBrands = new Set(['family_owned', 'clinical', 'editorial', 'local_expert', 'luxury', 'eco', 'disruptor', 'pragmatic']);
    for (const site_type of legacySiteTypes) {
      for (let index = 0; index < 10; index += 1) {
        const first = runPersona(`legacy-${site_type}-${index}-first`, {
          site_type,
          seed: `legacy-fixture-${index}`
        });
        const second = runPersona(`legacy-${site_type}-${index}-second`, {
          site_type,
          seed: `legacy-fixture-${index}`
        });
        const expected = legacyRegressionExpected[`${site_type}:${index}`];
        expect(second.raw).toBe(first.raw);
        expect(first.persona.brand_archetype).toBe(expected.brand_archetype);
        expect(first.persona.temperament).toBe(expected.temperament);
        expect(first.persona.persona_id).toBe(expected.persona_id);
        expect(legacyBrands.has(first.persona.brand_archetype)).toBe(true);
      }
    }
  });

  test('legacy_site_type_eligibility_preserves_existing_archetype_set', () => {
    for (const site_type of legacySiteTypes) {
      expect(siteTypeEligibility[site_type]).toEqual(legacyBrandArchetypes);
    }
  });

  test('cell_level_blacklist', () => {
    // Seeds re-derived for partner_business; site_type is part of the deterministic seed.
    const warm = runPersona('family-warm', { seed: 'pair-362' }).persona;
    expect(warm.brand_archetype).toBe('family_owned');
    expect(warm.temperament).toBe('warm');
    const neutral = runPersona('family-neutral', {
      seed: 'pair-362',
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
        site_type: 'partner_business',
        seed: 'missing-blacklist'
      },
      outputs: {
        persona_path: join(tempDir(), 'invalid-input.persona.json'),
        log_path: join(tempDir(), 'invalid-input.log.json')
      }
    })).toThrow(/invalid_handoff/);
  });

  test('invalid_handoff_missing_output', () => {
    expect(() => generatePersona({
      $schema: 'handoff-v1',
      inputs: {
        niche: 'roof repair',
        geography: 'Denver',
        site_type: 'partner_business',
        seed: 'missing-output',
        archetype_blacklist: []
      },
      outputs: {
        log_path: join(tempDir(), 'invalid-output.log.json')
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

  test('persona_schema_minlength_still_rejects_short_voice_fields', () => {
    const { persona } = runPersona('min-length-base', { seed: 'min-length-base' });
    const validate = personaSchemaValidator();
    expect(validate(persona)).toBe(true);
    const shortTone = { ...persona, tone_of_voice: 'a'.repeat(39) };
    expect(validate(shortTone)).toBe(false);
    expect(JSON.stringify(validate.errors)).toContain('tone_of_voice');
    const shortInstructions = { ...persona, writing_instructions: 'w'.repeat(79) };
    expect(validate(shortInstructions)).toBe(false);
    expect(JSON.stringify(validate.errors)).toContain('writing_instructions');
  });

});
