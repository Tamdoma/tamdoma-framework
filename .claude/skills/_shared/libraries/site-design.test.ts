import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load as loadYaml } from 'js-yaml';
import { generateSatelliteTokens } from '../../design-create-design-system/scripts/generate-satellite-tokens';
import type { Persona } from '../../arch-define-entity/scripts/generate-persona';
import { loadSatelliteTokens } from '../../../workspaces/seo/satellite-network/lib/satellite-tokens.mjs';
import {
  checkPackageCssContent,
  checkPackagePinning,
  checkPackageRender,
  parseSitePackage,
  SITE_PACKAGE_RULES,
  sitePackageHash,
  sitePackageHashSync,
  sitePackageToTokensYaml,
  validateSitePackage,
  SitePackageViolation,
  type HeaderPinning,
  type SitePackage,
} from './site-design';
import { CONTACT_FIELD_PROFILES } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const GENERIC_KINDS = ['home', 'service', 'service_city', 'about', 'blog_post', 'thank_you'] as const;
const CONTACT = 'contact';
const ALL_KINDS = [...GENERIC_KINDS, CONTACT];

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

// Palette values come from the real token solver so every emitted scheme
// clears SATELLITE_COLOUR_PAIRS without hand-tuned hexes. Persona ids chosen
// for their derived mode: p00000011 light, p00000006 dark, p00000000 both.
const schemeFor = (scheme: 'light' | 'dark'): Record<string, unknown> => {
  const yaml = generateSatelliteTokens(persona(scheme === 'light' ? 'p00000011' : 'p00000006'));
  const colors = (loadYaml(yaml) as { semantic: { colors: Record<string, Record<string, unknown>> } }).semantic.colors;
  return colors[scheme] as Record<string, unknown>;
};

const GENERIC_TEMPLATE = '<main>{{{body}}}{{page.title}}{{site.name}}</main>\n';
const CONTACT_TEMPLATE = '<main>{{{body}}}{{page.title}}{{site.name}}<form><input name="name" required><input name="email" required><textarea name="message" required></textarea></form></main>\n';

const MINIMAL = CONTACT_FIELD_PROFILES.find((profile) => profile.id === 'minimal');
const SPLIT_BASIC = CONTACT_FIELD_PROFILES.find((profile) => profile.id === 'split_basic');
const LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 20"><path d="M0 0h100v20H0z"/></svg>\n';
const MARK_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M0 0h20v20H0z"/></svg>\n';
const FONT_BYTES = Buffer.from('stub woff2 bytes');

const sha256Hex = (content: string | Buffer): string => createHash('sha256').update(content).digest('hex');

interface PackageOptions {
  mode?: 'light' | 'dark' | 'both';
  kinds?: readonly string[];
}

interface BuiltPackage {
  packageDir: string;
  manifestPath: string;
  manifest: Record<string, unknown>;
}

// Writes a complete version-2 package on disk and returns the manifest the
// validator sees. `opts.kinds` names the sitemap's distinct page_kinds; every
// kind gets a declared template.
const writePackage = (root: string, opts: PackageOptions = {}): BuiltPackage => {
  const mode = opts.mode ?? 'light';
  const kinds = opts.kinds ?? ALL_KINDS;
  const packageDir = join(root, '05-design-system', 'site-design');
  const write = (rel: string, content: string | Buffer): void => {
    mkdirSync(dirname(join(packageDir, rel)), { recursive: true });
    writeFileSync(join(packageDir, rel), content);
  };
  const paletteSchemes = mode === 'both' ? (['light', 'dark'] as const) : ([mode] as const);
  const palette = Object.fromEntries(paletteSchemes.map((scheme) => [scheme, schemeFor(scheme)]));
  const templates = Object.fromEntries(kinds.map((kind) => [kind, `templates/${kind}.html`]));
  const manifest: Record<string, unknown> = {
    manifest_version: 2,
    cycle: 1,
    revision: 1,
    repairs_used: 0,
    theme_mode: mode,
    direction: 'test direction',
    palette,
    fonts: [{
      family: 'Inter',
      role: 'body',
      licence: 'OFL-1.1',
      licence_path: 'fonts/OFL.txt',
      files: [{ path: 'fonts/inter-latin-400-normal.woff2', sha256: sha256Hex(FONT_BYTES), weight: 400, style: 'normal', first_screen: true }]
    }],
    templates,
    chrome: 'chrome.html',
    stylesheet: 'site.css',
    logo: 'logo.svg',
    mark: 'mark.svg',
    acceptance: null
  };
  write('manifest.json', JSON.stringify(manifest, null, 2) + '\n');
  write('site.css', 'body { color: var(--text-primary); }\n');
  write('chrome.html', '<html><body><header>{{{nav}}}</header>{{{body}}}{{site.name}}{{page.title}}</body></html>\n');
  for (const kind of kinds) write(`templates/${kind}.html`, kind === CONTACT ? CONTACT_TEMPLATE : GENERIC_TEMPLATE);
  write('logo.svg', LOGO_SVG);
  write('mark.svg', MARK_SVG);
  write('fonts/inter-latin-400-normal.woff2', FONT_BYTES);
  write('fonts/OFL.txt', 'SIL OPEN FONT LICENSE\n');
  return { packageDir, manifestPath: join(packageDir, 'manifest.json'), manifest };
};

