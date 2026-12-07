/**
 * Criterion tests for the photo-generate CLI (photo-generate brief): the
 * approved run saves unchanged JPEG bytes and writes provenance (criterion 1,
 * CLI half), the approval gate prints the plan summary and makes no call
 * (criterion 2), resume semantics skip saved jobs and refuse uncertain or
 * request-capped jobs (criterion 3), retry and error policy (criterion 4),
 * and the fixed request shape with the recorded constraint block
 * (criterion 5). Criterion 1's gate half lives in photo-gate.test.ts.
 *
 * Each test activates a minimal artifact root (temp dir as
 * CLAUDE_PROJECT_DIR holding seo/satellite-network/<id>/00-network plus the
 * plan's drop folders); no fixture sites are built. fetch is injected and
 * replays the two P3 recordings byte-for-byte with their recorded
 * x-request-id headers; error responses are hand-built negative inputs.
 */

import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { createServer } from "node:http";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sha256 } from "./fixture-ctx";
import { resetRepoRootCache } from "../../_shared/libraries/repo-paths";
import {
	runPhotoGenerate,
	PhotoGenHalt,
	type FetchLike,
	type PhotoGenerateResult,
} from "../scripts/photo-generate";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const FIXTURES = join(HERE, "fixtures", "photo-generate");
const NETWORK = "photo-generate-test";
const KEY = "sk-photo-generate-test-key";

const SITE_01_REQUEST_ID = "req_0777b128fe8f4f5993d2efdccbd006cb";
const SITE_02_REQUEST_ID = "req_c4693543a93247bca024804c39a709b1";

const P3_SUBJECT =
	"A hyaluronic acid lip filler treatment in progress: gloved hands of a practitioner holding a fine syringe near the lips of a reclining client, sterile tray with gauze nearby";
const P3_DIRECTION =
	"Soft morning window light, warm neutral palette of cream and sand, close framing, shallow depth of field, calm mood";
/** The P3-recorded constraint block; the CLI's constant must equal it. */
const P3_CONSTRAINTS =
	"Photorealistic photograph, 3:2 landscape. No visible face: people shown from behind, from the shoulders down, or as hands only. Treatment or equipment visible. No text, logos, brand names, watermarks or readable screens. Not presented as any actual clinic or staff.";

interface PlanJob {
	slug: string;
	subject: string;
	treatment_visible: boolean;
}

interface PlanFile {
	network_id: string;
	sites: {
		site_id: string;
		direction: string;
		jobs: PlanJob[];
		skipped: { slug: string; reason: string }[];
	}[];
}

const fixtureBody = (name: string): string =>
	readFileSync(join(FIXTURES, name), "utf8");

const fixtureJpegBytes = (name: string): Buffer =>
	Buffer.from(
		(JSON.parse(fixtureBody(name)) as { data: { b64_json: string }[] })
			.data[0]?.b64_json ?? "",
		"base64",
	);

interface FetchCall {
	url: string;
	method: string;
	body: Record<string, unknown>;
	authorization: string;
}

/** A Response carrying the recorded body and the recorded x-request-id. */
function recordedResponse(name: string, requestId: string): Response {
	return new Response(fixtureBody(name), {
		status: 200,
		headers: {
			"content-type": "application/json",
			"x-request-id": requestId,
		},
	});
}

/** A fetchImpl recording each request and replaying scripted responses. */
function scriptedFetch(
	steps: Array<Response | (() => Response) | Error | (() => Error)>,
): { fetchImpl: FetchLike; calls: FetchCall[] } {
	const calls: FetchCall[] = [];
	let index = 0;
	const fetchImpl: FetchLike = async (url, init) => {
		calls.push({
			url: String(url),
			method: init?.method ?? "GET",
			body:
				typeof init?.body === "string"
					? (JSON.parse(init.body) as Record<string, unknown>)
					: {},
			authorization:
				(new Headers(init?.headers).get("authorization") as string) ?? "",
		});
		const step = steps[Math.min(index, steps.length - 1)] as
			| Response
			| (() => Response)
			| Error
			| (() => Error);
		index += 1;
		const value = typeof step === "function" ? step() : step;
		if (value instanceof Error) throw value;
		return value;
	};
	return { fetchImpl, calls };
}

