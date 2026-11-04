/**
 * local-qa-answer-attribution criteria 1-4.
 *
 * Criterion 1: a package local_qa site planned from the real templates
 * through schema-mapper (fixture network site-4, client expert_name /
 * expert_title / primary_site set), built through the new frozen renderer,
 * emits no Answer author or url, no node or {"@id"} carrying the
 * answer-author fragment, no url/sameAs/@id on the client host, keeps the
 * #publisher Organization on question and about pages, and is otherwise
 * identical to the same site's 1.13.2 output. Built through 1.13.2 it emits
 * the client author, Answer.url and the about author node.
 * Criterion 2: removal still fires when the Answer nests under
 * suggestedAnswer and when the render site URL differs from the planned
 * domain (fragment match, not host match).
 * Criterion 3: package sites of every other site type emit JSON-LD equal to
 * their 1.13.2 output.
 * Criterion 4: a recordless package site resolves RENDERER_VERSION; a
 * <=1.13.2 pin survives unless an explicit upgrade names the site; earlier
 * frozen renderer directories stay byte-identical to committed bytes.
 */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync as spawn } from "node:child_process";
import {
	RENDERER_VERSION,
	resolveRendererVersion,
} from "../scripts/render-sites";
import {
	activateRunRoot,
	buildFixtureSites,
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	NETWORK_ID,
	readJson,
	siteRootOf,
	writeHomeDisplay,
	writeJson,
	type RunRoot,
} from "./fixture-ctx";
import {
	CHAIN_NETWORK_ID,
	CHAIN_SITE_PACKAGES,
	chainRoot,
	seedChain,
} from "../../../workspaces/seo/satellite-network/test/run-fixture-network";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "../../../..");
const SKILL_DIR = resolve(HERE, "..");
const RENDERERS = join(SKILL_DIR, "renderers");
const PREV_VERSION = "1.13.2";
const CLIENT_HOST = "cottonwood-plumbing.example";
const SITE_PACKAGE_REL = join("05-design-system", "site-design");
const LIST_KINDS = new Set([
	"comparison",
	"provider_review",
	"topn_list",
	"topic_hub",
	"topic_cluster",
	"geo_cluster",
]);

const roots: string[] = [];
const cleanup = (): void => {
	process.chdir(REPO);
	for (const root of roots.splice(0))
		rmSync(root, { recursive: true, force: true });
};

interface Ctx extends RunRoot {
	report: never[];
}

const newCtx = (tag: string): Ctx => {
	const base = makeRunRoot(
		mkdtempSync(join(tmpdir(), "answer-attribution-" + tag + "-")),
	);
	roots.push(base.runRoot);
	return { ...base, report: [] };
};

function writeMinimalPackage(siteRoot: string, kinds: string[]): void {
	const src = join(CHAIN_SITE_PACKAGES, "site-1");
	const pkgDir = join(siteRoot, SITE_PACKAGE_REL);
	copyTree(src, pkgDir);
	writeFileSync(
		join(pkgDir, "templates", "list.html"),
		"<main>{{page.title}}{{{items}}}{{{body}}}</main>\n",
	);
	const manifest = readJson<Record<string, unknown>>(
		join(pkgDir, "manifest.json"),
	);
	const templates: Record<string, string> = {};
	for (const kind of new Set([...kinds, "error_page"])) {
		templates[kind] =
			kind === "contact"
				? "templates/contact.html"
				: LIST_KINDS.has(kind)
					? "templates/list.html"
					: "templates/home.html";
	}
	manifest.templates = templates;
	writeJson(join(pkgDir, "manifest.json"), manifest);
}

const patchContactPair = (siteRoot: string): void => {
	const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
	const sitemap = readJson<{ pages: Array<Record<string, unknown>> }>(
		sitemapPath,
	);
	const contact = sitemap.pages.find(
		(page) => page.page_kind === "contact",
	);
	if (contact === undefined)
		throw new Error("fixture sitemap lacks contact page");
	contact.contact_pair = { field_profile: "split_message", layout: "two-column" };
	writeJson(sitemapPath, sitemap);
};

type JsonObject = Record<string, unknown>;

const distDirOf = (siteRoot: string): string =>
	join(siteRoot, "07-build", "dist");

const walk = (root: string, base = ""): string[] =>
	readdirSync(root, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory()
			? walk(join(root, entry.name), base + entry.name + "/")
			: entry.name.endsWith(".html")
				? [base + entry.name]
				: [],
	);

