#!/usr/bin/env bun
/**
 * Child runner for dev-render-satellite tests. Builds a run root with real
 * network producers (init, providers, pools, plan), copies fixture content,
 * fabricates audit evidence, then runs renderSites. Spawned as a subprocess so
 * repo-root resolution and env vars isolate per run.
 *
 * Usage: bun render-fixture-run.ts <runRoot> [--variant-fixture siteId:slot=module,...]
 *        [--bad-evidence siteId] [--upgrade <json>] [--rerender] [--second-frozen <iso>] [--sites a,b]
 *        [--dev-source] [--pin-version <v>:siteId] [--cycle]
 *        [--prepare-seed] [--seed <dir>]
 *        [--deploy siteId] [--deploy-mutate] [--two-version-upgrade siteId]
 *        [--photo skip|supplied|shared|badtarget] [--photo-spec <json>]
 *        [--stale-body siteId:slug] (with --rerender: edits the page body between renders)
 *
 * --photo runs the photo lane end to end: restrict affected sites to the
 * spec's three (site-4 stays a read-only peer), drop canned photo bytes, run
 * the real photo gate, then render and audit. skip also renders a no-gate
 * baseline first so dist bytes compare pre/post gate; supplied renders a
 * second time and reports photo asset + photos.json hashes; shared expects
 * the network comparison to halt PHOTO_HASH_SHARED; badtarget expects the
 * gate to halt before any render.
 *
 * --two-version-upgrade runs inside a sandboxed skill copy with an injected
 * second frozen renderer: renders the site pinned to the old version, proves a
 * removed target module halts the upgrade migration, then upgrades green.
 *
 * --prepare-seed builds the 4-site network at the positional root and exits
 * without writing render-result.json: the result is an immutable seed input.
 * --seed <dir> clones that seed's seo/ and .spec/ trees into the run root
 * instead of rebuilding (fixture_source reports "cloned", else "built").
 *
 * --cycle re-renders after opening an update cycle on site-1, reporting site-2's
 * before/after hashes and the second run's comparison pairwise rows.
 * --deploy runs the real dry-run deploy preflight on the site; --deploy-mutate
 * then refuses a baseline deploy plus each recorded-input mutation.
 */

import { createHash } from "node:crypto";
import {
	appendFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { currentBuildInputHashesSync } from "../../_shared/libraries/build-record";
import { treeHash } from "../../_shared/libraries/tree-hash";
import {
	activateRunRoot,
	appendSitePagesCoverage,
	buildFixtureSites,
	cloneFixtureSites,
	copyTree,
	linkOrSandboxClaude,
	makeRunRoot,
	type RunRoot,
	readJson,
	sha256,
	siteRootOf,
	walk,
	writeJson,
} from "./fixture-ctx";
import {
	dropPhotoFiles,
	exiftoolRecorded,
	injectSectionPage,
	type PhotoSpec,
	webpVp8Bytes,
} from "./photo-fixtures";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const NETWORK_ID = "fixture-network-2026-q1";
const FROZEN = "2026-05-10T12:00:00.000Z";
const ALL_4_IDS = ["site-1", "site-2", "site-3", "site-4"];
/**
 * The version every fixture build-record pins: the newest frozen pooled
 * renderer. Seeded sites carry no site-design package, so the 1.12.0 package
 * floor can never resolve them; the record is what resolveRendererVersion
 * reads first, making the pin reproduce forever (renderer-package-cutover).
 */
const FROZEN_PIN = "1.11.3";

/**
 * Highest versioned dir under <skillRoot>/renderers/ that still carries
 * modules.json — the pooled-bundle marker. Post-cutover "current" for the
 * pooled lane means max frozen pooled; 1.12.0's package bundle has no
 * modules.json and can never be a pooled target.
 */
function frozenCurrentVersion(skillRoot: string): string {
	const renderersRoot = join(skillRoot, "renderers");
	const versions = readdirSync(renderersRoot).filter((name) =>
		/^\d+\.\d+\.\d+$/.test(name) && existsSync(join(renderersRoot, name, "modules.json")),
	);
	versions.sort((a, b) => {
		const pa = a.split(".").map(Number);
		const pb = b.split(".").map(Number);
		for (let index = 0; index < 3; index += 1) {
			const diff = (pa[index] ?? 0) - (pb[index] ?? 0);
			if (diff !== 0) return diff;
		}
		return 0;
	});
	const top = versions[versions.length - 1];
	if (top === undefined) throw new Error("no renderers/ dirs under " + skillRoot);
	return top;
}

/**
 * Pin every seeded site to the frozen pooled renderer: a schema-valid
 * build-record.json (parseBuildRecord requires every input_hashes key) so
 * resolveRendererVersion returns the pin instead of RENDERER_VERSION.
 * one-build-freshness-rule: input_hashes carry the real seeded input hashes
 * and site_url resolves the way siteUrlFor resolves (ledger name, then
 * config preferred_name, then the fixture fallback), so a held pinned site
 * reads fresh until a producer rewrites its record.
 */
function pinnedSiteUrl(ctx: RunRoot, siteId: string): string {
	const ledger = existsSync(join(ctx.controlRoot, "ledger.json"))
		? readJson<{
			sites?: Array<{ site_id: string; domain?: { name?: string } | null }>;
		}>(join(ctx.controlRoot, "ledger.json"))
		: { sites: [] };
	const ledgerName = (ledger.sites ?? []).find(
		(site) => site.site_id === siteId,
	)?.domain?.name;
	const config = readJson<{
		sites?: Array<{ site_id: string; domain?: { preferred_name?: string } | null }>;
	}>(join(ctx.controlRoot, "satellite-network-config.json"));
	const preferred = (config.sites ?? []).find(
		(site) => site.site_id === siteId,
	)?.domain?.preferred_name;
	return "https://" + (ledgerName ?? preferred ?? siteId + ".fixture.test");
}

function pinSeededSites(ctx: RunRoot, version: string): void {
	for (const name of readdirSync(ctx.artifactRoot)) {
		const siteRoot = siteRootOf(ctx, name);
		if (!existsSync(join(siteRoot, "03-ia", "sitemap.json"))) continue;
		writeJson(join(siteRoot, "07-build", "build-record.json"), {
			_schema_version: "1.0.0",
			site_id: name,
			renderer_version: version,
			site_url: pinnedSiteUrl(ctx, name),
			dist_tree_hash: sha256(name + "|pinned-dist"),
			input_hashes: currentBuildInputHashesSync(siteRoot),
		});
	}
}

interface Args {
	root: string;
	prepareSeed: boolean;
	seed: string | null;
	variantFixture: string | null;
	badEvidence: string | null;
	upgrade: string | null;
	rerender: boolean;
	secondFrozen: string | null;
	sites: string[] | null;
	devSource: boolean;
	pinVersion: string | null;
	cycle: boolean;
	deploy: string | null;
	deployMutate: boolean;
	twoVersionUpgrade: string | null;
	photo: string | null;
	photoSpec: string | null;
	faviconReassign: string[];
	faviconReassignNotTarget: boolean;
	faviconExhausted: string | null;
	/** comma-separated site ids whose 06-images/photos.json is removed before the render */
	photoFloorStrip: string[];
	faviconHeld: string | null;
	faviconBreakDraw: string | null;
	faviconMismatch: string | null;
	mutatePersona: string | null;
	staleRecover: string | null;
	moduleDrop: string | null;
	spreadUpgrade: string | null;
	staleBody: string | null;
	copyReviewStale: string | null;
	upgradeRecovery: boolean;
	upgradeRecoveryHalts: boolean;
}

function args(): Args {
	const argv = process.argv.slice(2);
	const out: Args = {
		root: "",
		prepareSeed: false,
		seed: null,
		variantFixture: null,
		badEvidence: null,
		upgrade: null,
		rerender: false,
		secondFrozen: null,
		sites: null,
		devSource: false,
		staleBody: null,
		copyReviewStale: null,
		pinVersion: null,
		cycle: false,
		deploy: null,
		deployMutate: false,
		twoVersionUpgrade: null,
		photo: null,
		photoSpec: null,
		faviconReassign: [],
		faviconReassignNotTarget: false,
		faviconExhausted: null,
		photoFloorStrip: [],
		faviconHeld: null,
		faviconBreakDraw: null,
		faviconMismatch: null,
		mutatePersona: null,
		staleRecover: null,
		moduleDrop: null,
		spreadUpgrade: null,
		upgradeRecovery: false,
		upgradeRecoveryHalts: false,
	};
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] as string;
		if (arg === "--variant-fixture")
			out.variantFixture = argv[++index] as string;
		else if (arg === "--bad-evidence")
			out.badEvidence = argv[++index] as string;
		else if (arg === "--upgrade") out.upgrade = argv[++index] as string;
		else if (arg === "--rerender") out.rerender = true;
		else if (arg === "--second-frozen")
			out.secondFrozen = argv[++index] as string;
		else if (arg === "--dev-source") out.devSource = true;
		else if (arg === "--pin-version") out.pinVersion = argv[++index] as string;
		else if (arg === "--cycle") out.cycle = true;
		else if (arg === "--deploy") out.deploy = argv[++index] as string;
		else if (arg === "--deploy-mutate") out.deployMutate = true;
		else if (arg === "--two-version-upgrade")
			out.twoVersionUpgrade = argv[++index] as string;
		else if (arg === "--photo") out.photo = argv[++index] as string;
		else if (arg === "--photo-spec") out.photoSpec = argv[++index] as string;
		else if (arg === "--sites")
			out.sites = (argv[++index] as string).split(",");
		else if (arg === "--stale-body") out.staleBody = argv[++index] as string;
		else if (arg === "--copy-review-stale")
			out.copyReviewStale = argv[++index] as string;
		else if (arg === "--favicon-reassign")
			out.faviconReassign.push(argv[++index] as string);
		else if (arg === "--favicon-reassign-not-target")
			out.faviconReassignNotTarget = true;
		else if (arg === "--favicon-exhausted")
			out.faviconExhausted = argv[++index] as string;
		else if (arg === "--photo-floor-strip")
			out.photoFloorStrip = (argv[++index] as string).split(",");
		else if (arg === "--favicon-held")
			out.faviconHeld = argv[++index] as string;
		else if (arg === "--favicon-break-draw")
			out.faviconBreakDraw = argv[++index] as string;
		else if (arg === "--favicon-mismatch")
			out.faviconMismatch = argv[++index] as string;
		else if (arg === "--mutate-persona")
			out.mutatePersona = argv[++index] as string;
		else if (arg === "--stale-recover")
			out.staleRecover = argv[++index] as string;
		else if (arg === "--module-drop")
			out.moduleDrop = argv[++index] as string;
		else if (arg === "--spread-upgrade")
			out.spreadUpgrade = argv[++index] as string;
		else if (arg === "--upgrade-recovery") out.upgradeRecovery = true;
		else if (arg === "--upgrade-recovery-halts")
			out.upgradeRecoveryHalts = true;
		else if (arg === "--prepare-seed") out.prepareSeed = true;
		else if (arg === "--seed") out.seed = argv[++index] as string;
		else out.root = arg;
	}
	return out;
}

/** Tree sha map for byte-identity assertions around a halted render. */
function treeSnapshot(root: string): Record<string, string> {
	return Object.fromEntries(
		walk(root)
			.filter((rel) => rel !== "render-result.json")
			.map((rel) => [
				rel.split(sep).join("/"),
				sha256(readFileSync(join(root, rel))),
			]),
	) as Record<string, string>;
}

/** favicon-assignment.json plus png/token shas for every site that has one. */
function faviconsOf(ctx: RunRoot): Record<string, unknown> {
	const out: Record<string, unknown> = {};
	for (const siteId of readdirSync(ctx.artifactRoot)) {
		const recordPath = join(
			siteRootOf(ctx, siteId),
			"07-build",
			"favicon-assignment.json",
		);
		if (!existsSync(recordPath)) continue;
		const pngPath = join(
			siteRootOf(ctx, siteId),
			"07-build",
			"dist",
			"favicon.png",
		);
		const tokensPath = join(
			siteRootOf(ctx, siteId),
			"05-design-system",
			"tokens.yaml",
		);
		out[siteId] = {
			record: readJson<Record<string, unknown>>(recordPath),
			record_sha256: sha256(readFileSync(recordPath)),
			png_sha256: existsSync(pngPath) ? sha256(readFileSync(pngPath)) : null,
			tokens_sha256: existsSync(tokensPath)
				? sha256(readFileSync(tokensPath))
				: null,
		};
	}
	return out;
}

/** business_name.slice(0,1).toUpperCase() of the built site. */
function letterOf(ctx: RunRoot, siteId: string): string {
	const persona = readJson<Record<string, unknown>>(
		join(siteRootOf(ctx, siteId), "01-persona", "persona.json"),
	);
	return String(persona.business_name).slice(0, 1).toUpperCase();
}

/** Catalog literals (design 5a): 6 shapes x 4 accents, shape-major order. */
const FAVICON_SHAPES = [
	"roundel",
	"rounded-square",
	"hexagon",
	"shield",
	"diamond",
	"chamfer",
] as const;
const FAVICON_ACCENTS = ["ring", "dot", "bar", "tick"] as const;

const faviconCandidates = (letter: string): string[] =>
	FAVICON_SHAPES.flatMap((shape) =>
		FAVICON_ACCENTS.map((accent) => `${shape}:${accent}:${letter}`),
	);

/**
 * Fabricate held sites that record `marks` for the target letter: each gets a
 * config entry cloned from site-4 (schema-valid), the full artifact set
 * favicon-audit demands of a held site (persona, sitemap, weave manifest,
 * build record, dist pages linking the drawn PNG, favicon record and a fresh
 * 08-audit payload), all consistent under the audit's freshness and
 * record-redraw checks. A ledger row is added only for entries named
 * "<id>:archived" (archived marks are released). Requires --sites so the
 * fakes never become render targets.
 */
