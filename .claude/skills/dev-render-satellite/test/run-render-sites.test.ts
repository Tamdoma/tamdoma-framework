/**
 * End-to-end tests for dev-render-satellite. Each case spawns the child runner
 * which builds a run root with real network producers, then executes the real
 * renderer against the unmodified audit pipeline.
 */

import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BUILD_SUMMARY_PATH } from "../../dev-cf-pages-deploy/scripts/libraries/paths";
import {
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	activateRunRoot,
	synthesizeBodyBindings,
	writeHomeDisplay,
	type RunRoot,
} from "./fixture-ctx";
import {
	CHAIN_NETWORK_ID,
	CHAIN_SITE_PACKAGES,
	chainRoot,
	seedChain,
	withChainRunRoot,
	type Ctx as ChainCtx,
} from "../../../workspaces/seo/satellite-network/test/run-fixture-network";
import { RenderNetworkHalt, RENDERER_VERSION, renderSites } from "../scripts/render-sites";
import { designPlanInputs } from "../../_shared/libraries/site-design";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const RUNNER = join(HERE, "render-fixture-run.ts");
// The previous frozen package bundle: the pin a built site can carry into
// the upgrade run (the running renderer's own version is RENDERER_VERSION).
const PACKAGE_RENDERERS = (() => {
	const dir = join(REPO, ".claude", "skills", "dev-render-satellite", "renderers");
	const versions = readdirSync(dir)
		.filter((name) => /^\d+\.\d+\.\d+$/.test(name) && existsSync(join(dir, name, "render.js")))
		.sort((a, b) => Bun.semver.order(a, b));
	return versions.filter((name) => !existsSync(join(dir, name, "modules.json")));
})();
const CURRENT_PACKAGE_RENDERER = RENDERER_VERSION;
const PREVIOUS_RENDERER = PACKAGE_RENDERERS[PACKAGE_RENDERERS.length - 1] === RENDERER_VERSION
	? PACKAGE_RENDERERS[PACKAGE_RENDERERS.length - 2]
	: PACKAGE_RENDERERS[PACKAGE_RENDERERS.length - 1];
const RUNS = mkdtempSync(join(tmpdir(), "render-sites-tests-"));
const SEED = join(RUNS, "seed");
afterAll(() => {
	rmSync(RUNS, { recursive: true, force: true });
	expect(existsSync(RUNS)).toBe(false);
});
// Each test removes the run folders it made, so no single hook has to
// remove every run of the file within one hook timeout.
afterEach(() => {
	for (const entry of readdirSync(RUNS)) {
		if (entry !== "seed") rmSync(join(RUNS, entry), { recursive: true, force: true });
	}
});

beforeAll(() => {
	// The upstream fixture network is built once per file; every child clones
	// it via --seed instead of rebuilding (plan D3).
	const proc = spawnSync("bun", [RUNNER, "--prepare-seed", SEED], {
		encoding: "utf8",
		timeout: 300_000,
	});
	if (proc.status !== 0) {
		throw new Error(
			`prepare-seed exited ${proc.status}: ${proc.stderr.slice(-2000)}`,
		);
	}
});
const NETWORK_ID = "fixture-network-2026-q1";

interface ChildResult {
	first: {
		ok: boolean;
		code?: string;
		message?: string;
		siteId?: string | null;
		sites?: Array<{
			siteId: string;
			rendererVersion: string;
			distHash: string;
			auditStatus: string;
		}>;
		comparison?: string;
	};
	firstHashes?: Record<string, string>;
	second?: {
		ok: boolean;
		code?: string;
		message?: string;
		siteId?: string | null;
		sites?: Array<{ siteId: string; distHash: string }>;
	};
	secondHashes?: Record<string, string>;
	firstRecordBytes?: Record<string, string>;
	secondRecordBytes?: Record<string, string>;
	freshness?: Record<string, string>;
	treeBeforeHalt?: Record<string, string>;
	treeAfterHalt?: Record<string, string>;
	cycle?: {
		ok: boolean;
		code?: string;
		message?: string;
		renderedSites?: string[];
		comparison?: string;
		site2?: {
			distBefore: string;
			distAfter: string;
			entriesBefore: unknown[];
			entriesAfter: unknown[];
		};
		pairSites?: string[];
		site1SiteRenderCompleted?: boolean;
		site1Record?: boolean;
		networkBuildSiteIds?: Array<string | null>;
	};
	deploy?: { ok: boolean; distHash?: string; code?: string; message?: string };
	deployMutations?: Record<
		string,
		{ ok: boolean; code?: string; message?: string }
	>;
}

function runChild(
	name: string,
	extra: string[] = [],
	seed: string = SEED,
): { root: string; result: ChildResult; stderr: string } {
	const root = join(RUNS, name + "-" + Date.now());
	mkdirSync(root, { recursive: true });
	const proc = spawnSync("bun", [RUNNER, root, "--seed", seed, ...extra], {
		encoding: "utf8",
		timeout: 300_000,
	});
	const resultPath = join(root, "render-result.json");
	const result = existsSync(resultPath)
		? (JSON.parse(readFileSync(resultPath, "utf8")) as ChildResult)
		: {
				first: {
					ok: false,
					code: "RUNNER_CRASH",
					message: proc.stderr.slice(-2000),
				},
			};
	return { root, result, stderr: proc.stderr.slice(-4000) };
}

const ledgerOf = (root: string) =>
	JSON.parse(
		readFileSync(
			join(
				root,
				".spec",
				"workspaces",
				"seo",
				"satellite-network",
				NETWORK_ID,
				"ledger.json",
			),
			"utf8",
		),
	) as {
		phase_log: Array<{
			phase: string;
			site_id: string | null;
			status: string;
			input_hash: string;
			output_hash: string;
			deliverables: string[];
			error: string | null;
		}>;
		operator_intents?: Array<{ intent_id: string }>;
	};

const siteDir = (root: string, siteId: string) =>
	join(root, "seo", "satellite-network", NETWORK_ID, siteId);

/**
 * The renderer version every seeded site resolves: the newest frozen pooled
 * bundle. The source tree ships no modules.json post-cutover (1.12.0 is the
 * package line), so "current" for the pooled suite is the max renderers/ dir.
 */
const RENDERERS_DIR = join(REPO, ".claude", "skills", "dev-render-satellite", "renderers");
const CURRENT_RENDERER = readdirSync(RENDERERS_DIR)
	// Pooled bundles carry modules.json; the 1.12.0 package bundle does not.
	.filter((name) => /^\d+\.\d+\.\d+$/.test(name) && existsSync(join(RENDERERS_DIR, name, "modules.json")))
	.sort((a, b) => {
		const pa = a.split(".").map(Number);
		const pb = b.split(".").map(Number);
		for (let index = 0; index < 3; index += 1) {
			const diff = (pa[index] ?? 0) - (pb[index] ?? 0);
			if (diff !== 0) return diff;
		}
		return 0;
	})
	.pop() as string;

