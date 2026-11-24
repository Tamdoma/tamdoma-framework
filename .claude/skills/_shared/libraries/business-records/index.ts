// Business-record readers: `## Facts` bullets of locations/<office>/info.md,
// facts/gbp-profiles.yaml, and the joined per-office list site emitters use.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { load as loadYaml } from 'js-yaml';

export interface RecordOffice {
	id: string;              // folder name under <businessRoot>/locations/
	name: string;            // derived, see rules below
	address?: string;        // `Address` fact, only when recorded
	phone?: string;          // `Phone` fact
	phoneHref?: string;      // normalized from `phone` only
	office_type?: 'plb' | 'sab'; // only when the gbp file exists and names id
}

export interface GbpOffice {
	name: string;
	place_id: string;
	phone: string | null;
	primary_category: string;
	secondary_categories: string[];
	office_type: 'plb' | 'sab';
}

export interface GbpProfiles {
	offices: GbpOffice[];
}

// `## Facts` bullets of `locations/<office>/info.md`, `- Label: value (source: ...)`
// -> {label -> value}; the source note stays out of the copied value.
export function factBullets(infoFile: string): Map<string, string> {
	const facts = new Map<string, string>();
	if (!existsSync(infoFile)) return facts;
	let inFacts = false;
	for (const line of readFileSync(infoFile, 'utf8').split('\n')) {
		if (/^##\s+Facts/.test(line)) {
			inFacts = true;
			continue;
		}
		if (inFacts && /^##\s/.test(line)) break;
		if (!inFacts) continue;
		const match = /^-\s+([^:]+):\s*(.+)$/.exec(line.trim());
		if (match === null) continue;
		const value = match[2]!.replace(/\s*\(source:[^)]*\)\s*$/, '').trim();
		facts.set(match[1]!.trim(), value);
	}
	return facts;
}

export function gbpOffices(business: string): Map<string, GbpOffice> {
	const file = join(business, 'facts', 'gbp-profiles.yaml');
	if (!existsSync(file)) return new Map();
	const yaml = loadYaml(readFileSync(file, 'utf8')) as { offices?: GbpOffice[] };
	return new Map((yaml.offices ?? []).map((office) => [office.name, office]));
}

// tel: href normalized from the recorded phone only: strip every non-digit/+,
// then `+1<digits>` for a 10-digit US number, else `+<digits>`; under 10 digits
// yields no href at all.
function toPhoneHref(phone: string | undefined): string | undefined {
	if (phone === undefined) return undefined;
	const digits = phone.replace(/[^0-9+]/g, '').replace(/\D/g, '');
	if (digits.length < 10) return undefined;
	return digits.length === 10 ? `tel:+1${digits}` : `tel:+${digits}`;
}

// `<city> <STATE>` from the recorded address: drop the trailing 5-digit zip,
// comma-split, join the second-to-last and last segments. Without a recorded
// address, the `Town` fact, then the folder name.
function officeName(address: string | undefined, town: string | undefined, id: string): string {
	if (address !== undefined) {
		const parts = address
			.replace(/\s*\b\d{5}\b\s*$/, '')
			.split(',')
			.map((part) => part.trim())
			.filter((part) => part !== '');
		if (parts.length >= 2) return `${parts[parts.length - 2]} ${parts[parts.length - 1]}`;
		if (parts.length === 1) return parts[0]!;
	}
	return town ?? id;
}

// One entry per directory under <businessRoot>/locations/, sorted by folder
// name; a missing locations/ tree means no offices. `office_type` joins from
// gbp-profiles.yaml by folder id and only that field is consumed — a gbp file
// that fails to parse propagates, the caller halts.
export function recordedOffices(businessRoot: string): RecordOffice[] {
	const locations = join(businessRoot, 'locations');
	if (!existsSync(locations)) return [];
	const gbp = gbpOffices(businessRoot);
	return readdirSync(locations, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort()
		.map((id) => {
			const facts = factBullets(join(locations, id, 'info.md'));
			const address = facts.get('Address');
			const phone = facts.get('Phone');
			const phoneHref = toPhoneHref(phone);
			const officeType = gbp.get(id)?.office_type;
			return {
				id,
				name: officeName(address, facts.get('Town'), id),
				...(address === undefined ? {} : { address }),
				...(phone === undefined ? {} : { phone }),
				...(phoneHref === undefined ? {} : { phoneHref }),
				...(officeType === undefined ? {} : { office_type: officeType }),
			};
		});
}
