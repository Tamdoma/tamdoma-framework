// theme_mode contract (site-design-contract criterion 2): the token schema
// and the shared loader project the scheme meta.theme_mode names instead of
// always light (#414), and the generator emits exactly the schemes the mode
// names. Derived persona ids: p00000006 dark, p00000000 both, p00000011 light.

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import { load as loadYaml } from 'js-yaml';
import { loadSatelliteTokens } from '../lib/satellite-tokens.mjs';
import { generateSatelliteTokens } from '../../../../skills/design-create-design-system/scripts/generate-satellite-tokens';
import type { Persona } from '../../../../skills/arch-define-entity/scripts/generate-persona';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');
const validate = new Ajv2020({ allErrors: true, strict: false }).compile(
  JSON.parse(readFileSync(join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'schemas', 'satellite-tokens.schema.json'), 'utf8'))
);

const persona = (id: string): Persona => ({
  _schema_version: '1.1.0',
  persona_id: id,
  business_name: `Biz ${id}`,
  brand_archetype: 'disruptor' as Persona['brand_archetype'],
  temperament: 'warm' as Persona['temperament'],
  tone_of_voice: 'test',
  writing_instructions: 'test',
  voice_seed: {
    sentence_length_band: { min: 8, max: 20, target_mean: 14, target_variance: 12 },
    formality: 0.5,
    signature_transitions: ['for example'],
    banned_transitions: ['moreover'],
    sensory_preference: 'mixed',
    clause_depth_target: 2
  },
  editorial_identity: {
    identity_id: 'ed-01',
    site_reason: 'self-test site reason',
    topic_focus: 'self-test topic focus',
    research_method: 'self-test research method',
    voice: 'self-test voice'
  }
});

const schemeRow = {
  surface: { base: '#101418', card: '#161b20', elevated: '#1b2128' },
  text: { primary: '#f2f4f6', secondary: '#d7dce2', muted: '#b8c0c8', inverse: '#1a1e24' },
  border: { default: '#8a939c', subtle: '#3a424b' },
  brand: { accent: '#9fb8d8', accentHover: '#b9cde3', onAccent: '#14181d' },
  surface_foreground: {
    base: { body: 'text.primary', heading: 'text.primary', muted: 'text.muted', link: 'brand.accent', inverse: 'text.inverse' },
    card: { body: 'text.primary', heading: 'text.primary', muted: 'text.muted', link: 'brand.accent', inverse: 'text.inverse' },
    elevated: { body: 'text.primary', heading: 'text.primary', muted: 'text.muted', link: 'brand.accent', inverse: 'text.inverse' }
  }
};

const tokensDoc = (mode: string, schemes: Record<string, unknown>): Record<string, unknown> => ({
  meta: { name: 'modes-test', theme_mode: mode },
  primitive: {
    colors: {
      brand: {
        primary: { '500': '#223344' },
        secondary: { '500': '#334455' },
        accent: { '500': '#445566' }
      }
    }
  },
  semantic: { colors: schemes }
});

const darkOnly = tokensDoc('dark', { dark: schemeRow });
const bothMissingDark = tokensDoc('both', { light: schemeRow });

describe('satellite tokens theme modes', () => {
  test('the schema accepts a dark-only document and refuses a both document missing dark naming dark', () => {
    expect(validate(darkOnly)).toBe(true);
    expect(validate(bothMissingDark)).toBe(false);
    expect(JSON.stringify(validate.errors)).toContain('dark');
  });

  test('loadSatelliteTokens projects the scheme the mode names and refuses a missing named scheme', () => {
    const projected = loadSatelliteTokens(JSON.stringify(darkOnly), 'dark-only-test') as { colors: { surface: string } };
    expect(projected.colors.surface).toBe(schemeRow.surface.base);
    expect(() => loadSatelliteTokens(JSON.stringify(bothMissingDark), 'both-test')).toThrow(/SATELLITE_TOKEN_SCHEMA_DRIFT.*dark/);
  });

  test('the loader reads the mode, not a hardcoded light', () => {
    const source = readFileSync(join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'lib', 'satellite-tokens.mjs'), 'utf8');
    expect(source).toContain('theme_mode');
    expect(source).not.toContain("colors.light.surface.base");
  });

  test('the generator emits exactly the schemes the derived mode names', () => {
    const schemesOf = (id: string): string[] => {
      const doc = loadYaml(generateSatelliteTokens(persona(id))) as { semantic: { colors: Record<string, unknown> } };
      return Object.keys(doc.semantic.colors).sort();
    };
    expect(schemesOf('p00000006')).toEqual(['dark']);
    expect(schemesOf('p00000000')).toEqual(['dark', 'light']);
    expect(schemesOf('p00000011')).toEqual(['light']);
  });
});
