/**
 * dev-render-satellite orchestrator.
 *
 * For each affected site: resolve the renderer version, run the frozen
 * renderers/<version>/render.js bundle for dist output, record a site-render
 * ledger entry, then hand off to the unmodified per-site auditor. After all
 * sites pass, run the network comparison and append the network-build receipt.
 * --dev-source runs the same steps from the source tree and writes no build
 * record, ledger entry or audit.
 */

import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import {
	assertBodyBindings,
	BodyBindingHalt,
} from "../../../workspaces/seo/satellite-network/lib/body-binding";
import { copyReviewDue } from "../../../workspaces/seo/satellite-network/lib/copy-review";
import {
	networkArtifactRoot,
	networkConfigPath,
	networkLedgerPath,
	siteArtifactRoot,
} from "../../../workspaces/seo/satellite-network/lib/network-paths";
import { affectedSites } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import {
	appendPhaseLog,
	type NetworkLedger,
	type PhaseLogEntry,
	readNetworkLedger,
	readSatelliteConfig,
	type SatelliteNetworkConfig,
	updateNetworkLedger,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import {
	type BuildInputHashes,
	type BuildRecord,
	buildRecordPath,
	currentBuildInputHashes,
	parseBuildRecord,
	SITE_RENDER_PHASE,
	writeBuildRecord,
} from "../../_shared/libraries/build-record";
import { hasHomepageDesign } from "../../_shared/libraries/homepage-design";
import {
	gateNetworkText,
	gateReport,
	writeDesignRequests,
} from "../../_shared/libraries/network-text/gate";
import { stagePersonasFor } from "../../_shared/libraries/frozen-bundle-inputs";
import { hasSitePackage } from "../../_shared/libraries/site-design";
import { treeHash } from "../../_shared/libraries/tree-hash";
import { siteUrlFor } from "../../dev-cf-domain-purchase/libraries/domain-purchase-core";
import {
	type AuditHandoff,
	AuditHalt,
	CheckResultHalt,
	DILUTOR_LIVENESS_REMEDY,
	runNamedCheck,
	runNetworkComparison,
	runPerSite,
} from "../../test-audit-satellite-network/scripts/audit-core";
import {
	commitFavicon,
	commitPackageFavicon,
	type FaviconPlanEntry,
	faviconRecordPath,
	planFavicons,
	verifyFaviconRecord,
} from "./favicon-assign";
import {
	DESIGN_MIN_RENDERER,
	designVersionLt,
	loadDesignFacts,
	resolveHomepageDesign,
} from "./homepage-design-render";
import { PHOTO_MIN_VERSION } from "./photos-file";
import { renderSiteDist, SiteRenderHalt } from "./site-dist";
import {
	ensureNetworkAssignments,
	readSiteSeed,
	VariantAssignmentHalt,
} from "./variant-assignment";

export const RENDERER_VERSION = "1.19.0";

/** First renderer that requires a site-design package instead of the pooled inputs (plan D1). */
export const PACKAGE_MIN_RENDERER = "1.12.0";

const versionTuple = (version: string): number[] =>
	version.split(".").map((part) => Number.parseInt(part, 10));

/** Sites rendering at >= 1.12.0 consume the nav_routes selection in
 * 04-content/chrome.json; below it chrome.json keeps the section-roots
 * contract (site-nav-routes leaf). */
export const siteUsesNavRoutes = (version: string): boolean =>
	!versionLt(version, PACKAGE_MIN_RENDERER);

/** a < b by numeric dotted-segment comparison, missing segments zero. */
export const versionLt = (a: string, b: string): boolean => {
	const left = versionTuple(a);
	const right = versionTuple(b);
	for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
		const diff = (left[index] ?? 0) - (right[index] ?? 0);
		if (diff !== 0) return diff < 0;
	}
	return false;
};

const SKILL_DIR = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);

export class RenderNetworkHalt extends Error {
	constructor(
		public readonly code: string,
		public readonly siteId: string | null,
		message: string,
	) {
		super(message);
		this.name = "RenderNetworkHalt";
	}
}

export interface RenderSitesOptions {
	renderer_upgrade?: { to_version: string; site_ids: string[] };
	dev_source?: boolean; // run the source tree; no record/ledger/audit output
	audit_evidence_dir?: string; // <dir>/<siteId>/{lighthouse,contrast,exiftool}.json recorded outputs
	audit_evidence_except?: string[]; // site ids inside audit_evidence_dir that run their tools live instead
	frozen_time_iso?: string;
	network_dir?: string; // default <networkArtifactRoot>/09-network
	report_path?: string; // default <networkArtifactRoot>/reports/<networkId>-render-sites.md
	favicon_reassign?: string[]; // site ids whose recorded mark is reassigned this render
}

export interface SiteRenderReceipt {
	siteId: string;
	rendererVersion: string;
	distHash: string;
	auditStatus: string;
}

export interface RenderSitesSummary {
	networkId: string;
	sites: SiteRenderReceipt[];
	comparisonStatus: string;
	reportPath: string;
}