async function fabricateHeldSites(
	ctx: RunRoot,
	siteIds: string[],
	marks: string[],
): Promise<{ held: Record<string, string> }> {
	if (siteIds.length === 0)
		throw new Error("held-site fabrication requires --sites");
	const configPath = join(ctx.controlRoot, "satellite-network-config.json");
	const config = readJson<{
		sites: Array<Record<string, unknown>>;
		strategy: Record<string, unknown>;
	}>(configPath);
	const template = config.sites.find(
		(site) => site.site_id === "site-4",
	) as Record<string, unknown>;
	const maxId = Math.max(
		...config.sites.map((site) => {
			const match = /^site-(\d+)$/.exec(String(site.site_id));
			return match === null ? 0 : Number(match[1]);
		}),
	);
	// local_qa is count-capped by site_type_distribution if/then clauses;
	// info_or_blog is uncapped. The distribution count must track the clones
	// or the config fails schema validation.
	const distribution = (
		config.strategy as { site_type_distribution: Record<string, number> }
	).site_type_distribution;
	distribution.info_or_blog = (distribution.info_or_blog ?? 0) + marks.length;
	const held: Record<string, string> = {};
	for (const [index, mark] of marks.entries()) {
		const fakeId = `site-${maxId + 1 + index}`;
		const entry = JSON.parse(JSON.stringify(template)) as Record<
			string,
			unknown
		>;
		entry.site_id = fakeId;
		entry.site_type = "info_or_blog";
		delete entry.entity_intake;
		(entry.domain as Record<string, unknown>).preferred_name =
			`${fakeId.replaceAll("-", "")}.fixture.test`;
		config.sites.push(entry);
		held[fakeId] = mark;
	}
	// Written before the fabricated sites so each held site's build record
	// resolves the site_url siteUrlFor reads from this config.
	writeJson(configPath, config);
	for (const [index, mark] of marks.entries()) {
		const fakeId = `site-${maxId + 1 + index}`;
		await writeFabricatedHeldSite(ctx, fakeId, mark);
	}
	return { held };
}

/**
 * favicon-audit: a live fabricated held site must satisfy the same checks a
 * rendered site does. Draw the mark for real (the audit redraws the recipe
 * and compares bytes), link it from every dist page, then write a 3.2.0
 * payload whose favicon field echoes the record.
 */
async function writeFabricatedHeldSite(
	ctx: RunRoot,
	siteId: string,
	markId: string,
): Promise<void> {
	const draw = await import(
		join(REPO, ".claude", "shared", "favicon-marks", "draw.ts")
	);
	const [shape, accent, letter] = markId.split(":") as [
		string,
		string,
		string,
	];
	const tools = draw.faviconToolVersions();
	const recipe = {
		catalog_version: "1.0.0",
		library_version: "1.0.0",
		size: 96,
		colors: { bg: "#112233", ink: "#eeeeee", accent: "#446688" },
		font_file: ".claude/shared/favicon-marks/fonts/LiberationSans-Bold.ttf",
		font_sha256: draw.faviconFontSha256(),
		sharp_version: tools.sharp,
		libvips_version: tools.libvips,
	};
	const svg = draw.drawFaviconSvg({ shape, accent, letter, recipe });
	const png = await draw.drawFaviconPng({ shape, accent, letter, recipe });
	const pngSha = createHash("sha256").update(png).digest("hex");
	const siteRoot = siteRootOf(ctx, siteId);
	const dist = join(siteRoot, "07-build", "dist");
	mkdirSync(dist, { recursive: true });
	const iconLink =
		'<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png">';
	const html =
		"<html><head><title>" +
		siteId +
		"</title>" +
		iconLink +
		'</head><body><main><h1>' +
		siteId +
		" held fixture</h1><p>Fabricated held site " +
		siteId +
		" monsoon drain notes for the Tucson grid.</p><ul><li>one</li><li>two</li></ul></main><footer>Footer " +
		siteId +
		"</footer></body></html>";
	writeFileSync(join(dist, "index.html"), html);
	writeFileSync(
		join(dist, "404.html"),
		"<html><head>" + iconLink + "</head><body><p>not found</p></body></html>",
	);
	writeFileSync(join(dist, "robots.txt"), "User-agent: *\nAllow: /\n");
	writeFileSync(
		join(dist, "sitemap.xml"),
		"<urlset><url><loc>/</loc></url></urlset>",
	);
	writeFileSync(join(dist, "favicon.png"), png);
	writeJson(join(siteRoot, "01-persona", "persona.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		working_title: siteId + " Fixture",
		archetype: "guide",
		voice_seed: "voice-" + siteId,
	});
	writeJson(join(siteRoot, "03-ia", "sitemap.json"), {
		site_id: siteId,
		pages: [
			{ url_path: "/", page_kind: "home", slug: "home", depth: 1 },
		],
	});
	writeJson(join(siteRoot, "04-content", "link-plan.json"), { links: [] });
	// dilutor-liveness: the real audit probes every cited dilutor URL over HTTP
	// (origin rebased onto the loopback stub by AUDIT_SATELLITE_DILUTOR_LIVENESS_ORIGIN), so a
	// fabricated held site carries a current-shape manifest instead of the
	// retired { urls: [] } record.
	writeJson(join(siteRoot, "04-content", "dilutors.json"), {
		schema_version: "0.1.0",
		site_id: siteId,
		mode: "production",
		generated_at: FROZEN,
		dilutor_count_range: { min: 1, max: 1 },
		pages: [
			{
				slug: "home",
				dilutors: [
					{
						url: `https://${siteId}.fixture.test/authority/${siteId}`,
						title: `${siteId} held dilutor`,
						source: "fixture",
						verified_at: FROZEN,
					},
				],
			},
		],
	});
	// checkChromeRepeat reads chrome.json per payload site; strings carry the
	// site id so fabricated peers never share a chrome string.
	writeJson(join(siteRoot, "04-content", "chrome.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		nav_labels: {},
		menu_label: "Menu " + siteId,
		not_found: {
			heading: "Not found on " + siteId,
			body: "This page is missing on " + siteId + ".",
			return_link: "Return home to " + siteId,
		},
		footer_line: "Footer line for " + siteId + ".",
	});
	writeJson(join(siteRoot, "04-content", "weave-manifest.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		placed_dilutor_urls: [],
		pages: [{ slug: "index", kind: "home", links: [] }],
	});
	writeJson(join(siteRoot, "06-images", "image-manifest.json"), {
		_schema_version: "1.0.0",
		images: [],
	});
	writeJson(join(siteRoot, "07-build", "build-record.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		renderer_version: "1.0.0",
		site_url: pinnedSiteUrl(ctx, siteId),
		dist_tree_hash: await treeHash(dist, []),
		input_hashes: currentBuildInputHashesSync(siteRoot),
	});
	writeJson(join(siteRoot, "07-build", "favicon-assignment.json"), {
		schema_version: "1.0.0",
		site_id: siteId,
		shape,
		accent,
		letter,
		mark_id: markId,
		recipe,
		svg_sha256: createHash("sha256").update(svg).digest("hex"),
		png_href: "/favicon.png",
		png_sha256: pngSha,
		png_size: 96,
	});
	const auditCore = await import(
		join(
			REPO,
			".claude",
			"skills",
			"test-audit-satellite-network",
			"scripts",
			"audit-core.ts",
		)
	);
	const payload = await auditCore.buildPayload(
		siteRoot,
		siteId,
		sha256("held|" + siteId),
	);
	mkdirSync(join(siteRoot, "08-audit"), { recursive: true });
	writeJson(join(siteRoot, "08-audit", "per-site-comparison-payload.json"), {
		...payload,
		favicon: {
			mark_id: markId,
			linked_href: "/favicon.png",
			linked_sha256: pngSha,
		},
	});
}

/**
 * favicon-audit: the held set is every non-archived config site, rendered or
 * not. Runs that render only some sites must archive the baseline config
 * sites they leave unrendered, or the audit halts FAVICON_PAYLOAD_MISSING
 * on them. Baseline ids come from the config read at startup; fabricated
 * sites were pushed after that read so their ledger rows stay live.
 */
function archiveUnrenderedHeldSites(
	ctx: RunRoot,
	baselineIds: string[],
	renderedIds: string[],
): void {
	const ledgerPath = join(ctx.controlRoot, "ledger.json");
	const ledger = readJson<{
		sites: Array<Record<string, unknown>>;
	}>(ledgerPath);
	const rendered = new Set(renderedIds);
	let changed = false;
	for (const row of ledger.sites) {
		const siteId = String(row.site_id);
		if (
			baselineIds.includes(siteId) &&
			!rendered.has(siteId) &&
			row.current_state !== "archived"
		) {
			row.current_state = "archived";
			changed = true;
		}
	}
	if (changed) writeJson(ledgerPath, ledger);
}

/** Mark a fabricated held site archived in the ledger so its mark is released. */
function archiveHeldSite(ctx: RunRoot, fakeId: string): void {
	const ledgerPath = join(ctx.controlRoot, "ledger.json");
	const ledger = readJson<{
		sites: Array<Record<string, unknown>>;
	}>(ledgerPath);
	const template = ledger.sites.find(
		(site) => site.site_id === "site-4",
	) as Record<string, unknown>;
	const row = JSON.parse(JSON.stringify(template)) as Record<string, unknown>;
	row.site_id = fakeId;
	row.current_state = "archived";
	row.artifact_root = `seo/satellite-network/${NETWORK_ID}/${fakeId}`;
	writeJson(ledgerPath, { ...ledger, sites: [...ledger.sites, row] });
}

/**
 * Rewriting the config or a persona changes what the audit's identity check
 * derives (persona_id feeds the binding), so every rendered site's 02-schema
 * _identity_binding_hash is re-derived and rewritten to stay audit-consistent.
 * The seed is the ledger's recorded plan-time config_hash, exactly what the
 * audit re-derives from — the live config's hash is a post-mutation value.
 */
async function reconcileIdentityBindings(
	ctx: RunRoot,
	siteIds: string[] | undefined,
): Promise<void> {
	const configPath = join(ctx.controlRoot, "satellite-network-config.json");
	const config = readJson<{
		sites: Array<Record<string, unknown>>;
		geography: { country?: string };
	}>(configPath);
	const ledgerPath = join(ctx.controlRoot, "ledger.json");
	const configHash = readJson<{ config_hash?: unknown }>(ledgerPath)
		.config_hash;
	if (typeof configHash !== "string")
		throw new Error(
			`fixture ledger ${ledgerPath}: config_hash ` +
				(configHash === undefined
					? "missing"
					: `expected string, got ${typeof configHash}`),
		);
	const { identityBindingHash } = await import(
		join(
			REPO,
			".claude",
			"skills",
			"arch-plan-satellite-network",
			"scripts",
			"schema-mapper.ts",
		)
	);
	for (const siteId of siteIds ?? config.sites.map((s) => String(s.site_id))) {
		const schemaPath = join(
			siteRootOf(ctx, siteId),
			"02-schema",
			"schema.json",
		);
		if (!existsSync(schemaPath)) continue;
		const site = config.sites.find((entry) => entry.site_id === siteId);
		if (site === undefined) continue;
		const persona = readJson<Record<string, unknown>>(
			join(siteRootOf(ctx, siteId), "01-persona", "persona.json"),
		);
		const schema = readJson<Record<string, unknown>>(schemaPath);
		schema._identity_binding_hash = identityBindingHash(
			(site.entity_intake as never) ?? null,
			String(persona.persona_id),
			{
				city: String(site.target_city),
				region: String(site.region),
				country: String(config.geography?.country),
			} as never,
			`${configHash}|${siteId}` as never,
		);
		writeJson(schemaPath, schema);
	}
}

/** Audit-internal sampling, replicated so evidence files line up with what runPerSite expects. */
function predictedSampleFiles(siteRoot: string, sampleSize: number): string[] {
	const dist = join(siteRoot, "07-build", "dist");
	const sitemap = readJson<{
		pages: Array<{ slug: string; url_path?: string; page_kind?: string }>;
	}>(join(siteRoot, "03-ia", "sitemap.json"));
	const entries = (sitemap.pages || [])
		.filter((page) => page.url_path !== undefined)
		.map((page) => {
			const route = page.url_path as string;
			const rel = route === "/" ? "index.html" : `${route.slice(1)}/index.html`;
			return {
				slug: page.slug,
				page_kind: page.page_kind ?? page.slug,
				route,
				file_path: join(dist, rel),
			};
		});
	const byKind = new Map<string, (typeof entries)[number]>();
	for (const entry of entries) {
		if (!byKind.has(entry.page_kind)) byKind.set(entry.page_kind, entry);
	}
	const home = entries.find(
		(entry) =>
			entry.route === "/" ||
			entry.slug === "index" ||
			entry.page_kind === "home",
	);
	const required = [
		home,
		...[...byKind.values()].filter((entry) => entry !== home),
	].filter((entry): entry is (typeof entries)[number] => entry !== undefined);
	const remaining = entries
		.filter(
			(entry) =>
				!required.some(
					(requiredEntry) => requiredEntry.file_path === entry.file_path,
				),
		)
		.sort((left, right) =>
			sha256(left.file_path).localeCompare(sha256(right.file_path)),
		);
	return [...required, ...remaining]
		.slice(0, sampleSize)
		.map((entry) => entry.file_path);
}

const slugForFile = (dist: string, filePath: string): string => {
	const rel = filePath
		.slice(dist.length + 1)
		.replace(/\\/g, "/")
		.replace(/\/index\.html$/, "")
		.replace(/\.html$/, "");
	return rel === "index" || rel.length === 0 ? "index" : rel;
};

