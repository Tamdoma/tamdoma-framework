import { describe, expect, test } from 'bun:test';
import { mkdtempSync, cpSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const REPO = join(import.meta.dir, '../../../..');
const SCRIPT = join(REPO, '.claude/skills/dev-build-astro/scripts/emit-site-chrome.ts');
const BUSINESS_FIXTURE = join(REPO, '.claude/hooks/tests/fixtures/ia-spine/buffalo/business');

function setupBusiness(mutate?: (business: string) => void): string {
	const root = mkdtempSync(join(tmpdir(), 'emit-site-chrome-'));
	const business = join(root, 'business');
	cpSync(BUSINESS_FIXTURE, business, { recursive: true });
	mutate?.(business);
	return business;
}

function seedChrome(dir: string): string {
	const chrome = join(dir, 'site-chrome.json');
	writeFileSync(chrome, JSON.stringify({
		header: { logo: { src: '/logo.svg', alt: 'Site' }, items: [] },
		footer: {
			columns: [{ heading: 'Company', links: [] }],
			contact: { phone: '555', address: 'stale' },
		},
		logo: { src: '/logo.svg', alt: 'Site' },
		contact: { hours: 'Open 24/7', phone: '555', address: 'stale' },
	}));
	return chrome;
}

function runEmit(chrome: string, business: string) {
	return spawnSync('bun', [SCRIPT, '--site-chrome', chrome, '--business-root', business], { encoding: 'utf8' });
}

describe('emit-site-chrome', () => {
	test('writes contact.offices from locations records with office_type joined from gbp', () => {
		const business = setupBusiness();
		const chrome = seedChrome(business);
		const result = runEmit(chrome, business);
		expect(result.status).toBe(0);
		const written = JSON.parse(readFileSync(chrome, 'utf8'));
		expect(Object.keys(written).sort()).toEqual(['contact', 'footer', 'header', 'logo']);
		expect(written.contact.offices.map((o: { id: string }) => o.id)).toEqual(['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny']);
		const buffalo = written.contact.offices[0];
		expect(buffalo.name).toBe('Buffalo NY');
		expect(buffalo.address).toBe('567 Exchange St, Suite 303, Buffalo, NY 14210');
		expect(buffalo.phone).toBe('716-800-2847');
		expect(buffalo.phoneHref).toBe('tel:+17168002847');
		expect(buffalo.office_type).toBe('plb');
		expect('map' in buffalo).toBe(false);
		expect(written.contact.offices[1].office_type).toBe('plb');
		expect(written.contact.offices[2].office_type).toBe('sab');
		expect(written.contact.phone).toBe('716-800-2847');
		expect(written.contact.address).toBe('567 Exchange St, Suite 303, Buffalo, NY 14210');
		expect(written.contact.hours).toBe('Open 24/7');
		expect('contact' in written.footer).toBe(false);
		expect(written.footer.columns).toHaveLength(1);
	});

	test('omits office_type when facts/gbp-profiles.yaml is absent', () => {
		const business = setupBusiness((b) => rmSync(join(b, 'facts'), { recursive: true }));
		const chrome = seedChrome(business);
		const result = runEmit(chrome, business);
		expect(result.status).toBe(0);
		const written = JSON.parse(readFileSync(chrome, 'utf8'));
		expect(written.contact.offices).toEqual([
			{
				id: 'buffalo-ny',
				name: 'Buffalo NY',
				address: '567 Exchange St, Suite 303, Buffalo, NY 14210',
				phone: '716-800-2847',
				phoneHref: 'tel:+17168002847',
			},
			{
				id: 'niagara-falls-ny',
				name: 'Niagara Falls NY',
				address: '1207 N Military Rd, Suite 200, Niagara Falls, NY 14304',
				phone: '716-247-4090',
				phoneHref: 'tel:+17162474090',
			},
			{
				id: 'sanborn-ny',
				name: 'Sanborn NY',
				address: '3224 Lower Mountain Rd, Sanborn, NY 14132',
				phone: '716-800-2847',
				phoneHref: 'tel:+17168002847',
			},
		]);
	});

	test('writes an empty offices list when no locations exist', () => {
		const business = setupBusiness((b) => rmSync(join(b, 'locations'), { recursive: true }));
		const chrome = seedChrome(business);
		const result = runEmit(chrome, business);
		expect(result.status).toBe(0);
		const written = JSON.parse(readFileSync(chrome, 'utf8'));
		expect(written.contact.offices).toEqual([]);
		expect('phone' in written.contact).toBe(false);
		expect('address' in written.contact).toBe(false);
		expect(written.contact.hours).toBe('Open 24/7');
		expect('contact' in written.footer).toBe(false);
	});

	test('resolves the repo-root /.spec/... business root the handoff binds', () => {
		const business = setupBusiness();
		const specRoot = mkdtempSync(join(tmpdir(), 'emit-site-chrome-spec-'));
		cpSync(business, join(specRoot, 'shared', 'business'), { recursive: true });
		const chrome = seedChrome(business);
		const result = spawnSync('bun', [SCRIPT, '--site-chrome', chrome, '--business-root', '/.spec/shared/business/'], {
			encoding: 'utf8',
			env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot },
		});
		expect(result.status, result.stderr).toBe(0);
		const written = JSON.parse(readFileSync(chrome, 'utf8'));
		expect(written.contact.offices.map((o: { id: string }) => o.id)).toEqual(['buffalo-ny', 'niagara-falls-ny', 'sanborn-ny']);
		expect(written.contact.phone).toBe('716-800-2847');
	});

	test('refuses to invent site-chrome.json when the file is absent', () => {
		const business = setupBusiness();
		const chrome = join(business, 'missing.json');
		const result = runEmit(chrome, business);
		expect(result.status).not.toBe(0);
		expect(existsSync(chrome)).toBe(false);
	});
});