function configSite(
	config: SatelliteNetworkConfig,
	siteId: string,
): SatelliteNetworkConfig["sites"][number] {
	const site = config.sites.find((entry) => entry.site_id === siteId);
	if (site === undefined)
		throw new RenderNetworkHalt(
			"CONFIG_SITE_MISSING",
			siteId,
			`site ${siteId} is not in the network config`,
		);
	return site;
}

/**
 * Version resolution: an active renderer_upgrade intent pins listed sites to
 * to_version; otherwise a prior build record keeps its renderer_version so a
 * re-render is reproducible; fresh sites render with RENDERER_VERSION.
 */
export async function resolveRendererVersion(input: {
	siteRoot: string;
	siteId: string;
	upgrade?: { to_version: string; site_ids: string[] };
}): Promise<string> {
	const recordPath = path.join(input.siteRoot, "07-build", "build-record.json");
	if (input.upgrade?.site_ids.includes(input.siteId) === true) {
		if (versionLt(input.upgrade.to_version, PACKAGE_MIN_RENDERER) && !existsSync(recordPath)) {
			throw new RenderNetworkHalt(
				"SITE_PACKAGE_VERSION_UNSUPPORTED",
				input.siteId,
				`new site ${input.siteId} cannot use pooled renderer ${input.upgrade.to_version}; renderer ${PACKAGE_MIN_RENDERER} or newer is required`,
			);
		}
		return input.upgrade.to_version;
	}
	if (existsSync(recordPath)) {
		const record = await parseBuildRecord(input.siteRoot);
		return record.renderer_version;
	}
	return RENDERER_VERSION;
}

/**
 * Version map for one render wave. Built sites resolve their recorded
 * renderer under every mode, --dev-source included: dev dists feed the
 * audited pass's evidence sampling, so rendering them at RENDERER_VERSION
 * while the site is pinned (renderer_upgrade, e.g. homepage designs at
 * DESIGN_MIN_RENDERER below current) either halts
 * VARIANT_ASSIGNMENT_INVALID or drifts the sample. Upgrade-listed sites pin
 * to to_version; fresh sites take RENDERER_VERSION.
 */
export async function resolveTargetVersions(input: {
	targets: string[];
	siteRootFor: (siteId: string) => string;
	upgrade?: { to_version: string; site_ids: string[] };
}): Promise<Map<string, string>> {
	return new Map(
		await Promise.all(
			input.targets.map(
				async (siteId) =>
					[
						siteId,
						await resolveRendererVersion({
							siteRoot: input.siteRootFor(siteId),
							siteId,
							upgrade: input.upgrade,
						}),
					] as const,
			),
		),
	);
}

interface VersionDir {
	dir: string;
	bundlePath: string;
	modulesPath: string;
}

/** One row of the check-dilutor-liveness CheckResult.details `urls` array. */
interface LivenessRow {
	url: string;
	outcome: string;
	reason: string | null;
}

/** Assert renderers/<version>/ exists with a runnable bundle and a tested Bun. Exported for tests. */
export function versionDirFor(
	version: string,
	siteId: string,
	skillDir = SKILL_DIR,
): VersionDir {
	const dir = path.join(skillDir, "renderers", version);
	const bundlePath = path.join(dir, "render.js");
	if (!existsSync(bundlePath)) {
		throw new RenderNetworkHalt(
			"RENDERER_VERSION_UNAVAILABLE",
			siteId,
			`site ${siteId} requires renderer ${version} but ${bundlePath} is missing`,
		);
	}
	const modulesPath = path.join(dir, "modules.json");
	// Package renderers ship no module table; only the pooled line needs one.
	if (!existsSync(modulesPath) && versionLt(version, PACKAGE_MIN_RENDERER)) {
		throw new RenderNetworkHalt(
			"RENDERER_VERSION_UNAVAILABLE",
			siteId,
			`site ${siteId} requires renderer ${version} but ${modulesPath} is missing`,
		);
	}
	const runtimesPath = path.join(dir, "runtimes.json");
	let runtimes: { bun?: string[] } = {};
	if (existsSync(runtimesPath)) {
		runtimes = JSON.parse(readFileSync(runtimesPath, "utf8")) as {
			bun?: string[];
		};
	}
	const tested = Array.isArray(runtimes.bun) ? runtimes.bun : [];
	if (!tested.includes(Bun.version)) {
		throw new RenderNetworkHalt(
			"RENDERER_RUNTIME_UNTESTED",
			siteId,
			`renderer ${version} has no expectations on Bun ${Bun.version} (tested: ${tested.join(", ")})`,
		);
	}
	return { dir, bundlePath, modulesPath };
}

interface RenderedSite {
	rendererVersion: string;
	distDir: string;
	outputHash: string;
}

/** Spawn `bun <bundlePath> <requestPath>` once: non-zero exits parse the
 * stderr JSON `{code,message}` into a SiteRenderHalt (raw text otherwise);
 * zero exits return the last stdout line for the caller to decode. */
