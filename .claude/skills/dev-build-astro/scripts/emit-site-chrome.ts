#!/usr/bin/env bun
/**
 * emit-site-chrome.ts — patches `contact` in an existing site-chrome.json from
 * the business location records; the script owns offices, scalar
 * contact.phone/contact.address and the retired footer.contact, and leaves
 * header, footer.columns, logo and every other contact field (hours, email,
 * form, serviceArea) byte-shape intact.
 *
 * Usage:
 *   bun emit-site-chrome.ts --site-chrome <abs path> [--business-root <dir>]
 *
 * --business-root defaults to the shared business records directory. The file
 * must already exist; a missing site-chrome.json exits 1 SITE_CHROME_MISSING
 * and never synthesizes it.
 */
import { existsSync } from 'node:fs';
import { businessDir } from '../../../hooks/infrastructure/paths';
import { readJsonFile, writeJsonAtomic } from '../../_shared/libraries/atomic-write';
import { recordedOffices, type RecordOffice } from '../../_shared/libraries/business-records';
import { resolveRepoPathField } from '../../_shared/libraries/repo-paths';

const SITE_CHROME_SCHEMA = {
	type: 'object',
	required: ['header', 'footer', 'logo', 'contact'],
	properties: { header: true, footer: true, logo: true, contact: true },
	additionalProperties: true,
};

interface SiteChrome {
	header: unknown;
	footer: Record<string, unknown>;
	logo: unknown;
	contact: Record<string, unknown>;
	[key: string]: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

function parseArgs(argv: string[]): { siteChrome: string; businessRoot: string } {
	const flagValue = (name: string): string | undefined => {
		const index = argv.indexOf(name);
		return index === -1 ? undefined : argv[index + 1];
	};
	const siteChrome = flagValue('--site-chrome');
	if (siteChrome === undefined || siteChrome.startsWith('--')) {
		throw new Error('MISSING_INPUT: --site-chrome <path>');
	}
	const businessRoot = flagValue('--business-root');
	return { siteChrome, businessRoot: businessRoot === undefined ? businessDir() : resolveRepoPathField(businessRoot) };
}

export function patchSiteChrome(chrome: SiteChrome, offices: RecordOffice[]): SiteChrome {
	const next = { ...chrome, contact: { ...chrome.contact }, footer: { ...chrome.footer } };
	next.contact.offices = offices;
	if (offices.length === 0) {
		delete next.contact.phone;
		delete next.contact.address;
	} else {
		next.contact.phone = offices[0]!.phone;
		next.contact.address = offices[0]!.address;
	}
	delete next.footer.contact;
	return next;
}

if (import.meta.main) {
	const { siteChrome, businessRoot } = parseArgs(process.argv.slice(2));
	if (!existsSync(siteChrome)) {
		process.stderr.write(`SITE_CHROME_MISSING: ${siteChrome}\n`);
		process.exit(1);
	}
	const chrome: unknown = await readJsonFile(siteChrome);
	if (!isRecord(chrome) || !isRecord(chrome.contact) || !isRecord(chrome.footer)) {
		throw new Error(`SITE_CHROME_INVALID: ${siteChrome} must hold object header/footer/logo/contact`);
	}
	await writeJsonAtomic(siteChrome, patchSiteChrome(chrome as SiteChrome, recordedOffices(businessRoot)), SITE_CHROME_SCHEMA);
}
