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
  type SectionRole,
} from '../../skills/_shared/schemas/section-shape-contract';

const require = createRequire(import.meta.url);
const sectionContract = require(
  path.resolve(__dirname, '../../skills/dev-build-astro/scripts/lib/composition/section-contract.js'),
) as { FIELD_ROLES_BY_ROLE?: Map<string, Map<string, string>> };

const VALID_ROLES = new Set(['copy', 'link', 'asset', 'structure']);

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

  test('every field path carries exactly one valid role', () => {
    for (const entry of SECTION_SHAPE_VOCABULARY) {
      const roles = (entry as { field_roles: Record<string, string> }).field_roles;
      for (const fieldPath of entry.fields) {
        expect(VALID_ROLES.has(roles[fieldPath]), `${entry.role}:${fieldPath} role`).toBe(true);
      }
    }
  });

  test('link, asset and structure paths are classed as declared', () => {
    const byRole = new Map(SECTION_SHAPE_VOCABULARY.map((entry) => [entry.role, entry]));
    const roleOf = (role: SectionRole, fieldPath: string): string =>
      (byRole.get(role) as { field_roles: Record<string, string> }).field_roles[fieldPath];
    expect(roleOf('cta', 'ctaHref')).toBe('link');
    expect(roleOf('related-links', 'links[].href')).toBe('link');
    expect(roleOf('child-listing', 'items[].href')).toBe('link');
    expect(roleOf('service-area-grid', 'items[].links')).toBe('link');
    expect(roleOf('client-gallery', 'images[].slot')).toBe('asset');
    expect(roleOf('client-gallery', 'images[].media_path')).toBe('asset');
    expect(roleOf('body-prose', 'blocks[].shape')).toBe('structure');
    expect(roleOf('body-prose', 'blocks[].content')).toBe('copy');
    expect(roleOf('cta', 'ctaText')).toBe('copy');
  });

  test('the shared loader exposes the same roles for extracted-entries', () => {
    const roles = sectionContract.FIELD_ROLES_BY_ROLE;
    expect(roles, 'section-contract.js exposes FIELD_ROLES_BY_ROLE').not.toBeUndefined();
    expect(roles!.get('cta')!.get('ctaHref')).toBe('link');
    expect(roles!.get('client-gallery')!.get('images[].media_path')).toBe('asset');
    expect(roles!.get('body-prose')!.get('blocks[].content')).toBe('copy');
  });
});