function spawnFrozenBundle(
	bundlePath: string,
	requestPath: string,
	siteId: string,
): string {
	const proc = spawnSync("bun", [bundlePath, requestPath], {
		encoding: "utf8",
	});
	if (proc.status !== 0) {
		let code = "RENDER_FAILED";
		let message = proc.stderr.trim();
		try {
			const parsed = JSON.parse(
				proc.stderr.trim().split("\n").pop() ?? "",
			) as { code?: string; message?: string };
			if (typeof parsed.code === "string") code = parsed.code;
			if (typeof parsed.message === "string") message = parsed.message;
		} catch {
			// non-JSON stderr: surface raw text
		}
		throw new SiteRenderHalt(code, siteId, message);
	}
	return proc.stdout.trim().split("\n").pop() ?? "";
}

/** Run the frozen bundle for <version>; halts are surfaced as SiteRenderHalt. */
export async function runFrozenBundle(
	versionName: string,
	version: VersionDir,
	siteId: string,
	siteRoot: string,
	siteUrl: string,
	seed: string,
): Promise<Omit<RenderedSite, "outputHash">> {
	const requestPath = path.join(siteRoot, "07-build", ".render-request.json");
	mkdirSync(path.dirname(requestPath), { recursive: true });
	writeFileSync(
		requestPath,
		JSON.stringify({
			site_root: siteRoot,
			site_id: siteId,
			site_url: siteUrl,
			seed,
		}),
	);
	// Old bundles reject the optional about_title field. Restore the persona
	// after rendering, before the build record hashes inputs.
	const personaOriginals = stagePersonasFor(version.dir, [siteRoot]);
	try {
		const line = spawnFrozenBundle(version.bundlePath, requestPath, siteId);
		const out = JSON.parse(line) as { renderer_version?: string };
		const distDir = path.join(siteRoot, "07-build", "dist");
		return {
			rendererVersion:
				typeof out.renderer_version === "string"
					? out.renderer_version
					: versionName,
			distDir,
		};
	} finally {
		rmSync(requestPath, { force: true });
		for (const [personaPath, raw] of personaOriginals) {
			writeFileSync(personaPath, raw);
		}
	}
}

/** Run the frozen bundle's `prepare` mode for <version> on siteRoot; halts
 * surface as SiteRenderHalt through the shared stderr parse. Exported for
 * the save check, which points siteRoot at a byte copy (the real root must
 * not be written — prepare writes tokens.yaml and 06-images/preview). */
export async function runFrozenPrepare(
	version: VersionDir,
	siteId: string,
	siteRoot: string,
): Promise<{ rendererVersion: string; written: string[] }> {
	const requestPath = path.join(siteRoot, "07-build", ".prepare-request.json");
	mkdirSync(path.dirname(requestPath), { recursive: true });
	writeFileSync(
		requestPath,
		JSON.stringify({
			mode: "prepare",
			site_root: siteRoot,
			site_id: siteId,
		}),
	);
	try {
		const line = spawnFrozenBundle(version.bundlePath, requestPath, siteId);
		const out = JSON.parse(line) as {
			renderer_version?: unknown;
			written?: unknown;
		};
		return {
			rendererVersion:
				typeof out.renderer_version === "string"
					? out.renderer_version
					: "",
			written: Array.isArray(out.written)
				? (out.written as string[])
				: [],
		};
	} finally {
		rmSync(requestPath, { force: true });
	}
}

/** Steps 5-6 around the dist write: frozen bundle (or dev source) then build record. */
async function renderSiteRecorded(input: {
	siteId: string;
	siteRoot: string;
	siteUrl: string;
	rendererVersion: string;
	devSource: boolean;
	favicon: FaviconPlanEntry | undefined;
}): Promise<
	RenderedSite & {
		inputHashes: BuildInputHashes | null;
		faviconCommitted: boolean;
	}
