// Checks one run's fix-list.json against its evidence.json and renders
// fix-list.md: the contracts' header lines first (organic rank not measured,
// keyword run volumes as recorded, per-office search point/device/depth,
// charges rows), then the items grouped by group. Function checks only -
// cited row ids exist, group is one of pack|page|facts, sources non-empty,
// reason not blank. Zero items is valid; wording, length and count are never
// judged.
//
// Usage: bun finalize-fix-list.ts --run <run>
// Exit 1 `finalize-fix-list: <CODE>: <detail>` naming the item; exit 2 on usage.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import type { ChargeRow } from './evidence/answers';
import type { EvidenceRow, RunInputs, RunPlan } from './evidence/load';

export class FinalizeError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'FinalizeError';
	}
}

function refuse(code: string, detail: string): never {
	throw new FinalizeError(`${code}: ${detail}`);
}

export interface FixItem {
	id: string;
	group: 'pack' | 'page' | 'facts';
	change: string;
	reason: string;
	sources: string[];
}

interface FixListFile {
	items: FixItem[];
}

function readJson<T>(file: string, missingCode: string): T {
	if (!existsSync(file)) refuse(missingCode, file);
	try {
		return JSON.parse(readFileSync(file, 'utf8')) as T;
	} catch (error) {
		if (error instanceof FinalizeError) throw error;
		refuse('INVALID_JSON', `${file}: ${(error as Error).message}`);
	}
	throw new Error('unreachable');
}

const GROUPS = ['pack', 'page', 'facts'] as const;
const GROUP_ORDER: Record<string, number> = { pack: 0, page: 1, facts: 2 };

function checkItems(items: unknown, rowIds: Set<string>): FixItem[] {
	if (!Array.isArray(items)) refuse('INVALID_ITEMS', 'items is not an array');
	return (items as Record<string, unknown>[]).map((item, index) => {
		const id = typeof item.id === 'string' && item.id.trim() !== '' ? item.id : `item ${index}`;
		if (!GROUPS.includes(item.group as (typeof GROUPS)[number])) {
			refuse('INVALID_GROUP', `${id}: group ${String(item.group)} outside pack|page|facts`);
		}
		if (typeof item.reason !== 'string' || item.reason.trim() === '') {
			refuse('BLANK_REASON', `${id}: reason is blank`);
		}
		if (!Array.isArray(item.sources) || item.sources.length === 0) {
			refuse('EMPTY_SOURCES', `${id}: sources is empty`);
		}
		for (const source of item.sources as unknown[]) {
			if (typeof source !== 'string' || !rowIds.has(source)) {
				refuse('UNKNOWN_SOURCE', `${id} -> ${String(source)}: no evidence row carries this id`);
			}
		}
		return {
			id,
			group: item.group as FixItem['group'],
			change: typeof item.change === 'string' ? item.change : String(item.change ?? ''),
			reason: item.reason as string,
			sources: item.sources as string[],
		};
	});
}

function header(runDir: string, charges: ChargeRow[]): string[] {
	const inputs: RunInputs = readJson<RunInputs>(join(runDir, 'inputs.json'), 'MISSING_INPUT');
	const plan: RunPlan = readJson<RunPlan>(join(runDir, 'plan.json'), 'MISSING_INPUT');
	const serpTasks = readJson<Record<string, unknown>[]>(join(runDir, 'tasks', 'serp.json'), 'MISSING_TASKS');
	const search = (() => {
		const task = serpTasks[0];
		if (task === undefined) refuse('INVALID_TASKS', 'tasks/serp.json holds no task');
		return { device: String(task.device), depth: String(task.depth) };
	})();
	const lines = [
		'# Live-site audit fix list',
		'',
		'Organic rank is not measured; arch-extract-competition-data is the route that reads it.',
		`Keyword run ${inputs.keyword_run}: volumes are as recorded, not re-measured.`,
	];
	for (const office of plan.offices) {
		lines.push(`Search point ${office.read_place}, device ${search.device}, depth: ${search.depth}.`);
	}
	for (const charge of charges) {
		lines.push(
			`charges/${charge.command}: spent $${Number(charge.spent_usd.toFixed(6))}, skipped ${charge.skipped_tasks}, unanswered attempts ${charge.unanswered_attempts}, cost ${charge.cost_state}.`,
		);
	}
	lines.push('');
	return lines;
}

export function finalizeFixList(runDir: string): { file: string; items: FixItem[] } {
	const evidence = readJson<{ rows: EvidenceRow[] }>(join(runDir, 'evidence.json'), 'MISSING_EVIDENCE');
	const rowIds = new Set(evidence.rows.map((row) => row.id));
	const list = readJson<FixListFile>(join(runDir, 'fix-list.json'), 'MISSING_FIX_LIST');
	const items = checkItems(list.items, rowIds);

	const charges: ChargeRow[] = evidence.rows.filter((row): row is ChargeRow => row.kind === 'charges');
	const lines: string[] = header(runDir, charges);
	for (const group of GROUPS) {
		const grouped = items.filter((item) => item.group === group);
		if (grouped.length === 0) continue;
		lines.push(`## ${group}`);
		lines.push('');
		for (const item of grouped) {
			lines.push(`- **${item.id}** ${item.change} (${item.reason}; sources: ${item.sources.join(', ')})`);
		}
		lines.push('');
	}
	if (items.length === 0) lines.push('No items.');
	const file = join(runDir, 'fix-list.md');
	writeFileSync(file, `${lines.join('\n')}\n`);
	return { file, items };
}

if (import.meta.main) {
	const values = (() => {
		try {
			return parseArgs({ options: { run: { type: 'string' } }, strict: true }).values;
		} catch (error) {
			console.error(`finalize-fix-list: usage: ${(error as Error).message}; expected --run <dir>`);
			process.exit(2);
		}
	})();
	if (typeof values.run !== 'string') {
		console.error('finalize-fix-list: usage: missing --run <dir>');
		process.exit(2);
	}
	try {
		const { file, items } = finalizeFixList(values.run);
		console.log(`fix-list: ${items.length} items -> ${file}`);
	} catch (error) {
		if (error instanceof FinalizeError) {
			console.error(`finalize-fix-list: ${error.message}`);
			process.exit(1);
		}
		throw error;
	}
}