const isRecord = (value: unknown): value is JsonObject =>
	value !== null && typeof value === "object" && !Array.isArray(value);

/** Parsed @graph node lists keyed by dist-relative path. */
function graphByFile(siteRoot: string): Map<string, JsonObject[]> {
	const dist = distDirOf(siteRoot);
	const out = new Map<string, JsonObject[]>();
	for (const rel of walk(dist)) {
		const html = readFileSync(join(dist, rel), "utf8");
		const blocks: JsonObject[] = [];
		for (const match of html.matchAll(
			/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
		)) {
			const parsed = JSON.parse(match[1]) as unknown;
			const entries = Array.isArray(parsed) ? parsed : [parsed];
			for (const entry of entries) {
				const doc = entry as JsonObject;
				blocks.push(
					...(Array.isArray(doc["@graph"])
						? (doc["@graph"] as JsonObject[])
						: [doc]),
				);
			}
		}
		out.set(rel, blocks);
	}
	return out;
}

const isAnswerAuthorId = (value: unknown): boolean => {
	if (typeof value !== "string") return false;
	try {
		return new URL(value).hash === "#answer-author";
	} catch {
		return false;
	}
};

const allNodes = (graphs: Map<string, JsonObject[]>): JsonObject[] =>
	[...graphs.values()].flat();

function* walkValues(value: unknown): Generator<unknown> {
	yield value;
	if (Array.isArray(value)) {
		for (const item of value) yield* walkValues(item);
		return;
	}
	if (!isRecord(value)) return;
	for (const entry of Object.values(value)) yield* walkValues(entry);
}

const isAnswerNode = (node: JsonObject): boolean => {
	const type = node["@type"];
	return (
		type === "Answer" ||
		(Array.isArray(type) && type.includes("Answer"))
	);
};

/** Every Answer record at any depth inside the graphs. */
const answerNodes = (graphs: Map<string, JsonObject[]>): JsonObject[] =>
	allNodes(graphs).flatMap((node) =>
		[...walkValues(node)].filter(
			(value): value is JsonObject =>
				isRecord(value) && isAnswerNode(value),
		),
	);

const hostOf = (value: unknown): string | null => {
	if (typeof value !== "string") return null;
	try {
		return new URL(value).host;
	} catch {
		return null;
	}
};

const CLIENT_HOST_KEYS = new Set(["url", "sameAs", "@id"]);

/** The test's independent expectation of the removal: strip author/url on
 * Answer nodes, drop nodes and {"@id"} refs whose fragment is
 * answer-author. Built from the criterion, not the implementation. */
function expectedRemoval(value: unknown, removedIds: Set<string>): unknown {
	if (Array.isArray(value)) {
		const out: unknown[] = [];
		for (const item of value) {
			const next = expectedRemoval(item, removedIds);
			if (next === undefined) continue;
			out.push(next);
		}
		return out;
	}
	if (!isRecord(value)) return value;
	if (isAnswerAuthorId(value["@id"]) || removedIds.has(value["@id"] as string))
		return undefined;
	const out: JsonObject = {};
	for (const [key, entry] of Object.entries(value)) {
		if (isAnswerNode(value) && (key === "author" || key === "url")) continue;
		const next = expectedRemoval(entry, removedIds);
		if (next !== undefined) out[key] = next;
	}
	return out;
}

const answerAuthorIds = (graphs: Map<string, JsonObject[]>): Set<string> => {
	const ids = new Set<string>();
	for (const node of allNodes(graphs)) {
		for (const value of walkValues(node)) {
			if (isRecord(value) && isAnswerAuthorId(value["@id"]))
				ids.add(value["@id"] as string);
		}
	}
	return ids;
};

interface BundleResult {
	status: number;
	stdout: Record<string, unknown>;
	stderr: string;
}