const rewriteManifest = (built: BuiltPackage, manifest: Record<string, unknown>): void => {
  writeFileSync(built.manifestPath, JSON.stringify(manifest, null, 2) + '\n');
};

const rules = (violations: Array<{ rule: string; detail: string }>): string[] => violations.map((violation) => violation.rule);
const hasRule = (violations: Array<{ rule: string; detail: string }>, rule: string, ...needles: string[]): boolean =>
  violations.some((violation) => violation.rule === rule && needles.every((needle) => violation.detail.includes(needle)));

const withPackage = (opts: PackageOptions, fn: (built: BuiltPackage, root: string) => void): void => {
  const root = mkdtempSync(join(tmpdir(), 'site-design-'));
  try {
    fn(writePackage(root, opts), root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

// Writes the package under a site root carrying a sitemap, for the CLI cases.
const writeSite = (root: string, kinds: readonly string[], opts: PackageOptions = {}): BuiltPackage => {
  mkdirSync(join(root, '03-ia'), { recursive: true });
  writeFileSync(
    join(root, '03-ia', 'sitemap.json'),
    JSON.stringify({ pages: kinds.map((kind) => ({ page_kind: kind, url_path: '/' + kind, ...(kind === CONTACT ? { contact_pair: { field_profile: 'minimal', layout: 'stacked' } } : {}) })) })
  );
  return writePackage(root, opts);
};

describe('site package validation', () => {
  test('the committed dark-only package converts to tokens accepted by the shared loader', () => {
    const manifestPath: string = join(REPO, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/manifest.json');
    const pkg: SitePackage = parseSitePackage(readFileSync(manifestPath, 'utf8'));
    const row: { surface: { base: string }; brand: { accent: string; accentHover: string } } = pkg.palette.dark as { surface: { base: string }; brand: { accent: string; accentHover: string } };
    const projected: { colors: { primary: string; secondary: string; accent: string; surface: string } } = loadSatelliteTokens(sitePackageToTokensYaml(pkg), manifestPath);
    expect(projected.colors).toEqual({ primary: row.brand.accent, secondary: row.brand.accentHover, accent: row.brand.accent, surface: row.surface.base });
  });

  test('a valid package validates clean and decodes every font face', () => {
    withPackage({}, (built) => {
      expect(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL)).toEqual([]);
      const pkg = parseSitePackage(readFileSync(built.manifestPath, 'utf8')) as SitePackage;
      expect(pkg.fonts[0].files[0].weight).toBe(400);
      expect(pkg.fonts[0].files[0].style).toBe('normal');
    });
  });

  test('a palette key outside the renderer set is refused naming key and scheme, and the conversion halts on the same rule id', () => {
    withPackage({}, (built) => {
      const manifest = structuredClone(built.manifest) as { palette: { light: { brand: Record<string, string> } } };
      manifest.palette.light.brand.bogusAccent = '#123456';
      rewriteManifest(built, manifest);
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(hasRule(violations, 'SITE_PACKAGE_PALETTE_KEY', 'bogusAccent', 'light')).toBe(true);
      const thrown = (() => {
        try {
          sitePackageToTokensYaml(parseSitePackage(readFileSync(built.manifestPath, 'utf8')) as SitePackage);
          return null;
        } catch (error) {
          return error;
        }
      })();
      expect(thrown).toBeInstanceOf(SitePackageViolation);
      expect((thrown as SitePackageViolation).rule).toBe('SITE_PACKAGE_PALETTE_KEY');
    });
  });

  test('a dark-only package passes, and a both package missing dark is refused naming dark', () => {
    withPackage({ mode: 'dark' }, (built) => {
      expect(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL)).toEqual([]);
    });
    withPackage({ mode: 'both' }, (built) => {
      const manifest = structuredClone(built.manifest) as { palette: Record<string, unknown> };
      delete manifest.palette.dark;
      rewriteManifest(built, manifest);
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_THEME_MODE', 'dark')).toBe(true);
    });
  });

  test('contrast is checked in every emitted scheme', () => {
    withPackage({}, (built) => {
      const manifest = structuredClone(built.manifest) as { palette: { light: { text: Record<string, string>; surface: Record<string, string> } } };
      manifest.palette.light.text.primary = manifest.palette.light.surface.base;
      rewriteManifest(built, manifest);
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTRAST', 'light')).toBe(true);
    });
  });

  test('a face whose name cannot be decoded, or whose declared weight disagrees, is refused', () => {
    withPackage({}, (built) => {
      const manifest = structuredClone(built.manifest) as { fonts: Array<{ files: Array<{ path: string }> }> };
      manifest.fonts[0].files[0].path = 'fonts/inter-regular.woff2';
      rewriteManifest(built, manifest);
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_FONT_NAME', 'inter-regular.woff2')).toBe(true);
    });
    withPackage({}, (built) => {
      const manifest = structuredClone(built.manifest) as { fonts: Array<{ files: Array<{ weight: number }> }> };
      manifest.fonts[0].files[0].weight = 700;
      rewriteManifest(built, manifest);
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_FONT_NAME', 'inter-latin-400-normal.woff2')).toBe(true);
    });
  });

  test('a missing template for a sitemap kind is refused naming the kind', () => {
    withPackage({ kinds: ['home'] }, (built) => {
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_TEMPLATE', 'contact')).toBe(true);
    });
  });

  test('bindings outside the grammar are refused', () => {
    for (const binding of ['{{bogus}}', '{{{bogus}}}']) {
      withPackage({}, (built) => {
        writeFileSync(join(built.packageDir, 'templates', 'home.html'), `<main>${binding}</main>\n`);
        expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_BINDING', 'bogus', 'home')).toBe(true);
      });
    }
  });

  test('script, event-handler attribute and external reference are refused', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'home.html'), '<main><script>alert(1)</script>{{{body}}}</main>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_SCRIPT', 'home.html')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'home.html'), '<main onhover="x()">{{{body}}}</main>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_HANDLER', 'onhover', 'home.html')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'home.html'), '<main>{{{body}}}<img src="https://evil.example/x.png"></main>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_EXTERNAL', 'https://evil.example/x.png', 'home.html')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'mark.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><image href="https://evil.example/x.png"/></svg>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_EXTERNAL', 'mark.svg')).toBe(true);
    });
  });

  test('an SVG gradient reference within the same logo is allowed', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'logo.svg'), '<svg viewBox="0 0 20 20"><defs><linearGradient id="grad"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path fill="url(#grad)" d="M0 0h20v20H0z"/></svg>');
      expect(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL)).toEqual([]);
    });
  });

  test('the contact rule: exactly one form matching the drawn profile; action refused', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), '<main>{{{body}}}</main>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'contact')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), '<main>{{{body}}}<form><input name="name" required><input name="email" required></form></main>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'message')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), '<main>{{{body}}}<form><input name="name" required><input name="email" required><textarea name="message" required></textarea></form><form></form></main>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'contact')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), '<main>{{{body}}}<form action="/sent"><input name="name" required><input name="email" required><textarea name="message" required></textarea></form></main>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'action')).toBe(true);
    });
  });

  test('the contact rule names missing, unexpected, duplicate and required-state differences', () => {
    const contactHtml = (form: string): string => '<main>{{{body}}}' + form + '</main>\n';
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), contactHtml('<form><input name="name" required><input name="email" required><textarea name="message" required></textarea><input name="phone"></form>'));
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'phone')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), contactHtml('<form><input name="name"><input name="email" required><textarea name="message" required></textarea></form>'));
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'name')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), contactHtml('<form><input name="name" required><input name="name" required><input name="email" required><textarea name="message" required></textarea></form>'));
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'name')).toBe(true);
    });
    withPackage({}, (built) => {
      // A contact template with no resolvable profile to check against is a
      // contract violation: the gate cannot certify what it cannot compare.
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), contactHtml('<form><input name="name" required><input name="email" required><textarea name="message" required></textarea></form>'));
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, undefined), 'SITE_PACKAGE_CONTACT_FORM', 'profile')).toBe(true);
    });
  });

  test('the contact rule follows the drawn profile, not a fixed field list', () => {
    expect(SPLIT_BASIC).toBeDefined();
    const splitForm = '<main>{{{body}}}<form><input name="first_name" required><input name="last_name" required><input name="email" required></form></main>\n';
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'templates', 'contact.html'), splitForm);
      expect(validateSitePackage(built.packageDir, ALL_KINDS, SPLIT_BASIC)).toEqual([]);
      // The same form fails under a profile it does not satisfy, naming the
      // profile field that is missing.
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'name')).toBe(true);
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_CONTACT_FORM', 'first_name')).toBe(true);
    });
  });

  test('logo and mark shape rules', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h100v20H0z"/></svg>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_VIEWBOX', 'logo.svg')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'mark.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><text x="0" y="10">A</text></svg>\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_MARK_TEXT', 'mark.svg')).toBe(true);
    });
  });

  // package-desktop-nav: {{{nav_links}}} is chrome-only at most once, and
  // {{{nav}}} must sit under a header ancestor (SITE_PACKAGE_HEADER).
  describe('desktop nav contract', () => {
    const HEADER_CHROME = '<html><body><header>{{{nav}}}</header>{{{body}}}{{site.name}}{{page.title}}</body></html>\n';
    const renderViolations = (built: BuiltPackage) => {
      const pkg = parseSitePackage(readFileSync(built.manifestPath, 'utf8'));
      return checkPackageRender(built.packageDir, pkg);
    };

    test('a chrome whose {{{nav}}} sits outside any header ancestor is refused', () => {
      for (const chrome of [
        '<html><body>{{{nav}}}{{{body}}}</body></html>\n',
        '<html><body><main>{{{nav}}}</main>{{{body}}}</body></html>\n',
        '<html><body><div class="chrome-nav">{{{nav}}}</div>{{{body}}}</body></html>\n',
      ]) {
        withPackage({}, (built) => {
          writeFileSync(join(built.packageDir, 'chrome.html'), chrome);
          expect(hasRule(renderViolations(built), 'SITE_PACKAGE_HEADER', 'chrome.html')).toBe(true);
        });
      }
    });

    test('a chrome whose {{{nav}}} sits under <header>, .site-header or .site-topbar is accepted', () => {
      for (const wrapper of [
        '<header>{{{nav}}}</header>',
        '<div class="site-header">{{{nav}}}</div>',
        '<div class="site-topbar">{{{nav}}}</div>',
      ]) {
        withPackage({}, (built) => {
          writeFileSync(join(built.packageDir, 'chrome.html'), '<html><body>' + wrapper + '{{{body}}}</body></html>\n');
          expect(hasRule(renderViolations(built), 'SITE_PACKAGE_HEADER')).toBe(false);
        });
      }
    });

    test('{{{nav_links}}} on a template is refused, in chrome at most once', () => {
      withPackage({}, (built) => {
        writeFileSync(join(built.packageDir, 'chrome.html'), HEADER_CHROME);
        writeFileSync(join(built.packageDir, 'templates', 'home.html'), '<main>{{{nav_links}}}{{page.title}}{{site.name}}</main>\n');
        expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_BINDING', 'nav_links', 'home.html')).toBe(true);
      });
      withPackage({}, (built) => {
        writeFileSync(join(built.packageDir, 'chrome.html'), HEADER_CHROME.replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}'));
        expect(hasRule(renderViolations(built), 'SITE_PACKAGE_HEADER')).toBe(false);
        expect(hasRule(renderViolations(built), 'SITE_PACKAGE_BINDING', 'nav_links')).toBe(false);
      });
      withPackage({}, (built) => {
        writeFileSync(join(built.packageDir, 'chrome.html'), HEADER_CHROME.replace('{{{nav}}}', '{{{nav}}}{{{nav_links}}}{{{nav_links}}}'));
        expect(hasRule(renderViolations(built), 'SITE_PACKAGE_BINDING', 'nav_links')).toBe(true);
      });
    });

    // grouped-site-nav criterion 8: the published rule text names the
    // renderer-owned group hooks so packages know they may style them.
    test('the package rules name the site-nav-group hooks', () => {
      expect(SITE_PACKAGE_RULES).toContain('site-nav-group');
      expect(SITE_PACKAGE_RULES).toContain('summary');
    });
  });
});

