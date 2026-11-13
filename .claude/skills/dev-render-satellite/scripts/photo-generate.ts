#!/usr/bin/env bun
/**
 * Photo-generation producer CLI (photo-generate leaf, plan D1-D10).
 *
 * Reads the agent-authored plan 00-network/photo-generation-plan.json under
 * the network artifact root, prints {jobs, model, size, quality,
 * max_requests, plan_hash} and calls the OpenAI Images API only when
 * --approve equals the plan file's sha256. Each approved job saves the
 * returned JPEG bytes unchanged as 06-images/pages/<slug>/generated.jpg and
 * appends one attempt record to 00-network/photo-generation.json.
 *
 * Eligibility (design D5/D7): a job makes no call when its drop folder is
 * missing (refused before any call), when its latest provenance entry under
 * the same plan hash is `saved` with the same prompt and settings and a
 * sha256 equal to the file's current bytes, when its latest entry is
 * `uncertain` (reported possibly charged; needs a new plan approval), or when
 * two requests are already recorded under the same plan hash across runs.
 * Retry policy (design D6): 429, 5xx and pre-send network errors retry once
 * inside the 2-request bound with a structured warning; other 4xx never
 * retry; a timeout or socket error after send records `uncertain`, never
 * retries. The API key resolves lazily once after approval and never reaches
 * argv, output, error text or provenance.
 *
 * Usage:
 *   bun photo-generate.ts --network <id> [--approve <plan-hash>]
 */

import {
	existsSync,
	readFileSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import { networkArtifactRoot } from "../../../workspaces/seo/satellite-network/lib/network-paths";
import { redact, registerSecret, resolveSecret } from "../../_shared/libraries/secret-env";

const SKILL_DIR = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);

const IMAGES_URL = "https://api.openai.com/v1/images/generations";
const MODEL = "gpt-image-2.5-flare-2026-09-08";
const SIZE = "1536x1024";
const QUALITY = "medium";
const OUTPUT_FORMAT = "jpeg";
const MAX_REQUESTS_PER_JOB = 2;
const REQUEST_TIMEOUT_MS = 120_000;

const SETTINGS = {
	model: MODEL,
	size: SIZE,
	quality: QUALITY,
	n: 1,
	output_format: OUTPUT_FORMAT,
	timeout_ms: REQUEST_TIMEOUT_MS,
} as const;
const SETTINGS_KEY = JSON.stringify(SETTINGS);

const CONSTRAINTS =
	"Photorealistic photograph, 3:2 landscape. No visible face: people shown from behind, from the shoulders down, or as hands only. Treatment or equipment visible. No text, logos, brand names, watermarks or readable screens. Not presented as any actual clinic or staff.";
const TREATMENT_SENTENCE = "Treatment or equipment visible.";

export class PhotoGenHalt extends Error {
	readonly status?: number;
	readonly body?: string;
	readonly params?: Record<string, unknown>;
	/** params as a scalar: JSON.stringify(v, names[]) zeroes object props on Errors. */
	readonly params_text?: string;

	constructor(
		public readonly code: string,
		message: string,
		detail?: {
			status?: number;
			body?: string;
			params?: Record<string, unknown>;
		},
	) {
		super(message);
		this.name = "PhotoGenHalt";
		if (detail?.status !== undefined) this.status = detail.status;
		if (detail?.body !== undefined) this.body = detail.body;
		if (detail?.params !== undefined) {
			this.params = detail.params;
			this.params_text = JSON.stringify(detail.params);
		}
	}
}

export type FetchLike = (
	url: string,
	init?: {
		method?: string;
		headers?: HeadersInit;
		body?: string;
		signal?: AbortSignal;
	},
) => Promise<Response>;

export interface PhotoGenerateResult {
	jobs: number;
	model: string;
	size: string;
	quality: string;
	max_requests: number;
	plan_hash: string;
	ran: number;
	saved: number;
	skipped: number;
}

interface PlanJob {
	slug: string;
	subject: string;
	treatment_visible: boolean;
}

interface PlanSite {
	site_id: string;
	direction: string;
	jobs: PlanJob[];
	skipped: { slug: string; reason: string }[];
}

interface PlanFile {
	network_id: string;
	sites: PlanSite[];
}