// ---------- fixture root ----------

let root: string;
let networkRoot: string;

const netDir = (rel: string): string => join(networkRoot, rel);
const planPath = (): string => netDir("00-network/photo-generation-plan.json");
const provenancePath = (): string => netDir("00-network/photo-generation.json");
const generatedPath = (siteId: string, slug: string): string =>
	netDir(`${siteId}/06-images/pages/${slug}/generated.jpg`);

/**
 * Write the plan file and create every job's drop folder unless
 * omitFoldersFor lists job slugs that stay folderless.
 */
function writePlan(plan: PlanFile, omitFoldersFor: string[] = []): string {
	for (const site of plan.sites) {
		for (const job of site.jobs) {
			if (omitFoldersFor.includes(job.slug)) continue;
			mkdirSync(netDir(`${site.site_id}/06-images/pages/${job.slug}`), {
				recursive: true,
			});
		}
	}
	writeFileSync(planPath(), JSON.stringify(plan, null, 2) + "\n");
	return sha256(readFileSync(planPath()));
}

interface ProvenanceDoc {
	_schema_version: string;
	attempts: ProvenanceAttempt[];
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

const provenance = (): ProvenanceDoc =>
	JSON.parse(readFileSync(provenancePath(), "utf8")) as ProvenanceDoc;

const runOptions = (
	approveHash: string | undefined,
	fetchImpl: FetchLike,
): {
	network_id: string;
	approve?: string;
	fetchImpl: FetchLike;
	getKey: () => string;
	warn: (line: string) => void;
} => ({
	network_id: NETWORK,
	approve: approveHash,
	fetchImpl,
	getKey: () => KEY,
	warn: (line: string) => {
		warnings.push(line);
	},
});

let warnings: string[] = [];

const P3_PLAN: PlanFile = {
	network_id: NETWORK,
	sites: [
		{
			site_id: "site-01",
			direction: P3_DIRECTION,
			jobs: [
				{ slug: "lip-filler", subject: P3_SUBJECT, treatment_visible: true },
			],
			skipped: [
				{ slug: "thank-you", reason: "kind thank_you holds no photo need" },
			],
		},
	],
};

beforeAll(() => {
	root = mkdtempSync(join(tmpdir(), "photo-generate-test-"));
	process.env.CLAUDE_PROJECT_DIR = root;
	resetRepoRootCache();
	networkRoot = join(root, "seo", "satellite-network", NETWORK);
	mkdirSync(netDir("00-network"), { recursive: true });
});

/** Reset the network artifact root so state never crosses tests. */
beforeEach(() => {
	rmSync(networkRoot, { recursive: true, force: true });
	mkdirSync(netDir("00-network"), { recursive: true });
	warnings = [];
});

afterAll(() => {
	delete process.env.CLAUDE_PROJECT_DIR;
	resetRepoRootCache();
	process.chdir(REPO);
	rmSync(root, { recursive: true, force: true });
});

// ---------- criterion 1: approved run saves bytes + provenance ----------

test("criterion 1: an approved run saves the recorded JPEG bytes unchanged and writes one provenance entry per attempt", async () => {
	const planHash = writePlan(P3_PLAN);
	const { fetchImpl, calls } = scriptedFetch([
		recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
	]);
	const result = (await runPhotoGenerate(
		runOptions(planHash, fetchImpl),
	)) as PhotoGenerateResult;
	expect(calls).toHaveLength(1);
	const bytes = fixtureJpegBytes("site-01-response.json");
	expect(readFileSync(generatedPath("site-01", "lip-filler"))).toEqual(bytes);
	const doc = provenance();
	expect(doc.attempts).toHaveLength(1);
	const attempt = doc.attempts[0] as ProvenanceAttempt;
	expect(attempt).toMatchObject({
		plan_hash: planHash,
		site: "site-01",
		slug: "lip-filler",
		file: generatedPath("site-01", "lip-filler"),
		model: "gpt-image-2.5-flare-2026-09-08",
		prompt: `${P3_SUBJECT}. ${P3_DIRECTION}. ${P3_CONSTRAINTS}`,
		request_id: SITE_01_REQUEST_ID,
		outcome: "saved",
		sha256: sha256(new Uint8Array(bytes)),
		usage: { total_tokens: 467 },
	});
	expect(attempt.started_at.length).toBeGreaterThan(0);
	expect(attempt.finished_at.length).toBeGreaterThan(0);
	expect(result.jobs).toBe(1);
});

// ---------- criterion 2: approval gate ----------

describe("criterion 2: the approval gate makes no call without a matching hash", () => {
	test("no approval prints the summary and calls nothing", async () => {
		const planHash = writePlan(P3_PLAN);
		const { fetchImpl, calls } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		const result = (await runPhotoGenerate(
			runOptions(undefined, fetchImpl),
		)) as PhotoGenerateResult;
		expect(calls).toHaveLength(0);
		expect(result).toMatchObject({
			jobs: 1,
			model: "gpt-image-2.5-flare-2026-09-08",
			size: "1536x1024",
			quality: "medium",
			max_requests: 2,
			plan_hash: planHash,
		});
		expect(existsSync(generatedPath("site-01", "lip-filler"))).toBe(false);
		expect(existsSync(provenancePath())).toBe(false);
	});

	test("a differing approval exits non-zero naming both hashes and calls nothing", async () => {
		const planHash = writePlan(P3_PLAN);
		const wrongHash = sha256("not the plan");
		const { fetchImpl, calls } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		let caught: unknown;
		try {
			await runPhotoGenerate(runOptions(wrongHash, fetchImpl));
		} catch (error) {
			caught = error;
		}
		expect(caught).toBeInstanceOf(PhotoGenHalt);
		const message = (caught as PhotoGenHalt).message;
		expect(message).toContain(planHash);
		expect(message).toContain(wrongHash);
		expect(calls).toHaveLength(0);
	});
});

// ---------- criterion 3: resume semantics ----------

describe("criterion 3: resume, the 2-request cap and uncertain jobs make no call", () => {
	const approvedRun = async (): Promise<string> => {
		const planHash = writePlan(P3_PLAN);
		const { fetchImpl } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		await runPhotoGenerate(runOptions(planHash, fetchImpl));
		return planHash;
	};

	test("a job whose latest entry is saved with matching hash, prompt, settings and file sha256 makes no call", async () => {
		const planHash = await approvedRun();
		const { fetchImpl, calls } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		await runPhotoGenerate(runOptions(planHash, fetchImpl));
		expect(calls).toHaveLength(0);
	});

	test("a saved job whose file bytes drifted is called again under the same approval", async () => {
		const planHash = await approvedRun();
		writeFileSync(generatedPath("site-01", "lip-filler"), jpegTamper());
		const { fetchImpl, calls } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		await runPhotoGenerate(runOptions(planHash, fetchImpl));
		expect(calls).toHaveLength(1);
	});

	test("a job holding an uncertain entry is not called again under the same plan hash", async () => {
		const planHash = writePlan(P3_PLAN);
		const postSend = new Response("{}", { status: 200 });
		Object.defineProperty(postSend, "text", {
			value: () => Promise.reject(new TypeError("socket hang up")),
		});
		const { fetchImpl } = scriptedFetch([postSend]);
		let caught: unknown;
		try {
			await runPhotoGenerate(runOptions(planHash, fetchImpl));
		} catch (error) {
			caught = error;
		}
		expect(caught).toBeInstanceOf(PhotoGenHalt);
		expect((caught as PhotoGenHalt).message).toContain("possibly charged");
		expect(provenance().attempts[0]?.outcome).toBe("uncertain");
		const { fetchImpl: retry, calls } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		await runPhotoGenerate(runOptions(planHash, retry));
		expect(calls).toHaveLength(0);
	});

	test("a job with 2 requests recorded under the same plan hash is not called", async () => {
		const planHash = writePlan(P3_PLAN);
		const { fetchImpl } = scriptedFetch([
			new Response(JSON.stringify({ error: { message: "slow" } }), {
				status: 500,
				headers: { "x-request-id": "req-a" },
			}),
			new Response(JSON.stringify({ error: { message: "slower" } }), {
				status: 500,
				headers: { "x-request-id": "req-b" },
			}),
		]);
		let caught: unknown;
		try {
			await runPhotoGenerate(runOptions(planHash, fetchImpl));
		} catch (error) {
			caught = error;
		}
		expect(caught).toBeInstanceOf(PhotoGenHalt);
		expect(provenance().attempts).toHaveLength(2);
		const { fetchImpl: third, calls } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		await runPhotoGenerate(runOptions(planHash, third));
		expect(calls).toHaveLength(0);
	});

	test("an unparseable provenance file stops the run before any call", async () => {
		const planHash = writePlan(P3_PLAN);
		writeFileSync(provenancePath(), "{ not json");
		const { fetchImpl, calls } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		let caught: unknown;
		try {
			await runPhotoGenerate(runOptions(planHash, fetchImpl));
		} catch (error) {
			caught = error;
		}
		expect(caught).toBeInstanceOf(PhotoGenHalt);
		expect(calls).toHaveLength(0);
	});
});

function jpegTamper(): Uint8Array {
	return new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
}

test("F2: the CLI prints the plan summary when the approval hash differs", () => {
	const planHash: string = writePlan(P3_PLAN);
	const wrongHash: string = sha256("superseded plan");
	const result: SpawnSyncReturns<string> = spawnSync(
		process.execPath,
		[join(HERE, "../scripts/photo-generate.ts"), "--network", NETWORK, "--approve", wrongHash],
		{ cwd: REPO, env: { ...process.env, CLAUDE_PROJECT_DIR: root }, encoding: "utf8" },
	);
	expect(result.status).toBe(1);
	expect(result.stderr).toContain(wrongHash);
	expect(result.stderr).toContain(planHash);
	const summary: PhotoGenerateResult = JSON.parse(result.stdout) as PhotoGenerateResult;
	expect(summary).toMatchObject({
		jobs: 1,
		model: "gpt-image-2.5-flare-2026-09-08",
		size: "1536x1024",
		quality: "medium",
		max_requests: 2,
		plan_hash: planHash,
	});
});

test("F3: CLI failures retain redacted request parameters and the complete error body", () => {
	const planHash: string = writePlan(P3_PLAN);
	const errorBody: string = JSON.stringify({ error: { message: `${KEY} ${"x".repeat(2400)}`, detail: "diagnostic-tail" } });
	const preload: string = join(root, "photo-generate-error-preload.ts");
	writeFileSync(preload, `globalThis.fetch = async () => new Response(${JSON.stringify(errorBody)}, { status: 400 });\n`);
	const result: SpawnSyncReturns<string> = spawnSync(
		process.execPath,
		["--preload", preload, join(HERE, "../scripts/photo-generate.ts"), "--network", NETWORK, "--approve", planHash],
		{ cwd: REPO, env: { ...process.env, CLAUDE_PROJECT_DIR: root, OPENAI_API_KEY: KEY }, encoding: "utf8" },
	);
	expect(result.status).toBe(1);
	expect(`${result.stdout}${result.stderr}`).not.toContain(KEY);
	expect(result.stderr).toContain(P3_SUBJECT);
	expect(result.stderr).toContain("gpt-image-2.5-flare-2026-09-08");
	expect(result.stderr).toContain("diagnostic-tail");
	const detail: Pick<PhotoGenHalt, "params" | "status" | "body"> = JSON.parse(
		result.stderr.trim().split("\n").at(-1) as string,
	) as Pick<PhotoGenHalt, "params" | "status" | "body">;
	expect(detail).toMatchObject({
		status: 400,
		body: errorBody.replaceAll(KEY, "<redacted>"),
		params: {
			url: "https://api.openai.com/v1/images/generations",
			prompt: `${P3_SUBJECT}. ${P3_DIRECTION}. ${P3_CONSTRAINTS}`,
			size: "1536x1024",
			quality: "medium",
			n: 1,
			output_format: "jpeg",
		},
	});
	expect(provenance().attempts[0]?.error).toBe(errorBody.replaceAll(KEY, "<redacted>"));
});

// ---------- criterion 4: retry and error policy ----------

describe("criterion 4: transient retries once, other 4xx never, key never leaks", () => {
	test("a 429 is retried once with a structured warning inside the 2-request bound", async () => {
		const planHash = writePlan(P3_PLAN);
		const { fetchImpl, calls } = scriptedFetch([
			new Response(JSON.stringify({ error: { message: "rate limited" } }), {
				status: 429,
				headers: { "x-request-id": "req-429" },
			}),
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		warnings = [];
		await runPhotoGenerate(runOptions(planHash, fetchImpl));
		expect(calls).toHaveLength(2);
		expect(warnings).toHaveLength(1);
		const warn = JSON.parse(warnings[0] as string) as Record<string, unknown>;
		expect(warn).toMatchObject({ status: 429, request_id: "req-429" });
		expect(provenance().attempts.at(-1)?.outcome).toBe("saved");
	});

	test("a 400 is not retried and the raised error carries params, status and body but never the key", async () => {
		const planHash = writePlan(P3_PLAN);
		const { fetchImpl, calls } = scriptedFetch([
			new Response(
				JSON.stringify({ error: { message: "moderation refused" } }),
				{ status: 400, headers: { "x-request-id": "req-400" } },
			),
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		warnings = [];
		let caught: unknown;
		try {
			await runPhotoGenerate(runOptions(planHash, fetchImpl));
		} catch (error) {
			caught = error;
		}
		expect(calls).toHaveLength(1);
		expect(caught).toBeInstanceOf(PhotoGenHalt);
		const serialized = JSON.stringify(caught, Object.getOwnPropertyNames(caught as object));
		expect(serialized).toContain("400");
		expect(serialized).toContain("moderation refused");
		expect(serialized).toContain("gpt-image-2.5-flare-2026-09-08");
		expect(serialized).not.toContain(KEY);
		expect(warnings.join("\n")).not.toContain(KEY);
		expect(provenance().attempts[0]?.outcome).toBe("failed");
		expect(provenance().attempts[0]?.status).toBe(400);
	});

	test("an established pre-send connection refusal is retried once inside the bound", async () => {
		const planHash = writePlan(P3_PLAN);
		// A bound-then-closed port gives an established connection refusal
		// at the real transport boundary, before any bytes leave.
		const probe = createServer();
		await new Promise<void>((res, rej) => {
			probe.once("error", rej);
			probe.listen(0, "127.0.0.1", () => res());
		});
		const probeAddress = probe.address();
		const port =
			typeof probeAddress === "object" && probeAddress !== null
				? probeAddress.port
				: 0;
		await new Promise<void>((res) => probe.close(() => res()));
		warnings = [];
		let attempts = 0;
		const fetchImpl: FetchLike = async (_url, init) => {
			attempts += 1;
			if (attempts === 1) {
				// Real ECONNREFUSED at the transport boundary.
				return fetch(`http://127.0.0.1:${port}/v1/images/generations`, init as RequestInit);
			}
			return recordedResponse("site-01-response.json", SITE_01_REQUEST_ID);
		};
		await runPhotoGenerate(runOptions(planHash, fetchImpl));
		expect(attempts).toBe(2);
		expect(warnings).toHaveLength(1);
		expect(provenance().attempts).toHaveLength(2);
		expect(provenance().attempts[0]?.outcome).toBe("failed");
		expect(provenance().attempts.at(-1)?.outcome).toBe("saved");
	});

	test("a disconnect after the request was sent records uncertain, is not retried and reports possibly charged", async () => {
		const planHash = writePlan(P3_PLAN);
		// The server reads the complete POST body, then destroys the socket
		// before response headers: the request was sent, the outcome is
		// ambiguous and possibly charged (criterion 3, design D5).
		let received = 0;
		const server = createServer((request) => {
			let body = "";
			request.on("data", (chunk: Buffer) => {
				body += chunk.toString();
			});
			request.on("end", () => {
				received += 1;
				request.socket.destroy();
			});
		});
		await new Promise<void>((res, rej) => {
			server.once("error", rej);
			server.listen(0, "127.0.0.1", () => res());
		});
		const address = server.address();
		const port =
			typeof address === "object" && address !== null ? address.port : 0;
		warnings = [];
		let caught: unknown;
		const fetchImpl: FetchLike = (_url, init) =>
			fetch(`http://127.0.0.1:${port}/v1/images/generations`, init as RequestInit);
		try {
			await runPhotoGenerate(runOptions(planHash, fetchImpl));
		} catch (error) {
			caught = error;
		} finally {
			await new Promise<void>((res) => server.close(() => res()));
		}
		expect(caught).toBeInstanceOf(PhotoGenHalt);
		expect((caught as PhotoGenHalt).message).toContain("possibly charged");
		expect(received).toBe(1);
		expect(warnings).toHaveLength(0);
		expect(provenance().attempts).toHaveLength(1);
		expect(provenance().attempts[0]?.outcome).toBe("uncertain");
	});

	test("the serialized error output never contains the API key", async () => {
		const planHash = writePlan(P3_PLAN);
		const { fetchImpl } = scriptedFetch([
			new Response(
				JSON.stringify({ error: { message: `auth bad for ${KEY}` } }),
				{ status: 401 },
			),
		]);
		let caught: unknown;
		try {
			await runPhotoGenerate(runOptions(planHash, fetchImpl));
		} catch (error) {
			caught = error;
		}
		const serialized = JSON.stringify(caught, Object.getOwnPropertyNames(caught as object));
		expect(serialized).not.toContain(KEY);
		const doc = provenance();
		expect(JSON.stringify(doc)).not.toContain(KEY);
	});
});

// ---------- criterion 5: fixed request shape + constraint block ----------

describe("criterion 5: every request carries the fixed settings and the constraint block", () => {
	test("the sent body equals the P3-recorded request shape and prompt join", async () => {
		const planHash = writePlan(P3_PLAN);
		const { fetchImpl, calls } = scriptedFetch([
			recordedResponse("site-01-response.json", SITE_01_REQUEST_ID),
		]);
		await runPhotoGenerate(runOptions(planHash, fetchImpl));
		expect(calls).toHaveLength(1);
		const call = calls[0] as FetchCall;
		expect(call.url).toBe("https://api.openai.com/v1/images/generations");
		expect(call.method).toBe("POST");
		expect(call.authorization).toBe(`Bearer ${KEY}`);
		expect(call.body).toEqual({
			model: "gpt-image-2.5-flare-2026-09-08",
			prompt: `${P3_SUBJECT}. ${P3_DIRECTION}. ${P3_CONSTRAINTS}`,
			size: "1536x1024",
			quality: "medium",
			n: 1,
			output_format: "jpeg",
		});
	});

	test("a job not marked treatment_visible drops the treatment sentence", async () => {
		const plan: PlanFile = {
			network_id: NETWORK,
			sites: [
				{
					site_id: "site-02",
					direction: "Cool even clinical daylight",
					jobs: [
						{
							slug: "team",
							subject: "A calm spa lounge with linen chairs",
							treatment_visible: false,
						},
					],
					skipped: [],
				},
			],
		};
		const planHash = writePlan(plan);
		const { fetchImpl, calls } = scriptedFetch([
			recordedResponse("site-02-response.json", SITE_02_REQUEST_ID),
		]);
		await runPhotoGenerate(runOptions(planHash, fetchImpl));
		const prompt = (calls[0] as FetchCall).body.prompt as string;
		expect(prompt).not.toContain("Treatment or equipment visible.");
		expect(prompt).toContain("No visible face");
	});
});