describe("dev-render-satellite e2e", () => {
	test("renders all sites, audits pass unmodified, ledger carries receipts", () => {
		const { root, result, stderr } = runChild("full");
		expect(stderr + JSON.stringify(result)).toContain("");
		expect(result.first.ok).toBe(true);
		expect(result.first.sites?.length).toBe(4);
		for (const site of result.first.sites ?? []) {
			expect(site.auditStatus).toBe("pass");
			expect(site.distHash).toMatch(/^[a-f0-9]{64}$/);
		}
		expect(
			result.first.comparison === "pass" ||
				result.first.comparison === "skipped",
		).toBe(true);
		const ledger = ledgerOf(root);
		const siteRenders = ledger.phase_log.filter(
			(entry) => entry.phase === "site-render",
		);
		expect(
			siteRenders.filter((entry) => entry.status === "completed").length,
		).toBe(4);
		const networkBuild = ledger.phase_log.filter(
			(entry) => entry.phase === "network-build",
		);
		expect(networkBuild[networkBuild.length - 1]?.status).toBe("completed");
		// status-facts criterion 3: one completed network-build entry per
		// target, each with the run's hashes and report path, so a subset
		// rerun cannot clear an excluded site's failure.
		const completedBuilds = networkBuild.filter(
			(entry) => entry.status === "completed",
		);
		expect(completedBuilds.map((entry) => entry.site_id).sort()).toEqual([
			"site-1",
			"site-2",
			"site-3",
			"site-4",
		]);
		for (const entry of completedBuilds) {
			expect(entry.input_hash).toBe(completedBuilds[0]?.input_hash);
			expect(entry.output_hash).toBe(completedBuilds[0]?.output_hash);
			expect(entry.output_hash).toMatch(/^[a-f0-9]{64}$/);
			expect(entry.deliverables).toEqual(completedBuilds[0]?.deliverables);
			expect(entry.deliverables[0] ?? "").toContain("render-sites.md");
		}
		for (const siteId of ["site-1", "site-2", "site-3", "site-4"]) {
			const dist = join(siteDir(root, siteId), "07-build", "dist");
			// favicon-audit criterion 1: each per-site payload carries the site's
			// mark id, the linked icon href and the sha256 of the linked file.
			const payload = JSON.parse(
				readFileSync(
					join(siteDir(root, siteId), "08-audit", "per-site-comparison-payload.json"),
					"utf8",
				),
			) as {
				_schema_version: string;
				favicon: { mark_id: string; linked_href: string; linked_sha256: string } | null;
			};
			expect(payload._schema_version).toBe("3.2.0");
			const faviconRecord = JSON.parse(
				readFileSync(
					join(siteDir(root, siteId), "07-build", "favicon-assignment.json"),
					"utf8",
				),
			) as { mark_id: string; png_sha256: string };
			expect(payload.favicon).not.toBeNull();
			expect(payload.favicon?.mark_id).toBe(faviconRecord.mark_id);
			expect(payload.favicon?.linked_href).toBe("/favicon.png");
			expect(payload.favicon?.linked_sha256).toBe(faviconRecord.png_sha256);
			expect(existsSync(join(dist, "index.html"))).toBe(true);
			expect(existsSync(join(dist, "sitemap.xml"))).toBe(true);
			expect(existsSync(join(dist, "robots.txt"))).toBe(true);
			expect(existsSync(join(dist, "404.html"))).toBe(true);
			const record = JSON.parse(
				readFileSync(
					join(siteDir(root, siteId), "07-build", "build-record.json"),
					"utf8",
				),
			) as { renderer_version: string };
			expect(record.renderer_version).toBe(CURRENT_RENDERER);
			// Production never writes the summary; the fixture harness stages one for the audit-input view and deletes it before exit.
			expect(
				existsSync(
					join(siteDir(root, siteId), BUILD_SUMMARY_PATH),
				),
			).toBe(false);
			const html = readFileSync(join(dist, "index.html"), "utf8");
			expect(html).toContain("bg-surface-");
			expect(html).toContain("text-role-");
			// header-mark: the brand line is the recorded favicon mark plus the
			// business name once; the separate logo image no longer ships.
			const persona = JSON.parse(
				readFileSync(
					join(siteDir(root, siteId), "01-persona", "persona.json"),
					"utf8",
				),
			) as { business_name: string };
			expect(html).toContain(
				`<img class="site-mark" src="/favicon.png" alt=""><span class="brand-text">${persona.business_name}</span>`,
			);
			expect(html).not.toContain("site-logo");
			expect(
				readdirSync(join(dist, "assets")).some((name) =>
					/^logo\..*\.svg$/.test(name),
				),
			).toBe(false);
			// scriptless-menu (#623): these fixture sites are pinned to frozen
			// 1.11.3, whose bundle keeps its menu Escape handler — exactly one
			// inline script survives on pinned output; every other script is
			// JSON-LD.
			const inlineScripts = [
				...html.matchAll(
					/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/gi,
				),
			];
			expect(inlineScripts.length).toBe(1);
			expect(inlineScripts[0]?.[1]).toContain("menu.open = false");
			expect(html).not.toContain('name="generator"');
		}
		// network comparison wrote its readiness artifact (criterion 2)
		expect(
			existsSync(
				join(
					root,
					"seo",
					"satellite-network",
					NETWORK_ID,
					"09-network",
					"network-deploy-readiness.json",
				),
			),
		).toBe(true);
		// 404s differ per persona
		const nf1 = readFileSync(
			join(siteDir(root, "site-1"), "07-build", "dist", "404.html"),
			"utf8",
		);
		const nf4 = readFileSync(
			join(siteDir(root, "site-4"), "07-build", "dist", "404.html"),
			"utf8",
		);
		expect(nf1).not.toBe(nf4);
		expect(nf1).toContain("Not found site-1");
	}, 300_000);

	test("rerender is deterministic (same dist tree hash)", () => {
		const { result } = runChild("rerender", ["--rerender"]);
		expect(result.first.ok).toBe(true);
		expect(result.second?.ok).toBe(true);
		expect(result.firstHashes).toEqual(result.secondHashes);
	}, 300_000);

	test("a rebuild at a later clock keeps build records byte-identical and reviews fresh", () => {
		const { result } = runChild("clock", [
			"--rerender",
			"--second-frozen",
			"2026-05-10T13:00:00.000Z",
		]);
		expect(result.first.ok).toBe(true);
		expect(result.second?.ok).toBe(true);
		expect(result.secondRecordBytes).toEqual(result.firstRecordBytes);
		expect(Object.values(result.freshness ?? {})).toEqual(
			["site-1", "site-2", "site-3", "site-4"].map(() => "fresh"),
		);
	}, 300_000);

	test("a body edited after its review binding halts the build naming the page and content-review, tree byte-identical", () => {
		const { result } = runChild("stale-body", [
			"--rerender",
			"--stale-body",
			"site-1:home",
		]);
		expect(result.first.ok).toBe(true);
		expect(result.second?.ok).toBe(false);
		expect(result.second?.code).toBe("SATELLITE_BODY_BINDING_STALE");
		expect(result.second?.message).toContain("site=site-1");
		expect(result.second?.message).toContain("page=home");
		expect(result.second?.message).toContain("content-review");
		expect(result.treeAfterHalt).toEqual(result.treeBeforeHalt);
	}, 300_000);

	test("a stale copy-review entry halts the build with SATELLITE_COPY_REVIEW_DUE, tree byte-identical", () => {
		// verify-reviews-repairs criterion 5: the record covers every seeded
		// page except site-1/home, whose entry is wrong; the build refuses
		// naming exactly that page before any ledger write.
		const { result } = runChild("copy-review-due", [
			"--rerender",
			"--copy-review-stale",
			"site-1:home",
		]);
		expect(result.first.ok).toBe(true);
		expect(result.second?.ok).toBe(false);
		expect(result.second?.code).toBe("SATELLITE_COPY_REVIEW_DUE");
		expect(result.second?.message).toContain("site=site-1");
		expect(result.second?.message).toContain("page=home");
		expect(result.second?.message).toContain("rebind=content-review");
		expect(result.treeAfterHalt).toEqual(result.treeBeforeHalt);
	}, 300_000);

	test("no copy-review record renders clean: the no-record route is untouched", () => {
		// verify-reviews-repairs lock 8a: the seeded network carries no
		// 00-network/copy-review.json (prep never ran inside this fixture), so
		// the build proceeds unchanged — same as the full-render e2e, asserted
		// here explicitly for the record-absent leg.
		const { root, result } = runChild("copy-review-absent");
		expect(result.first.ok).toBe(true);
		expect(
			existsSync(
				join(root, "seo", "satellite-network", NETWORK_ID, "00-network", "copy-review.json"),
			),
			"the seeded network carries no copy-review record",
		).toBe(false);
	}, 300_000);

	test("text gate: body and late-source refusals write nothing; the repaired body builds", () => {
		// network-text-gates F6/criteria 1+5: on the real rendered network a
		// cross-site body repeat and a missing required late source both halt
		// before any site-tree write; the same network, body repaired in place,
		// passes design-prep with no stale repair and builds to exit 0. The
		// mutation lands on a copy of the seed so the shared seed stays pristine.
		const seedCopy = join(RUNS, "textgate-seed");
		cpSync(SEED, seedCopy, { recursive: true });
		const seedCtx = makeRunRoot(seedCopy);
		const networkRoot = join(seedCopy, "seo", "satellite-network", NETWORK_ID);
		const siteDir = (siteId: string): string => join(networkRoot, siteId);
		const siteSnapshot = (siteId: string): Map<string, string> => {
			const out = new Map<string, string>();
			const walk = (dir: string): void => {
				if (!existsSync(dir)) return;
				for (const entry of readdirSync(dir, { withFileTypes: true })) {
					const p = join(dir, entry.name);
					if (entry.isDirectory()) walk(p);
					else if (entry.isFile())
						out.set(relative(siteDir(siteId), p), createHash("sha256").update(readFileSync(p)).digest("hex"));
				}
			};
			walk(siteDir(siteId));
			return out;
		};
		const diffSnapshot = (before: Map<string, string>, after: Map<string, string>): string[] =>
			[...after.keys()].filter((k) => before.get(k) !== after.get(k))
				.concat([...before.keys()].filter((k) => !after.has(k))).sort();

		// Plant the body repeat: site-4's home page mirrors site-3's, with
		// bodies and evidence resynthesized so the binding floor passes.
		cpSync(
			join(siteDir("site-3"), "04-content", "pages", "home.md"),
			join(siteDir("site-4"), "04-content", "pages", "home.md"),
		);
		synthesizeBodyBindings(seedCtx, ["site-4"]);

		const refused = runChild("textgate-repeat", [], seedCopy);
		expect(refused.result.first.ok).toBe(false);
		expect(refused.result.first.code).toBe("NETWORK_TEXT_REPEAT");
		expect(refused.result.first.message).toContain("site-4");
		for (const siteId of ["site-1", "site-2", "site-3", "site-4"]) {
			const runSiteRoot = join(refused.root, "seo", "satellite-network", NETWORK_ID, siteId);
			const after = new Map<string, string>();
			const walk = (dir: string): void => {
				if (!existsSync(dir)) return;
				for (const entry of readdirSync(dir, { withFileTypes: true })) {
					const p = join(dir, entry.name);
					if (entry.isDirectory()) walk(p);
					else if (entry.isFile())
						after.set(relative(runSiteRoot, p), createHash("sha256").update(readFileSync(p)).digest("hex"));
				}
			};
			walk(runSiteRoot);
			// The runner pre-seeds tokens.yaml as input before render; every
			// other file is byte-identical — the gate wrote nothing.
			expect(diffSnapshot(siteSnapshot(siteId), after)).toEqual(["05-design-system/tokens.yaml"]);
		}

		// Late-source leg: a built site missing a required late source halts
		// NETWORK_TEXT_INPUT with the same no-write barrier.
		rmSync(join(siteDir("site-2"), "04-content", "weave-manifest.json"));
		const inputRefused = runChild("textgate-input", [], seedCopy);
		expect(inputRefused.result.first.ok).toBe(false);
		expect(inputRefused.result.first.code).toBe("NETWORK_TEXT_INPUT");
		expect(inputRefused.result.first.message).toContain("site-2");
		const runSite2Root = join(inputRefused.root, "seo", "satellite-network", NETWORK_ID, "site-2");
		const site2After = new Map<string, string>();
		const walk2 = (dir: string): void => {
			if (!existsSync(dir)) return;
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				const p = join(dir, entry.name);
				if (entry.isDirectory()) walk2(p);
				else if (entry.isFile())
					site2After.set(relative(runSite2Root, p), createHash("sha256").update(readFileSync(p)).digest("hex"));
			}
		};
		walk2(runSite2Root);
		expect(diffSnapshot(siteSnapshot("site-2"), site2After)).toEqual(["05-design-system/tokens.yaml"]);

		// Repair in place on the same network: site-4's own page and site-2's
		// manifest restore, bodies rebound, no fixture reset.
		cpSync(
			join(SEED, "seo", "satellite-network", NETWORK_ID, "site-4", "04-content", "pages", "home.md"),
			join(siteDir("site-4"), "04-content", "pages", "home.md"),
		);
		synthesizeBodyBindings(seedCtx, ["site-4"]);
		cpSync(
			join(SEED, "seo", "satellite-network", NETWORK_ID, "site-2", "04-content", "weave-manifest.json"),
			join(siteDir("site-2"), "04-content", "weave-manifest.json"),
		);

		// design-prep on the repaired network: no stale package repair, no
		// new site handoff (the pooled fixture has no package lane). Its
		// --root posture reads config from <root>/network.json.
		writeFileSync(
			join(networkRoot, "network.json"),
			JSON.stringify({
				network_id: NETWORK_ID,
				sites: ["site-1", "site-2", "site-3", "site-4"].map((site_id) => ({ site_id })),
			}),
		);
		const prep = spawnSync(
			"bun",
			[join(REPO, ".claude", "skills", "design-satellite-homepage", "scripts", "design-prep.ts"), NETWORK_ID, "--root", networkRoot],
			{
				cwd: seedCopy,
				env: { ...process.env, CLAUDE_PROJECT_DIR: seedCopy, TAMDOMA_TEST_SPEC_ROOT: join(seedCopy, ".spec") },
				encoding: "utf8",
				timeout: 120_000,
			},
		);
		expect(prep.status).toBe(0);
		const handoffsDir = join(networkRoot, "00-network", "homepage-design-handoffs");
		const siteHandoffs = existsSync(handoffsDir)
			? readdirSync(handoffsDir).filter((name) => /^site-.*\.json$/.test(name))
			: [];
		expect(siteHandoffs).toEqual([]);

		// The next build on the same repaired network exits 0.
		const built = runChild("textgate-repaired", [], seedCopy);
		expect(built.result.first.ok).toBe(true);
	}, 300_000);

	test("fixture variant assignment is honored verbatim", () => {
		const { root, result } = runChild("variant-fixture", [
			"--sites",
			"site-2",
			"--variant-fixture",
			"site-2:hero=hero-plain,hierarchy=deep-nav,columns=two-col,footer=grid,header_nav=brand-center",
		]);
		expect(result.first.ok).toBe(true);
		const file = JSON.parse(
			readFileSync(
				join(siteDir(root, "site-2"), "07-build", "variant-assignment.json"),
				"utf8",
			),
		) as { source: string; slots: Record<string, string> };
		expect(file.source).toBe("fixture");
		expect(file.slots.hero).toBe("hero-plain");
		const html = readFileSync(
			join(siteDir(root, "site-2"), "07-build", "dist", "index.html"),
			"utf8",
		);
		expect(html).toContain("site-header brand-center");
		expect(html).toContain("layout-two-col");
	}, 300_000);

	test("injected audit failure keeps the site-render receipt and fails network-build", () => {
		const { root, result } = runChild("bad-audit", [
			"--bad-evidence",
			"site-1",
		]);
		expect(result.first.ok).toBe(false);
		expect(result.first.siteId).toBe("site-1");
		const ledger = ledgerOf(root);
		// the failed site's render receipt stands (completed); the audit failure
		// records a second failed entry
		expect(
			ledger.phase_log.some(
				(entry) =>
					entry.phase === "site-render" &&
					entry.site_id === "site-1" &&
					entry.status === "completed",
			),
		).toBe(true);
		expect(
			ledger.phase_log.some(
				(entry) =>
					entry.phase === "site-render" &&
					entry.site_id === "site-1" &&
					entry.status === "failed",
			),
		).toBe(true);
		const networkBuild = ledger.phase_log.filter(
			(entry) => entry.phase === "network-build",
		);
		expect(networkBuild.some((entry) => entry.status === "completed")).toBe(
			false,
		);
		const last = networkBuild[networkBuild.length - 1];
		expect(last?.status).toBe("failed");
		expect(last?.site_id === "site-1" || (last?.error ?? "").includes("site-1")).toBe(true);
	}, 300_000);

	test("renderer_upgrade intent is recorded and applied", () => {
		const upgradePath = join(RUNS, "upgrade.json");
		mkdirSync(RUNS, { recursive: true });
		const { writeFileSync } = require("node:fs") as typeof import("node:fs");
		writeFileSync(
			upgradePath,
			JSON.stringify({ to_version: CURRENT_RENDERER, site_ids: ["site-3"] }),
		);
		const { root, result } = runChild("upgrade", ["--upgrade", upgradePath]);
		expect(result.first.ok).toBe(true);
		const ledger = ledgerOf(root);
		const intent = (ledger.operator_intents ?? []).find(
			(entry) => entry.intent_id === "renderer_upgrade",
		) as { notes?: string } | undefined;
		expect(intent).toBeDefined();
		expect(intent?.notes ?? "").toContain(`to_version=${CURRENT_RENDERER}`);
		expect(intent?.notes ?? "").toContain("site-3:");
		const record = JSON.parse(
			readFileSync(
				join(siteDir(root, "site-3"), "07-build", "build-record.json"),
				"utf8",
			),
		) as { renderer_version: string };
		expect(record.renderer_version).toBe(CURRENT_RENDERER);
	}, 300_000);

	test("renderer_upgrade migrates the assignment: removed module halts, upgrade renders", async () => {
		// pinned-favicon-record: the injected 0.9.0 copy emits a /favicon.png
		// link, and the recordless-site audit halts icon links to missing files.
		// Seed site-3 a favicon record so its pinned render rebuilds the PNG
		// (the lane's recorded-pinned shape) instead of refusing.
		const catalog = await import("../../../shared/favicon-marks/catalog");
		const draw = await import("../../../shared/favicon-marks/draw");
		const upgradeSeed = join(RUNS, "upgrade-seed");
		cpSync(SEED, upgradeSeed, { recursive: true });
		const recipe = {
			catalog_version: "1.0.0",
			library_version: "1.0.0",
			size: 96,
			colors: { bg: "#f4f6f8", ink: "#36414c", accent: "#376103" },
			font_file: ".claude/shared/favicon-marks/fonts/LiberationSans-Bold.ttf",
			font_sha256: draw.faviconFontSha256(),
			sharp_version: draw.faviconToolVersions().sharp,
			libvips_version: draw.faviconToolVersions().libvips,
		};
		const shape = catalog.SHAPES[0]!;
		const accent = catalog.ACCENTS[0]!;
		const svg = draw.drawFaviconSvg({ shape, accent, letter: "Q", recipe });
		const png = await draw.drawFaviconPng({ shape, accent, letter: "Q", recipe });
		mkdirSync(join(siteDir(upgradeSeed, "site-3"), "07-build"), {
			recursive: true,
		});
		writeFileSync(
			join(siteDir(upgradeSeed, "site-3"), "07-build", "favicon-assignment.json"),
			JSON.stringify({
				schema_version: "1.0.0",
				site_id: "site-3",
				shape,
				accent,
				letter: "Q",
				mark_id: catalog.markId(shape, accent, "Q"),
				recipe,
				svg_sha256: createHash("sha256").update(svg).digest("hex"),
				png_href: "/favicon.png",
				png_sha256: createHash("sha256").update(png).digest("hex"),
				png_size: 96,
			}),
		);
		const { root, result } = runChild("upgrade-migrate", [
			"--sites",
			"site-3",
			"--two-version-upgrade",
			"site-3",
		], upgradeSeed);
		expect(result.first.ok).toBe(true);
		const twoVersion = result.first as unknown as {
			pinOld: { ok: boolean };
			removedModule: {
				ok: boolean;
				code?: string;
				message?: string;
				module: string;
				asserted: boolean;
			};
			upgrade: { ok: boolean };
			priorAssignment: { renderer_version: string; source: string; slots: Record<string, string> };
			afterAssignment: { renderer_version: string; source: string; slots: Record<string, string> };
			recordVersion: string;
		};
		// pinned-favicon-record: the recorded site-3 rebuilds its favicon on the
		// 0.9.0 pin, so pin-old succeeds; the lane still proves migration.
		expect(twoVersion.pinOld.ok).toBe(true);
		expect(twoVersion.removedModule.ok).toBe(false);
		expect(twoVersion.removedModule.code).toBe("VARIANT_ASSIGNMENT_INVALID");
		expect(twoVersion.removedModule.message ?? "").toContain("site-3");
		expect(twoVersion.removedModule.message ?? "").toContain("hero");
		expect(twoVersion.removedModule.message ?? "").toContain(
			twoVersion.removedModule.module,
		);
		const mismatch = (twoVersion as unknown as { targetMismatchNoUpgrade: { ok: boolean; message?: string; asserted: boolean } }).targetMismatchNoUpgrade;
		expect(mismatch.ok).toBe(false);
		expect(mismatch.message ?? "").toContain("0.9.0");
		expect(mismatch.message ?? "").toContain(CURRENT_RENDERER);
		expect(twoVersion.upgrade.ok).toBe(true);
		expect(twoVersion.afterAssignment.renderer_version).toBe(CURRENT_RENDERER);
		expect(twoVersion.recordVersion).toBe(CURRENT_RENDERER);
		expect(twoVersion.afterAssignment.slots).toEqual(
			twoVersion.priorAssignment.slots,
		);
		expect(twoVersion.afterAssignment.source).toBe(
			twoVersion.priorAssignment.source,
		);
	}, 300_000);

	test("recorded renderer_version pins the site; missing frozen dir halts RENDERER_VERSION_UNAVAILABLE", () => {
		const { result } = runChild("missing-version", [
			"--sites",
			"site-1",
			"--pin-version",
			"0.0.0:site-1",
		]);
		expect(result.first.ok).toBe(false);
		expect(result.first.code).toBe("RENDERER_VERSION_UNAVAILABLE");
		expect(result.first.message ?? "").toContain("site-1");
		expect(result.first.message ?? "").toContain("0.0.0");
	}, 300_000);

	test("--dev-source renders dist without record, ledger or audit writes", () => {
		const { root, result } = runChild("dev-source", [
			"--sites",
			"site-1",
			"--dev-source",
		]);
		expect(result.first.ok).toBe(true);
		const dist = join(siteDir(root, "site-1"), "07-build", "dist");
		expect(existsSync(join(dist, "index.html"))).toBe(true);
		// The seeded pin record is read-only input (resolveRendererVersion
		// returns its renderer_version); dev_source never rewrites it.
		const record = JSON.parse(
			readFileSync(
				join(siteDir(root, "site-1"), "07-build", "build-record.json"),
				"utf8",
			),
		) as Record<string, unknown>;
		expect(record.renderer_version).toBe(CURRENT_RENDERER);
		expect(existsSync(join(siteDir(root, "site-1"), "08-audit"))).toBe(false);
		const ledger = ledgerOf(root);
		expect(
			ledger.phase_log.filter((entry) => entry.phase === "site-render").length,
		).toBe(0);
		expect(
			ledger.phase_log.filter((entry) => entry.phase === "network-build")
				.length,
		).toBe(0);
		expect(result.first.sites?.[0]?.auditStatus).toBe("dev-source");
	}, 300_000);

	test("open cycle re-renders only site-1; site-2 stays a read-only comparison peer", () => {
		const { result, stderr } = runChild("cycle", ["--cycle"]);
		expect(result.first.ok).toBe(true);
		const cycle = result.cycle;
		expect(stderr + JSON.stringify(cycle)).toBeTruthy();
		expect(cycle?.ok).toBe(true);
		expect(cycle?.renderedSites).toEqual(["site-1"]);
		expect(cycle?.site1Record).toBe(true);
		expect(cycle?.site1SiteRenderCompleted).toBe(true);
		// status-facts criterion 3: the subset build writes its completed
		// network-build entry for site-1 only, so site-2's earlier failure
		// would remain uncovered.
		expect(cycle?.networkBuildSiteIds).toEqual(["site-1"]);
		expect(cycle?.site2?.distBefore).toBe(cycle?.site2?.distAfter);
		expect(JSON.stringify(cycle?.site2?.entriesBefore)).toBe(
			JSON.stringify(cycle?.site2?.entriesAfter),
		);
		expect(cycle?.comparison === "pass" || cycle?.comparison === "skipped").toBe(
			true,
		);
		expect(cycle?.pairSites ?? []).toContain("site-2");
	}, 300_000);

	test("renderer deploy preflight passes and refuses each mutated input e2e", () => {
		const { root, result } = runChild("deploy-e2e", [
			"--deploy",
			"site-1",
			"--deploy-mutate",
		]);
		expect(result.first.ok).toBe(true);
		expect(result.deploy?.ok).toBe(true);
		const record = JSON.parse(
			readFileSync(
				join(siteDir(root, "site-1"), "07-build", "build-record.json"),
				"utf8",
			),
		) as { dist_tree_hash: string };
		expect(result.deploy?.distHash).toBe(record.dist_tree_hash);
		const mutations = result.deployMutations ?? {};
		const expected: Record<string, { code: string; named: string }> = {
			"dist-byte": { code: "STALE_BUILD_DETECTED", named: "" },
			"record-hash": { code: "STALE_BUILD_DETECTED", named: "" },
			"ledger-hash": { code: "STALE_BUILD_DETECTED", named: "" },
			tokens: { code: "STALE_BUILD_DETECTED", named: "tokens" },
			"variant-assignment": {
				code: "STALE_BUILD_DETECTED",
				named: "variant_assignment",
			},
			"page-schema": { code: "STALE_BUILD_DETECTED", named: "page_schema" },
			content: { code: "STALE_BUILD_DETECTED", named: "content" },
			image: { code: "STALE_BUILD_DETECTED", named: "images" },
			domain: { code: "STALE_BUILD_DETECTED", named: "site_url" },
			"record-missing": { code: "BUILD_RECORD_INVALID", named: "" },
		};
		for (const [kind, want] of Object.entries(expected)) {
			const outcome = mutations[kind];
			expect(kind + ": " + JSON.stringify(outcome)).toContain(want.code);
			expect(outcome?.ok).toBe(false);
			if (want.named.length > 0) {
				expect(outcome?.message ?? "").toContain(want.named);
			}
		}
	}, 300_000);
	test("stale unbuilt assignment recovers through gate and build (criterion 3)", () => {
		const { result } = runChild("stale-recover", ["--stale-recover", "site-1"]);
		const lane = result.first as unknown as {
			ok: boolean;
			stage?: string;
			fileVersion?: string;
			fileSource?: string;
			contentHash?: string | null;
			bodyAfter?: string;
			photosChanged?: boolean;
			render?: { ok: boolean; code?: string; message?: string };
		};
		expect(JSON.stringify(lane)).toContain("ok");
		expect(lane.fileVersion).toBe(CURRENT_RENDERER);
		expect(lane.fileSource).toBe("seed");
		expect(lane.contentHash).toBe(lane.bodyAfter);
		expect(lane.photosChanged).toBe(true);
		expect(lane.render?.ok, JSON.stringify(lane.render)).toBe(true);
		expect(lane.ok).toBe(true);
	}, 300_000);

	test("missing target module: built site halts on the dropped module (criterion 3)", () => {
		// B-F3 (new-site pooled refusal) makes a recordless site on a pooled
		// renderer a dead contract, so only the built leg remains realizable.
		const { result } = runChild("module-drop-built", ["--module-drop", "built"]);
		expect(JSON.stringify(result.first), "built").toContain('"ok":true');
	}, 300_000);

	test("upgraded site's migrated pair is never drawn for a new site (criterion 5)", () => {
		const { result } = runChild("spread-upgrade", ["--spread-upgrade"]);
		const lane = result.first as unknown as {
			ok: boolean;
			rendered?: { ok: boolean; code?: string; message?: string };
			s3?: { slots: Record<string, string> };
			s4?: { slots: Record<string, string> } | null;
			plantedMain?: string;
			plantedChrome?: string;
		};
		expect(lane.rendered?.ok, JSON.stringify(lane.rendered)).toBe(true);
		expect(lane.s4).not.toBeNull();
		const pair = (doc: { slots: Record<string, string> }) =>
			doc.slots.hero + "|" + doc.slots.columns;
		const chrome = (doc: { slots: Record<string, string> }) =>
			doc.slots.header_nav + "|" + doc.slots.footer;
		expect(pair(lane.s4 as never)).not.toBe(lane.plantedMain);
		expect(chrome(lane.s4 as never)).not.toBe(lane.plantedChrome);
		expect(lane.ok).toBe(true);
	}, 300_000);

	test("upgrade recovery: file matching neither record nor target migrates per source and renders; repeat writes nothing", () => {
		const { result } = runChild("upgrade-recovery", ["--upgrade-recovery"]);
		const lane = result.first as unknown as {
			ok: boolean;
			current: string;
			mid: string;
			planted: Record<
				string,
				{ profile: string; slots: Record<string, string>; source: string }
			>;
			first: { ok: boolean; code?: string; message?: string };
			second: { ok: boolean; code?: string; message?: string };
			after: Record<
				string,
				{
					renderer_version: string;
					source: string;
					profile: string | null;
					slots: Record<string, string>;
					recordVersion: string;
					dist: boolean;
				}
			>;
			repeatIdentical: Record<string, boolean>;
		};
		expect(lane.first.ok, JSON.stringify(lane.first)).toBe(true);
		for (const siteId of ["site-1", "site-2", "site-3"]) {
			const want = lane.planted[siteId];
			const got = lane.after[siteId];
			expect(want, `planted ${siteId}`).toBeDefined();
			expect(got, `after ${siteId}`).toBeDefined();
			if (want === undefined || got === undefined) continue;
			expect(got.renderer_version).toBe(lane.current);
			expect(got.recordVersion).toBe(lane.current);
			expect(got.dist).toBe(true);
			expect(got.source).toBe(want.source);
			expect(got.profile).toBe(want.profile);
			expect(got.slots).toEqual(want.slots);
		}
		expect(lane.second.ok, JSON.stringify(lane.second)).toBe(true);
		for (const siteId of ["site-1", "site-2", "site-3"]) {
			expect(lane.repeatIdentical[siteId], `repeat ${siteId}`).toBe(true);
		}
		expect(lane.ok).toBe(true);
	}, 300_000);

	test("prepass and planFavicons halts append one failed network-build entry and rethrow; dev_source and deferred RVU write none", () => {
		const { result } = runChild("upgrade-recovery-halts", [
			"--upgrade-recovery-halts",
		]);
		const lane = result.first as unknown as {
			ok: boolean;
			droppedHero: string;
			legs: Record<
				string,
				{
					outcome: { ok: boolean; code?: string; message?: string };
					entries: Array<{
						phase: string;
						site_id: string | null;
						status: string;
						error: string | null;
					}>;
					unchanged: boolean;
				}
			>;
		};
		const leg = lane.legs;
		expect(leg).toBeDefined();
		const oneFailedEntry = (
			name: string,
			code: string,
			siteId: string | null,
			messageBits: string[],
		): void => {
			const entry = leg[name];
			expect(entry, name).toBeDefined();
			if (entry === undefined) return;
			expect(entry.outcome.ok, `${name} outcome`).toBe(false);
			expect(entry.outcome.code, `${name} raised code`).toBe(code);
			expect(entry.entries.length, `${name} ledger delta`).toBe(1);
			const added = entry.entries[0];
			expect(added?.phase).toBe("network-build");
			expect(added?.status).toBe("failed");
			expect(added?.site_id).toBe(siteId);
			expect(added?.error ?? "").toContain(code);
			for (const bit of messageBits) {
				expect(added?.error ?? "").toContain(bit);
			}
			expect(entry.unchanged, `${name} planted files unchanged`).toBe(true);
		};
		oneFailedEntry("planFavicons", "FAVICON_REASSIGN_NOT_TARGET", "site-4", [
			"site-4",
		]);
		oneFailedEntry("moduleDrop", "VARIANT_ASSIGNMENT_INVALID", null, [
			lane.droppedHero,
			"modules.json",
		]);
		oneFailedEntry("profileUnknown", "VARIANT_PROFILE_UNKNOWN", null, [
			"prof-ghost",
		]);
		oneFailedEntry("unlisted", "VARIANT_ASSIGNMENT_INVALID", null, [
			"site-3",
		]);
		const devSource = leg.devSource;
		expect(devSource).toBeDefined();
		expect(devSource?.outcome.ok).toBe(false);
		expect(devSource?.outcome.code).toBe("VARIANT_ASSIGNMENT_INVALID");
		expect(devSource?.entries.length).toBe(0);
		expect(devSource?.unchanged).toBe(true);
		const deferred = leg.deferredRvu;
		expect(deferred).toBeDefined();
		expect(deferred?.outcome.ok).toBe(false);
		expect(deferred?.outcome.code).toBe("RENDERER_VERSION_UNAVAILABLE");
		expect(deferred?.outcome.message ?? "").toContain("site-4");
		expect(deferred?.entries.length).toBe(0);
		expect(deferred?.unchanged).toBe(true);
	}, 300_000);

	test("network spread: four fixture sites render with distinct (hero, columns) pairs", () => {
		const { root, result } = runChild("network-spread");
		expect(result.first.ok).toBe(true);
		expect(result.first.sites?.length).toBe(4);
		expect(
			result.first.comparison === "pass" ||
				result.first.comparison === "skipped",
		).toBe(true);
		const pairs = new Set<string>();
		for (const siteId of ["site-1", "site-2", "site-3", "site-4"]) {
			const file = JSON.parse(
				readFileSync(
					join(siteDir(root, siteId), "07-build", "variant-assignment.json"),
					"utf8",
				),
			) as {
				renderer_version: string;
				source: string;
				slots: Record<string, string>;
			};
			expect(file.source).toBe("seed");
			expect(file.renderer_version).toBe(CURRENT_RENDERER);
			pairs.add(`${file.slots.hero}|${file.slots.columns}`);
			const html = readFileSync(
				join(siteDir(root, siteId), "07-build", "dist", "index.html"),
				"utf8",
			);
			// Assert only markup the frozen bundle and the post-freeze source
			// both emit: every header variant carries the site nav (nav-minimal
			// included), hero-plain carries no lede paragraph, and the bundle
			// has no hero-side aside.
			const header = file.slots.header_nav;
			expect(html.includes(`class="site-header brand-center`)).toBe(
				header === "brand-center",
			);
			expect(
				html.includes(`<nav class="bg-surface-card" aria-label="Site">`),
			).toBe(true);
			const hero = file.slots.hero;
			const heroSection =
				html.split(`<section class="hero`)[1]?.split("</section>")[0] ?? "";
			expect(html.includes(`class="hero hero-split`)).toBe(
				hero === "hero-split",
			);
			expect(heroSection.includes("<p")).toBe(hero !== "hero-plain");
		}
		expect(pairs.size).toBe(4);
	}, 300_000);

});