interface ProvenanceAttempt {
	plan_hash: string;
	site: string;
	slug: string;
	file: string;
	model: string;
	prompt: string;
	settings: Record<string, unknown>;
	request_id: string | null;
	started_at: string;
	finished_at: string;
	outcome: "saved" | "failed" | "uncertain";
	usage?: unknown;
	sha256?: string;
	status?: number;
	error?: string;
}

interface ProvenanceDoc {
	_schema_version: "1.0.0";
	attempts: ProvenanceAttempt[];
}

interface JobSpec {
	site: string;
	slug: string;
	prompt: string;
	settingsKey: string;
	file: string;
}

type Outcome = "saved" | "failed" | "uncertain";

interface AttemptResult {
	outcome: Outcome;
	request_id: string | null;
	status?: number;
	error?: string;
	usage?: unknown;
	sha256?: string;
}

let planValidator:
	| { mtimeMs: number; size: number; validate: ValidateFunction }
	| null = null;

function planSchemaValidator(): ValidateFunction {
	const schemaPath = path.join(
		SKILL_DIR,
		"schemas",
		"photo-generation-plan.schema.json",
	);
	const { mtimeMs, size } = statSync(schemaPath);
	if (!planValidator || planValidator.mtimeMs !== mtimeMs || planValidator.size !== size) {
		planValidator = {
			mtimeMs,
			size,
			validate: new Ajv2020({ allErrors: true, strict: false }).compile(
				JSON.parse(readFileSync(schemaPath, "utf8")) as object,
			),
		};
	}
	return planValidator.validate;
}

const promptFor = (subject: string, direction: string, treatmentVisible: boolean): string => {
	const constraints = treatmentVisible
		? CONSTRAINTS
		: CONSTRAINTS.replace(`${TREATMENT_SENTENCE} `, "");
	return `${subject}. ${direction}. ${constraints}`;
};

function readPlan(planPath: string, networkId: string): { plan: PlanFile; planHash: string } {
	if (!existsSync(planPath)) {
		throw new PhotoGenHalt(
			"PHOTO_PLAN_INVALID",
			`no generation plan at ${planPath}`,
		);
	}
	const bytes = readFileSync(planPath);
	const planHash = sha256Hex(bytes);
	let plan: unknown;
	try {
		plan = JSON.parse(bytes.toString("utf8")) as unknown;
	} catch {
		throw new PhotoGenHalt(
			"PHOTO_PLAN_INVALID",
			`generation plan at ${planPath} is not JSON`,
		);
	}
	const validate = planSchemaValidator();
	if (!validate(plan)) {
		const findings = (validate.errors ?? [])
			.map((error) => `${error.instancePath || "/"} ${error.message}`)
			.join(", ");
		throw new PhotoGenHalt(
			"PHOTO_PLAN_INVALID",
			`generation plan at ${planPath}: ${findings}`,
		);
	}
	const parsed = plan as PlanFile;
	if (parsed.network_id !== networkId) {
		throw new PhotoGenHalt(
			"PHOTO_PLAN_INVALID",
			`generation plan network_id ${parsed.network_id} does not match --network ${networkId}`,
		);
	}
	return { plan: parsed, planHash };
}

function readProvenance(provenancePath: string): ProvenanceDoc {
	if (!existsSync(provenancePath)) return { _schema_version: "1.0.0", attempts: [] };
	let doc: unknown;
	try {
		doc = JSON.parse(readFileSync(provenancePath, "utf8")) as unknown;
	} catch {
		throw new PhotoGenHalt(
			"PHOTO_PROVENANCE_INVALID",
			`provenance file at ${provenancePath} is not JSON; stopping before any call`,
		);
	}
	const attempts = (doc as { attempts?: unknown }).attempts;
	if (!Array.isArray(attempts)) {
		throw new PhotoGenHalt(
			"PHOTO_PROVENANCE_INVALID",
			`provenance file at ${provenancePath} has no attempts array; stopping before any call`,
		);
	}
	return doc as ProvenanceDoc;
}

/** Latest attempt for this job under the same plan hash, and its request count. */
function jobHistory(
	doc: ProvenanceDoc,
	job: JobSpec,
	planHash: string,
): { latest: ProvenanceAttempt | undefined; count: number } {
	const mine = doc.attempts.filter(
		(attempt) =>
			attempt.plan_hash === planHash &&
			attempt.site === job.site &&
			attempt.slug === job.slug,
	);
	return { latest: mine.at(-1), count: mine.length };
}

