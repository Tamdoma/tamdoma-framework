/**
 * coverage-roles criterion 7: every field path of the section vocabulary
 * carries exactly one role (copy, link, asset or structure) in the one
 * shape authority (section-shape-contract.ts), and the same role map is
 * readable through the shared loader the extracted-entries check uses
 * (section-contract.js loadSectionShapeContract).
 */
import { describe, expect, test } from 'bun:test';
import { createRequire } from 'node:module';
import path from 'node:path';
import {
  SECTION_SHAPE_VOCABULARY,
} from '../../skills/_shared/schemas/section-shape-contract';

const require = createRequire(import.meta.url);
const sectionContract = require(
  path.resolve(__dirname, '../../skills/dev-build-astro/scripts/lib/composition/section-contract.js'),
) as {
  FIELD_ROLES_BY_ROLE?: Map<string, Map<string, string>>;
  NARRATIVE_FIELD_PATHS_BY_ROLE?: Record<string, string[]>;
};

const VALID_ROLES = new Set(['copy', 'link', 'asset', 'structure']);

// D3 role table: the props each role's component_props map declares.
const COMPONENT_PROPS_BY_ROLE: Record<string, string[]> = {
  hero: ['heading', 'body', 'content', 'cta', 'ctaText', 'ctaHref', 'subheadline', 'eyebrow', 'formTitle', 'submitLabel'],
  cta: ['headline', 'heading', 'body', 'content', 'ctaText', 'ctaHref'],
  'body-prose': ['heading', 'body', 'content', 'intro', 'eyebrow', 'items', 'blocks'],
  'section-intro': ['heading', 'body'],
  'list-items': ['heading', 'intro', 'content', 'items'],
  testimonials: ['heading', 'intro', 'items'],
  'office-directory': ['heading', 'intro', 'items', 'outro'],
  'tv-appearances': ['heading', 'intro', 'items'],
  faq: ['heading', 'items', 'outro'],
  'process-steps': ['heading', 'content', 'steps'],
  'related-links': ['heading', 'intro', 'items'],
  'child-listing': ['heading', 'intro', 'items', 'outro', 'groups'],
  'client-gallery': ['headline', 'subhead', 'photos', 'items', 'images'],
  stats: ['stats'],
  callout: ['quote', 'attribution'],
  'service-area-grid': ['eyebrow', 'headline', 'subhead', 'items'],
};

describe('section vocabulary field roles', () => {
  test('every vocabulary entry declares field_roles keyed exactly by fields', () => {
    for (const entry of SECTION_SHAPE_VOCABULARY) {
      const roles = (entry as { field_roles?: Record<string, string> }).field_roles;
      expect(roles, `${entry.role} declares no field_roles`).not.toBeUndefined();
      expect(Object.keys(roles as Record<string, string>).sort(), `${entry.role} field_roles keys`).toEqual(
        [...entry.fields].sort(),
      );
    }
  });

  test('entries omit extractor_projection and only body-prose carries the conversion block paths', () => {
    for (const entry of SECTION_SHAPE_VOCABULARY) {
      expect('extractor_projection' in entry, `${entry.role} carries extractor_projection`).toBe(false);
      const blockPaths: string[] = entry.fields.filter((fieldPath) => fieldPath.startsWith('blocks'));
      const expectedBlockPaths: string[] = entry.role === 'body-prose'
        ? ['blocks[].content', 'blocks[].heading', 'blocks[].shape']
        : [];
      expect(blockPaths.sort(), `${entry.role} block paths`).toEqual(expectedBlockPaths);
    }
  });

  test('component_props keys match the D3 role table per role', () => {
    for (const entry of SECTION_SHAPE_VOCABULARY) {
      const expected = COMPONENT_PROPS_BY_ROLE[entry.role];
      expect(expected, `${entry.role} missing from expected prop table`).not.toBeUndefined();
      expect(
        Object.keys(entry.component_props).sort(),
        `${entry.role} component_props keys`,
      ).toEqual([...expected].sort());
    }
  });

  test('every field path carries exactly one valid role', () => {
    for (const entry of SECTION_SHAPE_VOCABULARY) {
      const roles = (entry as { field_roles: Record<string, string> }).field_roles;
      for (const fieldPath of entry.fields) {
        expect(VALID_ROLES.has(roles[fieldPath]), `${entry.role}:${fieldPath} role`).toBe(true);
      }
    }
  });

  test('link, asset and copy paths are classed as declared', () => {
    const byRole = new Map<string, (typeof SECTION_SHAPE_VOCABULARY)[number]>(SECTION_SHAPE_VOCABULARY.map((entry) => [entry.role, entry]));
    const roleOf = (role: string, fieldPath: string): string =>
      (byRole.get(role) as { field_roles: Record<string, string> }).field_roles[fieldPath];
    expect(roleOf('cta', 'ctaHref')).toBe('link');
    expect(roleOf('related-links', 'items[].href')).toBe('link');
    expect(roleOf('child-listing', 'items[].href')).toBe('link');
    expect(roleOf('child-listing', 'groups[].items[].href')).toBe('link');
    expect(roleOf('service-area-grid', 'items[].links')).toBe('link');
    expect(roleOf('office-directory', 'items[].phoneHref')).toBe('link');
    expect(roleOf('tv-appearances', 'items[].href')).toBe('link');
    expect(roleOf('client-gallery', 'photos[].src')).toBe('asset');
    expect(roleOf('client-gallery', 'photos[].alt')).toBe('asset');
    expect(roleOf('testimonials', 'items[].content')).toBe('copy');
    expect(roleOf('office-directory', 'items[].address')).toBe('copy');
    expect(roleOf('cta', 'ctaText')).toBe('copy');
  });

  test('the shared loader exposes the same roles for extracted-entries', () => {
    const roles = sectionContract.FIELD_ROLES_BY_ROLE;
    expect(roles, 'section-contract.js exposes FIELD_ROLES_BY_ROLE').not.toBeUndefined();
    expect(roles!.get('cta')!.get('ctaHref')).toBe('link');
    expect(roles!.get('client-gallery')!.get('photos[].src')).toBe('asset');
    expect(roles!.get('related-links')!.get('items[].href')).toBe('link');
  });

  test('every narrative path is classed copy through FIELD_ROLES_BY_ROLE', () => {
    const narrative = sectionContract.NARRATIVE_FIELD_PATHS_BY_ROLE;
    const roles = sectionContract.FIELD_ROLES_BY_ROLE;
    expect(narrative, 'section-contract.js exposes NARRATIVE_FIELD_PATHS_BY_ROLE').not.toBeUndefined();
    expect(roles, 'section-contract.js exposes FIELD_ROLES_BY_ROLE').not.toBeUndefined();
    for (const [role, paths] of Object.entries(narrative!)) {
      for (const fieldPath of paths) {
        expect(roles!.get(role)!.get(fieldPath), `${role}:${fieldPath} narrative role`).toBe('copy');
      }
    }
  });
});