function runBundle(
	version: string,
	siteRoot: string,
	siteId: string,
	siteUrl: string,
): BundleResult {
	mkdirSync(join(siteRoot, "07-build"), { recursive: true });
	const requestPath = join(siteRoot, "07-build", ".render-request.json");
	writeFileSync(
		requestPath,
		JSON.stringify({
			site_root: siteRoot,
			site_id: siteId,
			site_url: siteUrl,
			seed: "answer-attribution-test",
		}),
	);
	const proc = spawnSync(
		"bun",
		[join(RENDERERS, version, "render.js"), requestPath],
		{ encoding: "utf8", cwd: SKILL_DIR },
	);
	rmSync(requestPath, { force: true });
	let stdout: Record<string, unknown> = {};
	try {
		stdout = JSON.parse(
			proc.stdout.trim().split("\n").pop() ?? "",
		) as Record<string, unknown>;
	} catch {
		stdout = {};
	}
	return { status: proc.status ?? -1, stdout, stderr: proc.stderr };
}

const configSiteUrl = (ctx: Ctx, networkId: string, siteId: string): string => {
	const config = readJson<{
		sites: Array<{
			site_id: string;
			domain?: { preferred_name?: string };
		}>;
	}>(
		join(
			ctx.runRoot,
			".spec",
			"workspaces",
			"seo",
			"satellite-network",
			networkId,
			"satellite-network-config.json",
		),
	);
	const name = config.sites.find((site) => site.site_id === siteId)?.domain
		?.preferred_name;
	if (name === undefined)
		throw new Error("no domain for " + siteId + " in " + networkId);
	return "https://" + name;
};

const sitemapPages = (siteRoot: string): Array<Record<string, unknown>> =>
	readJson<{ pages: Array<Record<string, unknown>> }>(
		join(siteRoot, "03-ia", "sitemap.json"),
	).pages;

const pageKindByUrl = (siteRoot: string): Map<string, string> =>
	new Map(
		sitemapPages(siteRoot).flatMap((page) =>
			typeof page.url_path === "string" &&
			typeof page.page_kind === "string"
				? [[page.url_path, page.page_kind] as const]
				: [],
		),
	);

