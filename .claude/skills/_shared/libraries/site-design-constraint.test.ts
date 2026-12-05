/**
 * network-design-draw criteria 1-2: the deterministic per-site design draw —
 * same (network_id, site_id, rule version) always yields the same
 * constraint; both ids enter every axis; each site draws independently; each
 * role shortlist holds 4 catalog families meeting the role filter; a pool
 * too small to fill a shortlist refuses with a named error.
 */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	drawSiteConstraint,
	constraintSpec,
	hueInInterval,
	hslOfHex,
	loadFontCatalog,
	SiteDesignCatalogError,
} from './site-design-constraint';

const HEADING_CATEGORIES = new Set(['serif', 'sans-serif', 'display']);
const BODY_CATEGORIES = new Set(['serif', 'sans-serif']);

describe('draw determinism (criterion 1)', () => {
	test('the same network_id, site_id and rule version always give the same constraint', () => {
		const first = drawSiteConstraint('homepage-chain-2026-q4', 'site-1');
		const second = drawSiteConstraint('homepage-chain-2026-q4', 'site-1');
		expect(first).toEqual(second);
	});

	test('a site draws alone: draws for other sites between two calls leave its constraint unchanged', () => {
		// The draw signature takes no site set, so adding, removing or
		// reordering other sites can never enter the derivation; this pins the
		// call shape against a regression that feeds config through it.
		const before = drawSiteConstraint('net-set-a', 'site-1');
		for (const site of ['site-9', 'site-42', 'site-3']) {
			drawSiteConstraint('net-set-a', site);
		}
		expect(drawSiteConstraint('net-set-a', 'site-1')).toEqual(before);
	});

});

describe('catalog properties (criterion 2)', () => {
	test('the committed catalog passes the declared filter', () => {
		const catalog = loadFontCatalog();
		expect(catalog.families.length).toBeGreaterThan(0);
		for (const entry of catalog.families) {
			expect(['OFL-1.1', 'Apache-2.0']).toContain(entry.license);
			expect(['serif', 'sans-serif', 'display', 'handwriting', 'monospace', 'icons']).toContain(entry.category);
		}
	});

	test('every returned family is in the catalog and meets the role filter', () => {
		const catalog = loadFontCatalog();
		const byId = new Map(catalog.families.map((entry) => [entry.id, entry]));
		const c = drawSiteConstraint('homepage-chain-2026-q4', 'site-1');
		expect(new Set(c.heading).size).toBe(4);
		expect(new Set(c.body).size).toBe(4);
		for (const id of c.heading) {
			expect(HEADING_CATEGORIES.has(byId.get(id)!.category)).toBe(true);
		}
		for (const id of c.body) {
			expect(BODY_CATEGORIES.has(byId.get(id)!.category)).toBe(true);
		}
	});

	test('a catalog too small for a role refuses with the named error instead of a short or repeated list', () => {
		const tiny = { captured_at: 'x', source: 'x', filter: 'x', families: [{ id: 'a', family: 'A', category: 'serif', license: 'OFL-1.1' }] };
		expect(() => drawSiteConstraint('n', 's', { catalog: tiny as never })).toThrow(SiteDesignCatalogError);
	});
});

describe('accent interval math', () => {
	test('hue_in_interval wraps across 0/360', () => {
		expect(hueInInterval(355, 359, 15)).toBe(true);
		expect(hueInInterval(0, 359, 15)).toBe(true);
		expect(hueInInterval(14, 359, 15)).toBe(true);
		expect(hueInInterval(15, 359, 15)).toBe(false);
		expect(hueInInterval(344, 359, 15)).toBe(true);
		expect(hueInInterval(343, 359, 15)).toBe(false);
		expect(hueInInterval(180, 359, 15)).toBe(false);
	});

	test('hslOfHex reports hue and saturation for hex values', () => {
		expect(hslOfHex('#12633b').h).toBeGreaterThan(140);
		expect(hslOfHex('#fce8e3').s).toBeGreaterThan(0.35);
	});
});

describe('spec rendering and rule text', () => {
	test('constraintSpec carries ids and display names for fetch-font and the manifest', () => {
		const spec = constraintSpec(drawSiteConstraint('n', 's'));
		expect(spec.heading[0].id.length).toBeGreaterThan(0);
		expect(spec.heading[0].family.length).toBeGreaterThan(0);
		expect(spec.accent.hue_centre).toBeGreaterThanOrEqual(0);
		expect(spec.accent.hue_centre).toBeLessThan(360);
	});
});
