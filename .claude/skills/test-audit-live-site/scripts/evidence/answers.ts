// Pack, listing and charges rows: everything read from answers/manifest-*.json
// and the answer files they name, joined to plan.json pack tasks and offices.

import { join } from 'node:path';
import {
	answerBody,
	dedupeRows,
	type EvidenceRow,
	type ManifestTaskRow,
	type RowValue,
	type RunData,
	slug,
} from './load';

const SERP_ENDPOINT = 'serp/google/organic/live/advanced';
const BUSINESS_ENDPOINT = 'business_data/google/my_business_info/live';

// The compare set the brief names; a null or absent field is "not returned".
const LISTING_FIELDS = ['phone', 'address', 'postcode', 'hours', 'website', 'categories', 'payment'] as const;
type ListingField = (typeof LISTING_FIELDS)[number];

type Item = Record<string, unknown>;

function firstItem(body: Record<string, unknown> | null): Item | null {
	const tasks = Array.isArray(body?.tasks) ? body!.tasks : [];
	const first = tasks[0] as Item | undefined;
	const results = Array.isArray(first?.result) ? (first.result as Item[]) : [];
	const result = results[0];
	const items = Array.isArray(result?.items) ? (result.items as Item[]) : [];
	return items[0] ?? null;
}

function resultNode(body: Record<string, unknown> | null): Item | null {
	const tasks = Array.isArray(body?.tasks) ? body!.tasks : [];
	const first = tasks[0] as Item | undefined;
	const results = Array.isArray(first?.result) ? (first.result as Item[]) : [];
	return results[0] ?? null;
}

function items(body: Record<string, unknown> | null): Item[] {
	const result = resultNode(body);
	return Array.isArray(result?.items) ? (result.items as Item[]) : [];
}

// The office whose business-info answer holds this cid; offices are known only
// through answered listings, per the design's cid-join rule.
export function officeCids(run: RunData): Map<string, string> {
	const byPlace = new Map(run.plan.offices.map((office) => [office.place_id, office.office]));
	const cids = new Map<string, string>();
	for (const { manifest } of run.manifests) {
		for (const row of manifest.tasks) {
			if (row.endpoint !== BUSINESS_ENDPOINT) continue;
			const item = firstItem(answerBody(run, row));
			const office = byPlace.get(String(item?.place_id ?? ''));
			if (office !== undefined && item?.cid !== null && item?.cid !== undefined) {
				cids.set(String(item.cid), office);
			}
		}
	}
	return cids;
}

function answeredOffices(run: RunData): Set<string> {
	const byPlace = new Map(run.plan.offices.map((office) => [office.place_id, office.office]));
	const answered = new Set<string>();
	for (const { manifest } of run.manifests) {
		for (const row of manifest.tasks) {
			if (row.endpoint !== BUSINESS_ENDPOINT) continue;
			const item = firstItem(answerBody(run, row));
			const office = byPlace.get(String(item?.place_id ?? ''));
			if (office !== undefined) answered.add(office);
		}
	}
	return answered;
}

// The latest manifest row for a pack task, preferring an answered one.
function serpRowFor(run: RunData, term: string, locationCode: number): ManifestTaskRow | null {
	let found: ManifestTaskRow | null = null;
	for (const { manifest } of run.manifests) {
		for (const row of manifest.tasks) {
			if (row.endpoint !== SERP_ENDPOINT) continue;
			if (row.task.keyword !== term || row.task.location_code !== locationCode) continue;
			if (row.state === 'answered' || row.state === 'reused') return row;
			if (found === null) found = row;
		}
	}
	return found;
}

export function packRows(run: RunData): EvidenceRow[] {
	const cids = officeCids(run);
	const answered = answeredOffices(run);
	const incomplete = run.plan.offices
		.filter((office) => !answered.has(office.office))
		.map((office) => office.office)
		.sort();
	const rows: EvidenceRow[] = [];
	for (const task of run.plan.pack_tasks) {
		const row: EvidenceRow = {
			id: `pack/${slug(task.term)}/${task.office}/${task.location_code}`,
			kind: 'pack',
			phrase: task.term,
			office: task.office,
			location_code: task.location_code,
		};
		const manifestRow = serpRowFor(run, task.term, task.location_code);
		if (manifestRow === null) {
			// The audit plan fixes these settings before the pull writes a manifest.
			row.device = 'desktop';
			row.depth = 10;
			row.state = 'task_not_answered';
			row.note = 'no manifest row for this pack task';
			rows.push(row);
			continue;
		}
		row.device = (manifestRow.task.device as RowValue | undefined) ?? null;
		row.depth = (manifestRow.task.depth as RowValue | undefined) ?? null;
		const attemptTimes = manifestRow.attempts
			.map((attempt) => attempt.time)
			.filter((time): time is string => typeof time === 'string');
		if (attemptTimes.length > 0) row.attempt_times = attemptTimes;
		const body = answerBody(run, manifestRow);
		if (manifestRow.state === 'answered' && typeof manifestRow.time === 'string') {
			row.answer_time = manifestRow.time;
		}
		if (manifestRow.state === 'reused' || manifestRow.reused === true) row.reused = true;
		if (body === null) {
			row.state = 'task_not_answered';
			row.note =
				manifestRow.file === undefined
					? `manifest state ${manifestRow.state}`
					: `answer file ${manifestRow.file} unreadable (manifest state ${manifestRow.state})`;
			rows.push(row);
			continue;
		}
		const result = resultNode(body);
		const datetime = result?.datetime;
		if (manifestRow.state === 'answered' && typeof datetime === 'string') row.answer_datetime = datetime;
		const packItems = items(body).filter((item) => item.type === 'local_pack');
		if (packItems.length === 0) {
			row.state = 'no_pack';
			rows.push(row);
			continue;
		}
		const officeCid = [...cids.entries()].find(([, office]) => office === task.office)?.[0];
		if (officeCid !== undefined && packItems.some((item) => String(item.cid ?? '') === officeCid)) {
			row.state = 'in_pack';
		} else if (incomplete.includes(task.office)) {
			row.state = 'office_identity_incomplete';
		} else {
			row.state = 'pack_without_office';
		}
		row.items = packItems.map((item) => {
			const cid = item.cid === undefined || item.cid === null ? null : String(item.cid);
			const office = cid === null ? undefined : cids.get(cid);
			let match: string;
			if (office !== undefined) {
				match = `office:${office}`;
			} else if (incomplete.length > 0) {
				match = `not matched, office identity incomplete: ${incomplete.join(', ')}`;
			} else {
				match = 'competitor';
			}
			const out: { [key: string]: RowValue } = {
				title: (item.title as string | null | undefined) ?? null,
				cid,
				rank_group: (item.rank_group as number | null | undefined) ?? null,
				match,
			};
			if (item.is_paid === true) out.is_paid = true;
			return out;
		});
		rows.push(row);
	}
	return rows;
}