const TRANSIENT_STATUSES = new Set<number>([429]);
const isTransientStatus = (status: number): boolean =>
	TRANSIENT_STATUSES.has(status) || status >= 500;

interface ApiCall {
	kind: "response" | "presend" | "postsend";
	response?: Response;
	text?: string;
	error?: Error;
}

/**
 * Codes that prove the connection never established, so the request could
 * not have been sent and is safe to retry. Every other fetch rejection —
 * including ECONNRESET/EPIPE/socket codes, which on a refused connect are
 * rare next to a plain post-send drop — is ambiguous about whether the POST
 * left the client and records uncertain, never retried (design D5/D6).
 */
const CONNECT_PHASE_CODES = new Set([
	"ECONNREFUSED",
	"ENOTFOUND",
	"EAI_AGAIN",
	"EHOSTUNREACH",
	"ENETUNREACH",
	"UND_ERR_CONNECT_TIMEOUT",
]);

/** Extract the transport code from a rejected fetch: cause.code (undici), error.code, or the message's leading token (Bun prints "ECONNRESET: ..." / Node "getaddrinfo ENOTFOUND ..."). */
function transportCode(error: Error): string | null {
	const cause = (error as { cause?: { code?: unknown } }).cause;
	if (typeof cause?.code === "string" && cause.code.length > 0) return cause.code;
	const own = (error as { code?: unknown }).code;
	if (typeof own === "string" && own.length > 0) return own;
	const leading = error.message.match(/^([A-Z_]+):/) ?? error.message.match(/\b(getaddrinfo\s+)?([A-Z][A-Z_]+)\b/);
	return leading ? (leading[2] ?? leading[1] ?? null) : null;
}

async function sendOnce(
	fetchImpl: FetchLike,
	key: string,
	prompt: string,
): Promise<ApiCall> {
	let response: Response;
	try {
		response = await fetchImpl(IMAGES_URL, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${key}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				model: MODEL,
				prompt,
				size: SIZE,
				quality: QUALITY,
				n: 1,
				output_format: OUTPUT_FORMAT,
			}),
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
		});
	} catch (error) {
		const err = error as Error;
		// AbortSignal.timeout rejection = timeout after the request left:
		// possibly charged, never retried (design D5).
		if (err.name === "AbortError" || err.name === "TimeoutError") {
			return { kind: "postsend", error: err };
		}
		const code = transportCode(err);
		if (code !== null && CONNECT_PHASE_CODES.has(code)) {
			return { kind: "presend", error: err };
		}
		return { kind: "postsend", error: err };
	}
	let text: string;
	try {
		text = await response.text();
	} catch (error) {
		return { kind: "postsend", response, error: error as Error };
	}
	return { kind: "response", response, text };
}

export interface PhotoGenerateOptions {
	network_id: string;
	approve?: string;
	networkRoot?: string;
	fetchImpl?: FetchLike;
	getKey?: () => string;
	warn?: (line: string) => void;
}

