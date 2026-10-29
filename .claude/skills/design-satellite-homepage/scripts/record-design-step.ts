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
 *   bun record-design-step.ts --handoff <path> --step <plan|design|repair|display-copy>
 *                             --site <id|-> --revision <n|null> [--network <id>]
 *
 * The log lands at <network_root>/00-network/homepage-design-log.jsonl when
 * --network is given, else at DESIGN_LOG_PATH. Exit 2 on usage errors; exit 1
 * when the handoff has no effort-evidence record.
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { normalizeRepoRelative, specPath } from '../../../hooks/infrastructure/paths';
import { networkArtifactRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { assistantUsage } from '../../../workflow/scripts/lib/satellite-trial';

// $/M-token rates; models outside the table contribute 0 and warn on stderr
// rather than recording a wrong price.
const PRICE_PER_MTOKEN: Record<string, { input: number; output: number }> = {
	'claude-opus-5-5': { input: 15, output: 75 },
	'claude-sonnet-5-5': { input: 3, output: 15 },
};

const STEPS = new Set(['plan', 'design', 'repair', 'display-copy']);

function usage(): never {
	console.error('usage: bun record-design-step.ts --handoff <path> --step <plan|design|repair|display-copy> --site <id|-> --revision <n|null> [--network <id>]');
	process.exit(2);
}

function parseArgs(): { handoff: string; step: string; site: string; revision: number | null; network: string | null } {
	const args = process.argv.slice(2);
	const flags: Record<string, string> = {};
	for (let index = 0; index < args.length; index += 2) {
		if (!args[index].startsWith('--') || args[index + 1] === undefined) usage();
		flags[args[index].slice(2)] = args[index + 1];
	}
	const { handoff, step, site, revision, network, ...extra } = flags;
	if (handoff === undefined || step === undefined || site === undefined || revision === undefined) usage();
	if (Object.keys(extra).length > 0) usage();
	if (!STEPS.has(step)) usage();
	if (revision !== 'null' && !/^\d+$/.test(revision)) usage();
	return {
		handoff,
		step,
		site,
		revision: revision === 'null' ? null : Number.parseInt(revision, 10),
		network: network ?? null,
	};
}

const { handoff, step, site, revision, network } = parseArgs();

const logPath = network !== null
	? join(networkArtifactRoot(network), '00-network', 'homepage-design-log.jsonl')
	: process.env.DESIGN_LOG_PATH;
if (logPath === undefined) {
	console.error('no log destination: pass --network <id> or set DESIGN_LOG_PATH');
	process.exit(2);
}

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