function listingFieldValue(field: ListingField, item: Item): RowValue | undefined {
	switch (field) {
		case 'phone':
			return (item.phone as string | null | undefined) ?? null;
		case 'address':
			return (item.address as string | null | undefined) ?? null;
		case 'postcode': {
			const info = item.address_info as Item | null;
			return (info?.zip as string | null | undefined) ?? null;
		}
		case 'hours':
			return (item.work_time as RowValue | undefined) ?? null;
		case 'website':
			return (item.url as string | null | undefined) ?? null;
		case 'categories': {
			const values = [item.category, ...(Array.isArray(item.additional_categories) ? item.additional_categories : [])].filter(
				(value) => value !== null && value !== undefined,
			) as RowValue[];
			return values.length === 0 ? null : values;
		}
		case 'payment':
			return ((item.payment_accepted ?? item.payment) as RowValue | undefined) ?? null;
	}
}

export function listingRows(run: RunData): EvidenceRow[] {
	const byPlace = new Map(run.plan.offices.map((office) => [office.place_id, office.office]));
	const listings = new Map<string, { file: string; row: ManifestTaskRow }>();
	for (const { manifest, file } of run.manifests) {
		for (const row of manifest.tasks) {
			if (row.endpoint !== BUSINESS_ENDPOINT || (row.state !== 'answered' && row.state !== 'reused')) continue;
			const previous = listings.get(row.fingerprint);
			if (previous === undefined || (previous.row.state === 'reused' && row.state === 'answered')) {
				listings.set(row.fingerprint, { file, row });
			}
		}
	}

	const rows: EvidenceRow[] = [];
	for (const { file, row } of listings.values()) {
		const item = firstItem(answerBody(run, row));
		if (item === null) continue;
		const placeId = String(item.place_id ?? '');
		const office = byPlace.get(placeId) ?? null;
		const holder = office ?? `unknown-${slug(placeId)}`;
		for (const field of LISTING_FIELDS) {
			const value = listingFieldValue(field, item);
			const id = `listing/${holder}/${field}`;
			rows.push({
				id,
				kind: 'listing',
				office,
				place_id: placeId === '' ? null : placeId,
				title: (item.title as string | undefined) ?? null,
				field,
				value: value === null || value === undefined ? 'not returned' : value,
				source_file: row.file ?? null,
				manifest: file,
			});
		}
	}
	return rows;
}

const COMMAND_BY_ENDPOINT: Record<string, string> = {
	[SERP_ENDPOINT]: 'serp',
	[BUSINESS_ENDPOINT]: 'business-info',
};

export interface ChargeRow extends EvidenceRow {
	kind: 'charges';
	command: string;
	spent_usd: number;
	skipped_tasks: number;
	unanswered_attempts: number;
	cost_state: 'exact' | 'lower_bound';
}

export function chargesRows(run: RunData): ChargeRow[] {
	const commands = new Map<string, { spent: number; skipped: number; answeredRows: number; attempts: number; cost_state: 'exact' | 'lower_bound' }>();
	const entry = (command: string) => {
		let e = commands.get(command);
		if (e === undefined) {
			e = { spent: 0, skipped: 0, answeredRows: 0, attempts: 0, cost_state: 'exact' };
			commands.set(command, e);
		}
		return e;
	};
	entry('serp');
	entry('business-info');
	for (const { manifest } of run.manifests) {
		const e = entry(COMMAND_BY_ENDPOINT[manifest.tasks[0]?.endpoint ?? ''] ?? manifest.tasks[0]?.endpoint ?? 'unknown');
		e.spent += manifest.totals.spent;
		if (manifest.totals.cost_state === 'lower_bound') e.cost_state = 'lower_bound';
		for (const row of manifest.tasks) {
			if (row.state === 'skipped') e.skipped += 1;
			if (row.state === 'answered') e.answeredRows += 1;
			e.attempts += row.attempts.length;
		}
	}
	return [...commands.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([command, e]) => ({
		id: `charges/${command}`,
		kind: 'charges',
		command,
		spent_usd: e.spent,
		skipped_tasks: e.skipped,
		unanswered_attempts: e.attempts - e.answeredRows,
		cost_state: e.cost_state,
	}));
}

export function answerRows(run: RunData): EvidenceRow[] {
	return dedupeRows([...packRows(run), ...listingRows(run), ...chargesRows(run)]);
}