// Criterion 5's successful-build leg: the gate-produced request on a
// package carrier must survive a body-side repair and a design-prep
// evaluation, then the same request-bearing network renders cleanly.
// The chain seed is the real-renderer network that already ships package
// sites, so the only machinery needed is planting a body↔template
// repeat, the gate's own request, and the prep directions file.
describe("text gate end-to-end on a package network", () => {
	const DESIGN_PREP = join(REPO, ".claude/skills/design-satellite-homepage/scripts/design-prep.ts");
	const chainRun = (tag: string): ChainCtx & RunRoot => {
		const base = makeRunRoot(mkdtempSync(join(tmpdir(), "gate-chain-" + tag + "-")));
		const ctx: ChainCtx & RunRoot = {
			...base,
			artifactRoot: join(base.runRoot, "seo", "satellite-network", CHAIN_NETWORK_ID),
			controlRoot: join(base.runRoot, ".spec", "workspaces", "seo", "satellite-network", CHAIN_NETWORK_ID),
			report: [],
		};
		linkOrSandboxClaude(ctx, REPO, null);
		seedChain(ctx);
		for (const siteId of ["site-1", "site-2"]) {
			const siteRoot = join(chainRoot(ctx), siteId);
			copyTree(join(CHAIN_SITE_PACKAGES, siteId), join(siteRoot, "05-design-system", "site-design"));
			rmSync(join(siteRoot, "03-ia", "chrome-plan.json"), { force: true });
			writeHomeDisplay(siteRoot, "Home " + siteId);
			// replan-walk D8: the saved plan-inputs record keeps the accepted
			// package off the redesign path in design-prep.
			writeFileSync(
				join(siteRoot, "05-design-system", "site-design", "plan-inputs.json"),
				JSON.stringify(designPlanInputs(siteRoot))
			);
		}
		activateRunRoot(ctx);
		return ctx;
	};

	const snap = (root: string): Map<string, string> => {
		const map = new Map<string, string>();
		const walk = (dir: string, rel: string): void => {
			for (const name of readdirSync(dir)) {
				const abs = join(dir, name);
				const relPath = rel === "" ? name : rel + "/" + name;
				try {
					map.set(relPath, createHash("sha256").update(readFileSync(abs)).digest("hex"));
				} catch {
					walk(abs, relPath);
				}
			}
		};
		if (existsSync(root)) walk(root, "");
		return map;
	};
	const snapDiff = (before: Map<string, string>, after: Map<string, string>): string[] => {
		const diffs: string[] = [];
		for (const [rel, hash] of after) if (before.get(rel) !== hash) diffs.push(rel);
		for (const rel of before.keys()) if (!after.has(rel)) diffs.push(rel);
		return diffs.sort();
	};

	test("the carrier's gate request stays pending through body repair and prep, then the network renders", async () => {
		const ctx = chainRun("e2e");
		try {
			// Body (site-1, content lane) versus late text on site-2's saved
			// package template (design lane): the request lands on site-2.
			const repeated = "Every drain we clear keeps the line open.";
			const homeMd = join(chainRoot(ctx), "site-1", "04-content", "pages", "home.md");
			const originalHome = readFileSync(homeMd, "utf8");
			writeFileSync(homeMd, originalHome + "\n" + repeated + "\n");
			const template = join(chainRoot(ctx), "site-2", "05-design-system", "site-design", "templates", "home.html");
			writeFileSync(template, "<main>{{page.title}}<p>" + repeated + "</p>{{{body}}}</main>\n");
			const requestFile = join("site-2", "05-design-system", "design-review-request.json");
			const requestPath = join(chainRoot(ctx), requestFile);
			const packageDir = join(chainRoot(ctx), "site-2", "05-design-system", "site-design");

			// Refusal: the write barrier admits only the carrier's request.
			const beforeControl = snap(ctx.controlRoot);
			const beforeSites = snap(ctx.artifactRoot);
			try {
				await renderSites(CHAIN_NETWORK_ID, undefined, { dev_source: true });
				expect.unreachable();
			} catch (error) {
				expect(error).toBeInstanceOf(RenderNetworkHalt);
				const halt = error as RenderNetworkHalt;
				expect(halt.code).toBe("NETWORK_TEXT_REPEAT");
				expect(halt.message).toContain("site-1");
				expect(halt.message).toContain("site-2");
				expect(halt.message).toContain("templates/home.html");
			}
			expect(snapDiff(beforeControl, snap(ctx.controlRoot))).toEqual([]);
			expect(snapDiff(beforeSites, snap(ctx.artifactRoot))).toEqual([requestFile.replace(/\\/g, "/")]);
			const request = JSON.parse(readFileSync(requestPath, "utf8")) as { consumed_at?: string; reasons: string[] };
			expect(request.consumed_at).toBeUndefined();
			expect(request.reasons.some((r) => r.startsWith("SITE_PACKAGE_TEXT_REPEAT"))).toBe(true);
			const packageSnapshot = snap(packageDir);

			// Repair only the body side; the package and its request persist.
			writeFileSync(homeMd, originalHome);
			expect(snapDiff(packageSnapshot, snap(packageDir))).toEqual([]);

			// design-prep on the request-bearing root: the reason is dead,
			// so no site repair handoff and no consumption.
			// --root design-prep treats the argument as the artifact root
			// (sites and network.json live directly under it).
			writeFileSync(join(ctx.artifactRoot, "network.json"), JSON.stringify({
				network_id: CHAIN_NETWORK_ID,
				sites: ["site-1", "site-2"].map((site_id) => ({ site_id })),
			}));
			// Directions must name exactly the page kinds each sitemap uses.
			const directions = ["site-1", "site-2"].map((site_id, i) => {
				const sitemap = JSON.parse(readFileSync(join(chainRoot(ctx), site_id, "03-ia", "sitemap.json"), "utf8")) as {
					pages: Array<{ page_kind: string }>;
				};
				const kinds = [...new Set(sitemap.pages.map((p) => p.page_kind))];
				return {
					site_id,
					direction: "direction-" + (i + 1),
					kinds: Object.fromEntries(kinds.map((kind) => [kind, kind + "-idea-" + (i + 1)])),
					arrangements: Object.fromEntries(kinds.map((kind) => [kind, "one-column"])),
					lockup: "separate",
					pinning: "static",
				};
			});
			writeFileSync(join(ctx.artifactRoot, "00-network", "homepage-directions.json"), JSON.stringify(directions));
			const prep = spawnSync("bun", [DESIGN_PREP, CHAIN_NETWORK_ID, "--root", ctx.artifactRoot], {
				encoding: "utf8",
				timeout: 120_000,
			});
			expect(prep.status).toBe(0);
			const handoffs = join(ctx.artifactRoot, "00-network", "homepage-design-handoffs");
			const siteHandoffs = existsSync(handoffs)
				? readdirSync(handoffs).filter((name) => /^site-/.test(name))
				: [];
			expect(siteHandoffs).toEqual([]);
			const afterPrep = JSON.parse(readFileSync(requestPath, "utf8")) as { consumed_at?: string; reasons: string[] };
			expect(afterPrep.consumed_at).toBeUndefined();
			expect(afterPrep.reasons).toEqual(request.reasons);

			// The request-bearing network builds: dist output proves the
			// render ran, and the pending request is still untouched.
			const summary = await renderSites(CHAIN_NETWORK_ID, undefined, { dev_source: true });
			expect(summary.sites.map((s) => s.siteId).sort()).toEqual(["site-1", "site-2"]);
			expect(existsSync(join(chainRoot(ctx), "site-1", "07-build", "dist", "index.html"))).toBe(true);
			expect(existsSync(join(chainRoot(ctx), "site-2", "07-build", "dist", "index.html"))).toBe(true);
			expect(JSON.parse(readFileSync(requestPath, "utf8")).consumed_at).toBeUndefined();
		} finally {
			rmSync(ctx.runRoot, { recursive: true, force: true });
		}
	});
});

