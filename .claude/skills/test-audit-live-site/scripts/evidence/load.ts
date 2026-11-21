// Reads one live-site-audit run folder into typed surfaces for the evidence
// row builders. Missing plan.json/inputs.json refuse; absent answers/ or
// pages/index.json read as empty (a run may have pulled nothing yet).

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export type RowValue =
	| string
	| number
	| boolean
	| null
	| RowValue[]
	| { [key: string]: RowValue };

export interface EvidenceRow {
	id: string;
	kind: string;
	[key: string]: RowValue;
}

export class BuildEvidenceError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'BuildEvidenceError';
	}
}

export function refuse(code: string, detail: string): never {
	throw new BuildEvidenceError(`${code}: ${detail}`);
}

export interface ManifestAttempt {
	time?: string;
	cost: number | null;
	http_status?: number;
	task_status?: number;
	error?: string;
}

export interface ManifestTaskRow {
	task: Record<string, unknown>;
	endpoint: string;
	fingerprint: string;
	file?: string;
	state: string;
	time?: string;
	cost: number | null;
	attempts: ManifestAttempt[];
	error?: string;
	reused?: boolean;
}

export interface Manifest {
	totals: {
		spent: number;
		highest_single_cost: number | null;
		cost_state: 'exact' | 'lower_bound';
	};
	tasks: ManifestTaskRow[];
}

export interface OfficePlan {
	office: string;
	read_place: string;
	location_code: number;
	place_id: string;
	homepage_term: string;
}

export interface ServiceRowPlan {
	office: string;
	service: string;
	head_term: string;
	volume: number | null;
}

export interface RoutePlan {
	route: string;
	keyword: string;
	services: string[];
	office: string | null;
	status: string;
}

export interface PackTask {
	term: string;
	office: string;
	location_code: number;
}

export interface RunPlan {
	language_code: string;
	offices: OfficePlan[];
	service_rows: ServiceRowPlan[];
	routes: RoutePlan[];
	pack_tasks: PackTask[];
	fetch_list: string[];
	commands: Record<string, unknown>;
}

export interface RunInputs {
	site: string;
	keyword_run: string;
	ia_run: string;
	business: string;
	serp_list: string;
}

export interface PageIndexRow {
	requested_url: string;
	final_url: string | null;
	status: number | null;
	content_type: string | null;
	captured_at: string;
	file: string | null;
	error?: string;
}

export interface RunData {
	runDir: string;
	inputs: RunInputs;
	plan: RunPlan;
	pages: PageIndexRow[];
	manifests: { file: string; manifest: Manifest }[];
}

function readJsonFile<T>(file: string): T {
	let raw: string;
	try {
		raw = readFileSync(file, 'utf8');
	} catch {
		refuse('MISSING_INPUT', file);
	}
	try {
		return JSON.parse(raw) as T;
	} catch (error) {
		refuse('INVALID_INPUT', `${file}: ${(error as Error).message}`);
	}
	throw new Error('unreachable');
}

export function readJsonOptional<T>(file: string): T | null {
	if (!existsSync(file)) return null;
	try {
		return JSON.parse(readFileSync(file, 'utf8')) as T;
	} catch (error) {
		refuse('INVALID_INPUT', `${file}: ${(error as Error).message}`);
	}
	throw new Error('unreachable');
}

export function loadRun(runDir: string): RunData {
	const inputs = readJsonFile<RunInputs>(join(runDir, 'inputs.json'));
	const plan = readJsonFile<RunPlan>(join(runDir, 'plan.json'));
	const pages = readJsonOptional<PageIndexRow[]>(join(runDir, 'pages', 'index.json')) ?? [];
	const answersDir = join(runDir, 'answers');
	const manifests = (existsSync(answersDir) ? readdirSync(answersDir) : [])
		.filter((file) => /^manifest-.*\.json$/.test(file))
		.sort()
		.map((file) => ({ file, manifest: readJsonFile<Manifest>(join(answersDir, file)) }));
	return { runDir, inputs, plan, pages, manifests };
}

// One task slug usable inside an id: lowercase, runs of non-alphanumerics to -.
export function slug(text: string): string {
	return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

// The answer body a manifest row points at. Answered and reused rows both
// carry `file`; a missing file or other state returns null so the caller can
// treat the task as unanswered.
export function answerBody(
	run: RunData,
	row: ManifestTaskRow,
): Record<string, unknown> | null {
	if ((row.state !== 'answered' && row.state !== 'reused') || typeof row.file !== 'string') {
		return null;
	}
	return readJsonOptional<Record<string, unknown>>(join(run.runDir, 'answers', row.file));
}

// Rows with a colliding id carry identical inputs; suffix them deterministically.
export function dedupeRows(rows: EvidenceRow[]): EvidenceRow[] {
	const seen = new Map<string, number>();
	for (const row of rows) {
		const count = seen.get(row.id) ?? 0;
		seen.set(row.id, count + 1);
		if (count > 0) row.id = `${row.id}#${count + 1}`;
	}
	return rows;
}
