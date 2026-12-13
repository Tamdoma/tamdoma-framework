#!/usr/bin/env bun
/**
 * Design-step spend/time log (plan D9, note N6).
 *
 * Resolves the latest effort-evidence record for the handoff, reads elapsed
 * from the matching attempt_records entry in hook state, prices the agent
 * transcript's per-model token usage with the in-file $/M-token table, and
 * appends one JSONL row to the design log.
 *
 * Usage:
 *   bun record-design-step.ts --handoff <path>
 *
 * The handoff supplies everything else: the log lands at
 * <network_root>/00-network/homepage-design-log.jsonl for inputs.network_id,
 * and the step/site/revision row values classify from the handoff itself —
 * route network-plan → plan, skill write-satellite-content → display-copy,
 * inputs.repair present → repair, else design. Exit 2 on usage errors; exit 1
 * on a malformed handoff naming the missing field or when the handoff has no
 * effort-evidence record.
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { normalizeRepoRelative, specPath } from '../../../hooks/infrastructure/paths';
import { networkArtifactRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
type Json = Record<string, unknown>;
type TokenUsage = Record<string, { inputTokens: number; outputTokens: number }>;

const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

// Per-model token sums of assistant messages, one count per message id
// (stream-json and transcripts repeat a message once per content block).
// Copied from workflow/scripts/lib/satellite-trial.ts, which the release
// does not ship; this step ships, so its helper lives here.
function assistantUsage(lines: Json[]): TokenUsage {
	const byId = new Map<string, { model: string; input: number; output: number }>();
	lines.forEach((line: Json, i: number) => {
		const message = line.message;
		if (line.type !== 'assistant' || !isRecord(message) || !isRecord(message.usage) || typeof message.model !== 'string') return;
		const id = typeof message.id === 'string' ? message.id : 'line-' + i;
		const input = typeof message.usage.input_tokens === 'number' ? message.usage.input_tokens : 0;
		const output = typeof message.usage.output_tokens === 'number' ? message.usage.output_tokens : 0;
		byId.set(id, { model: message.model, input, output });
	});
	return [...byId.values()].reduce((acc: TokenUsage, m) => {
		const prev = acc[m.model] ?? { inputTokens: 0, outputTokens: 0 };
		return { ...acc, [m.model]: { inputTokens: prev.inputTokens + m.input, outputTokens: prev.outputTokens + m.output } };
	}, {});
}

// $/M-token rates; models outside the table contribute 0 and warn on stderr
// rather than recording a wrong price.
const PRICE_PER_MTOKEN: Record<string, { input: number; output: number }> = {
	'claude-opus-5-5': { input: 15, output: 75 },
	'claude-sonnet-5-5': { input: 3, output: 15 },
};

function usage(): never {
	console.error('usage: bun record-design-step.ts --handoff <path>');
	process.exit(2);
}

function parseArgs(): { handoff: string } {
	const args = process.argv.slice(2);
	if (args.length !== 2 || args[0] !== '--handoff') usage();
	return { handoff: args[1] };
}

const { handoff } = parseArgs();

function malformed(message: string): never {
	console.error(message);
	process.exit(1);
}

interface HandoffDoc {
	id?: unknown;
	route?: unknown;
	skill?: unknown;
	inputs?: { network_id?: unknown; repair?: unknown };
	work?: { items?: { unit_id?: unknown }[] };
}

function readHandoff(path: string): HandoffDoc {
	let raw: string;
	try {
		raw = readFileSync(path, 'utf8');
	} catch (error) {
		malformed('handoff unreadable: ' + path + ': ' + (error instanceof Error ? error.message : String(error)));
	}
	try {
		const parsed: unknown = JSON.parse(raw);
		if (typeof parsed !== 'object' || parsed === null) return {};
		return parsed as HandoffDoc;
	} catch (error) {
		malformed('handoff is not JSON: ' + path + ': ' + (error instanceof Error ? error.message : String(error)));
	}
}

const doc = readHandoff(handoff);

const networkId = doc.inputs?.network_id;
if (typeof networkId !== 'string' || networkId === '') {
	malformed('handoff missing inputs.network_id: ' + handoff);
}
const unitId = doc.work?.items?.[0]?.unit_id;
if (typeof unitId !== 'string' || unitId === '') {
	malformed('handoff missing work.items[0].unit_id: ' + handoff);
}

let step: 'plan' | 'design' | 'repair' | 'display-copy';
let site: string;
let revision: number | null;
if (doc.route === 'network-plan') {
	step = 'plan';
	site = 'network-plan';
	revision = null;
} else if (doc.skill === 'write-satellite-content') {
	step = 'display-copy';
	site = unitId;
	revision = null;
} else {
	step = doc.inputs?.repair !== undefined ? 'repair' : 'design';
	site = unitId;
	const tail = /-c\d+-r(\d+)$/.exec(String(doc.id ?? ''));
	if (tail === null) {
		malformed('handoff id lacks the -c<cycle>-r<n> tail: ' + String(doc.id ?? '') + ' in ' + handoff);
	}
	revision = Number.parseInt(tail[1], 10);
}

const logPath = join(networkArtifactRoot(networkId), '00-network', 'homepage-design-log.jsonl');

interface EvidenceRecord {
	handoff_path?: string | null;
	session_id?: string;
	transcript_path?: string | null;
	agent_id?: string | null;
	dispatch_id?: string;
}

const evidencePath = specPath('orchestrator', 'effort-evidence.jsonl');
const evidenceLines = existsSync(evidencePath)
	? readFileSync(evidencePath, 'utf8').split('\n').filter((line) => line.trim() !== '')
	: [];
const normalizedArg = normalizeRepoRelative(handoff);
const argBasename = basename(handoff);
const matches = (recordPath: string | null | undefined): boolean =>
	recordPath !== null && recordPath !== undefined
	&& (recordPath === handoff || normalizeRepoRelative(recordPath) === normalizedArg || basename(recordPath) === argBasename);
const evidence = evidenceLines
	.map((line) => JSON.parse(line) as EvidenceRecord)
	.filter((record) => matches(record.handoff_path))
	.pop();
if (evidence === undefined) {
	console.error('no effort-evidence record for handoff ' + handoff + ' in ' + evidencePath);
	process.exit(1);
}

let elapsed_ms: number | null = null;
const hookStatePath = specPath('orchestrator', '.hook-state.json');
if (existsSync(hookStatePath)) {
	interface TimedRecord { handoff_path?: string; opened_at?: number; completed_at?: number }
	const state = JSON.parse(readFileSync(hookStatePath, 'utf8')) as {
		skill_dispatches?: Record<string, TimedRecord>;
		attempt_records?: Record<string, TimedRecord>;
	};
	const latest = (records: TimedRecord[]): TimedRecord | undefined => records
		.filter((record) => matches(record.handoff_path))
		.reduce<TimedRecord | undefined>(
			(best, record) => best === undefined || (record.opened_at ?? Number.NEGATIVE_INFINITY) > (best.opened_at ?? Number.NEGATIVE_INFINITY) ? record : best,
			undefined);
	const record = latest(Object.values(state.skill_dispatches ?? {})) ?? latest(Object.values(state.attempt_records ?? {}));
	if (record !== undefined && typeof record.opened_at === 'number' && typeof record.completed_at === 'number') {
		elapsed_ms = record.completed_at - record.opened_at;
	}
}

let total_cost_usd = 0;
if (typeof evidence.transcript_path === 'string' && existsSync(evidence.transcript_path)) {
	const lines = readFileSync(evidence.transcript_path, 'utf8')
		.split('\n')
		.filter((line) => line.trim() !== '')
		.map((line) => JSON.parse(line) as Record<string, unknown>);
	const usageByModel = assistantUsage(lines);
	for (const [model, usageForModel] of Object.entries(usageByModel)) {
		const price = PRICE_PER_MTOKEN[model];
		if (price === undefined) {
			console.error('warning: no price table entry for model ' + model + ', contributing 0');
			continue;
		}
		total_cost_usd += (usageForModel.inputTokens * price.input + usageForModel.outputTokens * price.output) / 1_000_000;
	}
}

mkdirSync(dirname(logPath), { recursive: true });
appendFileSync(logPath, JSON.stringify({
	site,
	step,
	revision,
	total_cost_usd: Math.round(total_cost_usd * 1_000_000) / 1_000_000,
	elapsed_ms,
	session_id: evidence.session_id ?? null,
	agent_id: evidence.agent_id ?? null,
	handoff_path: normalizeRepoRelative(handoff),
}) + '\n');