async function writeToolEvidence(
	ctx: ReturnType<typeof makeRunRoot>,
	siteId: string,
	config: Record<string, unknown>,
): Promise<void> {
	const root = siteRootOf(ctx, siteId);
	const dist = join(root, "07-build", "dist");
	const sampled = predictedSampleFiles(
		root,
		Number(config.lighthouse_sample_size_per_site ?? 6),
	);
	const tokens = readFileSync(
		join(root, "05-design-system", "tokens.yaml"),
		"utf8",
	);
	const themeMode = tokens.match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? "light";
	const schemes = themeMode === "both" ? ["light", "dark"] : [themeMode];
	const evidenceDir = join(ctx.runRoot, ".fixture-evidence", siteId);
	mkdirSync(evidenceDir, { recursive: true });
	writeJson(join(evidenceDir, "lighthouse.json"), {
		pages: sampled.map((f) => ({
			path: slugForFile(dist, f),
			scores: {
				performance: 96,
				seo: 98,
				accessibility: 97,
				best_practices: 96,
			},
		})),
	});
	writeJson(join(evidenceDir, "contrast.json"), {
		pages: sampled.flatMap((f) =>
			schemes.map((scheme) => ({
				path: slugForFile(dist, f),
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
	writeJson(join(evidenceDir, "exiftool.json"), { images: [] });
}

/** Copy renderers/<src> as renderers/<dst> inside the sandboxed skill, resealed to claim <dst>. */
function injectRendererVersion(
	runRoot: string,
	srcVersion: string,
	dstVersion: string,
): void {
	const renderersDir = join(
		runRoot,
		".claude",
		"skills",
		"dev-render-satellite",
		"renderers",
	);
	const dstDir = join(renderersDir, dstVersion);
	copyTree(join(renderersDir, srcVersion), dstDir);
	const modulesPath = join(dstDir, "modules.json");
	writeJson(modulesPath, {
		...readJson<Record<string, unknown>>(modulesPath),
		renderer_version: dstVersion,
	});
	writeJson(join(dstDir, "runtimes.json"), { bun: [Bun.version] });
	const closure: Record<string, string> = {};
	for (const rel of walk(dstDir)
		.filter((name) => name !== "closure.json" && name !== "runtimes.json")
		.sort()) {
		closure[rel.split(sep).join("/")] = sha256(readFileSync(join(dstDir, rel)));
	}
	writeJson(join(dstDir, "closure.json"), {
		renderer_version: dstVersion,
		files: closure,
	});
}

/**
 * A-F3: render a site pinned to an injected old renderer, prove a module the
 * target dropped halts the upgrade migration naming site/slot/module, then
 * restore the table and upgrade green: slots and source survive, the file and
 * build record carry the target renderer_version.
 */
async function runTwoVersionUpgrade(
	ctx: ReturnType<typeof makeRunRoot>,
	render: {
		renderSites: (
			networkId: string,
			siteIds: string[] | undefined,
			options: Record<string, unknown>,
		) => Promise<{ sites: unknown[]; comparisonStatus: string }>;
	},
	siteId: string,
): Promise<Record<string, unknown>> {
	const evidence = join(ctx.runRoot, ".fixture-evidence");
	const siteRoot = siteRootOf(ctx, siteId);
	const OLD = "0.9.0";
	const CURRENT = frozenCurrentVersion(
		join(ctx.runRoot, ".claude", "skills", "dev-render-satellite"),
	);
	injectRendererVersion(ctx.runRoot, CURRENT, OLD);
	const outcome = (error: unknown): Record<string, unknown> => ({
		ok: false,
		code: (error as { code?: string }).code ?? "UNKNOWN",
		message: (error as Error).message,
	});
	const call = async (toVersion: string): Promise<Record<string, unknown>> => {
		try {
			const summary = await render.renderSites(NETWORK_ID, [siteId], {
				audit_evidence_dir: evidence,
				frozen_time_iso: FROZEN,
				renderer_upgrade: { to_version: toVersion, site_ids: [siteId] },
			});
			return {
				ok: true,
				sites: summary.sites,
				comparison: summary.comparisonStatus,
			};
		} catch (error) {
			return outcome(error);
		}
	};
	const prior = await call(OLD);
	// favicon-audit: the old renderer predates favicon artifacts, so a pinned
	// render carries no favicon-assignment.json and the held-site comparison
	// halts the network build. That halt is the pinned render's expected
	// outcome here; anything else aborts the lane.
	const pinnedAuditRefusal =
		prior.ok === false &&
		prior.code === "NETWORK_BUILD_FAILED" &&
		String(prior.message ?? "").includes("favicon-assignment.json");
	if (!prior.ok && !pinnedAuditRefusal)
		return { ok: false, stage: "pin-old", ...prior };
	const priorFile = readJson<{
		renderer_version: string;
		source: string;
		slots: Record<string, string>;
	}>(join(siteRoot, "07-build", "variant-assignment.json"));
	const removedModule = priorFile.slots.hero;
	const modulesPath = join(
		ctx.runRoot,
		".claude",
		"skills",
		"dev-render-satellite",
		"renderers",
		CURRENT,
		"modules.json",
	);
	const modules = readJson<{
		renderer_version: string;
		variant_modules: Record<string, string[]>;
	}>(modulesPath);
	const keptHero = modules.variant_modules.hero.filter(
		(id) => id !== removedModule,
	);
	writeJson(modulesPath, {
		...modules,
		variant_modules: { ...modules.variant_modules, hero: keptHero },
	});
	const removed = await call(CURRENT);
	writeJson(modulesPath, modules);
	// Target version != file version without an upgrade: pin the record to
	// the current renderer while the assignment still says 0.9.0; the render must halt.
	const recordPath = join(siteRoot, "07-build", "build-record.json");
	const recordBefore = readJson<Record<string, unknown>>(recordPath);
	const recordMut = { ...recordBefore, renderer_version: CURRENT };
	writeJson(recordPath, recordMut);
	let noUpgrade: Record<string, unknown>;
	try {
		await render.renderSites(NETWORK_ID, [siteId], {
			audit_evidence_dir: evidence,
			frozen_time_iso: FROZEN,
		});
		noUpgrade = { ok: true };
	} catch (error) {
		noUpgrade = outcome(error);
	}
	// Restore the record: the pre-pass requires an upgrade-listed built file
	// to match the upgrade target or the record version (design step 1).
	writeJson(recordPath, recordBefore);
	const upgraded = await call(CURRENT);
	const afterFile = readJson<{
		renderer_version: string;
		source: string;
		slots: Record<string, string>;
	}>(join(siteRoot, "07-build", "variant-assignment.json"));
	const record = readJson<{ renderer_version: string }>(
		join(siteRoot, "07-build", "build-record.json"),
	);
	const message = String(removed.message ?? "");
	const removedOk =
		!removed.ok &&
		removed.code === "VARIANT_ASSIGNMENT_INVALID" &&
		message.includes(siteId) &&
		message.includes("hero") &&
		message.includes(removedModule);
	const noUpgradeMessage = String(noUpgrade.message ?? "");
	const noUpgradeOk =
		noUpgrade.ok === false &&
		noUpgradeMessage.includes("0.9.0") &&
		noUpgradeMessage.includes(CURRENT);
	return {
		ok:
			removedOk &&
			noUpgradeOk &&
			upgraded.ok === true &&
			afterFile.renderer_version === CURRENT &&
			record.renderer_version === CURRENT &&
			JSON.stringify(afterFile.slots) === JSON.stringify(priorFile.slots) &&
			afterFile.source === priorFile.source,
		pinOld: prior,
		removedModule: {
			...removed,
			module: removedModule,
			asserted: removedOk,
		},
		targetMismatchNoUpgrade: { ...noUpgrade, asserted: noUpgradeOk },
		upgrade: upgraded,
		priorAssignment: priorFile,
		afterAssignment: afterFile,
		recordVersion: record.renderer_version,
	};
}

/** Restrict affected sites to the given ids; every other config site is a read-only peer. */
function restrictAffected(
	ctx: ReturnType<typeof makeRunRoot>,
	ids: string[],
): void {
	const ledgerPath = join(ctx.controlRoot, "ledger.json");
	const ledger = readJson<Record<string, unknown>>(ledgerPath);
	ledger.update_cycles = [
		{
			cycle_id: "cycle-photo-e2e",
			opened_at: FROZEN,
			gate_intent: null,
			sites: ids.map((site_id) => ({
				site_id,
				suggestions_sha256: sha256(site_id),
				baseline_revision: sha256(site_id + "-revision"),
				baseline_dist_tree_hash: sha256(site_id + "-dist"),
				ideas: [],
				state: "open",
			})),
		},
	];
	writeJson(ledgerPath, ledger);
}

/** Loose renderSites signature: options ride along as a record so flags for not-yet-implemented options (favicon_reassign) compile against today's RenderSitesOptions. */
interface RenderCall {
	renderSites: (
		networkId: string,
		siteIds: string[] | undefined,
		options: Record<string, unknown>,
	) => Promise<{
		sites: unknown[];
		comparisonStatus: string;
		reportPath: string;
	}>;
}

interface PhotoLaneRender {
	renderSites: (
		networkId: string,
		siteIds: string[] | undefined,
		options: Record<string, unknown>,
	) => Promise<{
		sites: unknown[];
		comparisonStatus: string;
		reportPath: string;
	}>;
}

const outcomeOf = (error: unknown): Record<string, unknown> => ({
	ok: false,
	code: (error as { code?: string }).code ?? "UNKNOWN",
	message: (error as Error).message,
	siteId: (error as { siteId?: string | null }).siteId ?? null,
});

/**
 * Photo lane (operator-photos e2e): gate, render and audit on a restricted
 * affected set. skip proves a no-gate baseline dist is byte-identical to the
 * post-gate dist; supplied renders twice and reports photo byte hashes; shared
 * reruns the network comparison to surface the PHOTO_HASH_SHARED code; badtarget
 * stops at the gate halt.
 */
async function runPhotoLane(
	ctx: ReturnType<typeof makeRunRoot>,
	render: PhotoLaneRender,
	opts: Args,
	config: Record<string, unknown>,
	baselineIds: string[],
): Promise<Record<string, unknown>> {
	const mode = opts.photo as string;
	const spec =
		opts.photoSpec === null ? null : readJson<PhotoSpec>(opts.photoSpec);
	const affected = spec?.sites ?? ["site-1", "site-2", "site-3"];
	const allIds = ["site-1", "site-2", "site-3", "site-4"];
	// favicon-audit: only affected sites render in the photo lane; archive the
	// rest so the audit's held set equals the rendered set.
	archiveUnrenderedHeldSites(ctx, baselineIds, affected);
	const evidenceDir = join(ctx.runRoot, ".fixture-evidence");
	const result: Record<string, unknown> = {};
	const tokenGen = await import(
		join(
			REPO,
			".claude",
			"skills",
			"design-create-design-system",
			"scripts",
			"generate-satellite-tokens.ts",
		)
	);
	// Deferred: photo-gate's import chain loads a cwd-relative schema at module
	// init, so it must load after buildFixtureSites chdirs into the run root
	// whose symlinked .claude resolves it.
	const gateMod = await import(
		join(
			REPO,
			".claude",
			"skills",
			"dev-render-satellite",
			"scripts",
			"photo-gate.ts",
		)
	);
	const distMap = (siteId: string): Record<string, string> => {
		const dist = join(siteRootOf(ctx, siteId), "07-build", "dist");
		return Object.fromEntries(
			walk(dist).map((rel) => [
				rel.split(sep).join("/"),
				sha256(readFileSync(join(dist, rel))),
			]),
		);
	};
	const photoHashes = (): Record<string, unknown> =>
		Object.fromEntries(
			affected.map((siteId) => {
				const siteRoot = siteRootOf(ctx, siteId);
				const assetsDir = join(siteRoot, "07-build", "dist", "assets");
				return [
					siteId,
					{
						assets: Object.fromEntries(
							walk(assetsDir)
								.filter((rel) => /\.(jpe?g|webp)$/i.test(rel))
								.map((rel) => [
									rel,
									sha256(readFileSync(join(assetsDir, rel))),
								]),
						),
						photos_json: sha256(
							readFileSync(join(siteRoot, "06-images", "photos.json")),
						),
					},
				];
			}),
		);
	const writeEvidence = async (siteId: string): Promise<void> => {
		const siteRoot = siteRootOf(ctx, siteId);
		const tokensDir = join(siteRoot, "05-design-system");
		mkdirSync(tokensDir, { recursive: true });
		writeFileSync(
			join(tokensDir, "tokens.yaml"),
			tokenGen.generateSatelliteTokens(
				readJson<Record<string, unknown>>(
					join(siteRoot, "01-persona", "persona.json"),
				),
			),
		);
		await writeToolEvidence(ctx, siteId, config);
	};
	const runRender = async (): Promise<Record<string, unknown>> => {
		try {
			const summary = await render.renderSites(NETWORK_ID, undefined, {
				audit_evidence_dir: evidenceDir,
				frozen_time_iso: FROZEN,
			});
			return {
				ok: true,
				sites: summary.sites,
				comparison: summary.comparisonStatus,
				reportPath: summary.reportPath,
			};
		} catch (error) {
			return outcomeOf(error);
		}
	};
	const runGate = async (
		reply: "done" | "skip",
		placements?: PhotoSpec["placements"],
	): Promise<Record<string, unknown>> => {
		try {
			const gate = await gateMod.runPhotoGate({
				network_id: NETWORK_ID,
				reply,
				placements,
			});
			return {
				ok: true,
				status: gate.status,
				folders: gate.folders,
				written: gate.written,
			};
		} catch (error) {
			return outcomeOf(error);
		}
	};

	if (mode === "skip") {
		// No-gate baseline over all four sites, then the gated build on the
		// three affected ones; the test compares dist bytes per affected site.
		writeJson(join(siteRootOf(ctx, "site-4"), "06-images", "photos.json"), {
			_schema_version: "1.0.0", entries: [], _content_hashes: {},
		});
		for (const siteId of allIds) await writeEvidence(siteId);
		result.first = await runRender();
		rmSync(join(siteRootOf(ctx, "site-4"), "06-images", "photos.json"));
		if (!(result.first as { ok: boolean }).ok) return result;
		result.distBefore = Object.fromEntries(
			affected.map((siteId) => [siteId, distMap(siteId)]),
		);
		restrictAffected(ctx, affected);
		result.gate = await runGate("skip");
		if (!(result.gate as { ok: boolean }).ok) return result;
		result.second = await runRender();
		result.distAfter = Object.fromEntries(
			affected.map((siteId) => [siteId, distMap(siteId)]),
		);
		return result;
	}

	restrictAffected(ctx, affected);
	if (spec?.sectionPage !== undefined) {
		injectSectionPage(
			ctx,
			spec.sectionPage.site_id,
			spec.sectionPage.slug,
			spec.sectionPage.heading,
		);
	}
	// Fresh sitemaps re-seed with the frozen hosting labels, so spec-page
	// slugs that drew out of the recorded set are grafted onto a drawn
	// depth-1 page before the gate validates placements: the row keeps its
	// legal page_kind and parent while slug, url_path and content files take
	// the spec's names.
	if (spec !== null) {
		const titled = (slug: string): string =>
			slug
				.split("-")
				.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
				.join(" ");
		const graftSpecPage = (siteId: string, slug: string): void => {
			const siteRoot = siteRootOf(ctx, siteId);
			const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
			const sitemap = readJson<{ pages: Array<Record<string, unknown>> }>(sitemapPath);
			const parentPaths = new Set(
				sitemap.pages.map((page) => page.parent_url_path),
			);
			const graftable = sitemap.pages.find((page) => {
				if (page.depth !== 1 || page.parent_url_path !== "/") return false;
				if (["home", "contact", "thank_you", "not_found"].includes(
					page.page_kind as string,
				)) return false;
				return !parentPaths.has(page.url_path);
			});
			if (graftable === undefined) {
				throw new Error(`no depth-1 graftable page in ${siteId} sitemap`);
			}
			const fromSlug = graftable.slug as string;
			const fromPath = graftable.url_path as string;
			const title = titled(slug);
			graftable.slug = slug;
			graftable.url_path = "/" + slug;
			graftable.display_title = title;
			writeJson(sitemapPath, sitemap);
			const pagesDir = join(siteRoot, "04-content", "pages");
			const fromFile = join(pagesDir, fromSlug + ".md");
			if (existsSync(fromFile)) {
				const raw = readFileSync(fromFile, "utf8")
					.replace(/^(slug: ).+$/m, `$1${slug}`)
					.replace(/^(url_path: ).+$/m, `$1/${slug}`)
					.replace(/^(title: ).+$/m, `$1${title}`);
				writeFileSync(join(pagesDir, slug + ".md"), raw);
				rmSync(fromFile);
			}
			const linkPlanPath = join(siteRoot, "04-content", "link-plan.json");
			const linkPlan = readJson<{ pages: Array<Record<string, unknown>> }>(linkPlanPath);
			const linkRow = linkPlan.pages.find((entry) => entry.slug === fromSlug);
			if (linkRow !== undefined) {
				linkRow.slug = slug;
				writeJson(linkPlanPath, linkPlan);
			}
			const schemaPath = join(siteRoot, "02-schema", "schema.json");
			const schema = readJson<{ pages: Record<string, Record<string, unknown>> }>(schemaPath);
			if (schema.pages[fromSlug] !== undefined) {
				schema.pages[slug] = schema.pages[fromSlug] as Record<string, unknown>;
				delete schema.pages[fromSlug];
				writeJson(schemaPath, schema);
			}
			// nav_labels keys each depth-1 root by url_path, so the grafted key
			// follows the page or CHROME_COPY_INVALID names a missing label.
			const chromePath = join(siteRoot, "04-content", "chrome.json");
			if (existsSync(chromePath)) {
				const chrome = readJson<{ nav_labels?: Record<string, string> }>(chromePath);
				if (chrome.nav_labels !== undefined) {
					if (chrome.nav_labels[fromPath] !== undefined) {
						chrome.nav_labels["/" + slug] = chrome.nav_labels[fromPath] as string;
						delete chrome.nav_labels[fromPath];
					}
					writeJson(chromePath, chrome);
				}
			}
		};
		const specPages = spec.placements.flatMap((placement) =>
			placement.entries.map((entry) => ({ site_id: placement.site_id, slug: entry.page })),
		);
		for (const page of specPages) {
			const sitemap = readJson<{ pages: Array<{ slug: string }> }>(
				join(siteRootOf(ctx, page.site_id), "03-ia", "sitemap.json"),
			);
			if (!sitemap.pages.some((entry) => entry.slug === page.slug)) {
				graftSpecPage(page.site_id, page.slug);
			}
		}
	}
	// Injected and grafted sitemap pages land after reconcileSiteContent's
	// coverage pass; re-run it so the photo lane's extra routes stay linked
	// from home for check-reachability.
	for (const siteId of readdirSync(ctx.artifactRoot)) {
		const siteRoot = siteRootOf(ctx, siteId);
		const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
		if (!existsSync(sitemapPath)) continue;
		const sitemap = readJson<{
			pages: Array<{
				slug: string;
				url_path: string;
				page_kind: string;
				display_title: string;
			}>;
		}>(sitemapPath);
		const homeSlug = sitemap.pages.find((page) => page.url_path === "/")?.slug;
		if (homeSlug === undefined) continue;
		appendSitePagesCoverage(
			join(siteRoot, "04-content", "pages", homeSlug + ".md"),
			sitemap.pages,
			siteId,
		);
	}
	for (const siteId of affected) await writeEvidence(siteId);
	const photoPaths = spec === null ? [] : dropPhotoFiles(ctx, spec);
	result.gate = await runGate("done", spec?.placements);
	if (!(result.gate as { ok: boolean }).ok) {
		result.first = {
			ok: false,
			code: "GATE_HALT",
			message: (result.gate as { message?: string }).message,
		};
		return result;
	}
	// Recorded exiftool output must be an array of {SourceFile, ...keys} rows;
	// SourceFile-only rows report every dropped raster as fully stripped.
	for (const siteId of affected) {
		const prefix = siteRootOf(ctx, siteId) + sep;
		writeJson(
			join(evidenceDir, siteId, "exiftool.json"),
			exiftoolRecorded(photoPaths.filter((p) => p.startsWith(prefix))),
		);
	}
	result.first = await runRender();
	if (mode === "supplied" && (result.first as { ok: boolean }).ok) {
		result.sourceBytes = Object.fromEntries(
			photoPaths.map((filePath) => [filePath, sha256(readFileSync(filePath))]),
		);
		result.photoBefore = photoHashes();
		result.second = await runRender();
		result.photoAfter = photoHashes();
	}
	if (mode === "shared") {
		// renderSites wraps the halt as NETWORK_BUILD_FAILED; rerun the
		// comparison directly so the PHOTO_HASH_SHARED code is reported.
		const auditCore = await import(
			join(
				REPO,
				".claude",
				"skills",
				"test-audit-satellite-network",
				"scripts",
				"audit-core.ts",
			)
		);
		// favicon-audit: path inventory must equal the held set, not
		// "whatever payload files exist"; the audit checks every non-archived
		// site has a listed, existing payload.
		const ledgerRows = readJson<{ sites: Array<{ site_id: string; current_state: string }> }>(
			join(ctx.controlRoot, "ledger.json"),
		).sites;
		const archived = new Set(
			ledgerRows
				.filter((row) => row.current_state === "archived")
				.map((row) => row.site_id),
		);
		const payloadPaths = allIds
			.filter((siteId) => !archived.has(siteId))
			.map((siteId) =>
				join(
					siteRootOf(ctx, siteId),
					"08-audit",
					"per-site-comparison-payload.json",
				),
			);
		try {
			await auditCore.runNetworkComparison({
				$schema: "handoff-v1",
				inputs: {
					mode: "network-comparison",
					network_id: NETWORK_ID,
					network_root: ctx.artifactRoot,
					network_config_path: join(
						ctx.controlRoot,
						"satellite-network-config.json",
					),
					ledger_path: join(ctx.controlRoot, "ledger.json"),
					payload_paths: payloadPaths,
					frozen_time_iso: FROZEN,
				},
				outputs: {
					network_dir: join(ctx.artifactRoot, "09-network"),
					log_path: join(
						ctx.artifactRoot,
						"09-network",
						"network-audit.log.json",
					),
				},
			});
			result.comparison = { ok: true };
		} catch (error) {
			result.comparison = outcomeOf(error);
		}
	}
	return result;
}

/** Plant a 07-build/variant-assignment.json on a fixture site root. */
const writeAssignmentFile = (
	ctx: ReturnType<typeof makeRunRoot>,
	siteId: string,
	source: string,
	slots: Record<string, string>,
	version: string,
): void =>
	writeJson(join(siteRootOf(ctx, siteId), "07-build", "variant-assignment.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		renderer_version: version,
		source,
		slots,
	});

/** Plant a build record pinning the site to a renderer version. */
const writeBuildRecord = (
	ctx: ReturnType<typeof makeRunRoot>,
	siteId: string,
	version: string,
): void =>
	writeJson(join(siteRootOf(ctx, siteId), "07-build", "build-record.json"), {
		_schema_version: "1.0.0",
		site_id: siteId,
		renderer_version: version,
		site_url: pinnedSiteUrl(ctx, siteId),
		dist_tree_hash: sha256(siteId + "-dist"),
		input_hashes: currentBuildInputHashesSync(siteRootOf(ctx, siteId)),
	});

const assignmentDoc = (ctx: RunRoot, siteId: string) =>
	readJson<{ renderer_version: string; source: string; slots: Record<string, string> }>(
		join(siteRootOf(ctx, siteId), "07-build", "variant-assignment.json"),
	);
const mainPairOf = (doc: { slots: Record<string, string> }): string =>
	doc.slots.hero + "|" + doc.slots.columns;
const chromePairOf = (doc: { slots: Record<string, string> }): string =>
	doc.slots.header_nav + "|" + doc.slots.footer;

const shaFile = (p: string): string => sha256(readFileSync(p));

/** Post-frontmatter body of 04-content/pages/<slug>.md. */
const pageBody = (siteRoot: string, slug: string): string => {
	const raw = readFileSync(
		join(siteRoot, "04-content", "pages", slug + ".md"),
		"utf8",
	);
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
	if (match === null) throw new Error("no frontmatter in " + slug);
	return match[2] as string;
};

/**
 * network-assignment-prepass criterion 3: an unbuilt site gated before the
 * renderer bumped edits a placed page, the gate migrates the assignment and
 * re-records hashes, then the real build passes the photo stale check.
 */
async function runStaleRecover(
	ctx: ReturnType<typeof makeRunRoot>,
	render: RenderCall,
	siteId: string,
	config: Record<string, unknown>,
): Promise<Record<string, unknown>> {
	const skillRoot = join(REPO, ".claude", "skills", "dev-render-satellite");
	const va = await import(join(skillRoot, "scripts", "variant-assignment.ts"));
	const gateMod = await import(join(skillRoot, "scripts", "photo-gate.ts"));
	const { listPhotoTargets } = await import(join(skillRoot, "scripts", "photo-targets.ts"));
	const CURRENT = frozenCurrentVersion(skillRoot);
	const OLD = "1.7.0";
	const siteRoot = siteRootOf(ctx, siteId);
	restrictAffected(ctx, [siteId]);
	const sitemap = readJson<{ pages: Array<{ slug: string; url_path: string; page_kind: string }> }>(
		join(siteRoot, "03-ia", "sitemap.json"),
	);
	const target = sitemap.pages.find(
		(page) =>
			page.url_path !== "/" &&
			!["thank_you", "not_found"].includes(page.page_kind) &&
			listPhotoTargets(siteRoot, page.slug).blocks.length > 0,
	);
	if (target === undefined) throw new Error("no photo-capable page on " + siteId);
	const dropDir = join(siteRoot, "06-images", "pages", target.slug);
	mkdirSync(dropDir, { recursive: true });
	writeFileSync(join(dropDir, "crew.webp"), webpVp8Bytes(800, 600, "stale-recover"));
	const placed = {
		file: "crew.webp",
		page: target.slug,
		placement: "hero-image",
		target: "hero",
		decorative: false,
		alt: "Crew at the first shop.",
	};
	const placements = [{ site_id: siteId, entries: [placed] }];
	const outcome = (error: unknown): Record<string, unknown> => ({
		ok: false,
		code: (error as { code?: string }).code ?? "UNKNOWN",
		message: (error as Error).message,
	});
	const photosPath = join(siteRoot, "06-images", "photos.json");
	// First gate run writes the current-version file via the pre-pass and
	// records the placement with its content hash.
	try {
		await gateMod.runPhotoGate({ network_id: NETWORK_ID, reply: "done", placements });
	} catch (error) {
		return { stage: "gate-initial", ...outcome(error) };
	}
	const placedDoc = readJson<{ entries: Array<Record<string, unknown>>; _content_hashes: Record<string, string> }>(
		photosPath,
	);
	const recordedEntry = JSON.stringify(placedDoc.entries[0]);
	// Now the state the bug describes: the pinned site's assignment still
	// names the older renderer (as a prepare on the old bundle left it) and
	// the placed page was edited afterwards. Under the package floor a
	// recordless site can never resolve a pooled renderer (B-F3), so the
	// reachable stale state keeps the built pin.
	const seeded = va.seededAssignment(siteId, va.readSiteSeed(siteRoot, siteId), OLD);
	writeAssignmentFile(ctx, siteId, "seed", seeded.slots, OLD);
	const pageFile = join(siteRoot, "04-content", "pages", target.slug + ".md");
	writeFileSync(pageFile, readFileSync(pageFile, "utf8") + "\nA sentence added after the photo reply.\n");
	const bodyAfter = sha256(pageBody(siteRoot, target.slug));
	// Preconditions immediately before the recovery call: built pin, old
	// assignment, non-empty placements and a stale content hash.
	const preconditions = {
		built: existsSync(join(siteRoot, "07-build", "build-record.json")),
		fileVersion: assignmentDoc(ctx, siteId).renderer_version,
		entries: placedDoc.entries.length,
		staleHash:
			target.slug in placedDoc._content_hashes &&
			placedDoc._content_hashes[target.slug] !== bodyAfter,
	};
	const before = shaFile(photosPath);
	let gate2: Record<string, unknown>;
	try {
		await gateMod.runPhotoGate({
			network_id: NETWORK_ID,
			reply: "done",
			placements,
			renderer_upgrade: { to_version: CURRENT, site_ids: [siteId] },
		});
		gate2 = { ok: true };
	} catch (error) {
		return { stage: "gate-recover", preconditions, ...outcome(error) };
	}
	const file = assignmentDoc(ctx, siteId);
	const photos = readJson<{ entries: Array<Record<string, unknown>>; _content_hashes: Record<string, string> }>(
		photosPath,
	);
	const entryKept = photos.entries.some(
		(entry) => JSON.stringify(entry) === recordedEntry,
	);
	await writeToolEvidence(ctx, siteId, config);
	// The audit consumes exiftool as an array of {SourceFile} rows like the
	// photo lane, not writeToolEvidence's empty-images placeholder.
	writeJson(
		join(ctx.runRoot, ".fixture-evidence", siteId, "exiftool.json"),
		exiftoolRecorded([join(dropDir, "crew.webp")]),
	);
	const rendered = await callRenderSafe(render, NETWORK_ID, [siteId], {
		audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
		frozen_time_iso: FROZEN,
		renderer_upgrade: { to_version: CURRENT, site_ids: [siteId] },
	});
	return {
		ok:
			preconditions.built &&
			preconditions.fileVersion === OLD &&
			preconditions.entries > 0 &&
			preconditions.staleHash &&
			entryKept &&
			file.renderer_version === CURRENT &&
			photos._content_hashes[target.slug] === bodyAfter &&
			rendered.ok === true,
		preconditions,
		gate2,
		entryKept,
		fileVersion: file.renderer_version,
		fileSource: file.source,
		contentHash: photos._content_hashes[target.slug] ?? null,
		bodyAfter,
		photosChanged: shaFile(photosPath) !== before,
		render: rendered,
	};
}

/** renderSites call returning an outcome record instead of throwing. */
async function callRenderSafe(
	render: RenderCall,
	networkId: string,
	siteIds: string[] | undefined,
	options: Record<string, unknown>,
): Promise<Record<string, unknown>> {
	try {
		const summary = await render.renderSites(networkId, siteIds, options);
		return {
			ok: true,
			sites: summary.sites,
			comparison: summary.comparisonStatus,
		};
	} catch (error) {
		return {
			ok: false,
			code: (error as { code?: string }).code ?? "UNKNOWN",
			message: (error as Error).message,
		};
	}
}

/**
 * network-assignment-prepass criterion 3 (missing module): a sandboxed
 * modules.json drops the planted hero module, then the gate resolves an
 * unbuilt site (seed respreads; review/fixture halts) or a built upgrade site
 * (halts VARIANT_ASSIGNMENT_INVALID).
 */
async function runModuleDrop(
	ctx: ReturnType<typeof makeRunRoot>,
	mode: string,
): Promise<Record<string, unknown>> {
	const skillRoot = join(ctx.runRoot, ".claude", "skills", "dev-render-satellite");
	const gateMod = await import(join(skillRoot, "scripts", "photo-gate.ts"));
	const va = await import(join(skillRoot, "scripts", "variant-assignment.ts"));
	const CURRENT = frozenCurrentVersion(skillRoot);
	const frozenPath = join(skillRoot, "renderers", CURRENT, "modules.json");
	const frozen = readJson<{ renderer_version: string; variant_modules: Record<string, string[]> }>(frozenPath);
	const droppedHero = frozen.variant_modules.hero[0] as string;
	writeJson(frozenPath, {
		...frozen,
		variant_modules: {
			...frozen.variant_modules,
			hero: frozen.variant_modules.hero.filter((id) => id !== droppedHero),
		},
	});
	const outcome = (error: unknown): Record<string, unknown> => ({
		ok: false,
		code: (error as { code?: string }).code ?? "UNKNOWN",
		message: (error as Error).message,
	});
	const slots: Record<string, string> = Object.fromEntries(
		Object.entries(frozen.variant_modules).map(([slot, ids]) => [
			slot,
			slot === "hero" ? droppedHero : (ids as string[])[0],
		]),
	);
	const siteRoot = siteRootOf(ctx, "site-1");
	// The unbuilt legs are deleted (B-F3): a recordless site can never
	// resolve a pooled renderer post-cutover, so "unbuilt on pooled" is a
	// dead contract and only the built leg remains realizable.
	if (mode === "built") {
		restrictAffected(ctx, ["site-1"]);
		writeBuildRecord(ctx, "site-1", "1.7.0");
		writeAssignmentFile(ctx, "site-1", "seed", slots, "1.7.0");
		const before = shaFile(join(siteRoot, "07-build", "variant-assignment.json"));
		let halt: Record<string, unknown>;
		try {
			await gateMod.runPhotoGate({
				network_id: NETWORK_ID,
				reply: "skip",
				renderer_upgrade: { to_version: CURRENT, site_ids: ["site-1"] },
			});
			halt = { ok: true };
		} catch (error) {
			halt = outcome(error);
		}
		return {
			ok:
				halt.ok === false &&
				halt.code === "VARIANT_ASSIGNMENT_INVALID" &&
				String(halt.message ?? "").includes(droppedHero) &&
				shaFile(join(siteRoot, "07-build", "variant-assignment.json")) === before,
			halt,
			droppedHero,
		};
	}
	throw new Error("unknown --module-drop mode " + mode);
}

/**
 * network-assignment-prepass criterion 5 (renderSites leg): an upgrade-listed
 * site's pair, planted as exactly what the new site would draw on the current
 * version, must not be drawn once occupancy follows the migrated file.
 */
async function runSpreadUpgrade(
	ctx: ReturnType<typeof makeRunRoot>,
	render: RenderCall,
	config: Record<string, unknown>,
): Promise<Record<string, unknown>> {
	const skillRoot = join(REPO, ".claude", "skills", "dev-render-satellite");
	const va = await import(join(skillRoot, "scripts", "variant-assignment.ts"));
	const CURRENT = frozenCurrentVersion(skillRoot);
	const OLD = "1.7.0";
	const tokenGen = await import(
		join(
			REPO,
			".claude",
			"skills",
			"design-create-design-system",
			"scripts",
			"generate-satellite-tokens.ts",
		)
	);
	for (const siteId of ["site-3", "site-4"]) {
		const siteRoot = siteRootOf(ctx, siteId);
		const tokensDir = join(siteRoot, "05-design-system");
		mkdirSync(tokensDir, { recursive: true });
		writeFileSync(
			join(tokensDir, "tokens.yaml"),
			tokenGen.generateSatelliteTokens(
				readJson<Record<string, unknown>>(join(siteRoot, "01-persona", "persona.json")),
			),
		);
		await writeToolEvidence(ctx, siteId, config);
	}
	// Site-3's file@OLD parses strictly on its own renderer, so the planted
	// pair must exist on both the old and destination tables. Site-4's draw
	// is steered onto that pair by non-target peers whose files occupy the
	// current-only pairs ahead of the first pair both tables share.
	const table = va.loadVariantModuleTable(CURRENT);
	const oldTable = va.loadVariantModuleTable(OLD);
	const mainPairs = table.hero.flatMap((hero: string) =>
		table.columns.map((columns: string) => hero + "|" + columns),
	);
	const chromePairs = table.header_nav.flatMap((nav: string) =>
		table.footer.map((footer: string) => nav + "|" + footer),
	);
	const draw = va.assignNetworkPairs(
		["site-4"],
		NETWORK_ID + "|" + CURRENT,
		table.hero,
		table.columns,
		new Set(),
		"hero x columns",
	).get("site-4") as { first: string; second: string };
	const chromeDraw = va.assignNetworkPairs(
		["site-4"],
		NETWORK_ID + "|" + CURRENT + "|chrome",
		table.header_nav,
		table.footer,
		new Set(),
		"header_nav x footer",
	).get("site-4") as { first: string; second: string };
	const steer = (
		pairs: string[],
		start: string,
		oldFirst: readonly string[],
		oldSecond: readonly string[],
	): { steering: string[]; target: string } => {
		const startIndex = pairs.indexOf(start);
		const steering: string[] = [];
		for (let step = 0; step < pairs.length; step += 1) {
			const pair = pairs[(startIndex + step) % pairs.length] as string;
			const [first, second] = pair.split("|") as [string, string];
			if (oldFirst.includes(first) && oldSecond.includes(second)) {
				return { steering, target: pair };
			}
			steering.push(pair);
		}
		throw new Error("no pair on both tables after " + start);
	};
	const main = steer(mainPairs, draw.first + "|" + draw.second, oldTable.hero, oldTable.columns);
	const chrome = steer(
		chromePairs,
		chromeDraw.first + "|" + chromeDraw.second,
		oldTable.header_nav,
		oldTable.footer,
	);
	let rendered: Record<string, unknown> = { ok: false, code: "NOT_RUN" };
	const steeringCount = Math.max(main.steering.length, chrome.steering.length);
	const steeringSites = ["site-1", "site-2", "site-5", "site-6", "site-7", "site-8"].slice(0, steeringCount);
	if (steeringSites.length < steeringCount) {
		throw new Error("not enough non-target sites to steer the draw");
	}
	const configPath = join(ctx.controlRoot, "satellite-network-config.json");
	const configBefore = readFileSync(configPath, "utf8");
	try {
		const config = readJson<{ sites: Array<Record<string, unknown>> }>(configPath);
		for (const id of ["site-5", "site-6", "site-7", "site-8"]) {
			if (steeringSites.includes(id) && !config.sites.some((site) => site.site_id === id)) {
				const entry = JSON.parse(
					JSON.stringify(config.sites.find((site) => site.site_id === "site-4")),
				) as Record<string, unknown>;
				entry.site_id = id;
				entry.site_type = "info_or_blog";
				delete entry.entity_intake;
				(entry.domain as Record<string, unknown>).preferred_name =
					`${id.replaceAll("-", "")}.fixture.test`;
				config.sites.push(entry);
			}
		}
		writeJson(configPath, config);
		// Config membership feeds the audit's identity binding hash; the
		// rendered sites' schema files must be re-keyed to the new config.
		await reconcileIdentityBindings(ctx, ["site-3", "site-4"]);
		// Steering sites are never rendered, so they carry no payload or
		// favicon record; the audit's held set must not count them. Sites
		// 1-2 are already archived as unrendered baseline sites, so only the
		// newly added config sites need rows.
		for (const id of steeringSites) {
			if (["site-5", "site-6", "site-7", "site-8"].includes(id)) archiveHeldSite(ctx, id);
		}
		for (const [index, id] of steeringSites.entries()) {
			const [nav, footer] = (chrome.steering[index] ?? chrome.target).split("|") as [string, string];
			const [hero, columns] = (main.steering[index] ?? "hero-lede|two-col").split("|") as [string, string];
			writeAssignmentFile(ctx, id, "seed", {
				header_nav: nav,
				hero,
				hierarchy: "standard",
				columns,
				footer,
			}, CURRENT);
		}
		writeBuildRecord(ctx, "site-3", OLD);
		const [pNav, pFooter] = chrome.target.split("|") as [string, string];
		const [pHero, pColumns] = main.target.split("|") as [string, string];
		writeAssignmentFile(ctx, "site-3", "seed", {
			header_nav: pNav,
			hero: pHero,
			hierarchy: "standard",
			columns: pColumns,
			footer: pFooter,
		}, OLD);
		rendered = await callRenderSafe(render, NETWORK_ID, ["site-3", "site-4"], {
			audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
			frozen_time_iso: FROZEN,
			renderer_upgrade: { to_version: CURRENT, site_ids: ["site-3"] },
		});
	} finally {
		writeFileSync(configPath, configBefore);
	}
	const s3 = assignmentDoc(ctx, "site-3");
	const s4exists = existsSync(join(siteRootOf(ctx, "site-4"), "07-build", "variant-assignment.json"));
	const s4 = s4exists ? assignmentDoc(ctx, "site-4") : null;
	return {
		ok:
			rendered.ok === true &&
			s4 !== null &&
			mainPairOf(s4) !== mainPairOf(s3) &&
			chromePairOf(s4) !== chromePairOf(s3),
		rendered,
		s3,
		s4,
		plantedMain: mainPairOf(s3),
		plantedChrome: chromePairOf(s3),
	};
}

/**
 * satellite-upgrade-recovery criterion 1 (green lane): three built sites with
 * build record 0.5.0 and an assignment file on MID (a CURRENT copy resealed
 * as 1.99.0 so it parses and carries a pool), one per source, upgrade to
 * CURRENT: each migrates keeping slots, source and profile and renders at
 * CURRENT; a repeat upgrade writes no assignment file.
 */
async function runUpgradeRecovery(
	ctx: ReturnType<typeof makeRunRoot>,
	render: RenderCall,
): Promise<Record<string, unknown>> {
	const skillRoot = join(
		ctx.runRoot,
		".claude",
		"skills",
		"dev-render-satellite",
	);
	const va = await import(join(skillRoot, "scripts", "variant-assignment.ts"));
	const profilesMod = await import(join(skillRoot, "scripts", "profiles.ts"));
	const CURRENT = frozenCurrentVersion(skillRoot);
	const MID = "1.99.0";
	const RECORD = "0.5.0";
	injectRendererVersion(ctx.runRoot, CURRENT, MID);
	const table = va.loadVariantModuleTable(MID) as Record<string, string[]>;
	const pool = profilesMod.loadProfilePool(MID) as Array<{
		id: string;
		themeModes: string[];
	}>;
	const mainPairs = table.hero.flatMap((hero: string) =>
		table.columns.map((columns: string) => hero + "|" + columns),
	);
	const chromePairs = table.header_nav.flatMap((nav: string) =>
		table.footer.map((footer: string) => nav + "|" + footer),
	);
	const laneSites = ["site-1", "site-2", "site-3"];
	const sources: Record<string, string> = {
		"site-1": "seed",
		"site-2": "review",
		"site-3": "fixture",
	};
	const usedProfiles = new Set<string>();
	const planted: Record<
		string,
		{ profile: string; slots: Record<string, string>; source: string }
	> = {};
	for (const [index, siteId] of laneSites.entries()) {
		const siteRoot = siteRootOf(ctx, siteId);
		const mode = va.siteThemeMode(siteRoot) as string | null;
		const profile = pool.find(
			(entry) =>
				!usedProfiles.has(entry.id) &&
				(mode === null || entry.themeModes.includes(mode)),
		);
		if (profile === undefined)
			throw new Error("no unused mode-compatible profile for " + siteId);
		usedProfiles.add(profile.id);
		const [hero, columns] = (mainPairs[index] as string).split("|") as [
			string,
			string,
		];
		const [nav, footer] = (chromePairs[index] as string).split("|") as [
			string,
			string,
		];
		const slots = {
			header_nav: nav,
			hero,
			hierarchy: "standard",
			columns,
			footer,
		};
		writeJson(join(siteRoot, "07-build", "variant-assignment.json"), {
			_schema_version: "1.1.0",
			site_id: siteId,
			renderer_version: MID,
			source: sources[siteId],
			profile: profile.id,
			slots,
		});
		writeBuildRecord(ctx, siteId, RECORD);
		planted[siteId] = { profile: profile.id, slots, source: sources[siteId] as string };
	}
	const upgrade = { to_version: CURRENT, site_ids: laneSites };
	const options = {
		audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
		frozen_time_iso: FROZEN,
		renderer_upgrade: upgrade,
	};
	const first = await callRenderSafe(render, NETWORK_ID, laneSites, options);
	const after: Record<
		string,
		{
			renderer_version: string;
			source: string;
			profile: string | null;
			slots: Record<string, string>;
			recordVersion: string;
			dist: boolean;
			sha: string;
		}
	> = {};
	for (const siteId of laneSites) {
		const siteRoot = siteRootOf(ctx, siteId);
		const file = readJson<{
			renderer_version: string;
			source: string;
			profile: string | null;
			slots: Record<string, string>;
		}>(join(siteRoot, "07-build", "variant-assignment.json"));
		after[siteId] = {
			...file,
			recordVersion: readJson<{ renderer_version: string }>(
				join(siteRoot, "07-build", "build-record.json"),
			).renderer_version,
			dist: existsSync(join(siteRoot, "07-build", "dist", "index.html")),
			sha: shaFile(join(siteRoot, "07-build", "variant-assignment.json")),
		};
	}
	const second = await callRenderSafe(render, NETWORK_ID, laneSites, options);
	const repeatIdentical = Object.fromEntries(
		laneSites.map((siteId) => [
			siteId,
			shaFile(
				join(siteRootOf(ctx, siteId), "07-build", "variant-assignment.json"),
			) === (after[siteId] as { sha: string }).sha,
		]),
	);
	const kept = laneSites.every((siteId) => {
		const want = planted[siteId] as {
			profile: string;
			slots: Record<string, string>;
			source: string;
		};
		const got = after[siteId] as {
			renderer_version: string;
			source: string;
			profile: string | null;
			slots: Record<string, string>;
			recordVersion: string;
			dist: boolean;
		};
		return (
			got.renderer_version === CURRENT &&
			got.source === want.source &&
			got.profile === want.profile &&
			JSON.stringify(got.slots) === JSON.stringify(want.slots) &&
			got.recordVersion === CURRENT &&
			got.dist
		);
	});
	const unchanged = laneSites.every(
		(siteId) => repeatIdentical[siteId] === true,
	);
	return {
		ok:
			first.ok === true &&
			second.ok === true &&
			kept &&
			unchanged,
		mid: MID,
		current: CURRENT,
		planted,
		first,
		second,
		after,
		repeatIdentical,
	};
}

/**
 * satellite-upgrade-recovery criteria 2+3 (halts lane): every leg snapshots
 * the ledger before the render call and reports appended entries plus raised
 * outcome so the test judges one failed network-build entry, the carried
 * site_id, zero site-render entries and unchanged planted files.
 */
async function runUpgradeRecoveryHalts(
	ctx: ReturnType<typeof makeRunRoot>,
	render: RenderCall,
): Promise<Record<string, unknown>> {
	const skillRoot = join(
		ctx.runRoot,
		".claude",
		"skills",
		"dev-render-satellite",
	);
	const CURRENT = frozenCurrentVersion(skillRoot);
	const MID = "1.99.0";
	const RECORD = "0.5.0";
	injectRendererVersion(ctx.runRoot, CURRENT, MID);
	const ledgerPath = join(ctx.controlRoot, "ledger.json");
	const phaseLog = (): Array<Record<string, unknown>> =>
		(readJson<{ phase_log: Array<Record<string, unknown>> }>(ledgerPath)
			.phase_log ?? []);
	const runLeg = async (
		name: string,
		args: {
			targets: string[];
			options?: Record<string, unknown>;
			watched?: string[];
		},
	): Promise<Record<string, unknown>> => {
		const watched = args.watched ?? args.targets;
		const before = phaseLog();
		const shas = Object.fromEntries(
			watched.map((siteId) => {
				const root = siteRootOf(ctx, siteId);
				return [
					siteId,
					{
						file: existsSync(join(root, "07-build", "variant-assignment.json"))
							? shaFile(join(root, "07-build", "variant-assignment.json"))
							: null,
						record: existsSync(join(root, "07-build", "build-record.json"))
							? shaFile(join(root, "07-build", "build-record.json"))
							: null,
					},
				];
			}),
		);
		const outcome = await callRenderSafe(render, NETWORK_ID, args.targets, {
			audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
			frozen_time_iso: FROZEN,
			...args.options,
		});
		const after = phaseLog();
		const unchanged = watched.every((siteId) => {
			const root = siteRootOf(ctx, siteId);
			const want = (shas as Record<string, { file: string | null; record: string | null }>)[siteId];
			if (want === undefined) return false;
			const fileNow = existsSync(join(root, "07-build", "variant-assignment.json"))
				? shaFile(join(root, "07-build", "variant-assignment.json"))
				: null;
			const recordNow = existsSync(join(root, "07-build", "build-record.json"))
				? shaFile(join(root, "07-build", "build-record.json"))
				: null;
			return fileNow === want.file && recordNow === want.record;
		});
		return {
			name,
			outcome,
			entries: after.slice(before.length),
			unchanged,
		};
	};
	const legs: Record<string, unknown> = {};
	// planFavicons halt: reassigning an ineligible site names it in the entry.
	legs.planFavicons = await runLeg("planFavicons", {
		targets: ["site-1"],
		options: { favicon_reassign: ["site-4"] },
		watched: ["site-1"],
	});
	// Prepass module drop: a shared module is deleted from the CURRENT table,
	// the planted file still parses on MID but cannot migrate.
	const modulesPath = join(skillRoot, "renderers", CURRENT, "modules.json");
	const modules = readJson<{
		renderer_version: string;
		variant_modules: Record<string, string[]>;
	}>(modulesPath);
	const droppedHero = (modules.variant_modules.hero as string[])[0] as string;
	writeAssignmentFile(ctx, "site-1", "seed", {
		header_nav: "brand-left",
		hero: droppedHero,
		hierarchy: "standard",
		columns: "single",
		footer: "grid",
	}, MID);
	writeBuildRecord(ctx, "site-1", RECORD);
	writeJson(modulesPath, {
		...modules,
		variant_modules: {
			...modules.variant_modules,
			hero: modules.variant_modules.hero.filter((id) => id !== droppedHero),
		},
	});
	try {
		legs.moduleDrop = await runLeg("moduleDrop", {
			targets: ["site-1", "site-2"],
			options: {
				renderer_upgrade: { to_version: CURRENT, site_ids: ["site-1"] },
			},
			watched: ["site-1", "site-2"],
		});
	} finally {
		writeJson(modulesPath, modules);
	}
	// dev_source: the same un-migratable state halts with zero ledger writes.
	legs.devSource = await runLeg("devSource", {
		targets: ["site-1"],
		options: { dev_source: true },
		watched: ["site-1"],
	});
	// Profile unknown to the target pool: MID gets an extra profile C lacks.
	const profilesPath = join(skillRoot, "renderers", MID, "profiles.json");
	const profiles = readJson<{ profiles: Array<Record<string, unknown>> }>(
		profilesPath,
	);
	const ghost = JSON.parse(
		JSON.stringify(profiles.profiles[0]),
	) as Record<string, unknown>;
	ghost.id = "prof-ghost";
	ghost.radiusRem = "1.5rem";
	writeJson(profilesPath, { ...profiles, profiles: [...profiles.profiles, ghost] });
	writeJson(
		join(siteRootOf(ctx, "site-2"), "07-build", "variant-assignment.json"),
		{
			_schema_version: "1.1.0",
			site_id: "site-2",
			renderer_version: MID,
			source: "seed",
			profile: "prof-ghost",
			slots: {
				header_nav: "brand-center",
				hero: "hero-split",
				hierarchy: "standard",
				columns: "two-col",
				footer: "single-line",
			},
		},
	);
	writeBuildRecord(ctx, "site-2", RECORD);
	legs.profileUnknown = await runLeg("profileUnknown", {
		targets: ["site-2"],
		options: {
			renderer_upgrade: { to_version: CURRENT, site_ids: ["site-2"] },
		},
		watched: ["site-2"],
	});
	// Unlisted built site inside an active upgrade: file differs from resolved.
	// The planted pair must not collide with site-1's protected pair on MID
	// or the duplicate-protected halt fires before this leg's target.
	writeAssignmentFile(ctx, "site-3", "seed", {
		header_nav: "nav-minimal",
		hero: "hero-lede",
		hierarchy: "standard",
		columns: "two-col",
		footer: "grid",
	}, MID);
	writeBuildRecord(ctx, "site-3", RECORD);
	legs.unlisted = await runLeg("unlisted", {
		targets: ["site-3"],
		options: {
			renderer_upgrade: { to_version: CURRENT, site_ids: [] },
		},
		watched: ["site-3"],
	});
	// Deferred RVU: the pinned version has no frozen table, so the prepass
	// defers and the per-site loop raises it without a network-build entry.
	writeBuildRecord(ctx, "site-4", "0.0.0");
	legs.deferredRvu = await runLeg("deferredRvu", {
		targets: ["site-4"],
		watched: ["site-4"],
	});
	return { ok: true, current: CURRENT, mid: MID, droppedHero, legs };
}

async function main(): Promise<void> {
	const opts = args();
	const ctx = makeRunRoot(resolve(opts.root));
	mkdirSync(ctx.runRoot, { recursive: true });
	// dilutor-liveness: the audit probes manifest dilutor URLs over real HTTP
	// with their origin rebased onto this loopback stub.
	(await import(join(REPO, ".claude", "skills", "test-audit-satellite-network", "test", "dilutor-liveness-stub.ts"))).ensureDilutorLivenessStub();
	// Two-version tests mutate the skill's renderer set; break-draw corrupts
	// the shared favicon font. Both need real copies inside the run root.
	const sandboxSkills =
		opts.twoVersionUpgrade !== null ||
		opts.faviconBreakDraw !== null ||
		opts.moduleDrop !== null ||
		opts.upgradeRecovery ||
		opts.upgradeRecoveryHalts
			? ["dev-render-satellite"]
			: null;
	const sandboxShared =
		opts.faviconBreakDraw !== null ? ["favicon-marks"] : null;
	linkOrSandboxClaude(ctx, REPO, sandboxSkills, sandboxShared);
	process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = "12.4.0";
	process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = "13.10";

	// The seed is immutable input: --prepare-seed builds it once at the
	// positional root; --seed clones it instead of rebuilding.
	if (opts.prepareSeed) {
		await buildFixtureSites(ctx, REPO, ALL_4_IDS);
		pinSeededSites(ctx, FROZEN_PIN);
		return;
	}
	if (opts.seed !== null) {
		cloneFixtureSites(ctx, resolve(opts.seed));
		activateRunRoot(ctx);
	} else {
		await buildFixtureSites(ctx, REPO, opts.sites ?? ALL_4_IDS);
		pinSeededSites(ctx, FROZEN_PIN);
	}
	const buildIds = opts.sites ?? ALL_4_IDS;
	// Without --sites the renderer target list is unset so affectedSites decides.
	const renderIds = opts.sites ?? undefined;
	const config = readJson<Record<string, unknown>>(
		join(ctx.controlRoot, "satellite-network-config.json"),
	);
	// favicon-audit: ids in the config at startup are the baseline set; a run
	// that renders fewer sites archives the unrendered baseline rows so the
	// audit's held set matches what actually rendered.
	const baselineIds = (
		(config.sites as Array<{ site_id: string }>) ?? []
	).map((site) => site.site_id);

	if (opts.variantFixture !== null) {
		const [siteId, pairs] = opts.variantFixture.split(":") as [string, string];
		const assignment = Object.fromEntries(
			pairs.split(",").map((pair) => pair.split("=") as [string, string]),
		);
		// The fixture file must target the renderer version the run executes:
		// the newest frozen pooled renderer (sandbox-aware).
		const versionRoot = opts.twoVersionUpgrade === null ? REPO : ctx.runRoot;
		const currentVersion = frozenCurrentVersion(
			join(versionRoot, ".claude", "skills", "dev-render-satellite"),
		);
		writeJson(
			join(siteRootOf(ctx, siteId), "07-build", "variant-assignment.json"),
			{
				_schema_version: "1.0.0",
				site_id: siteId,
				renderer_version: currentVersion,
				source: "fixture",
				slots: assignment,
			},
		);
	}

	if (opts.pinVersion !== null) {
		const [version, siteId] = opts.pinVersion.split(":") as [string, string];
		writeJson(join(siteRootOf(ctx, siteId), "07-build", "build-record.json"), {
			_schema_version: "1.0.0",
			site_id: siteId,
			renderer_version: version,
			site_url: pinnedSiteUrl(ctx, siteId),
			dist_tree_hash: sha256(`${siteId}|prior-dist`),
			input_hashes: currentBuildInputHashesSync(siteRootOf(ctx, siteId)),
		});
	}

	for (const stripId of opts.photoFloorStrip) {
		// photo-gate-holds-reply: the absence the render-sites floor must
		// refuse — a build target with no photos.json at a floor-or-newer
		// renderer version.
		rmSync(join(siteRootOf(ctx, stripId), "06-images", "photos.json"), { force: true });
	}

	// Sandboxed runs must execute the copied render-sites so the injected
	// renderers/<v>/ set, mutated modules.json or corrupted favicon font are
	// what the render sees.
	const sandboxed = sandboxSkills !== null;
	const moduleRoot = sandboxed ? ctx.runRoot : REPO;
	const renderModulePath = join(
		moduleRoot,
		".claude",
		"skills",
		"dev-render-satellite",
		"scripts",
		"render-sites.ts",
	);
	const render = (await import(renderModulePath)) as unknown as RenderCall;
	// Photo modes seed evidence inside runPhotoLane: the section page is
	// injected there and sampling must see it, and exiftool rows only exist
	// after the gate places files.
	if (opts.photo === null) {
		const tokenGen = await import(
			join(
				REPO,
				".claude",
				"skills",
				"design-create-design-system",
				"scripts",
				"generate-satellite-tokens.ts",
			)
		);
		// Pre-seed tokens (identical bytes renderSiteDist will regenerate) so evidence files exist before render.
		for (const siteId of buildIds) {
			const persona = readJson<Record<string, unknown>>(
				join(siteRootOf(ctx, siteId), "01-persona", "persona.json"),
			);
			const tokensDir = join(siteRootOf(ctx, siteId), "05-design-system");
			mkdirSync(tokensDir, { recursive: true });
			writeFileSync(
				join(tokensDir, "tokens.yaml"),
				tokenGen.generateSatelliteTokens(persona),
			);
			await writeToolEvidence(ctx, siteId, config);
		}
	}
	if (opts.badEvidence !== null) {
		writeJson(
			join(
				ctx.runRoot,
				".fixture-evidence",
				opts.badEvidence,
				"lighthouse.json",
			),
			{
				pages: [
					{
						path: "index",
						scores: {
							performance: 10,
							seo: 10,
							accessibility: 10,
							best_practices: 10,
						},
					},
				],
			},
		);
	}

	const upgrade =
		opts.upgrade === null
			? undefined
			: readJson<{ to_version: string; site_ids: string[] }>(opts.upgrade);
	const result: Record<string, unknown> = {};

	// Favicon held-set fabrications land before the first render so the plan
	// phase sees them; every fake site is a non-target.
	let configMutated = false;
	if (opts.faviconHeld !== null) {
		const letter = letterOf(ctx, opts.faviconHeld);
		const candidates = faviconCandidates(letter);
		const fake = await fabricateHeldSites(
			ctx,
			opts.sites ?? [],
			candidates.slice(0, 2),
		);
		archiveHeldSite(ctx, Object.keys(fake.held)[0] as string);
		result.faviconHeld = fake.held;
		configMutated = true;
	}
	// With --rerender + --favicon-reassign the exhaustion is deferred to the
	// second render (the reassigned site's letter pool is drained there).
	if (
		opts.faviconExhausted !== null &&
		!(opts.rerender && opts.faviconReassign.length > 0)
	) {
		const letter = letterOf(ctx, opts.faviconExhausted);
		result.faviconHeld = (
			await fabricateHeldSites(ctx, opts.sites ?? [], faviconCandidates(letter))
		).held;
		configMutated = true;
	}

	let lastPreTree: Record<string, string> | null = null;
	const callRender = async (
		extraOptions: Record<string, unknown>,
	): Promise<Record<string, unknown>> => {
		lastPreTree = treeSnapshot(ctx.runRoot);
		try {
			const summary = await render.renderSites(NETWORK_ID, renderIds, {
				audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
				frozen_time_iso: FROZEN,
				renderer_upgrade: upgrade,
				dev_source: opts.devSource,
				...extraOptions,
			});
			return {
				ok: true,
				sites: summary.sites,
				comparison: summary.comparisonStatus,
				reportPath: summary.reportPath,
			};
		} catch (error) {
			result.treeBeforeHalt = lastPreTree;
			result.treeAfterHalt = treeSnapshot(ctx.runRoot);
			return {
				ok: false,
				code: (error as { code?: string }).code ?? "UNKNOWN",
				message: (error as Error).message,
				siteId: (error as { siteId?: string | null }).siteId ?? null,
			};
		}
	};

	if (opts.staleRecover !== null) {
		archiveUnrenderedHeldSites(ctx, baselineIds, [opts.staleRecover]);
		result.first = await runStaleRecover(ctx, render, opts.staleRecover, config);
	} else if (opts.moduleDrop !== null) {
		result.first = await runModuleDrop(ctx, opts.moduleDrop);
	} else if (opts.spreadUpgrade !== null) {
		archiveUnrenderedHeldSites(ctx, baselineIds, ["site-3", "site-4"]);
		result.first = await runSpreadUpgrade(ctx, render, config);
	} else if (opts.photo !== null) {
		Object.assign(result, await runPhotoLane(ctx, render, opts, config, baselineIds));
	} else if (opts.twoVersionUpgrade !== null) {
		archiveUnrenderedHeldSites(ctx, baselineIds, [opts.twoVersionUpgrade]);
		result.first = await runTwoVersionUpgrade(
			ctx,
			render,
			opts.twoVersionUpgrade,
		);
	} else if (opts.upgradeRecovery) {
		archiveUnrenderedHeldSites(ctx, baselineIds, [
			"site-1",
			"site-2",
			"site-3",
		]);
		result.first = await runUpgradeRecovery(ctx, render);
	} else if (opts.upgradeRecoveryHalts) {
		result.first = await runUpgradeRecoveryHalts(ctx, render);
	} else {
		archiveUnrenderedHeldSites(ctx, baselineIds, opts.sites ?? baselineIds);
		// dev_source leaves the pin record in place (the seeded build-record
		// is what resolveRendererVersion reads); an upgrade intent naming the
		// frozen pin keeps the resolve explicit for built sites.
		const devSourceUpgrade =
			opts.devSource && opts.sites !== null
				? { to_version: FROZEN_PIN, site_ids: opts.sites }
				: undefined;
		if (configMutated) await reconcileIdentityBindings(ctx, renderIds);
		result.first = await callRender(
			devSourceUpgrade === undefined ? {} : { renderer_upgrade: devSourceUpgrade },
		);
		result.favicons = faviconsOf(ctx);
	}
	if (opts.rerender && (result.first as { ok: boolean }).ok) {
		const hashes: Record<string, string> = {};
		for (const siteId of buildIds) {
			const dist = join(siteRootOf(ctx, siteId), "07-build", "dist");
			hashes[siteId] = await (
				await import(
					join(
						REPO,
						".claude",
						"skills",
						"_shared",
						"libraries",
						"tree-hash.ts",
					)
				)
			).treeHash(dist, []);
		}
		result.firstHashes = hashes;

		// build-record-no-clock criterion 1: --second-frozen re-renders under a
		// different clock. Between renders each built site gains a site review
		// bound to the first render's hashes, the state a reviewed network is
		// in when an identical rebuild must keep reviewFreshness fresh.
		const firstRecordBytes: Record<string, string> = {};
		if (opts.secondFrozen !== null) {
			const reviewMod = await import(
				join(
					REPO,
					".claude",
					"skills",
					"_shared",
					"libraries",
					"satellite-review-records.ts",
					)
			);
			for (const siteId of buildIds) {
				const siteRoot = siteRootOf(ctx, siteId);
				const recordPath = join(siteRoot, "07-build", "build-record.json");
				const manifestPath = join(
					siteRoot,
					"08-review",
					"capture",
					"manifest.json",
				);
				firstRecordBytes[siteId] = readFileSync(recordPath, "utf8");
				await reviewMod.writeSiteReview(siteRoot, {
					_schema_version: "1.0.0",
					site_id: siteId,
					build_record_hash: sha256(readFileSync(recordPath)),
					dist_tree_hash: hashes[siteId] as string,
					capture_manifest_hash: existsSync(manifestPath)
						? sha256(readFileSync(manifestPath))
						: sha256(""),
					review_session_id: "fixture-review-" + siteId,
					p1: [{ url_path: "/", width: 360, state: "default", result: "pass", evidence: [] }],
					result: "pass",
					findings: [],
				});
			}
			result.firstRecordBytes = firstRecordBytes;
		}

		// Favicon pre-second-render mutations.
		if (opts.mutatePersona !== null) {
			const personaPath = join(
				siteRootOf(ctx, opts.mutatePersona),
				"01-persona",
				"persona.json",
			);
			const persona = readJson<Record<string, string>>(personaPath);
			const id = persona.persona_id as string;
			// Regenerated tokens must stay on the same theme_mode or the audit's
			// recorded contrast evidence mismatches; suffix-walk until the mode
			// digest lands on the original theme.
			const { satelliteThemeMode } = await import(
				join(
					REPO,
					".claude",
					"skills",
					"design-create-design-system",
					"scripts",
					"generate-satellite-tokens.ts",
				)
			);
			const mode = satelliteThemeMode(id);
			const suffixes = "0123456789abcdef".split("");
			const suffix = suffixes.find(
				(char) =>
					satelliteThemeMode(`${id.slice(0, -1)}${char}`) === mode &&
					char !== id.slice(-1),
			);
			if (suffix === undefined)
				throw new Error(`no same-theme persona_id suffix for ${id}`);
			persona.persona_id = `${id.slice(0, -1)}${suffix}`;
			persona.business_name = `${persona.business_name} II`;
			writeJson(personaPath, persona);
		}
		if (opts.mutatePersona !== null) configMutated = true;
		if (opts.staleBody !== null) {
			// Post-review body edit: the bound hash in the evidence/manifest stays
			// while bodies/<slug>.body.md drifts, exactly the case the
			// body-binding check must refuse.
			const [staleSite, staleSlug] = opts.staleBody.split(":") as [
				string,
				string,
			];
			appendFileSync(
				join(
					siteRootOf(ctx, staleSite),
					"04-content",
					"bodies",
					staleSlug + ".body.md",
				),
				"\nEdited after review.\n",
			);
		}
		if (opts.copyReviewStale !== null) {
			// verify-reviews-repairs criterion 5: a sealed copy-review record whose
			// one wrong entry is the named page — every other manifest page sealed
			// correct — so the build floor must name exactly that page.
			const [staleSiteId, staleSlug] = opts.copyReviewStale.split(":") as [
				string,
				string,
			];
			const contract = await import(
				join(
					REPO,
					".claude",
					"skills",
					"write-satellite-content",
					"scripts",
					"content-weaver-contract.ts",
				)
			);
			const networkRoot = join(ctx.runRoot, "seo", "satellite-network", NETWORK_ID);
			const entries: Record<string, { body_sha256: string; handoff_id: string; log_path: string }> = {};
			for (const siteId of baselineIds) {
				const manifest = readJson<{ pages: Array<{ slug: string }> }>(
					join(siteRootOf(ctx, siteId), "04-content", "weave-manifest.json"),
				);
				for (const page of manifest.pages) {
					const key = siteId + "/" + page.slug;
					const correct = contract.pageBodySha256(
						join(siteRootOf(ctx, siteId), "04-content", "pages", page.slug + ".md"),
					);
					entries[key] = {
						body_sha256:
							siteId === staleSiteId && page.slug === staleSlug
								? "0".repeat(64)
								: correct,
						handoff_id: "live-content-review-1",
						log_path: "/.spec/workspaces/seo/logs/writing/write-review-copy/review.md",
					};
				}
			}
			writeJson(join(networkRoot, "00-network", "copy-review.json"), {
				_schema_version: "1.0.0",
				entries,
			});
		}
		if (opts.faviconMismatch !== null) {
			const recordPath = join(
				siteRootOf(ctx, opts.faviconMismatch),
				"07-build",
				"favicon-assignment.json",
			);
			const record = readJson<{
				recipe: { colors: { bg: string } };
			}>(recordPath);
			record.recipe.colors.bg =
				record.recipe.colors.bg === "#000000" ? "#ffffff" : "#000000";
			writeJson(recordPath, record);
		}
		if (opts.faviconBreakDraw !== null) {
			writeFileSync(
				join(
					ctx.runRoot,
					".claude",
					"shared",
					"favicon-marks",
					"fonts",
					"LiberationSans-Bold.ttf",
				),
				Buffer.alloc(64, 0),
			);
		}
		let exhaustedForReassign: string | null = null;
		if (opts.faviconExhausted !== null && opts.faviconReassign.length > 0) {
			const record = readJson<{ letter: string; mark_id: string }>(
				join(
					siteRootOf(ctx, opts.faviconReassign[0] as string),
					"07-build",
					"favicon-assignment.json",
				),
			);
			exhaustedForReassign = record.letter;
			await fabricateHeldSites(
				ctx,
				opts.sites ?? [],
				faviconCandidates(record.letter).filter(
					(mark) => mark !== record.mark_id,
				),
			);
			configMutated = true;
		}
		if (configMutated) await reconcileIdentityBindings(ctx, renderIds);
		if (opts.faviconReassignNotTarget) {
			const configIds = (config.sites as Array<{ site_id: string }>).map(
				(site) => site.site_id,
			);
			const excluded = configIds.find((id) => !(opts.sites ?? []).includes(id));
			if (excluded !== undefined) opts.faviconReassign.push(excluded);
		}

		result.second = await callRender({
			...(opts.faviconReassign.length > 0
				? { favicon_reassign: opts.faviconReassign }
				: {}),
			...(opts.secondFrozen !== null
				? { frozen_time_iso: opts.secondFrozen }
				: {}),
		});
		result.secondFavicons = faviconsOf(ctx);
		result.exhaustedForReassign = exhaustedForReassign;
		const hashes2: Record<string, string> = {};
		for (const siteId of buildIds) {
			const dist = join(siteRootOf(ctx, siteId), "07-build", "dist");
			hashes2[siteId] = await (
				await import(
					join(
						REPO,
						".claude",
						"skills",
						"_shared",
						"libraries",
						"tree-hash.ts",
					)
				)
			).treeHash(dist, []);
		}
		result.secondHashes = hashes2;

		if (opts.secondFrozen !== null) {
			const reviewMod = await import(
				join(
					REPO,
					".claude",
					"skills",
					"_shared",
					"libraries",
					"satellite-review-records.ts",
				)
			);
			const secondRecordBytes: Record<string, string> = {};
			const freshness: Record<string, string> = {};
			for (const siteId of buildIds) {
				const siteRoot = siteRootOf(ctx, siteId);
				const recordPath = join(
					siteRoot,
					"07-build",
					"build-record.json",
				);
				const manifestPath = join(
					siteRoot,
					"08-review",
					"capture",
					"manifest.json",
				);
				secondRecordBytes[siteId] = readFileSync(recordPath, "utf8");
				const review = readJson<{
					build_record_hash: string;
					dist_tree_hash: string;
					capture_manifest_hash: string;
				}>(join(siteRoot, "08-review", "site-review.json"));
				freshness[siteId] = await reviewMod.reviewFreshness(siteRoot, {
					site_id: siteId,
					result: "pass",
					evidence_path: join(siteRoot, "08-review", "site-review.json"),
					build_record_hash: review.build_record_hash,
					dist_tree_hash: review.dist_tree_hash,
					capture_manifest_hash: review.capture_manifest_hash,
				});
			}
			result.secondRecordBytes = secondRecordBytes;
			result.freshness = freshness;
		}
	}
	const treeHashMod = await import(
		join(REPO, ".claude", "skills", "_shared", "libraries", "tree-hash.ts")
	);
	const ledgerMod = await import(
		join(
			REPO,
			".claude",
			"workspaces",
			"seo",
			"satellite-network",
			"scripts",
			"satellite-ledger.ts",
		)
	);
	const pathsMod = await import(
		join(
			REPO,
			".claude",
			"workspaces",
			"seo",
			"satellite-network",
			"lib",
			"network-paths.ts",
		)
	);
	const ledgerFilePath = pathsMod.networkLedgerPath(NETWORK_ID);

	// --cycle: open an update cycle on site-1, then render again with no explicit
	// site list so affectedSites picks the open site. Report site-2 hashes and
	// ledger entries around the second run plus the comparison's pairwise rows.
	if (opts.cycle && (result.first as { ok: boolean }).ok) {
		const firstLedger = readJson<{
			phase_log: Array<Record<string, unknown>>;
		}>(ledgerFilePath);
		const firstDist = await treeHashMod.treeHash(
			join(siteRootOf(ctx, "site-1"), "07-build", "dist"),
			[],
		);
		const site2Before = {
			distHash: await treeHashMod.treeHash(
				join(siteRootOf(ctx, "site-2"), "07-build", "dist"),
				[],
			),
			entries: firstLedger.phase_log.filter(
				(entry) => entry.site_id === "site-2",
			),
		};
		await ledgerMod.updateNetworkLedger(
			ledgerFilePath,
			(ledger: Record<string, unknown>) => ({
				...ledger,
				update_cycles: [
					{
						cycle_id: "cycle-1",
						opened_at: FROZEN,
						sites: [
							{
								site_id: "site-1",
								suggestions_sha256: sha256("cycle-1|suggestions"),
								baseline_revision: sha256("cycle-1|site-1|revision"),
								baseline_dist_tree_hash: firstDist,
								ideas: [],
								state: "open",
							},
						],
						gate_intent: null,
					},
				],
			}),
		);
		try {
			const cycleSummary = await render.renderSites(NETWORK_ID, undefined, {
				audit_evidence_dir: join(ctx.runRoot, ".fixture-evidence"),
				frozen_time_iso: FROZEN,
			});
			const secondLedger = readJson<{
				phase_log: Array<Record<string, unknown>>;
			}>(ledgerFilePath);
			const comparison = readJson<{
				pairwise: Array<{ left_site_id: string; right_site_id: string }>;
			}>(join(ctx.artifactRoot, "09-network", "network-comparison.json"));
			result.cycle = {
				ok: true,
				renderedSites: (cycleSummary.sites as Array<{ siteId: string }>).map(
					(site) => site.siteId,
				),
				comparison: cycleSummary.comparisonStatus,
				site2: {
					distBefore: site2Before.distHash,
					distAfter: await treeHashMod.treeHash(
						join(siteRootOf(ctx, "site-2"), "07-build", "dist"),
						[],
					),
					entriesBefore: site2Before.entries,
					entriesAfter: secondLedger.phase_log.filter(
						(entry) => entry.site_id === "site-2",
					),
				},
				pairSites: comparison.pairwise.flatMap((row) => [
					row.left_site_id,
					row.right_site_id,
				]),
				site1SiteRenderCompleted: secondLedger.phase_log.some(
					(entry) =>
						entry.phase === "site-render" &&
						entry.site_id === "site-1" &&
						entry.status === "completed",
				),
				// status-facts criterion 3: the subset run's completed
				// network-build entries name only the sites it covered.
				networkBuildSiteIds: secondLedger.phase_log
					.slice(firstLedger.phase_log.length)
					.filter(
						(entry) =>
							entry.phase === "network-build" &&
							entry.status === "completed",
					)
					.map((entry) => (entry.site_id as string | null) ?? null),
				site1Record: existsSync(
					join(siteRootOf(ctx, "site-1"), "07-build", "build-record.json"),
				),
				sites: (cycleSummary.sites as Array<{ siteId: string }>).map(
					(site) => site.siteId,
				),
			};
		} catch (error) {
			result.cycle = {
				ok: false,
				code: (error as { code?: string }).code ?? "UNKNOWN",
				message: (error as Error).message,
			};
		}
	}

	// --deploy: real dry-run deploy on the built site. --deploy-mutate then
	// refuses a baseline deploy plus one mutation per recorded input, restoring
	// bytes between cases so each refusal is independent.
	if (opts.deploy !== null && (result.first as { ok: boolean }).ok) {
		const siteRoot = siteRootOf(ctx, opts.deploy);
		const siteDomain = `${opts.deploy === "site-1" ? "valleyrouteplumbing" : opts.deploy}.example`;
		const ledgerNow = readJson<{
			sites: Array<{ site_id: string; domain?: { name?: string } | null }>;
		}>(ledgerFilePath);
		const domainName =
			ledgerNow.sites.find((site) => site.site_id === opts.deploy)?.domain
				?.name ?? siteDomain;
		writeJson(join(siteRoot, "08-domain", "purchase_log.json"), {
			domain: domainName,
			cf_assigned_hosting_account_id: "acc-1",
			propagation_check: { all_resolved: true },
		});
		for (const state of ["built", "audited", "domain_ready"] as const) {
			await ledgerMod.writeSiteState(NETWORK_ID, opts.deploy, state);
		}
		const deployConfigPath = join(ctx.runRoot, "deploy-config.json");
		writeJson(deployConfigPath, {
			network_id: NETWORK_ID,
			infrastructure: {
				cf_hosting_pool: [
					{
						cf_hosting_label: "fixture-pool",
						account_id: "acc-1",
						account_id_env: "CF_TEST_ACCOUNT_ID",
						api_token_env: "CF_TEST_API_TOKEN",
					},
				],
				cf_deploy_rotation_strategy: "round_robin",
				cf_worker_name_template: "<network_id>-<site_id>",
				cf_api_max_retries: 1,
				cf_api_initial_backoff_seconds: 1,
				cf_api_max_backoff_seconds: 1,
			},
			per_site_overrides: [],
		});
		process.env.CF_TEST_ACCOUNT_ID = "acc-1";
		process.env.CF_TEST_API_TOKEN = "fixture-token";
		const handoffPath = join(ctx.runRoot, "deploy-handoff.json");
		writeJson(handoffPath, {
			$schema: "handoff-v1",
			id: `render-fixture-deploy-${opts.deploy}`,
			objective: "Deploy rendered site",
			inputs: {
				deploy_mode: "satellite",
				site_id: opts.deploy,
				site_root: siteRoot,
				network_root: ctx.artifactRoot,
				network_config_path: deployConfigPath,
				ledger_path: ledgerFilePath,
				dry_run: true,
				skip_liveness_check: false,
			},
			outputs: { log_path: join(siteRoot, "09-deploy", "deploy.log") },
		});
		const deployMod = await import(
			join(
				REPO,
				".claude",
				"skills",
				"dev-cf-pages-deploy",
				"scripts",
				"deploy-core.ts",
			)
		);
		const deployAttempt = async (): Promise<Record<string, unknown>> => {
			try {
				const log = await deployMod.runPerSiteDeploy(handoffPath);
				return {
					ok: true,
					distHash: (log as { _deployed_dist_tree_hash?: string })
						._deployed_dist_tree_hash,
				};
			} catch (error) {
				return {
					ok: false,
					code: (error as { code?: string }).code ?? "UNKNOWN",
					message: (error as Error).message,
				};
			}
		};
		result.deploy = await deployAttempt();
		if (opts.deployMutate) {
			const append = async (rel: string): Promise<() => Promise<void>> => {
				const file = join(siteRoot, rel);
				const prior = readFileSync(file, "utf8");
				writeFileSync(file, prior + "\n");
				return async () => writeFileSync(file, prior);
			};
			const editLedger = async (
				mutate: (ledger: Record<string, unknown>) => void,
			): Promise<() => Promise<void>> => {
				const prior = readFileSync(ledgerFilePath, "utf8");
				await ledgerMod.updateNetworkLedger(
					ledgerFilePath,
					(ledger: Record<string, unknown>) => {
						mutate(ledger as unknown as Record<string, unknown>);
						return ledger;
					},
				);
				return async () => writeFileSync(ledgerFilePath, prior);
			};
			const cases: Array<{
				kind: string;
				apply: () => Promise<() => Promise<void>>;
			}> = [
				{ kind: "dist-byte", apply: () => append("07-build/dist/index.html") },
				{
					kind: "record-hash",
					apply: async () => {
						const file = join(siteRoot, "07-build", "build-record.json");
						const prior = readFileSync(file, "utf8");
						const record = readJson<Record<string, unknown>>(file);
						record.dist_tree_hash = "0".repeat(64);
						writeJson(file, record);
						return async () => writeFileSync(file, prior);
					},
				},
				{ kind: "tokens", apply: () => append("05-design-system/tokens.yaml") },
				{
					kind: "variant-assignment",
					apply: () => append("07-build/variant-assignment.json"),
				},
				{
					kind: "page-schema",
					apply: () => append("02-schema/schema.json"),
				},
				{
					kind: "content",
					apply: async () => {
						const dir = join(siteRoot, "04-content", "pages");
						const first = readdirSync(dir)
							.filter((name) => name.endsWith(".md"))
							.sort()[0] as string;
						return append("04-content/pages/" + first);
					},
				},
				{
					kind: "image",
					apply: () => append("06-images/slot-plan.json"),
				},
				{
					kind: "domain",
					apply: () =>
						editLedger((ledger) => {
							const sites = ledger.sites as Array<{
								site_id: string;
								domain: { name: string } | null;
							}>;
							for (const site of sites) {
								if (site.site_id === opts.deploy && site.domain !== null) {
									site.domain.name = "mutated-" + site.domain.name;
								}
							}
						}),
				},
				{
					kind: "ledger-hash",
					apply: () =>
						editLedger((ledger) => {
							const log = ledger.phase_log as Array<Record<string, unknown>>;
							const entry = [...log]
								.reverse()
								.find(
									(item) =>
										item.phase === "site-render" &&
										item.site_id === opts.deploy &&
										item.status === "completed",
								);
							if (entry !== undefined) entry.output_hash = "0".repeat(64);
						}),
				},
				{
					kind: "record-missing",
					apply: async () => {
						const file = join(siteRoot, "07-build", "build-record.json");
						const prior = readFileSync(file, "utf8");
						rmSync(file);
						return async () => writeFileSync(file, prior);
					},
				},
			];
			const mutations: Record<string, unknown> = {};
			for (const entry of cases) {
				const restore = await entry.apply();
				mutations[entry.kind] = await deployAttempt();
				await restore();
			}
			result.deployMutations = mutations;
		}
	}
	result.fixture_source = opts.seed === null ? "built" : "cloned";
	writeJson(join(ctx.runRoot, "render-result.json"), result);
}

await main();
