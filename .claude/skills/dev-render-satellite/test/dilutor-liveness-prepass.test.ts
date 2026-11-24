/**
 * Criterion tests for the dilutor-liveness pre-pass (liveness-prepass):
 * renderSites runs the audit's check-dilutor-liveness over every target's
 * dilutors.json after the site-package pre-pass and before the
 * renderer_upgrade intent write. A challenge plus a 404 halts one
 * UNVERIFIED RenderNetworkHalt naming both (criterion 1), a 404-only
 * failure halts FAILED (criterion 2), all-live renders on (criterion 3), a
 * missing manifest stops at once with the audit's own code and site id
 * (criterion 4), and dev_source sends no liveness request (criterion 5).
 *
 * Same fixture shape as photo-gate criterion 4: real producers build the
 * network once, renderSites runs in process in audited mode through
 * ensureDilutorLivenessStub, and a test-owned loopback server answers the
 * challenge, 404 and live routes the rewritten manifests cite while
 * counting requests.
 */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
	cpSync,
	existsSync,
	mkdtempSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { currentBuildInputHashesSync } from "../../_shared/libraries/build-record";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
	activateRunRoot,
	buildFixtureSites,
	FROZEN,
	linkOrSandboxClaude,
	makeRunRoot,
	NETWORK_ID,
	readJson,
	sha256,
	siteRootOf,
	writeHomeDisplay,
	writeJson,
	type RunRoot,
} from "./fixture-ctx";
import {
	RenderNetworkHalt,
	renderSites,
} from "../scripts/render-sites";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const PACKAGE_SRC = join(REPO, ".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1");
const RENDERERS_DIR = join(REPO, ".claude", "skills", "dev-render-satellite", "renderers");
const FROZEN_PIN = readdirSync(RENDERERS_DIR)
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

let ctx: RunRoot;
let restoreFetch: () => void = () => {};

const ledgerPath = () => join(ctx.controlRoot, "ledger.json");
const siteRoot = (id: string) => siteRootOf(ctx, id);
const dilutorsPath = (id: string) => join(siteRoot(id), "04-content", "dilutors.json");

/** Schema-valid manifest citing the given loopback routes on page `home`. */
function writeDilutors(id: string, routes: string[]): void {
	writeJson(dilutorsPath(id), {
		schema_version: "0.1.0",
		site_id: id,
		mode: "production",
		generated_at: FROZEN,
		dilutor_count_range: { min: 1, max: 1 },
		pages: routes.map((route, index) => ({
			slug: index === 0 ? "home" : `page-${index}`,
			dilutors: [
				{
					url: `${dilutorBase}${route}`,
					title: `${id} dilutor ${route}`,
					source: "fresh",
					verified_at: FROZEN,
				},
			],
		})),
	});
}

function pinSite(id: string): void {
	const root = siteRootOf(ctx, id);
	if (!existsSync(join(root, "03-ia", "sitemap.json"))) return;
	// one-build-freshness-rule: real input hashes plus the site_url the
	// freshness rule resolves (ledger name, then preferred_name) so a held
	// pinned site reads fresh.
	const ledger = existsSync(ledgerPath())
		? readJson<{ sites?: Array<{ site_id: string; domain?: { name?: string } | null }> }>(ledgerPath())
		: { sites: [] };
	const config = readJson<{ sites?: Array<{ site_id: string; domain?: { preferred_name?: string } | null }> }>(
		join(ctx.controlRoot, "satellite-network-config.json"),
	);
	const name = (ledger.sites ?? []).find((site) => site.site_id === id)?.domain?.name
		?? (config.sites ?? []).find((site) => site.site_id === id)?.domain?.preferred_name
		?? id + ".fixture.test";
	writeJson(join(root, "07-build", "build-record.json"), {
		_schema_version: "1.0.0",
		site_id: id,
		renderer_version: FROZEN_PIN,
		site_url: "https://" + name,
		dist_tree_hash: sha256(id + "|pinned-dist"),
		input_hashes: currentBuildInputHashesSync(root),
	});
}