// pinning-postcss-reader criteria 1-4: the pinning check reads site.css
// and each chrome <style> block through postcss, so comments never leak
// into selectors or declarations, @media rules are inspected, case is
// ignored on the position decl, and unparseable CSS fails with one
// SITE_PACKAGE_PINNING violation naming the source and parse position.
describe('checkPackagePinning CSS parsing', () => {
	const pinningViolations = (built: BuiltPackage, pinning: HeaderPinning): SitePackageViolation[] => {
		const pkg: SitePackage = parseSitePackage(readFileSync(built.manifestPath, 'utf8'));
		return checkPackagePinning(built.packageDir, pkg, pinning);
	};

	test('a comment holding a comma before a sticky header rule does not hide the pin', () => {
		for (const css of [
			'/* apollo, header */\nheader { position: sticky; top: 0; }\n',
			'header/*,a*/ { position: sticky; }\n',
		]) {
			withPackage({}, (built) => {
				writeFileSync(join(built.packageDir, 'site.css'), css);
				expect(pinningViolations(built, 'sticky')).toEqual([]);
				expect(hasRule(pinningViolations(built, 'static'), 'SITE_PACKAGE_PINNING', 'the spec declares static')).toBe(true);
			});
		}
	});

	test('a commented-out sticky declaration no longer counts', () => {
		for (const css of [
			'header { /* position: sticky; */ color: red; }\n',
			'/* header { position: sticky; } */\n',
		]) {
			withPackage({}, (built) => {
				writeFileSync(join(built.packageDir, 'site.css'), css);
				expect(hasRule(pinningViolations(built, 'sticky'), 'SITE_PACKAGE_PINNING', 'the spec declares sticky')).toBe(true);
				expect(pinningViolations(built, 'static')).toEqual([]);
			});
		}
	});

	test('selector lists split on real commas but never inside :is() or comments', () => {
		withPackage({}, (built) => {
			writeFileSync(join(built.packageDir, 'site.css'), 'footer, header { position: sticky; }\n');
			expect(hasRule(pinningViolations(built, 'static'), 'SITE_PACKAGE_PINNING', 'the spec declares static')).toBe(true);
		});
		withPackage({}, (built) => {
			writeFileSync(join(built.packageDir, 'site.css'), ':is(header, .site-topbar) { position: sticky; }\n');
			expect(hasRule(pinningViolations(built, 'static'), 'SITE_PACKAGE_PINNING', 'the spec declares static')).toBe(true);
		});
		withPackage({}, (built) => {
			writeFileSync(join(built.packageDir, 'site.css'), 'header, /* nav, footer */ .site-topbar { position: sticky; }\n');
			expect(hasRule(pinningViolations(built, 'static'), 'SITE_PACKAGE_PINNING', 'the spec declares static')).toBe(true);
		});
	});

	test('rules inside conditional at-rules are read and the decl compare is case-insensitive', () => {
		for (const css of [
			'@media (min-width: 1px) { header { position: sticky; } }\n',
			'@supports (display: grid) { header { position: fixed; } }\n',
			'header { POSITION: STICKY; }\n',
		]) {
			withPackage({}, (built) => {
				writeFileSync(join(built.packageDir, 'site.css'), css);
				expect(hasRule(pinningViolations(built, 'static'), 'SITE_PACKAGE_PINNING', 'the spec declares static')).toBe(true);
				expect(pinningViolations(built, 'sticky')).toEqual([]);
			});
		}
	});

	test('a selector the matcher rejects is skipped, and a header rule without a pin declaration does not pin', () => {
		withPackage({}, (built) => {
			writeFileSync(join(built.packageDir, 'site.css'), 'header::before { position: sticky; }\n');
			expect(hasRule(pinningViolations(built, 'sticky'), 'SITE_PACKAGE_PINNING', 'the spec declares sticky')).toBe(true);
			expect(pinningViolations(built, 'static')).toEqual([]);
		});
		withPackage({}, (built) => {
			writeFileSync(join(built.packageDir, 'site.css'), 'header { position: absolute; }\nfooter { position: sticky; }\n');
			expect(hasRule(pinningViolations(built, 'sticky'), 'SITE_PACKAGE_PINNING', 'the spec declares sticky')).toBe(true);
			expect(pinningViolations(built, 'static')).toEqual([]);
		});
	});

	test('an unparseable source emits one SITE_PACKAGE_PINNING naming it and the parse position, and no verdict', () => {
		withPackage({}, (built) => {
			writeFileSync(join(built.packageDir, 'chrome.html'), '<html><body><header>{{{nav}}}</header><style>nav { color: red; } } extra</style>{{{body}}}</body></html>\n');
			writeFileSync(join(built.packageDir, 'site.css'), 'header { position: fixed; }\n');
			for (const pinning of ['sticky', 'static'] as const) {
				const found = pinningViolations(built, pinning);
				expect(found).toHaveLength(1);
				expect(found[0].rule).toBe('SITE_PACKAGE_PINNING');
				expect(found[0].detail).toContain('chrome.html');
				expect(found[0].detail).toContain('<style>');
				expect(found[0].detail).toMatch(/line \d+, column \d+/);
				expect(found[0].detail).not.toContain('the spec declares');
			}
		});
		withPackage({}, (built) => {
			writeFileSync(join(built.packageDir, 'chrome.html'), '<html><body><header>{{{nav}}}</header><style>nav { p: v } } extra</style>{{{body}}}</body></html>\n');
			writeFileSync(join(built.packageDir, 'site.css'), 'body { color: red; } } extra\n');
			const found = pinningViolations(built, 'sticky');
			expect(found).toHaveLength(2);
			expect(found.some((violation) => violation.detail.includes('site.css'))).toBe(true);
			expect(found.some((violation) => violation.detail.includes('chrome.html'))).toBe(true);
			expect(found.some((violation) => violation.detail.includes('the spec declares'))).toBe(false);
		});
	});

	test('the early returns parse no source: missing stylesheet or unresolved header yields no finding', () => {
		withPackage({}, (built) => {
			rmSync(join(built.packageDir, 'site.css'));
			expect(pinningViolations(built, 'sticky')).toEqual([]);
		});
		withPackage({}, (built) => {
			writeFileSync(join(built.packageDir, 'chrome.html'), '<html><body><nav>{{{nav}}}</nav><style>nav { p: v } } extra</style>{{{body}}}</body></html>\n');
			writeFileSync(join(built.packageDir, 'site.css'), 'body { color: red; } } extra\n');
			expect(pinningViolations(built, 'sticky')).toEqual([]);
		});
	});
});