describe("renderer version gating", () => {
	test("unlisted Bun halts RENDERER_RUNTIME_UNTESTED naming both", async () => {
		const { mkdtempSync } = await import("node:fs");
		const { tmpdir } = await import("node:os");
		const { versionDirFor } = await import("../scripts/render-sites");
		const dir = mkdtempSync(join(tmpdir(), "rv-"));
		const versionDir = join(dir, "renderers", "9.9.9");
		mkdirSync(versionDir, { recursive: true });
		writeFileSync(join(versionDir, "render.js"), "// stub\n");
		writeFileSync(
			join(versionDir, "modules.json"),
			JSON.stringify({ renderer_version: "9.9.9", variant_modules: {} }),
		);
		writeFileSync(
			join(versionDir, "runtimes.json"),
			JSON.stringify({ bun: ["0.0.0-test"] }),
		);
		try {
			versionDirFor("9.9.9", "site-1", dir);
			expect.unreachable();
		} catch (error) {
			const halt = error as { code: string; message: string };
			expect(halt.code).toBe("RENDERER_RUNTIME_UNTESTED");
			expect(halt.message).toContain("9.9.9");
			expect(halt.message).toContain("0.0.0-test");
			expect(halt.message).toContain(Bun.version);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});
});

describe("scriptless-menu upgrade path", () => {
	// Criterion 6: a package site recorded at the previous frozen renderer
	// takes the new version when a renderer_upgrade intent names it, and an
	// unlisted site in the same run keeps its pin — its dist still carries
	// the 1.17.2 menu script while site-1's dist holds no non-JSON-LD script.
	test("a renderer_upgrade intent moves a recorded site to the new version and leaves the unlisted pinned", async () => {
		const base = makeRunRoot(mkdtempSync(join(tmpdir(), "scriptless-upgrade-")));
		const ctx: ChainCtx & RunRoot = {
			...base,
			artifactRoot: join(base.runRoot, "seo", "satellite-network", CHAIN_NETWORK_ID),
			controlRoot: join(base.runRoot, ".spec", "workspaces", "seo", "satellite-network", CHAIN_NETWORK_ID),
			report: [],
		};
		linkOrSandboxClaude(ctx, REPO, null);
		seedChain(ctx);
		for (const siteId of ["site-1", "site-2"]) {
			const siteRoot = join(chainRoot(ctx), siteId);
			copyTree(join(CHAIN_SITE_PACKAGES, siteId), join(siteRoot, "05-design-system", "site-design"));
			rmSync(join(siteRoot, "03-ia", "chrome-plan.json"), { force: true });
			writeHomeDisplay(siteRoot, "Home " + siteId);
			writeFileSync(
				join(siteRoot, "05-design-system", "site-design", "plan-inputs.json"),
				JSON.stringify(designPlanInputs(siteRoot)),
			);
			// Pre-state: site-1 is recorded at the previous frozen version;
			// site-2 stays pinned at 1.17.2, the last frozen bundle that still
			// emits the menu script (1.17.3 went script-free), so the unlisted
			// pin keeps observable scripted-menu output.
			const pinnedVersion = siteId === "site-2" ? "1.17.2" : PREVIOUS_RENDERER;
			mkdirSync(join(siteRoot, "07-build"), { recursive: true });
			writeFileSync(
				join(siteRoot, "07-build", "build-record.json"),
				JSON.stringify({
					_schema_version: "1.0.0",
					site_id: siteId,
					renderer_version: pinnedVersion,
					site_url: `https://${siteId}.fixture.test`,
					dist_tree_hash: createHash("sha256").update(siteId + "-dist").digest("hex"),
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
						].map((key) => [key, createHash("sha256").update(siteId + "|" + key).digest("hex")]),
					),
				}),
			);
		}
		activateRunRoot(ctx);
		const upgradePath = join(chainRoot(ctx), "00-network", "renderer-upgrade.json");
		writeFileSync(
			upgradePath,
			JSON.stringify({ to_version: CURRENT_PACKAGE_RENDERER, site_ids: ["site-1"] }),
		);
		const evidenceDir = join(
			REPO,
			".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1",
		);
		try {
			await withChainRunRoot(ctx, async () => {
				// Recorded replay consumes the manifest's lighthouse pin, the
				// same way chainRunBuild's recorded leg does. renderSites runs
				// in-process so the dilutor-liveness stub answers its probes —
				// chainRunBuild does the same for that reason.
				const manifest = JSON.parse(
					readFileSync(join(evidenceDir, "..", "manifest.json"), "utf8"),
				) as { versions: { lighthouse: string } };
				process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = manifest.versions.lighthouse;
				const summary = await renderSites(CHAIN_NETWORK_ID, ["site-1", "site-2"], {
					renderer_upgrade: { to_version: CURRENT_PACKAGE_RENDERER, site_ids: ["site-1"] },
					frozen_time_iso: "2026-05-10T12:00:00.000Z",
					audit_evidence_dir: evidenceDir,
				});
				expect(summary.sites.map((s) => s.siteId).sort()).toEqual(["site-1", "site-2"]);
				for (const site of summary.sites) {
					expect(site.auditStatus, site.siteId).toBe("pass");
				}
			});
			const recordOf = (siteId: string): { renderer_version: string } =>
				JSON.parse(
					readFileSync(join(chainRoot(ctx), siteId, "07-build", "build-record.json"), "utf8"),
				) as { renderer_version: string };
			const distHtmlFiles = (siteId: string): string[] => {
				const walk = (dir: string): string[] =>
					readdirSync(dir).flatMap((name) => {
						const abs = join(dir, name);
						return statSync(abs).isDirectory()
							? walk(abs)
							: name.endsWith(".html")
								? [abs]
								: [];
					});
				return walk(join(chainRoot(ctx), siteId, "07-build", "dist"));
			};
			const nonJsonLd = (html: string): number =>
				[...html.matchAll(/<script(?![^>]*ld\+json)[^>]*>/gi)].length;

			// Listed site: renders at the new version, script-free everywhere.
			expect(recordOf("site-1").renderer_version).toBe(CURRENT_PACKAGE_RENDERER);
			for (const file of distHtmlFiles("site-1")) {
				expect(nonJsonLd(readFileSync(file, "utf8")), file).toBe(0);
			}
			// Unlisted site: keeps the 1.17.2 pin and its menu script.
			expect(recordOf("site-2").renderer_version).toBe("1.17.2");
			const site2Index = readFileSync(
				join(chainRoot(ctx), "site-2", "07-build", "dist", "index.html"),
				"utf8",
			);
			expect(site2Index).toContain("menu.open = false");
		} finally {
			rmSync(base.runRoot, { recursive: true, force: true });
		}
	}, 300_000);

	test("photo floor: a missing photos.json at a floor-or-newer target halts before any write naming site and route", () => {
		const { result } = runChild("photo-floor-halt", [
			"--sites", "site-1",
			"--photo-floor-strip", "site-1",
		]);
		expect(result.first.ok, JSON.stringify(result.first)).toBe(false);
		expect(result.first.code).toBe("PHOTOS_FILE_MISSING");
		expect(result.first.siteId).toBe("site-1");
		expect(result.first.message ?? "").toContain("network-photo-gate");
		// The halt is before any write: the whole tree is byte-identical, so no
		// frozen bundle ran, no ledger entry was written and no dist exists.
		expect(result.treeBeforeHalt).toBeDefined();
		expect(result.treeAfterHalt).toEqual(result.treeBeforeHalt);
	}, 300_000);

	test("photo floor: a target pinned below PHOTO_MIN_VERSION is exempt — the render proceeds past the floor", () => {
		// No below-floor pooled renderer passes today's audit, so the proof is
		// not a green end-to-end render: it is that the run reaches the render
		// stage at all — dist output exists — and the failure is anything but
		// the floor's halt code. A wrongly-unconditional floor halts before any
		// write, so both assertions flip red.
		const { root, result, stderr } = runChild("photo-floor-below", [
			"--sites", "site-1",
			"--pin-version", "1.1.0:site-1",
			"--photo-floor-strip", "site-1",
		]);
		expect(result.first.code, stderr + JSON.stringify(result.first)).not.toBe("PHOTOS_FILE_MISSING");
		expect(
			existsSync(join(siteDir(root, "site-1"), "07-build", "dist", "index.html")),
			"a below-floor target must reach the render stage",
		).toBe(true);
	}, 300_000);
});