function pinSeededSites(): void {
	for (const name of readdirSync(ctx.artifactRoot)) {
		pinSite(name);
	}
}

const unpinSite = (id: string): void => {
	rmSync(join(siteRoot(id), "07-build", "build-record.json"), { force: true });
};

/** Same site-design package copy as photo-gate's writeProbePackage. */
function writeProbePackage(id: string): void {
	const root = siteRoot(id);
	const pkgDir = join(root, "05-design-system", "site-design");
	cpSync(PACKAGE_SRC, pkgDir, { recursive: true });
	const manifestPath = join(pkgDir, "manifest.json");
	const manifest = readJson<{ templates: Record<string, string> }>(manifestPath);
	const sitemap = readJson<{ pages: { page_kind: string }[] }>(join(root, "03-ia", "sitemap.json"));
	for (const kind of new Set(sitemap.pages.map((page) => page.page_kind))) {
		if (kind in manifest.templates) continue;
		const rel = "templates/" + kind + ".html";
		writeFileSync(join(pkgDir, rel), "<div>{{{items}}}</div>");
		manifest.templates[kind] = rel;
	}
	writeJson(manifestPath, manifest);
	if (!existsSync(join(root, "04-content", "home-display.json"))) {
		writeHomeDisplay(root, "Home " + id);
	}
}

const archivePeers = (keep: string[]): void => {
	const ledger = readJson<{ sites: Array<Record<string, unknown>> }>(ledgerPath());
	const config = readJson<{ sites: Array<{ site_id: string; site_type: string }> }>(
		join(ctx.controlRoot, "satellite-network-config.json"),
	);
	const template = ledger.sites[0];
	for (const row of ledger.sites) {
		if (!keep.includes(String(row.site_id))) row.current_state = "archived";
	}
	for (const site of config.sites) {
		if (keep.includes(site.site_id)) continue;
		if (ledger.sites.some((row) => row.site_id === site.site_id)) continue;
		if (template === undefined) throw new Error("no ledger row template");
		const row = JSON.parse(JSON.stringify(template)) as Record<string, unknown>;
		row.site_id = site.site_id;
		row.site_type = site.site_type;
		row.artifact_root = `${String(template.artifact_root).replace(/site-[0-9]+$/, "")}${site.site_id}`;
		row.current_state = "archived";
		delete row.halt_reason;
		ledger.sites.push(row);
	}
	writeJson(ledgerPath(), ledger);
};

const restoreLivePeers = (): void => {
	const ledger = readJson<{ sites: Array<Record<string, unknown>> }>(ledgerPath());
	for (const row of ledger.sites) delete row.current_state;
	writeJson(ledgerPath(), ledger);
};

/** Restore the ledger keys appendPhaseLog/updateNetworkLedger need. */
const restoreLedgerForRender = (): void => {
	const ledger = readJson<Record<string, unknown>>(ledgerPath());
	ledger.operator_intents = [];
	delete ledger.update_cycles;
	writeJson(ledgerPath(), ledger);
};

// Audit-evidence replication of render-fixture-run's writeToolEvidence
// (photo-gate's copy): the runner self-executes on import.
const predictedSampleFiles = (root: string, sampleSize: number): string[] => {
	const dist = join(root, "07-build", "dist");
	const sitemap = readJson<{
		pages: Array<{ slug: string; url_path?: string; page_kind?: string }>;
	}>(join(root, "03-ia", "sitemap.json"));
	const entries = (sitemap.pages || [])
		.filter((page) => page.url_path !== undefined)
		.map((page) => {
			const route = page.url_path as string;
			const rel = route === "/" ? "index.html" : `${route.slice(1)}/index.html`;
			return { slug: page.slug, page_kind: page.page_kind ?? page.slug, file_path: join(dist, rel) };
		});
	const byKind = new Map<string, (typeof entries)[number]>();
	for (const entry of entries) {
		if (!byKind.has(entry.page_kind)) byKind.set(entry.page_kind, entry);
	}
	const home = entries.find(
		(entry) => entry.slug === "index" || entry.page_kind === "home",
	);
	const required = [home, ...[...byKind.values()].filter((entry) => entry !== home)]
		.filter((entry): entry is NonNullable<typeof entry> => entry !== undefined);
	const remaining = entries
		.filter((entry) => !required.some((req) => req.file_path === entry.file_path))
		.sort((left, right) => sha256(left.file_path).localeCompare(sha256(right.file_path)));
	return [...required, ...remaining].slice(0, sampleSize).map((entry) => entry.file_path);
};