// repair-allowance-per-walk: the manifest parse accepts repair_cycle_id
// (string or null, absent reads null) and the hash leaves the key out, so a
// walk stamp can never stale a capture.
describe('repair_cycle_id parse and hash', () => {
  test('parse accepts an absent, null or string repair_cycle_id and refuses other types', () => {
    withPackage({}, (built) => {
      const base = JSON.parse(readFileSync(built.manifestPath, 'utf8')) as Record<string, unknown>;
      expect(parseSitePackage(JSON.stringify(base)).repair_cycle_id).toBeNull();
      expect(parseSitePackage(JSON.stringify({ ...base, repair_cycle_id: null })).repair_cycle_id).toBeNull();
      expect(parseSitePackage(JSON.stringify({ ...base, repair_cycle_id: 'c2' })).repair_cycle_id).toBe('c2');
      expect(() => parseSitePackage(JSON.stringify({ ...base, repair_cycle_id: 3 }))).toThrow(SitePackageViolation);
      expect(() => parseSitePackage(JSON.stringify({ ...base, repair_cycle_id: 3 }))).toThrow(/SITE_PACKAGE_MANIFEST/);
    });
  });

  test('criterion 6: sitePackageHash and sitePackageHashSync ignore the stamp and match the pinned pre-leaf digest', async () => {
    const root = mkdtempSync(join(tmpdir(), 'site-design-hash-'));
    try {
      // A self-contained minimal package: every hashed byte is written
      // literally here, so the pinned digest is reproducible by hand and any
      // byte-format drift (key order, nulled vs omitted keys) moves it.
      const packageDir = join(root, '05-design-system', 'site-design');
      mkdirSync(join(packageDir, 'templates'), { recursive: true });
      const plainManifest = {
        manifest_version: 2,
        cycle: 1,
        revision: 1,
        repairs_used: 0,
        theme_mode: 'light',
        direction: 'pinned fixture direction',
        palette: {},
        fonts: [],
        templates: { home: 'templates/home.html' },
        chrome: 'chrome.html',
        stylesheet: 'site.css',
        logo: 'logo.svg',
        mark: 'mark.svg',
        acceptance: null,
      };
      const manifestPath = join(packageDir, 'manifest.json');
      writeFileSync(manifestPath, JSON.stringify(plainManifest, null, 2) + '\n');
      writeFileSync(join(packageDir, 'templates', 'home.html'), '<main>{{{body}}}</main>\n');
      writeFileSync(join(packageDir, 'chrome.html'), '<html><body>{{{body}}}</body></html>\n');
      writeFileSync(join(packageDir, 'site.css'), 'body { color: red; }\n');
      writeFileSync(join(packageDir, 'logo.svg'), '<svg viewBox="0 0 1 1"></svg>\n');
      writeFileSync(join(packageDir, 'mark.svg'), '<svg viewBox="0 0 1 1"></svg>\n');
      const PINNED = 'd3b310320ab33047a501a0b253e0c3c05d23388f992e973106e8e613c14fc43c';
      const plain = await sitePackageHash(root);
      expect(plain).toBe(PINNED);
      expect(sitePackageHashSync(root)).toBe(PINNED);
      for (const stamp of [null, 'c2'] as const) {
        for (const position of ['first', 'last'] as const) {
          const entries = Object.entries(plainManifest);
          const stamped: Record<string, unknown> = position === 'first'
            ? { repair_cycle_id: stamp, ...Object.fromEntries(entries) }
            : { ...Object.fromEntries(entries), repair_cycle_id: stamp };
          writeFileSync(manifestPath, JSON.stringify(stamped, null, 2) + '\n');
          expect(await sitePackageHash(root)).toBe(PINNED);
          expect(sitePackageHashSync(root)).toBe(PINNED);
        }
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('sitePackageHash', () => {
  test('changes when a declared file changes and ignores undeclared files', async () => {
    const root = mkdtempSync(join(tmpdir(), 'site-design-hash-'));
    try {
      const built = writePackage(root, {});
      const before = await sitePackageHash(root);
      writeFileSync(join(built.packageDir, 'notes.txt'), 'undeclared\n');
      expect(await sitePackageHash(root)).toBe(before);
      writeFileSync(join(built.packageDir, 'site.css'), 'body { color: red; }\n');
      const after = await sitePackageHash(root);
      expect(after).not.toBe(before);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('shared key definition', () => {
  test('tokens-css hexMap imports the shared key set instead of literals', () => {
    const source = readFileSync(join(REPO, '.claude', 'skills', 'dev-render-satellite', 'scripts', 'tokens-css.ts'), 'utf8');
    expect(source).toMatch(/from ['"].*site-design['"]/);
    expect(source).not.toContain("'accentHover'");
  });
});

describe('check-site-design CLI', () => {
  const runCli = (siteRoot: string): { exit: number; out: string } => {
    const proc = Bun.spawnSync({
      cmd: ['bun', join(REPO, '.claude', 'skills', '_shared', 'scripts', 'check-site-design.ts'), siteRoot],
      env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' },
      stdout: 'pipe',
      stderr: 'pipe'
    });
    return { exit: proc.exitCode, out: new TextDecoder().decode(proc.stdout) + new TextDecoder().decode(proc.stderr) };
  };

  test('the save CLI refuses external candidates, script URLs, embedded scripts and external form actions', () => {
    const cases: readonly { template: string; content: string; rule: string }[] = [
      { template: 'home', content: '<img srcset="/local.png 1x, https://external.invalid/photo.png 2x">', rule: 'SITE_PACKAGE_EXTERNAL' },
      { template: 'home', content: '<a href="java&#x09;script:alert(1)">Open</a>', rule: 'SITE_PACKAGE_EXTERNAL' },
      { template: 'home', content: '<iframe srcdoc="&lt;script&gt;alert(1)&lt;/script&gt;"></iframe>', rule: 'SITE_PACKAGE_SCRIPT' },
      { template: 'contact', content: '<form action="https://external.invalid/submit"><input name="name"><input name="email"><textarea name="message"></textarea></form>', rule: 'SITE_PACKAGE_EXTERNAL' }
    ];
    const results: { exit: number; out: string }[] = cases.map((entry): { exit: number; out: string } => {
      const root: string = mkdtempSync(join(tmpdir(), 'site-design-safety-cli-'));
      try {
        const built: BuiltPackage = writeSite(root, ALL_KINDS);
        writeFileSync(join(built.packageDir, 'templates', entry.template + '.html'), entry.content);
        return runCli(root);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    });
    expect(results.map((result) => result.exit)).toEqual(cases.map(() => 1));
    for (const [index, entry] of cases.entries()) expect(results[index].out).toContain(entry.rule);
  });

  test('a violating package exits 1 and prints rule plus detail', () => {
    const root = mkdtempSync(join(tmpdir(), 'site-design-cli-'));
    try {
      const built = writeSite(root, ALL_KINDS);
      writeFileSync(join(built.packageDir, 'templates', 'home.html'), '<main>{{bogus}}</main>\n');
      const result = runCli(root);
      expect(result.exit).toBe(1);
      expect(result.out).toContain('SITE_PACKAGE_BINDING');
      expect(result.out).toContain('bogus');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  // The criterion-4 CLI case lives in check-site-design.test.ts: only its
  // stageSite fixture carries the persona + content the frozen prepare path
  // needs, so the run reaches the pinning check.
});

// network-text-gates criterion 8: CSS content values that produce words
// refuse inside the saved package (save check through validateSitePackage
// and the gate through checkPackageCssContent); glyph strings, counters and
// none stay clean.
describe('package CSS content rule', () => {
  test('a stylesheet content string with letters refuses naming file and rule', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'a::before { content: "Read more now"; }\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(hasRule(violations, 'SITE_PACKAGE_CSS_CONTENT', 'site.css', 'Read more now')).toBe(true);
    });
  });

  test('escaped content properties refuse word output on every package CSS surface', () => {
    withPackage({}, (built) => {
      const declaration: string = String.raw`c\6f ntent: "Call now";`;
      writeFileSync(join(built.packageDir, 'site.css'), 'a::before { ' + declaration + ' }');
      writeFileSync(join(built.packageDir, 'chrome.html'),
        '<html><head><style>a::after { ' + declaration + ' }</style></head>' +
        '<body><span style=\'' + declaration + '\'></span>{{{body}}}</body></html>');
      const violations: SitePackageViolation[] = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(violations.filter((violation) => violation.rule === 'SITE_PACKAGE_CSS_CONTENT')).toHaveLength(3);
    });
  });

  test('glyph-only strings, counters and none pass', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'),
        'a::before { content: "\u2192"; }\n' +
        'b::before { content: "\u2022 |"; }\n' +
        'ol li::marker { content: counter(item) ". "; }\n' +
        'c::after { content: ""; }\n' +
        'd::after { content: none; }\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(rules(violations)).not.toContain('SITE_PACKAGE_CSS_CONTENT');
    });
  });

  test('attr(), var() and digit-bearing strings refuse', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'),
        'a::before { content: attr(data-label); }\n' +
        'b::before { content: var(--label); }\n' +
        'c::before { content: "Step 2 next"; }\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(rules(violations).filter((rule) => rule === 'SITE_PACKAGE_CSS_CONTENT').length).toBe(3);
    });
  });

  test('content in a <style> block and a style attribute refuse', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'chrome.html'),
        '<html><head><style>.x::after { content: "Open today"; }</style></head>' +
        '<body><span style="content: \'Call now\'"></span>{{{body}}}</body></html>\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(rules(violations).filter((rule) => rule === 'SITE_PACKAGE_CSS_CONTENT').length).toBe(2);
    });
  });

  test('checkPackageCssContent is exported for the gate callers', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'a::before { content: "Get a quote"; }\n');
      const pkg = parseSitePackage(readFileSync(built.manifestPath, 'utf8'));
      const violations = checkPackageCssContent(built.packageDir, pkg);
      expect(violations.length).toBe(1);
      expect(violations[0].rule).toBe('SITE_PACKAGE_CSS_CONTENT');
      expect(violations[0].detail).toContain('site.css');
    });
  });
});