> {
	const seed = readSiteSeed(input.siteRoot, input.siteId);
	const packageSite = hasSitePackage(input.siteRoot);
	// The record or plan entry decides the favicon: a recorded site rebuilds
	// its recorded mark on any pinned renderer. Package sites skip the catalog
	// verification; their record is rewritten from mark.svg at commit.
	const verified = packageSite
		? null
		: await verifyFaviconRecord({
				siteId: input.siteId,
				siteRoot: input.siteRoot,
				favicon: input.favicon,
			});
	let rendered: RenderedSite;
	let faviconCommitted = false;
	// Source pipeline for dev_source on the running renderer (and every
	// package render); the frozen bundle is the only pooled path for anything
	// pinned below the running version (implementation note 2026-10-26).
	if (input.devSource && !versionLt(input.rendererVersion, PACKAGE_MIN_RENDERER)) {
		const out = await renderSiteDist({
			siteId: input.siteId,
			siteRoot: input.siteRoot,
			siteUrl: input.siteUrl,
			seed,
			rendererVersion: input.rendererVersion,
		});
		faviconCommitted = packageSite
			? (await commitPackageFavicon({
					siteId: input.siteId,
					siteRoot: input.siteRoot,
					distDir: out.distDir,
				})) !== null
			: (await commitFavicon({
					siteId: input.siteId,
					siteRoot: input.siteRoot,
					distDir: out.distDir,
					favicon: input.favicon,
					verified,
				})) !== null;
		rendered = {
			rendererVersion: out.rendererVersion,
			distDir: out.distDir,
			outputHash: await treeHash(out.distDir, []),
		};
		return { ...rendered, inputHashes: null, faviconCommitted };
	}
	const version = versionDirFor(input.rendererVersion, input.siteId);
	const partial = await runFrozenBundle(
		input.rendererVersion,
		version,
		input.siteId,
		input.siteRoot,
		input.siteUrl,
		seed,
	);
	faviconCommitted = packageSite
		? (await commitPackageFavicon({
				siteId: input.siteId,
				siteRoot: input.siteRoot,
				distDir: partial.distDir,
			})) !== null
		: (await commitFavicon({
				siteId: input.siteId,
				siteRoot: input.siteRoot,
				distDir: partial.distDir,
				favicon: input.favicon,
				verified,
			})) !== null;
	rendered = { ...partial, outputHash: await treeHash(partial.distDir, []) };
	if (input.devSource) {
		return { ...rendered, inputHashes: null, faviconCommitted };
	}
	const inputHashes = await currentBuildInputHashes(input.siteRoot);
	const record: BuildRecord = {
		_schema_version: "1.0.0",
		site_id: input.siteId,
		renderer_version: rendered.rendererVersion,
		site_url: input.siteUrl,
		dist_tree_hash: rendered.outputHash,
		input_hashes: inputHashes,
	};
	await writeBuildRecord(input.siteRoot, record);
	return { ...rendered, inputHashes, faviconCommitted };
}

function evidencePaths(
	options: RenderSitesOptions,
	siteId: string,
): Partial<AuditHandoff["inputs"]> {
	if (options.audit_evidence_dir === undefined) return {};
	if (options.audit_evidence_except?.includes(siteId)) return {};
	const dir = path.join(options.audit_evidence_dir, siteId);
	return {
		lighthouse_recorded_output: path.join(dir, "lighthouse.json"),
		contrast_recorded_output: path.join(dir, "contrast.json"),
		exiftool_recorded_output: path.join(dir, "exiftool.json"),
	};
}

async function appendSiteRenderEntry(
	networkId: string,
	entry: Omit<PhaseLogEntry, "phase" | "site_id">,
	siteId: string,
): Promise<void> {
	await appendPhaseLog(networkId, {
		phase: SITE_RENDER_PHASE,
		site_id: siteId,
		...entry,
	});
}

/**
 * One failed network-build receipt for a halt raised before the per-site
 * loop (favicon plan or assignment pre-pass): STATUS reads failed entries,
 * so an unrecorded halt would leave the previous run's stale halt shown.
 * site_id is the halt's site when it carries one (RenderNetworkHalt), else
 * null. Ledger write failures propagate.
 */
async function recordPrepassFailure(
	networkId: string,
	error: unknown,
	targets: string[],
	now?: string,
): Promise<void> {
	const at = now ?? new Date().toISOString();
	const code =
		typeof (error as { code?: unknown }).code === "string"
			? (error as { code: string }).code
			: "UNKNOWN";
	await appendPhaseLog(networkId, {
		phase: "network-build",
		site_id:
			error instanceof RenderNetworkHalt ? error.siteId : null,
		started_at: at,
		completed_at: at,
		status: "failed",
		input_hash: sha256Hex(
			JSON.stringify({ sites: targets, version: RENDERER_VERSION }),
		),
		output_hash: "",
		deliverables: [],
		error: `${code}: ${(error as Error).message}`,
	});
}

function renderReport(
	summary: RenderSitesSummary,
	ledger: NetworkLedger,
): string {
	const lines = [
		`# Render sites: ${summary.networkId}`,
		"",
		"## Result",
		"",
		`- comparison_status: ${summary.comparisonStatus}`,
		`- sites_rendered: ${summary.sites.length}`,
		"",
		"## Sites",
		"",
		"| site | renderer | dist_hash | audit |",
		"| --- | --- | --- | --- |",
	];
	for (const site of summary.sites) {
		lines.push(
			`| ${site.siteId} | ${site.rendererVersion} | ${site.distHash.slice(0, 16)} | ${site.auditStatus} |`,
		);
	}
	lines.push("", "## Ledger");
	lines.push("");
	lines.push(`- phase_log_entries: ${ledger.phase_log.length}`);
	return `${lines.join("\n")}\n`;
}