const slugForFile = (dist: string, filePath: string): string => {
	const rel = filePath
		.slice(dist.length + 1)
		.replace(/\\/g, "/")
		.replace(/\/index\.html$/, "")
		.replace(/\.html$/, "");
	return rel === "index" || rel.length === 0 ? "index" : rel;
};

const writeToolEvidence = (id: string): void => {
	const root = siteRoot(id);
	const dist = join(root, "07-build", "dist");
	const config = readJson<Record<string, unknown>>(
		join(ctx.controlRoot, "satellite-network-config.json"),
	);
	const sampled = predictedSampleFiles(
		root,
		Number(config.lighthouse_sample_size_per_site ?? 6),
	);
	const tokens = readFileSync(join(root, "05-design-system", "tokens.yaml"), "utf8");
	const themeMode = tokens.match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? "light";
	const schemes = themeMode === "both" ? ["light", "dark"] : [themeMode];
	const evidenceDir = join(ctx.runRoot, ".fixture-evidence", id);
	mkdirSync(evidenceDir, { recursive: true });
	writeJson(join(evidenceDir, "lighthouse.json"), {
		pages: sampled.map((file) => ({
			path: slugForFile(dist, file),
			scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 },
		})),
	});
	writeJson(join(evidenceDir, "contrast.json"), {
		pages: sampled.flatMap((file) =>
			schemes.map((scheme) => ({
				path: slugForFile(dist, file),
				scheme,
				records: [
					{
						selector: ".text-role-body",
						excerpt: "sample text",
						foreground: "#1F2937",
						fontSizePx: 16,
						fontWeight: 400,
						opacity: 1,
						backgrounds: [
							{ selector: "body", color: "#FAF6EF", image: "none", opacity: 1 },
						],
					},
				],
			})),
		),
	});
	writeJson(join(evidenceDir, "exiftool.json"), []);
};

// ---------- loopback dilutor server ----------

const dilutorHits: string[] = [];
const dilutorServer = Bun.serve({
	port: 0,
	hostname: "127.0.0.1",
	idleTimeout: 60,
	fetch(req: Request): Response {
		const path = new URL(req.url).pathname;
		dilutorHits.push(path);
		if (path === "/challenge")
			return new Response("ok", { status: 200, headers: { "cf-mitigated": "challenge" } });
		if (path === "/missing") return new Response("gone", { status: 404 });
		if (path === "/live" || path === "/live-2") return new Response("ok", { status: 200 });
		return new Response("unexpected", { status: 500 });
	},
});
const dilutorBase = `http://127.0.0.1:${dilutorServer.port}`;
const hitsFor = (route: string): number => dilutorHits.filter((path) => path === route).length;

// ---------- shared helpers ----------

interface PhaseLogRow {
	phase: string;
	site_id: string | null;
	status: string;
	error: string | null;
}
interface LedgerRow {
	phase_log: PhaseLogRow[];
	operator_intents?: Array<{ intent_id: string }>;
	[key: string]: unknown;
}

const ledger = (): LedgerRow => readJson<LedgerRow>(ledgerPath());

/** Hash every file under each site's root so a halt's "writes nothing" is byte-checked. */
const siteTreeSnapshot = (ids: string[]): Map<string, Map<string, string>> => {
	const snap = new Map<string, Map<string, string>>();
	for (const id of ids) {
		const root = siteRoot(id);
		const files = new Map<string, string>();
		const walk = (dir: string): void => {
			for (const entry of readdirSync(dir, { withFileTypes: true })) {
				const p = join(dir, entry.name);
				if (entry.isDirectory()) walk(p);
				else if (entry.isFile()) files.set(p.slice(root.length + 1), sha256(readFileSync(p)));
			}
		};
		if (existsSync(root)) walk(root);
		snap.set(id, files);
	}
	return snap;
};