// photos-render-as-supplied criteria 1-3, 6: photo-pixel-changing
// properties refuse wherever the package declares CSS — the stylesheet,
// <style> blocks and style attributes — while none, drop-shadow() lists,
// blur() and normal blend modes stay clean, and the --network gate's own
// export stays scoped to SITE_PACKAGE_CSS_CONTENT.
describe('package photo-pixels rule', () => {
  const REFUSED: readonly [string, string][] = [
    ['filter', 'grayscale(1)'],
    ['backdrop-filter', 'grayscale(1)'],
    ['mix-blend-mode', 'multiply'],
    ['background-blend-mode', 'overlay'],
  ];

  // criterion 1: the #857 repair is refused at save.
  test('a package holding filter: grayscale(1) contrast(1.08) is refused at save', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'figure img { filter: grayscale(1) contrast(1.08); }\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(hasRule(violations, 'SITE_PACKAGE_PHOTO_PIXELS', 'site.css', 'filter')).toBe(true);
    });
  });

  // criterion 2: each refused property is refused in each of the three
  // sources.
  test('each refused property is refused in the stylesheet, a <style> block and a style attribute', () => {
    for (const [prop, value] of REFUSED) {
      withPackage({}, (built) => {
        const declaration = prop + ': ' + value + ';';
        writeFileSync(join(built.packageDir, 'site.css'), 'img { ' + declaration + ' }\n');
        writeFileSync(join(built.packageDir, 'chrome.html'),
          '<html><head><style>img { ' + declaration + ' }</style></head>' +
          '<body><header>{{{nav}}}</header>{{{body}}}<span style="' + declaration + '"></span>{{site.name}}{{page.title}}</body></html>\n');
        const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
        const found = violations.filter((violation) => violation.rule === 'SITE_PACKAGE_PHOTO_PIXELS' && violation.detail.includes(prop));
        expect(found.map((violation) => violation.detail), prop + ' ' + value).toHaveLength(3);
      });
    }
  });

  test('a -webkit- prefixed name, an escaped name and var() refuse', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'img { -webkit-filter: grayscale(1); }\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_PHOTO_PIXELS', 'site.css', 'filter')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), String.raw`img { f\69 lter: grayscale(1); }` + '\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_PHOTO_PIXELS', 'site.css', 'filter')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'img { filter: var(--fx); }\n');
      expect(hasRule(validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL), 'SITE_PACKAGE_PHOTO_PIXELS', 'site.css', 'filter')).toBe(true);
    });
  });

  // criterion 3: the values that change no pixel of the photo itself pass.
  test('filter: none, drop-shadow() lists, backdrop-filter none and blur(), and normal blend modes pass', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'),
        'a { filter: none; }\n' +
        'b { filter: drop-shadow(0 0 4px #000); }\n' +
        'c { filter: drop-shadow(0 0 4px #000) drop-shadow(1px 0 0 #fff); }\n' +
        'd { backdrop-filter: none; }\n' +
        'e { backdrop-filter: blur(4px); }\n' +
        'f { mix-blend-mode: normal; }\n' +
        'g { background-blend-mode: normal; }\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(rules(violations)).not.toContain('SITE_PACKAGE_PHOTO_PIXELS');
    });
  });

  test('global keywords and var() inside a passing shape refuse', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'),
        'a { filter: initial; }\n' +
        'b { backdrop-filter: unset; }\n' +
        'c { mix-blend-mode: revert; }\n' +
        'd { background-blend-mode: var(--mode); }\n' +
        'e { filter: drop-shadow(var(--s)); }\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(violations.filter((violation) => violation.rule === 'SITE_PACKAGE_PHOTO_PIXELS')).toHaveLength(5);
    });
  });

  // review-B F1: escaped identifiers resolve before judging — an escaped
  // var() still refuses, escaped allowed names still pass (check.fix case,
  // criterion 2's var() refusal and criterion 3's passing values).
  test('escaped identifiers judge as their resolved names on both sides of the allowlist', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), String.raw`img { filter: drop-shadow(v\61r(--s)); }` + '\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(hasRule(violations, 'SITE_PACKAGE_PHOTO_PIXELS', 'site.css', 'filter')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'),
        String.raw`a { filter: n\6f ne; }` + '\n' +
        String.raw`b { filter: drop-sha\64 ow(0 0 4px #000); }` + '\n' +
        String.raw`c { mix-blend-mode: n\6f rmal; }` + '\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(rules(violations)).not.toContain('SITE_PACKAGE_PHOTO_PIXELS');
    });
  });

  // review-B F2: a comment between allowed filter functions is ignored —
  // the browser computes the same shadows with or without it (check.fix
  // case, criterion 3's passing values).
  test('a comment between allowed filter functions is ignored', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'a { filter: drop-shadow(0 0 4px #000)/* outline */drop-shadow(1px 0 0 #fff); }\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(rules(violations)).not.toContain('SITE_PACKAGE_PHOTO_PIXELS');
    });
  });

  // review-B F3: escapes inside a comment must not decode comment
  // delimiters — decoding \2a/ as */ inside the comment closed it early
  // and folded forbidden functions inside drop-shadow() (check.fix case,
  // criteria 1-2's refused functions inside a passing shape).
  test('an escape inside a comment cannot fold refused functions into an allowed one', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'figure img { filter: drop-shadow(0 0 #000/* \\2a/ ( */) grayscale(1) contrast(1.08); }\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(hasRule(violations, 'SITE_PACKAGE_PHOTO_PIXELS', 'site.css', 'filter')).toBe(true);
    });
  });

  // review-B F4: /* inside a quoted string is string content, not a
  // comment start — a string holding /* must not swallow the escaped var()
  // after it, and the escaped shadow must pass (check.fix case, criteria
  // 2-3).
  test('a quoted string holding /* does not open a comment', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'),
        String.raw`a { filter: drop-shadow(0 0 attr(data-tone type(<color>), "/*")) drop-shadow(1px 1px v\61r(--color)); }` + '\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(hasRule(violations, 'SITE_PACKAGE_PHOTO_PIXELS', 'site.css', 'filter')).toBe(true);
    });
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'),
        String.raw`a { filter: drop-shadow(0 0 attr(data-tone type(<color>), "/*")) drop-sha\64 ow(1px 1px #fff); }` + '\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      expect(rules(violations)).not.toContain('SITE_PACKAGE_PHOTO_PIXELS');
    });
  });

  // Open-for-the-plan: an unparseable source is still reported once as
  // SITE_PACKAGE_CSS_CONTENT and yields no photo-pixels finding.
  test('an unparseable source reports once as SITE_PACKAGE_CSS_CONTENT and yields no photo finding', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'body { color: red; } } extra\n');
      const violations = validateSitePackage(built.packageDir, ALL_KINDS, MINIMAL);
      const css = violations.filter((violation) => violation.rule === 'SITE_PACKAGE_CSS_CONTENT');
      expect(css).toHaveLength(1);
      expect(css[0].detail).toContain('site.css');
      expect(css[0].detail).toContain('cannot be parsed');
      expect(violations.filter((violation) => violation.rule === 'SITE_PACKAGE_PHOTO_PIXELS')).toHaveLength(0);
    });
  });

  // criterion 6 guard: the gate's export reports nothing new for a package
  // holding a refused property — it stays scoped to the content rule.
  test('checkPackageCssContent reports nothing for a package holding only a refused photo property', () => {
    withPackage({}, (built) => {
      writeFileSync(join(built.packageDir, 'site.css'), 'img { filter: grayscale(1); }\n');
      const pkg = parseSitePackage(readFileSync(built.manifestPath, 'utf8'));
      expect(checkPackageCssContent(built.packageDir, pkg)).toEqual([]);
    });
  });
});