export async function runPhotoGenerate(
	options: PhotoGenerateOptions,
): Promise<PhotoGenerateResult> {
	const networkRoot = options.networkRoot ?? networkArtifactRoot(options.network_id);
	const planPath = path.join(networkRoot, "00-network", "photo-generation-plan.json");
	const provenancePath = path.join(networkRoot, "00-network", "photo-generation.json");
	const warn = options.warn ?? ((line: string) => console.warn(line));
	const { plan, planHash } = readPlan(planPath, options.network_id);

	const jobs: JobSpec[] = plan.sites.flatMap((site) =>
		site.jobs.map((job) => ({
			site: site.site_id,
			slug: job.slug,
			prompt: promptFor(job.subject, site.direction, job.treatment_visible),
			settingsKey: SETTINGS_KEY,
			file: path.join(
				networkRoot,
				site.site_id,
				"06-images",
				"pages",
				job.slug,
				"generated.jpg",
			),
		})),
	);
	const summary: PhotoGenerateResult = {
		jobs: jobs.length,
		model: MODEL,
		size: SIZE,
		quality: QUALITY,
		max_requests: MAX_REQUESTS_PER_JOB,
		plan_hash: planHash,
		ran: 0,
		saved: 0,
		skipped: 0,
	};

	if (options.approve === undefined) {
		console.log(JSON.stringify(summary));
		return summary;
	}
	if (options.approve !== planHash) {
		console.log(JSON.stringify(summary));
		throw new PhotoGenHalt(
			"PHOTO_APPROVAL_MISMATCH",
			`approval ${options.approve} does not match plan hash ${planHash}`,
		);
	}

	// Every named drop folder must exist before any call (design D3).
	for (const job of jobs) {
		if (!existsSync(path.dirname(job.file))) {
			throw new PhotoGenHalt(
				"PHOTO_DROP_FOLDER_MISSING",
				`site ${job.site} slug ${job.slug}: drop folder ${path.dirname(job.file)} does not exist; run the photo gate first`,
			);
		}
	}
	const provenance = readProvenance(provenancePath);

	// Eligibility before any call (design D5/D7): saved-match, uncertain and
	// the 2-request bound each skip without a request.
	const eligible: JobSpec[] = [];
	for (const job of jobs) {
		const { latest, count } = jobHistory(provenance, job, planHash);
		if (count >= MAX_REQUESTS_PER_JOB) {
			summary.skipped += 1;
			continue;
		}
		if (
			latest?.outcome === "saved" &&
			latest.prompt === job.prompt &&
			JSON.stringify(latest.settings) === job.settingsKey &&
			existsSync(job.file) &&
			latest.sha256 === sha256Hex(readFileSync(job.file))
		) {
			summary.skipped += 1;
			continue;
		}
		if (latest?.outcome === "uncertain") {
			summary.skipped += 1;
			warn(
				JSON.stringify({
					warn: "uncertain_job",
					site: job.site,
					slug: job.slug,
					note: "last attempt uncertain, possibly charged; needs a new plan approval",
				}),
			);
			continue;
		}
		eligible.push(job);
	}
	if (eligible.length === 0) {
		console.log(JSON.stringify(summary));
		return summary;
	}

	const getKey = options.getKey ?? (() => resolveSecret("OPENAI_API_KEY"));
	const key = getKey();
	registerSecret(key);
	const fetchImpl = options.fetchImpl ?? (fetch as unknown as FetchLike);

	const failures: Array<{ job: JobSpec; result: AttemptResult }> = [];
	const record = (
		job: JobSpec,
		attempt: Omit<
			ProvenanceAttempt,
			"plan_hash" | "site" | "slug" | "file" | "model" | "prompt" | "settings"
		>,
	): void => {
		provenance.attempts.push({
			plan_hash: planHash,
			site: job.site,
			slug: job.slug,
			file: job.file,
			model: MODEL,
			prompt: job.prompt,
			settings: { ...SETTINGS },
			...attempt,
		});
		// The JPEG write precedes every saved record; provenance rewrites
		// whole after each attempt (design D7).
		writeFileSync(provenancePath, JSON.stringify(provenance, null, 2) + "\n");
	};
	for (const job of eligible) {
		let spent = jobHistory(provenance, job, planHash).count;
		let done = false;
		while (!done && spent < MAX_REQUESTS_PER_JOB) {
			const startedAt = new Date().toISOString();
			const call = await sendOnce(fetchImpl, key, job.prompt);
			const finishedAt = new Date().toISOString();
			spent += 1;
			summary.ran += 1;
			done = true;
			if (call.kind === "response" && call.response?.ok) {
				let result: AttemptResult = {
					outcome: "uncertain",
					request_id: call.response.headers.get("x-request-id"),
					status: call.response.status,
					error: "unparseable response body",
				};
				try {
					const body = JSON.parse(call.text ?? "") as {
						data?: { b64_json?: string }[];
						usage?: unknown;
					};
					const b64 = body.data?.[0]?.b64_json;
					if (typeof b64 === "string") {
						const bytes = Buffer.from(b64, "base64");
						writeFileSync(job.file, bytes);
						result = {
							outcome: "saved",
							request_id: call.response.headers.get("x-request-id"),
							status: call.response.status,
							usage: body.usage,
							sha256: sha256Hex(bytes),
						};
					} else {
						result.error = "response holds no data[0].b64_json";
					}
				} catch {
					// unparseable body keeps the uncertain result above
				}
				record(job, {
					request_id: result.request_id,
					started_at: startedAt,
					finished_at: finishedAt,
					outcome: result.outcome,
					...(result.usage === undefined ? {} : { usage: result.usage }),
					...(result.sha256 === undefined ? {} : { sha256: result.sha256 }),
					...(result.status === undefined ? {} : { status: result.status }),
					...(result.error === undefined ? {} : { error: redact(result.error) }),
				});
				if (result.outcome === "saved") summary.saved += 1;
				else failures.push({ job, result });
			} else if (call.kind === "response" && call.response) {
				const status = call.response.status;
				const requestId = call.response.headers.get("x-request-id");
				const errorBody = call.text ?? "";
				const retried = isTransientStatus(status) && spent < MAX_REQUESTS_PER_JOB;
				if (retried) {
					done = false;
					warn(
						JSON.stringify({
							warn: "transient",
							status,
							request_id: requestId,
						}),
					);
				}
				const result: AttemptResult = {
					outcome: "failed",
					request_id: requestId,
					status,
					error: errorBody,
				};
				record(job, {
					request_id: requestId,
					started_at: startedAt,
					finished_at: finishedAt,
					outcome: "failed",
					status,
					error: redact(errorBody),
				});
				if (!retried) failures.push({ job, result });
			} else if (call.kind === "presend") {
				const message = call.error?.message ?? "network error";
				const retried = spent < MAX_REQUESTS_PER_JOB;
				if (retried) {
					done = false;
					warn(JSON.stringify({ warn: "transient", error: message }));
				}
				const result: AttemptResult = {
					outcome: "failed",
					request_id: null,
					error: message,
				};
				record(job, {
					request_id: null,
					started_at: startedAt,
					finished_at: finishedAt,
					outcome: "failed",
					error: redact(message),
				});
				if (!retried) failures.push({ job, result });
			} else {
				const result: AttemptResult = {
					outcome: "uncertain",
					request_id: call.response?.headers.get("x-request-id") ?? null,
					status: call.response?.status,
					error: call.error?.message ?? "post-send failure",
				};
				record(job, {
					request_id: result.request_id,
					started_at: startedAt,
					finished_at: finishedAt,
					outcome: "uncertain",
					...(result.status === undefined ? {} : { status: result.status }),
					...(result.error === undefined ? {} : { error: redact(result.error) }),
				});
				failures.push({ job, result });
			}
		}
	}
	console.log(JSON.stringify(summary));
	if (failures.length === 0) return summary;
	const last = failures.at(-1) as (typeof failures)[number];
	const uncertain = failures.some((failure) => failure.result.outcome === "uncertain");
	throw new PhotoGenHalt(
		"PHOTO_JOB_FAILED",
		`site ${last.job.site} slug ${last.job.slug}: generation ${last.result.outcome}` +
			(last.result.status === undefined ? "" : ` status ${last.result.status}`) +
			(uncertain ? "; at least one attempt uncertain, possibly charged" : "") +
			(last.result.error === undefined ? "" : `: ${redact(last.result.error).slice(0, 600)}`),
		{
			status: last.result.status,
			body: last.result.error === undefined ? undefined : redact(last.result.error),
			params: {
				url: IMAGES_URL,
				model: MODEL,
				size: SIZE,
				quality: QUALITY,
				n: 1,
				output_format: OUTPUT_FORMAT,
				prompt: last.job.prompt,
			},
		},
	);
}

// ---------- CLI ----------

function usage(): never {
	console.error(
		"usage: photo-generate.ts --network <id> [--approve <plan-hash>]",
	);
	process.exit(2);
}

async function main(): Promise<number> {
	const args = process.argv.slice(2);
	let networkId = "";
	let approve: string | undefined;
	for (let index = 0; index < args.length; index += 1) {
		const arg = args[index] as string;
		if (arg === "--network") {
			index += 1;
			networkId = args[index] ?? "";
		} else if (arg === "--approve") {
			index += 1;
			approve = args[index];
		} else usage();
	}
	if (networkId.length === 0) usage();
	try {
		await runPhotoGenerate({ network_id: networkId, approve });
		return 0;
	} catch (error) {
		if (error instanceof PhotoGenHalt) {
			console.error(`HALT ${error.code}: ${error.message}`);
			if (error.code === "PHOTO_JOB_FAILED") {
				console.error(redact(JSON.stringify({ params: error.params, status: error.status, body: error.body })));
			}
			return 1;
		}
		throw error;
	}
}

if (import.meta.main) {
	process.exitCode = await main();
}