export async function renderSites(
	networkId: string,
	siteIds: string[] | undefined,
	options: RenderSitesOptions,
): Promise<RenderSitesSummary> {
	const devSource = options.dev_source === true;
	const config = await readSatelliteConfig(networkId);
	const ledger = await readNetworkLedger(networkId);
	const targets = siteIds ?? affectedSites(ledger, config);
	if (targets.length === 0) {
		throw new RenderNetworkHalt(
			"NO_SITES",
			null,
			`no affected sites for network ${networkId}`,
		);
	}
	// Stale bodies halt here, before version resolution and any ledger or
	// assignment write (body-binding-floor D4).
	try {
		await assertBodyBindings(networkId, targets);
	} catch (error) {
		if (error instanceof BodyBindingHalt) {
			throw new RenderNetworkHalt(error.code, null, error.message);
		}
		throw error;
	}
	// Copy-review floor (verify-reviews-repairs D9): a due page halts the
	// build here, before any write — the same before-any-write region the
	// body-binding floor holds. A missing record proceeds silently: nothing
	// was ever checked, so nothing is accused.
	const reviewDue = copyReviewDue(networkId, targets);
	if (reviewDue.kind === "checked" && reviewDue.due.length > 0) {
		const segments = reviewDue.due.map((key: string): string => {
			const slash = key.indexOf("/");
			return "site=" + key.slice(0, slash) + " page=" + key.slice(slash + 1) + " rebind=content-review";
		});
		throw new RenderNetworkHalt(
			"SATELLITE_COPY_REVIEW_DUE",
			null,
			"SATELLITE_COPY_REVIEW_DUE: " + segments.join("; "),
		);
	}
	// network-text-gates D1: the complete cross-site comparison runs before
	// the first build write, covering every compared site — a subset build,
	// direct entry and --dev-source meet it identically (C1/G6).
	const gate = await gateNetworkText({
		artifactRoot: networkArtifactRoot(networkId),
		ledger,
		config,
		workedSiteIds: targets,
		rendererUpgrade: options.renderer_upgrade,
	});
	if (gate.inputFailures.length > 0 || gate.repeatGroups.length > 0 || gate.chromePairs.length > 0 || gate.packageViolations.length > 0) {
		if (gate.inputFailures.length === 0) await writeDesignRequests(networkArtifactRoot(networkId), gate);
		throw new RenderNetworkHalt(
			gate.inputFailures.length > 0 ? "NETWORK_TEXT_INPUT" : "NETWORK_TEXT_REPEAT",
			null,
			gateReport(gate),
		);
	}
	const upgrade = options.renderer_upgrade;
	const versionBySiteId = await resolveTargetVersions({
		targets,
		siteRootFor: (siteId: string): string => siteArtifactRoot(networkId, siteId),
		upgrade,
	});
	// Photos-file floor (photo-gate-holds-reply D6): a floor-or-newer target
	// with no 06-images/photos.json halts before any write, in dev_source and
	// audited mode alike — the photo gate's answer file is a build input the
	// render cannot recover for itself. Missing file only: a schema-invalid
	// file is loadPhotosFile's job inside the render.
	for (const siteId of targets) {
		const version = versionBySiteId.get(siteId) as string;
		if (versionLt(version, PHOTO_MIN_VERSION)) continue;
		if (existsSync(path.join(siteArtifactRoot(networkId, siteId), "06-images", "photos.json"))) continue;
		throw new RenderNetworkHalt(
			"PHOTOS_FILE_MISSING",
			siteId,
			"site " + siteId + " resolved renderer " + version + " but has no 06-images/photos.json; answer the network-photo-gate phase (dev-render-satellite photo-gate route) first",
		);
	}
	// Favicon plan: before any write. Held marks come from committed records;
	// exhaustion and bad reassignment flags halt here with a clean tree.
	let faviconPlan: Map<string, FaviconPlanEntry>;
	try {
		faviconPlan = planFavicons({
			networkId,
			config,
			ledger,
			targets: versionBySiteId,
			favicon_reassign: options.favicon_reassign ?? [],
		});
	} catch (error) {
		if (!devSource) {
			await recordPrepassFailure(
				networkId,
				error,
				targets,
				options.frozen_time_iso,
			);
		}
		throw error;
	}
	// Homepage-design pre-pass (design-render-path D10/D13), pooled-only:
	// package-era sites (resolved renderer at or above PACKAGE_MIN_RENDERER)
	// skip the legacy folder entirely. A designed pooled site on a
	// pre-1.11.0 renderer halts DESIGN_VERSION_UNSUPPORTED, and binding
	// validation runs here so a design halt precedes the ledger write, the
	// assignment pre-pass and every site output — the same before-any-write
	// ordering assertBodyBindings owns. dev_source validates inside the
	// pipeline instead.
	if (!devSource) {
		for (const siteId of targets) {
			const rendererVersion = versionBySiteId.get(siteId) as string;
			if (!versionLt(rendererVersion, PACKAGE_MIN_RENDERER)) continue;
			const siteRoot = siteArtifactRoot(networkId, siteId);
			if (!hasHomepageDesign(siteRoot)) continue;
			if (designVersionLt(rendererVersion, DESIGN_MIN_RENDERER)) {
				throw new RenderNetworkHalt(
					"DESIGN_VERSION_UNSUPPORTED",
					siteId,
					`site ${siteId} carries a homepage design but renderer ${rendererVersion} is below ${DESIGN_MIN_RENDERER}`,
				);
			}
			try {
				resolveHomepageDesign({
					siteRoot,
					facts: loadDesignFacts(siteRoot, siteId),
				});
			} catch (error) {
				if (error instanceof RenderNetworkHalt) throw error;
				throw new RenderNetworkHalt(
					typeof (error as { code?: unknown }).code === "string"
						? (error as { code: string }).code
						: "DESIGN_RENDER_FAILED",
					siteId,
					(error as Error).message,
				);
			}
		}
	}
	// Site-package pre-pass (plan D2): the refusal boundary is identical in
	// dev_source and audited mode, so it runs in both before any site write —
	// a package resolved below the package floor, or a package-less site
	// resolved to it, refuses here instead of reaching the pipeline.
	try {
		for (const siteId of targets) {
			const siteRoot = siteArtifactRoot(networkId, siteId);
			const rendererVersion = versionBySiteId.get(siteId) as string;
			if (hasSitePackage(siteRoot)) {
				if (versionLt(rendererVersion, PACKAGE_MIN_RENDERER)) {
					throw new RenderNetworkHalt(
						"SITE_PACKAGE_VERSION_UNSUPPORTED",
						siteId,
						`site ${siteId} carries a site-design package but resolved renderer ${rendererVersion} is below ${PACKAGE_MIN_RENDERER}`,
					);
				}
			} else if (!versionLt(rendererVersion, PACKAGE_MIN_RENDERER)) {
				throw new RenderNetworkHalt(
					"SITE_PACKAGE_MISSING",
					siteId,
					`site ${siteId} resolved renderer ${rendererVersion} but has no site-design package (05-design-system/site-design)`,
				);
			}
		}
	} catch (error) {
		if (!devSource) {
			await recordPrepassFailure(
				networkId,
				error,
				targets,
				options.frozen_time_iso,
			);
		}
		throw error;
	}
	// Dilutor-liveness pre-pass (liveness-prepass Q6/C2): the audit's own
	// check-dilutor-liveness runs once per target before the first build
	// write, so a dead or challenged URL halts the whole render here instead
	// of surfacing mid-loop after earlier sites already wrote. A
	// CheckResultHalt collects into one halt naming every not_covered URL with
	// its site and outcome; any other AuditHalt (a missing or invalid
	// dilutors.json) stops the pre-pass at once with that audit code and site
	// id. The per-site audit still probes every URL and stays the evidence
	// owner; dev_source never sends a liveness request.
	if (!devSource) {
		const failures: Array<{
			siteId: string;
			code: string;
			rows: LivenessRow[];
			notCovered: Set<string>;
		}> = [];
		try {
			for (const siteId of targets) {
				const siteRoot = siteArtifactRoot(networkId, siteId);
				try {
					await runNamedCheck("check-dilutor-liveness", {
						$schema: "handoff-v1",
						inputs: {
							mode: "per-site",
							site_id: siteId,
							network_id: networkId,
							site_root: siteRoot,
							network_config_path: networkConfigPath(networkId),
							ledger_path: networkLedgerPath(networkId),
							frozen_time_iso: options.frozen_time_iso,
						},
						outputs: {
							log_path: path.join(siteRoot, "08-audit", ".liveness-prepass.log.json"),
						},
					});
				} catch (error) {
					if (error instanceof CheckResultHalt) {
						const details = JSON.parse(error.checkResult.details) as {
							urls?: LivenessRow[];
							not_covered?: string[];
						};
						failures.push({
							siteId,
							code: error.code,
							rows: details.urls ?? [],
							notCovered: new Set(details.not_covered ?? []),
						});
						continue;
					}
					if (error instanceof AuditHalt) {
						throw new RenderNetworkHalt(error.code, siteId, error.message);
					}
					throw error;
				}
			}
		} catch (error) {
			await recordPrepassFailure(
				networkId,
				error,
				targets,
				options.frozen_time_iso,
			);
			throw error;
		}
		if (failures.length > 0) {
			const code = failures.some(
				(failure) => failure.code === "DILUTOR_LIVENESS_UNVERIFIED",
			)
				? "DILUTOR_LIVENESS_UNVERIFIED"
				: "DILUTOR_LIVENESS_FAILED";
			const message =
				"dilutor liveness pre-pass failed: " +
				failures
					.map((failure) => {
						const dead = failure.rows.filter((row) =>
							failure.notCovered.has(row.url),
						);
						return dead.length === 0
							? `${failure.siteId} (no cited dilutor URLs)`
							: dead
									.map(
										(row) =>
											`${failure.siteId} ${row.url} ${row.outcome}` +
											(row.reason !== null && row.reason !== row.outcome
												? `(${row.reason})`
												: ""),
									)
									.join(", ");
					})
					.join("; ") +
				". " +
				DILUTOR_LIVENESS_REMEDY;
			const halt = new RenderNetworkHalt(code, null, message);
			await recordPrepassFailure(networkId, halt, targets, options.frozen_time_iso);
			throw halt;
		}
	}
	if (upgrade !== undefined && !devSource) {
		const fromVersions: string[] = [];
		for (const siteId of upgrade.site_ids) {
			fromVersions.push(
				`${siteId}:${await resolveRendererVersion({ siteRoot: siteArtifactRoot(networkId, siteId), siteId })}`,
			);
		}
		await updateNetworkLedger(networkLedgerPath(networkId), (current) => {
			const intents = Array.isArray(current.operator_intents)
				? [...current.operator_intents]
				: [];
			intents.push({
				intent_id: "renderer_upgrade",
				requested_at: options.frozen_time_iso ?? new Date().toISOString(),
				requested_by: "dev-render-satellite",
				status: "requested",
				notes: `to_version=${upgrade.to_version} ${fromVersions.join(",")}`,
			});
			current.operator_intents = intents;
			return current;
		});
	}
	try {
		await ensureNetworkAssignments({
			networkId,
			configSiteIds: config.sites.map((site) => site.site_id).sort(),
			siteRootFor: (siteId: string): string =>
				siteArtifactRoot(networkId, siteId),
			targets: targets
				.map((siteId) => ({
					siteId,
					siteRoot: siteArtifactRoot(networkId, siteId),
					rendererVersion: versionBySiteId.get(siteId) as string,
				})),
			upgrade: devSource ? undefined : upgrade,
			currentVersion: RENDERER_VERSION,
		});
	} catch (error) {
		// The pre-pass only handles resolvable versions; an unknown version
		// falls through so the loop's versionDirFor halts per-site with site
		// context, exactly as before the pre-pass existed.
		if (
			error instanceof VariantAssignmentHalt &&
			error.code === "RENDERER_VERSION_UNAVAILABLE"
		) {
			// deferred to the per-site loop
		} else {
			if (!devSource) {
				await recordPrepassFailure(
					networkId,
					error,
					targets,
					options.frozen_time_iso,
				);
			}
			throw error;
		}
	}
	// Every target's address resolves before the first site renders: a
	// recorded-invalid name halts the whole build instead of surfacing
	// mid-loop after earlier sites already wrote dist (address binding).
	const siteUrlBySiteId = new Map(
		targets.map((siteId) => [siteId, siteUrlFor(ledger, config, siteId)]),
	);
	const configPath = networkConfigPath(networkId);
	const ledgerPath = networkLedgerPath(networkId);
	const receipts: SiteRenderReceipt[] = [];
	let networkBuildFailed: { siteId: string | null; message: string } | null =
		null;
	for (const siteId of targets) {
		configSite(config, siteId);
		const siteRoot = siteArtifactRoot(networkId, siteId);
		const siteUrl = siteUrlBySiteId.get(siteId) as string;
		const rendererVersion = versionBySiteId.get(siteId) as string;
		const started = options.frozen_time_iso ?? new Date().toISOString();
		let rendered: RenderedSite & {
			inputHashes: BuildInputHashes | null;
			faviconCommitted: boolean;
		};
		try {
			rendered = await renderSiteRecorded({
				siteId,
				siteRoot,
				siteUrl,
				rendererVersion,
				devSource,
				favicon: faviconPlan.get(siteId),
			});
		} catch (error) {
			if (error instanceof RenderNetworkHalt) throw error;
			// dev_source is the unwrapped pipeline: the per-site halt (for
			// example SITE_PACKAGE_INVALID) reaches the caller verbatim instead
			// of collapsing into NETWORK_BUILD_FAILED.
			if (devSource && error instanceof SiteRenderHalt) throw error;
			if (!devSource) {
				await appendSiteRenderEntry(
					networkId,
					{
						started_at: started,
						completed_at: options.frozen_time_iso ?? new Date().toISOString(),
						status: "failed",
						input_hash: "",
						output_hash: "",
						deliverables: [],
						error:
							error instanceof SiteRenderHalt ? error.code : "RENDER_FAILED",
					},
					siteId,
				);
			}
			networkBuildFailed = {
				siteId,
				message: "site " + siteId + " render: " + (error as Error).message,
			};
			break;
		}
		if (!devSource) {
			await appendSiteRenderEntry(
				networkId,
				{
					started_at: started,
					completed_at: options.frozen_time_iso ?? new Date().toISOString(),
					status: "completed",
					input_hash: sha256Hex(JSON.stringify(rendered.inputHashes)),
					output_hash: rendered.outputHash,
					deliverables: rendered.faviconCommitted
						? [buildRecordPath(siteRoot), faviconRecordPath(siteRoot)]
						: [buildRecordPath(siteRoot)],
					error: null,
				},
				siteId,
			);
			const handoff: AuditHandoff = {
				$schema: "handoff-v1",
				inputs: {
					mode: "per-site",
					site_id: siteId,
					network_id: networkId,
					site_root: siteRoot,
					network_config_path: configPath,
					ledger_path: ledgerPath,
					...evidencePaths(options, siteId),
					frozen_time_iso: options.frozen_time_iso,
				},
				outputs: {
					log_path: path.join(siteRoot, "08-audit", "audit.log.json"),
					site_audit_dir: path.join(siteRoot, "08-audit"),
				},
			};
			try {
				const readiness = await runPerSite(handoff);
				receipts.push({
					siteId,
					rendererVersion: rendered.rendererVersion,
					distHash: rendered.outputHash,
					auditStatus: readiness.overall_status,
				});
			} catch (error) {
				await appendSiteRenderEntry(
					networkId,
					{
						started_at: options.frozen_time_iso ?? new Date().toISOString(),
						completed_at: options.frozen_time_iso ?? new Date().toISOString(),
						status: "failed",
						input_hash: "",
						output_hash: rendered.outputHash,
						deliverables: [buildRecordPath(siteRoot)],
						error: "AUDIT_FAILED",
					},
					siteId,
				);
				networkBuildFailed = {
					siteId,
					message: "site " + siteId + " audit: " + (error as Error).message,
				};
				break;
			}
		} else {
			receipts.push({
				siteId,
				rendererVersion: rendered.rendererVersion,
				distHash: rendered.outputHash,
				auditStatus: "dev-source",
			});
		}
	}

	let comparisonStatus = devSource ? "dev-source" : "not_run";
	const networkDir =
		options.network_dir ??
		path.join(networkArtifactRoot(networkId), "09-network");
	if (networkBuildFailed === null && !devSource) {
		// favicon-audit: the comparison path inventory is the held set (every
		// configured site that is not archived), not "whatever payload files
		// exist"; a held site with no payload halts FAVICON_PAYLOAD_MISSING.
		const archivedSiteIds = new Set(
			ledger.sites
				.filter((row) => row.current_state === "archived")
				.map((row) => row.site_id),
		);
		const payloadPaths = config.sites
			.filter((site) => !archivedSiteIds.has(site.site_id))
			.map((site) =>
				path.join(
					siteArtifactRoot(networkId, site.site_id),
					"08-audit",
					"per-site-comparison-payload.json",
				),
			);
		try {
			const comparison = (await runNetworkComparison({
				$schema: "handoff-v1",
				inputs: {
					mode: "network-comparison",
					network_id: networkId,
					network_root: networkArtifactRoot(networkId),
					network_config_path: configPath,
					ledger_path: ledgerPath,
					payload_paths: payloadPaths,
					frozen_time_iso: options.frozen_time_iso,
				},
				outputs: {
					network_dir: networkDir,
					log_path: path.join(networkDir, "network-audit.log.json"),
				},
			})) as {
				overall_status: string;
				halt_code?: string;
				failed_pairs?: Array<{ metric?: string }>;
			};
			comparisonStatus = comparison.overall_status;
			if (comparisonStatus === "blocked" || comparisonStatus === "fail") {
				const metrics = (comparison.failed_pairs ?? [])
					.map((pair) => pair.metric ?? "unknown")
					.join(",");
				networkBuildFailed = {
					siteId: null,
					message:
						"check network-comparison " +
						comparisonStatus +
						": " +
						String(comparison.halt_code ?? "") +
						" metrics=" +
						metrics,
				};
			}
		} catch (error) {
			const code = (error as { code?: unknown }).code;
			networkBuildFailed = {
				siteId: null,
				message:
					"check network-comparison failed: " +
					(typeof code === "string" && code.length > 0 ? code + ": " : "") +
					(error as Error).message,
			};
		}
	}

	const reportPath =
		options.report_path ??
		path.join(
			networkArtifactRoot(networkId),
			"reports",
			`${networkId}-render-sites.md`,
		);
	const summary: RenderSitesSummary = {
		networkId,
		sites: receipts,
		comparisonStatus,
		reportPath,
	};
	mkdirSync(path.dirname(reportPath), { recursive: true });
	const freshLedger = devSource ? ledger : await readNetworkLedger(networkId);
	const report = renderReport(summary, freshLedger);
	writeFileSync(reportPath, report);
	if (!devSource) {
		const at = options.frozen_time_iso ?? new Date().toISOString();
		const inputHash = sha256Hex(
			JSON.stringify({ sites: targets, version: RENDERER_VERSION }),
		);
		if (networkBuildFailed === null) {
			// One completed network-build entry per target, each carrying the
			// run's hashes and report path, so a subset rerun cannot clear an
			// excluded site's earlier failure.
			const outputHash = sha256Hex(
				receipts.map((r) => r.distHash).join("|"),
			);
			for (const siteId of targets) {
				await appendPhaseLog(networkId, {
					phase: "network-build",
					site_id: siteId,
					started_at: at,
					completed_at: at,
					status: "completed",
					input_hash: inputHash,
					output_hash: outputHash,
					deliverables: [reportPath],
					error: null,
				});
			}
		} else {
			await appendPhaseLog(networkId, {
				phase: "network-build",
				site_id: networkBuildFailed.siteId,
				started_at: at,
				completed_at: at,
				status: "failed",
				input_hash: inputHash,
				output_hash: "",
				deliverables: [],
				error: networkBuildFailed.message,
			});
		}
	}
	if (networkBuildFailed !== null) {
		throw new RenderNetworkHalt(
			"NETWORK_BUILD_FAILED",
			networkBuildFailed.siteId,
			networkBuildFailed.message,
		);
	}
	return summary;
}
