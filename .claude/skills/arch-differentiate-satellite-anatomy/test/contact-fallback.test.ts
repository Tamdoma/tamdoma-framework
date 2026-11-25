// contact-forms-take-a-message criterion 5: a sitemap generated with no drawn
// contact pair falls back to the first drawable pair, so the fallback never
// names a contact field profile without a message field.

import { expect, test } from 'bun:test';
import { join, resolve } from 'node:path';
import { generateSitemap, type Sitemap } from '../scripts/generate-sitemap';
import { skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { CONTACT_FIELD_PROFILES, CONTACT_LAYOUTS, drawableContactPairs, type ContactFieldProfile } from '../../../workspaces/seo/satellite-network/lib/satellite-vocabulary';

const skillRoot = resolve(import.meta.dir, '..');

function generateFixtureSitemap(): Sitemap {
	const geography = { city: 'Phoenix', region: 'AZ', country: 'US' };
	return generateSitemap({
		site_type: 'partner_business',
		niche: 'hvac',
		geography,
		seed: '0x01',
		persona_path: join(skillRoot, 'test', 'fixtures', 'personas', 'persona-01.json'),
		providers_path: join(skillRoot, 'test', 'fixtures', 'providers.json'),
		pool_paths: skillPoolPaths('hvac', geography)
	});
}

test('contact-forms-take-a-message criterion 5: the buildPages fallback takes the first drawable pair', () => {
	const sitemap = generateFixtureSitemap();
	const contact = sitemap.pages.find((page) => page.page_kind === 'contact');
	expect(contact, 'a partner_business sitemap should hold a contact page').toBeDefined();
	expect(contact!.contact_pair, 'the fallback should be the first drawable pair').toEqual(drawableContactPairs()[0]);
	const profile = CONTACT_FIELD_PROFILES.find((entry) => entry.id === contact!.contact_pair!.field_profile);
	expect(
		profile?.fields.some((field) => field.id === 'message'),
		'the fallback profile ' + String(contact!.contact_pair!.field_profile) + ' should have a message field'
	).toBe(true);
});

test('contact-forms-take-a-message criterion 5: the fallback skips a no-message profile at the front of the catalog', () => {
	const catalog = CONTACT_FIELD_PROFILES as ContactFieldProfile[];
	const legacyIndex = catalog.findIndex((profile) => !profile.fields.some((field) => field.id === 'message'));
	expect(legacyIndex).toBeGreaterThanOrEqual(0);
	const firstProfile = catalog[0];
	const legacyProfile = catalog[legacyIndex];

	try {
		catalog[0] = legacyProfile;
		catalog[legacyIndex] = firstProfile;
		const firstDrawable = catalog.find((profile) => profile.fields.some((field) => field.id === 'message'));
		const contact = generateFixtureSitemap().pages.find((page) => page.page_kind === 'contact');
		expect(contact?.contact_pair).toEqual({ field_profile: firstDrawable?.id, layout: CONTACT_LAYOUTS[0] });
	} finally {
		catalog[0] = firstProfile;
		catalog[legacyIndex] = legacyProfile;
	}
});