const relFor = (urlPath: string): string =>
	urlPath === "/" ? "index.html" : urlPath.replace(/^\//, "") + "/index.html";

const cloneSite = (siteRoot: string, label: string): string => {
	const target = join(dirname(siteRoot), label);
	copyTree(siteRoot, target);
	return target;
};

/** Build the generated fixture network (site-3 info_or_blog, site-4
 * local_qa) once for the render tests. */
const withBuiltSites = async (
	tag: string,
	fn: (ctx: Ctx) => void | Promise<void>,
): Promise<void> => {
	const ctx = newCtx(tag);
	try {
		linkOrSandboxClaude(ctx, REPO, null);
		await buildFixtureSites(ctx, REPO, []);
		for (const siteId of ["site-3", "site-4"]) {
			const siteRoot = siteRootOf(ctx, siteId);
			patchContactPair(siteRoot);
			const kinds = sitemapPages(siteRoot).map(
				(page) => page.page_kind as string,
			);
			writeMinimalPackage(siteRoot, kinds);
			writeHomeDisplay(siteRoot, "Home " + siteId);
		}
		activateRunRoot(ctx);
		await fn(ctx);
	} finally {
		cleanup();
	}
};

const withChainSites = (fn: (ctx: Ctx) => void): void => {
	const ctx = newCtx("chain");
	try {
		linkOrSandboxClaude(ctx, REPO, null);
		seedChain(ctx);
		for (const siteId of ["site-1", "site-2"]) {
			copyTree(
				join(CHAIN_SITE_PACKAGES, siteId),
				join(chainRoot(ctx), siteId, SITE_PACKAGE_REL),
			);
			rmSync(join(chainRoot(ctx), siteId, "03-ia", "chrome-plan.json"), {
				force: true,
			});
			writeHomeDisplay(join(chainRoot(ctx), siteId), "Home " + siteId);
		}
		activateRunRoot(ctx);
		fn(ctx);
	} finally {
		cleanup();
	}
};

const renderClone = (
	version: string,
	siteRoot: string,
	siteId: string,
	siteUrl: string,
): Map<string, JsonObject[]> => {
	const dir = cloneSite(siteRoot, `${siteId}-${version}`);
	const result = runBundle(version, dir, siteId, siteUrl);
	expect(
		result.status,
		`${siteId} ${version} bundle: ` + result.stderr.slice(-400),
	).toBe(0);
	expect(result.stdout.renderer_version).toBe(version);
	return graphByFile(dir);
};

describe("criterion 1: package local_qa loses answer attribution at the new renderer", () => {
	test(
		"site-4 emits no Answer author/url, no answer-author node or ref, no client host; equals 1.13.2 otherwise",
		async () => {
			await withBuiltSites("c1", async (ctx) => {
				const siteRoot = siteRootOf(ctx, "site-4");
				const siteUrl = configSiteUrl(ctx, NETWORK_ID, "site-4");
				const prevGraphs = renderClone(
					PREV_VERSION,
					siteRoot,
					"site-4",
					siteUrl,
				);
				// Baseline: 1.13.2 carries the defect this leaf removes.
				const prevJson = JSON.stringify(allNodes(prevGraphs));
				expect(prevJson).toContain("answer-author");
				expect(prevJson).toContain(CLIENT_HOST);
				const prevAnswers = answerNodes(prevGraphs);
				expect(prevAnswers.length).toBeGreaterThan(0);
				expect(
					prevAnswers.every(
						(node) =>
							node.author !== undefined && node.url !== undefined,
					),
				).toBe(true);

				const nextGraphs = renderClone(
					RENDERER_VERSION,
					siteRoot,
					"site-4",
					siteUrl,
				);
				const nextJson = JSON.stringify(allNodes(nextGraphs));
				expect(nextJson).not.toContain("answer-author");
				const nextAnswers = answerNodes(nextGraphs);
				expect(nextAnswers.length).toBe(prevAnswers.length);
				for (const answer of nextAnswers) {
					expect(answer.author).toBeUndefined();
					expect(answer.url).toBeUndefined();
				}
				// No url/sameAs/@id resolves to the client host.
				for (const node of allNodes(nextGraphs)) {
					for (const value of walkValues(node)) {
						if (!isRecord(value)) continue;
						for (const [key, entry] of Object.entries(value)) {
							if (!CLIENT_HOST_KEYS.has(key)) continue;
							const members = Array.isArray(entry)
								? entry
								: [entry];
							for (const member of members)
								expect(hostOf(member)).not.toBe(CLIENT_HOST);
						}
					}
				}
				// #publisher survives on every question and about page.
				const kindOf = pageKindByUrl(siteRoot);
				for (const [urlPath, kind] of kindOf) {
					if (kind !== "question_detail" && kind !== "about") continue;
					const nodes = nextGraphs.get(relFor(urlPath)) ?? [];
					expect(
						nodes.some(
							(node) =>
								node["@type"] === "Organization" &&
								typeof node["@id"] === "string" &&
								(node["@id"] as string).endsWith("#publisher"),
						),
						urlPath,
					).toBe(true);
				}
				// Everything else equals the 1.13.2 graph under the expected
				// independent removal.
				const removedIds = answerAuthorIds(prevGraphs);
				for (const [rel, prevBlocks] of prevGraphs) {
					const nextBlocks = nextGraphs.get(rel) ?? [];
					const normalized = prevBlocks
						.map((block) => expectedRemoval(block, removedIds))
						.filter((block) => block !== undefined);
					expect(nextBlocks, rel).toEqual(normalized);
				}
			});
		},
		180_000,
	);

	test(
		"removal holds for an Answer nested under suggestedAnswer and a foreign site URL",
		async () => {
			await withBuiltSites("c2", async (ctx) => {
				const siteRoot = siteRootOf(ctx, "site-4");
				const schemaPath = join(siteRoot, "02-schema", "schema.json");
				const schema = readJson<{
					pages: Record<string, { payload: JsonObject[] }>;
				}>(schemaPath);
				const detailSlug = Object.keys(schema.pages).find((slug) =>
					JSON.stringify(schema.pages[slug].payload).includes('"Answer"'),
				) as string;
				const payload = schema.pages[detailSlug].payload;
				const question = (
					payload[0] as JsonObject
				).mainEntity as JsonObject;
				const answer = question.acceptedAnswer as JsonObject;
				delete question.acceptedAnswer;
				question.suggestedAnswer = answer;
				const authorId = "https://abqplumbinganswers.example#answer-author";
				payload.push({
					"@type": "Person",
					"@id": authorId,
					name: "Marta Ruiz",
				});
				payload.push({
					"@type": "Organization",
					"@id": "https://abqplumbinganswers.example#employer",
					name: "Employer Org",
					member: { "@id": authorId },
				});
				writeJson(schemaPath, schema);
				const foreignUrl = `https://site-4.preview.invalid`;
				const graphs = renderClone(
					RENDERER_VERSION,
					siteRoot,
					"site-4",
					foreignUrl,
				);
				const json = JSON.stringify(allNodes(graphs));
				expect(json).not.toContain("answer-author");
				expect(json).not.toContain(CLIENT_HOST);
				for (const node of allNodes(graphs)) {
					for (const value of walkValues(node)) {
						if (isRecord(value) && isAnswerNode(value)) {
							expect(value.author).toBeUndefined();
							expect(value.url).toBeUndefined();
						}
					}
				}
			});
		},
		180_000,
	);
});

describe("criterion 3: every other site type emits 1.13.2-equal JSON-LD", () => {
	test(
		"site-1 partner_business, site-2 review_or_comparison, site-3 info_or_blog emit identical graphs",
		async () => {
			const assertSameGraphs = (
				siteRoot: string,
				siteId: string,
				siteUrl: string,
			): void => {
				const prevGraphs = renderClone(
					PREV_VERSION,
					siteRoot,
					siteId,
					siteUrl,
				);
				const nextGraphs = renderClone(
					RENDERER_VERSION,
					siteRoot,
					siteId,
					siteUrl,
				);
				expect(
					nextGraphs,
					siteId + " page sets differ",
				).toEqual(prevGraphs);
			};
			withChainSites((ctx) => {
				for (const siteId of ["site-1", "site-2"]) {
					assertSameGraphs(
						join(chainRoot(ctx), siteId),
						siteId,
						configSiteUrl(ctx, CHAIN_NETWORK_ID, siteId),
					);
				}
			});
			await withBuiltSites("c3", async (ctx) => {
				const siteRoot = siteRootOf(ctx, "site-3");
				assertSameGraphs(
					siteRoot,
					"site-3",
					configSiteUrl(ctx, NETWORK_ID, "site-3"),
				);
			});
		},
		300_000,
	);
});

describe("criterion 4: version resolution and frozen byte identity", () => {
	test("a recordless package site resolves the new version; a 1.13.2 pin survives; upgrade overrides", async () => {
		const ctx = newCtx("c4");
		try {
			linkOrSandboxClaude(ctx, REPO, null);
			seedChain(ctx);
			copyTree(
				join(CHAIN_SITE_PACKAGES, "site-1"),
				join(chainRoot(ctx), "site-1", SITE_PACKAGE_REL),
			);
			activateRunRoot(ctx);
			const siteRoot = join(chainRoot(ctx), "site-1");
			await expect(
				resolveRendererVersion({ siteRoot, siteId: "site-1" }),
			).resolves.toBe(RENDERER_VERSION);
			writeJson(join(siteRoot, "07-build", "build-record.json"), {
				_schema_version: "1.0.0",
				site_id: "site-1",
				renderer_version: PREV_VERSION,
				site_url: configSiteUrl(ctx, CHAIN_NETWORK_ID, "site-1"),
				dist_tree_hash: "0".repeat(64),
				input_hashes: Object.fromEntries(
					[
						"persona",
						"sitemap",
						"page_schema",
						"link_plan",
						"dilutors",
						"content",
						"weave_manifest",
						"tokens",
						"images",
						"variant_assignment",
						"chrome",
						"chrome_plan",
						"design",
					].map((key) => [key, "0".repeat(64)]),
				),
				built_at: "2026-05-10T00:00:00.000Z",
			});
			await expect(
				resolveRendererVersion({ siteRoot, siteId: "site-1" }),
			).resolves.toBe(PREV_VERSION);
			await expect(
				resolveRendererVersion({
					siteRoot,
					siteId: "site-1",
					upgrade: {
						to_version: RENDERER_VERSION,
						site_ids: ["site-1"],
					},
				}),
			).resolves.toBe(RENDERER_VERSION);
		} finally {
			cleanup();
		}
	});

	test("every frozen renderer directory before the new version is byte-identical to committed bytes", () => {
		const status = spawn(
			"git",
			[
				"-C",
				REPO,
				"status",
				"--porcelain",
				"--",
				".claude/skills/dev-render-satellite/renderers",
			],
			{ encoding: "utf8" },
		);
		const offenders = status.stdout
			.split("\n")
			.map((line) => line.trimEnd())
			.filter((line) => line.length > 0)
			.filter(
				(line) => !line.includes(`renderers/${RENDERER_VERSION}/`),
			);
		expect(offenders).toEqual([]);
	});
});