const renderHaltOf = async (promise: Promise<unknown>): Promise<RenderNetworkHalt> => {
	try {
		await promise;
	} catch (error) {
		expect(error).toBeInstanceOf(RenderNetworkHalt);
		return error as RenderNetworkHalt;
	}
	throw new Error("expected render halt");
};

/** Snapshot the manifests a leg rewrites so finally can restore them byte-exact. */
const saveDilutors = (ids: string[]): Map<string, string | null> => {
	const saved = new Map<string, string | null>();
	for (const id of ids) {
		const file = dilutorsPath(id);
		saved.set(id, existsSync(file) ? readFileSync(file, "utf8") : null);
	}
	return saved;
};
const restoreDilutors = (saved: Map<string, string | null>): void => {
	for (const [id, text] of saved) {
		const file = dilutorsPath(id);
		if (text === null) rmSync(file, { force: true });
		else writeFileSync(file, text);
	}
};

const failedBuildEntriesSince = (count: number): PhaseLogRow[] =>
	ledger().phase_log.filter(
		(entry) => entry.phase === "network-build" && entry.status === "failed",
	).slice(count);

const failedBuildCount = (): number =>
	ledger().phase_log.filter(
		(entry) => entry.phase === "network-build" && entry.status === "failed",
	).length;

beforeAll(async () => {
	process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = "12.4.0";
	process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = "13.10";
	const { ensureDilutorLivenessStub } = await import(
		join(
			REPO,
			".claude",
			"skills",
			"test-audit-satellite-network",
			"test",
			"dilutor-liveness-stub.ts",
		)
	);
	restoreFetch = ensureDilutorLivenessStub();
	const runRoot = mkdtempSync(join(tmpdir(), "liveness-prepass-fixture-"));
	ctx = makeRunRoot(runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	await buildFixtureSites(ctx, REPO, []);
	pinSeededSites();
}, 120_000);

afterAll(() => {
	restoreFetch();
	dilutorServer.stop(true);
	delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
	delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;
	process.chdir(REPO);
	rmSync(ctx.runRoot, { recursive: true, force: true });
});

// attested-dilutor-sources: the network ledger's dilutor_attestations rows
// reach the pre-pass and the per-site audit through the ledger path both
// pass; the fixture network config sets strategy.audit_evidence_ttl_days 14.
const DAY_MS = 24 * 60 * 60 * 1000;
const beforeFrozen = (ms: number): string => new Date(Date.parse(FROZEN) - ms).toISOString();

const writeAttestations = (rows: Array<{ route: string; attested_at: string }>): void => {
	const current = readJson<Record<string, unknown>>(ledgerPath());
	current.dilutor_attestations = rows.map((row) => ({
		url: `${dilutorBase}${row.route}`,
		attested_at: row.attested_at,
		note: "Opened it by hand; the page loads past the challenge.",
	}));
	writeJson(ledgerPath(), current);
};
const clearAttestations = (): void => {
	const current = readJson<Record<string, unknown>>(ledgerPath());
	delete current.dilutor_attestations;
	writeJson(ledgerPath(), current);
};

describe("dilutor liveness pre-pass with attestations", () => {
	test("a site citing an attested challenge and an attested 404 halts FAILED naming only the 404, with the remedy", async () => {
		const ids = ["site-1", "site-2", "site-3"];
		const saved = saveDilutors(ids);
		const failuresBefore = failedBuildCount();
		dilutorHits.length = 0;
		try {
			activateRunRoot(ctx);
			restoreLedgerForRender();
			writeAttestations([
				{ route: "/challenge", attested_at: beforeFrozen(DAY_MS) },
				{ route: "/missing", attested_at: beforeFrozen(DAY_MS) },
			]);
			writeDilutors("site-1", ["/live"]);
			writeDilutors("site-2", ["/challenge", "/missing"]);
			writeDilutors("site-3", ["/live-2"]);
			const halt = await renderHaltOf(
				renderSites(NETWORK_ID, ids, { frozen_time_iso: FROZEN }),
			);
			expect(halt.code).toBe("DILUTOR_LIVENESS_FAILED");
			expect(halt.siteId).toBeNull();
			expect(halt.message).toContain(`site-2 ${dilutorBase}/missing dead`);
			expect(halt.message).not.toContain(`${dilutorBase}/challenge`);
			expect(halt.message).toContain("attest-dilutor.ts");
			expect(halt.message).toContain("predeploy-dilutor-swap.ts");
			const entries = failedBuildEntriesSince(failuresBefore);
			expect(entries.length).toBe(1);
			expect(entries[0]?.error ?? "").toContain("DILUTOR_LIVENESS_FAILED");
		} finally {
			restoreDilutors(saved);
			clearAttestations();
		}
	}, 120_000);

	test("an attestation past audit_evidence_ttl_days no longer covers: the challenge halts UNVERIFIED", async () => {
		const saved = saveDilutors(["site-1"]);
		dilutorHits.length = 0;
		try {
			activateRunRoot(ctx);
			restoreLedgerForRender();
			writeAttestations([{ route: "/challenge", attested_at: beforeFrozen(14 * DAY_MS + 1000) }]);
			writeDilutors("site-1", ["/challenge"]);
			const halt = await renderHaltOf(
				renderSites(NETWORK_ID, ["site-1"], { frozen_time_iso: FROZEN }),
			);
			expect(halt.code).toBe("DILUTOR_LIVENESS_UNVERIFIED");
			expect(halt.message).toContain(`site-1 ${dilutorBase}/challenge challenge`);
		} finally {
			restoreDilutors(saved);
			clearAttestations();
		}
	}, 120_000);

	// Runs before the existing describe: its criterion 3 leaves ledger rows
	// without current_state, so this case restores the ledger bytes instead.
	test("an attested challenge passes the pre-pass and the per-site audit, which keeps the observed outcome", async () => {
		const saved = saveDilutors(["site-1"]);
		dilutorHits.length = 0;
		activateRunRoot(ctx);
		restoreLedgerForRender();
		const ledgerBefore = readFileSync(ledgerPath(), "utf8");
		const faviconRecord = join(siteRoot("site-1"), "07-build", "favicon-assignment.json");
		const faviconBefore = existsSync(faviconRecord) ? readFileSync(faviconRecord, "utf8") : null;
		try {
			writeAttestations([{ route: "/challenge", attested_at: beforeFrozen(DAY_MS) }]);
			writeDilutors("site-1", ["/challenge", "/live"]);
			writeProbePackage("site-1");
			unpinSite("site-1");
			archivePeers(["site-1"]);
			const { renderSiteDist } = await import(
				join(REPO, ".claude", "skills", "dev-render-satellite", "scripts", "site-dist.ts")
			);
			await renderSiteDist({
				siteId: "site-1",
				siteRoot: siteRoot("site-1"),
				siteUrl: "https://site-1.fixture.test",
				rendererVersion: "1.13.0",
			});
			writeToolEvidence("site-1");
			const summary = await renderSites(NETWORK_ID, ["site-1"], {
				audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
				frozen_time_iso: FROZEN,
			});
			expect(summary.sites.map((site) => site.siteId)).toEqual(["site-1"]);
			expect(summary.sites[0]?.auditStatus).toBe("pass");
			// The pre-pass and the audit each probed the challenge route once.
			expect(hitsFor("/challenge")).toBe(2);
			const readiness = readJson<{
				checks: Array<{ id: string; status: string; details: string }>;
			}>(join(siteRoot("site-1"), "08-audit", "deploy-readiness.json"));
			const liveness = readiness.checks.find((check) => check.id === "check-dilutor-liveness");
			expect(liveness?.status).toBe("pass");
			const rows = (JSON.parse(liveness?.details ?? "{}") as {
				urls?: Array<{ url: string; outcome: string; attested_at?: string }>;
			}).urls ?? [];
			const challenged = rows.find((row) => row.url === `${dilutorBase}/challenge`);
			expect(challenged?.outcome).toBe("challenge");
			expect(challenged?.attested_at).toBe(beforeFrozen(DAY_MS));
		} finally {
			restoreDilutors(saved);
			writeFileSync(ledgerPath(), ledgerBefore);
			if (faviconBefore === null) rmSync(faviconRecord, { force: true });
			else writeFileSync(faviconRecord, faviconBefore);
			rmSync(join(siteRoot("site-1"), "05-design-system", "site-design"), { recursive: true, force: true });
			rmSync(join(ctx.runRoot, ".fixture-evidence"), { recursive: true, force: true });
			pinSeededSites();
		}
	}, 300_000);
});

describe("dilutor liveness pre-pass", () => {
	test("criterion 1: a challenged and a 404 dilutor halt one UNVERIFIED RenderNetworkHalt naming both, recorded once, tree unchanged", async () => {
		const ids = ["site-1", "site-2", "site-3"];
		const saved = saveDilutors(ids);
		const before = siteTreeSnapshot(ids);
		const failuresBefore = failedBuildCount();
		dilutorHits.length = 0;
		try {
			activateRunRoot(ctx);
			restoreLedgerForRender();
			writeDilutors("site-1", ["/live"]);
			writeDilutors("site-2", ["/challenge"]);
			writeDilutors("site-3", ["/missing", "/live-2"]);
			const halt = await renderHaltOf(
				renderSites(NETWORK_ID, ids, {
					frozen_time_iso: FROZEN,
					renderer_upgrade: { to_version: FROZEN_PIN, site_ids: ids },
				}),
			);
			expect(halt.code).toBe("DILUTOR_LIVENESS_UNVERIFIED");
			expect(halt.siteId).toBeNull();
			expect(halt.message).toContain("site-2");
			expect(halt.message).toContain(`${dilutorBase}/challenge`);
			expect(halt.message).toContain("challenge");
			expect(halt.message).toContain("site-3");
			expect(halt.message).toContain(`${dilutorBase}/missing`);
			expect(halt.message).toContain("dead");
			expect(halt.message).not.toContain("/live-2");
			const entries = failedBuildEntriesSince(failuresBefore);
			expect(entries.length).toBe(1);
			expect(entries[0]?.site_id).toBeNull();
			expect(entries[0]?.error ?? "").toContain("DILUTOR_LIVENESS_UNVERIFIED");
			expect(ledger().operator_intents ?? []).toEqual([]);
			restoreDilutors(saved);
			expect(siteTreeSnapshot(ids)).toEqual(before);
		} finally {
			restoreDilutors(saved);
		}
	}, 120_000);

	test("criterion 2: a 404-only failure halts DILUTOR_LIVENESS_FAILED", async () => {
		const ids = ["site-1", "site-2", "site-3"];
		const saved = saveDilutors(ids);
		const failuresBefore = failedBuildCount();
		dilutorHits.length = 0;
		try {
			activateRunRoot(ctx);
			restoreLedgerForRender();
			writeDilutors("site-1", ["/live"]);
			writeDilutors("site-2", ["/missing"]);
			writeDilutors("site-3", ["/live-2"]);
			const halt = await renderHaltOf(
				renderSites(NETWORK_ID, ids, { frozen_time_iso: FROZEN }),
			);
			expect(halt.code).toBe("DILUTOR_LIVENESS_FAILED");
			expect(halt.siteId).toBeNull();
			expect(halt.message).toContain(`${dilutorBase}/missing`);
			const entries = failedBuildEntriesSince(failuresBefore);
			expect(entries.length).toBe(1);
			expect(entries[0]?.error ?? "").toContain("DILUTOR_LIVENESS_FAILED");
		} finally {
			restoreDilutors(saved);
		}
	}, 120_000);

	test("criterion 4: a missing dilutors.json stops the pre-pass at once with the audit's code and site id", async () => {
		const ids = ["site-1", "site-2", "site-3"];
		const saved = saveDilutors(ids);
		const before = siteTreeSnapshot(ids);
		const failuresBefore = failedBuildCount();
		dilutorHits.length = 0;
		try {
			activateRunRoot(ctx);
			restoreLedgerForRender();
			writeDilutors("site-1", ["/live"]);
			rmSync(dilutorsPath("site-2"), { force: true });
			writeDilutors("site-3", ["/missing"]);
			const halt = await renderHaltOf(
				renderSites(NETWORK_ID, ids, { frozen_time_iso: FROZEN }),
			);
			expect(halt.code).toBe("DILUTORS_MISSING");
			expect(halt.siteId).toBe("site-2");
			const entries = failedBuildEntriesSince(failuresBefore);
			expect(entries.length).toBe(1);
			expect(entries[0]?.site_id).toBe("site-2");
			expect(entries[0]?.error ?? "").toContain("DILUTORS_MISSING");
			expect(hitsFor("/missing")).toBe(0);
			restoreDilutors(saved);
			expect(siteTreeSnapshot(ids)).toEqual(before);
		} finally {
			restoreDilutors(saved);
		}
	}, 120_000);

	test("criterion 5: dev_source sends no liveness request; the same URL halts audited", async () => {
		const saved = saveDilutors(["site-1"]);
		const failuresBefore = failedBuildCount();
		dilutorHits.length = 0;
		try {
			activateRunRoot(ctx);
			restoreLedgerForRender();
			writeDilutors("site-1", ["/challenge"]);
			const summary = await renderSites(NETWORK_ID, ["site-1"], {
				dev_source: true,
				frozen_time_iso: FROZEN,
			});
			expect(summary.sites.map((site) => site.siteId)).toEqual(["site-1"]);
			expect(hitsFor("/challenge")).toBe(0);
			const halt = await renderHaltOf(
				renderSites(NETWORK_ID, ["site-1"], { frozen_time_iso: FROZEN }),
			);
			expect(halt.code).toBe("DILUTOR_LIVENESS_UNVERIFIED");
			expect(failedBuildEntriesSince(failuresBefore).length).toBe(1);
		} finally {
			restoreDilutors(saved);
		}
	}, 300_000);

	test("criterion 3: every cited URL live renders on and the audit records its liveness evidence", async () => {
		const saved = saveDilutors(["site-1"]);
		dilutorHits.length = 0;
		try {
			activateRunRoot(ctx);
			restoreLedgerForRender();
			writeDilutors("site-1", ["/live", "/live-2"]);
			writeProbePackage("site-1");
			unpinSite("site-1");
			archivePeers(["site-1"]);
			const { renderSiteDist } = await import(
				join(REPO, ".claude", "skills", "dev-render-satellite", "scripts", "site-dist.ts")
			);
			await renderSiteDist({
				siteId: "site-1",
				siteRoot: siteRoot("site-1"),
				siteUrl: "https://site-1.fixture.test",
				rendererVersion: "1.13.0",
			});
			writeToolEvidence("site-1");
			const summary = await renderSites(NETWORK_ID, ["site-1"], {
				audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
				frozen_time_iso: FROZEN,
			});
			expect(summary.sites.map((site) => site.siteId)).toEqual(["site-1"]);
			expect(summary.sites[0]?.auditStatus).toBe("pass");
			// The pre-pass and the audit each probed every cited URL once.
			expect(hitsFor("/live")).toBe(2);
			expect(hitsFor("/live-2")).toBe(2);
			const readiness = readJson<{
				checks: Array<{ id: string; status: string; details: string }>;
			}>(join(siteRoot("site-1"), "08-audit", "deploy-readiness.json"));
			const liveness = readiness.checks.find((check) => check.id === "check-dilutor-liveness");
			expect(liveness?.status).toBe("pass");
			const rows = JSON.parse(liveness?.details ?? "{}") as { urls?: Array<{ outcome: string }> };
			expect(rows.urls?.length).toBe(2);
			expect(rows.urls?.every((row) => row.outcome === "live")).toBe(true);
		} finally {
			restoreDilutors(saved);
			rmSync(join(siteRoot("site-1"), "05-design-system", "site-design"), { recursive: true, force: true });
			rmSync(join(ctx.runRoot, ".fixture-evidence"), { recursive: true, force: true });
			restoreLivePeers();
			pinSeededSites();
		}
	}, 300_000);
});
