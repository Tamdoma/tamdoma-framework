#!/usr/bin/env bun

/**
 * Renderer expectations runner.
 *
 * Default mode builds the fixture network once under <runRoot>/seed, then
 * verifies every shipped renderers/<v>/ on a "default" mode root cloned from
 * the seed: closure.json matches the directory bytes, render.js imports
 * nothing but node: builtins, and each fixture site reproduces the recorded
 * dist/tokens/manifest hashes on the running Bun (which must be listed in
 * runtimes.json). A verified Bun missing from runtimes.json is appended only
 * when every expectation reproduces. Each named scenario then runs on its own
 * mode root cloned from the same seed with its own copied-skills sandbox.
 *
 * --record <v>   run once by freeze-renderer.ts to write expectations.
 * --scenario old-pin | removed-module  sandboxed regressions; standalone
 *              builds the network on runRoot directly (no seed exists).
 *
 * Package mode (versions >= PACKAGE_MIN_RENDERER): seeds the homepage-chain
 * sites, copies the committed site packages, and records/verifies site-1 and
 * site-2 — persona/contact-pair staging is a pooled-path concern.
 *
 * Usage: bun record-expectations.ts [runRoot] [--record v | --scenario name]
 * [runRoot] defaults to a fresh dir under os.tmpdir(), removed at exit. A
 * positional runRoot is recreated before the run and kept for the caller.
 */

import { spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import {
	activateRunRoot,
	buildFixtureSites,
	cloneFixtureSites,
	coverSiteLinkGraph,
	copyTree,
	fixtureSiteUrl,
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
	PACKAGE_MIN_RENDERER,
	RENDERER_VERSION,
	versionLt,
} from "../scripts/render-sites";
import { SITE_PACKAGE_DIR } from "../../_shared/libraries/site-design";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(HERE, "..");
const REPO = resolve(SKILL_DIR, "..", "..", "..");
const SITE_IDS = ["site-1", "site-2", "site-3", "site-4"];
const PACKAGE_SITE_IDS = ["site-1", "site-2"];
// run-fixture-network's chain constants, spelled out here: that file fails
// strict typecheck on its own, so importing it is not an option.
const CHAIN_NETWORK_ID = "homepage-chain-2026-q4";
const CHAIN_HOME = join(
	REPO,
	".claude",
	"workspaces",
	"seo",
	"satellite-network",
	"test",
	"fixture-network",
	"homepage-chain",
);
const CHAIN_SEED = join(CHAIN_HOME, "seed");
const CHAIN_SITE_PACKAGES = join(CHAIN_HOME, "site-packages");

/** One site under a mode root: where it lives and the URL it renders for. */
interface SiteRef {
	siteId: string;
	siteRoot: string;
	siteUrl: string;
}

const packageModeFor = (version: string): boolean =>
	!versionLt(version, PACKAGE_MIN_RENDERER);

const chainRoot = (ctx: RunRoot): string =>
	join(ctx.runRoot, "seo", "satellite-network", CHAIN_NETWORK_ID);

const pooledSiteRefs = (ctx: RunRoot): SiteRef[] =>
	SITE_IDS.map((siteId) => ({
		siteId,
		siteRoot: siteRootOf(ctx, siteId),
		siteUrl: fixtureSiteUrl(siteId),
	}));

/** Chain sites with their configured domains; the config ships with the seed. */
const packageSiteRefs = (ctx: RunRoot): SiteRef[] => {
	const root = chainRoot(ctx);
	const config = readJson<{
		sites?: Array<{
			site_id?: string;
			domain?: { preferred_name?: string };
		}>;
	}>(
		join(
			ctx.runRoot,
			".spec",
			"workspaces",
			"seo",
			"satellite-network",
			CHAIN_NETWORK_ID,
			"satellite-network-config.json",
		),
	);
	return PACKAGE_SITE_IDS.map((siteId) => {
		const entry = (config.sites ?? []).find(
			(site) => site.site_id === siteId,
		);
		return {
			siteId,
			siteRoot: join(root, siteId),
			siteUrl: `https://${entry?.domain?.preferred_name ?? `${siteId}.fixture.test`}`,
		};
	});
};

const siteRefsFor = (ctx: RunRoot, packageMode: boolean): SiteRef[] =>
	packageMode ? packageSiteRefs(ctx) : pooledSiteRefs(ctx);

/** Seed chain control+sites (same shape as run-fixture-network's
 * seedChain), copy committed packages, drop pooled chrome inputs. */
function seedPackageSites(ctx: RunRoot): void {
	const controlDir = join(
		ctx.runRoot,
		".spec",
		"workspaces",
		"seo",
		"satellite-network",
		CHAIN_NETWORK_ID,
	);
	mkdirSync(controlDir, { recursive: true });
	copyTree(join(CHAIN_SEED, "control"), controlDir);
	const root = chainRoot(ctx);
	copyTree(join(CHAIN_SEED, "00-network"), join(root, "00-network"));
	copyTree(join(CHAIN_SEED, "sites"), root);
	for (const siteId of PACKAGE_SITE_IDS) {
		copyTree(
			join(CHAIN_SITE_PACKAGES, siteId),
			join(root, siteId, SITE_PACKAGE_DIR),
		);
		// chrome-plan.json stays deleted (criterion 7); chrome.json stays — it
		// carries the nav selection the package renderer now reads.
		rmSync(join(root, siteId, "03-ia", "chrome-plan.json"), { force: true });
	}
	// Frozen package expectations were recorded before the chain seed's
	// reachability coverage (chrome nav expansion, home page links). Restore
	// the recorded inputs so reproduction stays byte-identical; the covered
	// seed stays what live chain steps run (merge F4).
	const pins = join(SKILL_DIR, "test", "fixtures", "renderer-expectations", "seed-pins");
	if (existsSync(pins)) {
		for (const rel of walk(pins)) copyFileSync(join(pins, rel), join(root, rel));
	}
	activateRunRoot(ctx);
}

/** Chain-network mode root: homepage-chain seed + committed site packages. */
function preparePackageRoot(runRoot: string): RunRoot {
	const ctx = makeRunRoot(join(runRoot, "package"));
	mkdirSync(ctx.runRoot, { recursive: true });
	linkOrSandboxClaude(ctx, REPO, null);
	seedPackageSites(ctx);
	return ctx;
}

interface SiteExpectation {
	dist_tree_hash: string;
	tokens_sha256: string;
	manifest_sha256: string;
}

export interface CheckResult {
	name: string;
	status: "pass" | "fail";
	error?: string;
}

export interface NamedCheck {
	name: string;
	run: () => Promise<void>;
}

interface ExpectationsFile {
	renderer_version: string;
	recorded_with_bun: string;
	site_url_pattern: string;
	sites: Record<string, SiteExpectation>;
}

const distHash = async (siteRoot: string): Promise<string> => {
	const { treeHash } = await import(
		join(REPO, ".claude", "skills", "_shared", "libraries", "tree-hash.ts")
	);
	return treeHash(join(siteRoot, "07-build", "dist"), []);
};

const fileSha = (p: string): string => sha256(readFileSync(p));

// svg_only renders (renderer >= 1.2.0) emit no image-manifest.json; the
// expectation for them is the empty hash.
const manifestSha = (siteRoot: string): string => {
	const manifestPath = join(siteRoot, "06-images", "image-manifest.json");
	return existsSync(manifestPath) ? fileSha(manifestPath) : "";
};

const siteSeed = (siteRoot: string, siteId: string): string =>
	readJson<{ seed?: string }>(join(siteRoot, "03-ia", "sitemap.json")).seed ??
	siteId;

async function renderWithVersion(
	versionDir: string,
	site: SiteRef,
): Promise<string> {
	const requestPath = join(site.siteRoot, "07-build", ".render-request.json");
	mkdirSync(dirname(requestPath), { recursive: true });
	writeFileSync(
		requestPath,
		JSON.stringify({
			site_root: site.siteRoot,
			site_id: site.siteId,
			site_url: site.siteUrl,
			seed: siteSeed(site.siteRoot, site.siteId),
		}),
	);
	const proc = spawnSync("bun", [join(versionDir, "render.js"), requestPath], {
		encoding: "utf8",
	});
	rmSync(requestPath, { force: true });
	if (proc.status !== 0)
		throw new Error(
			`render.js failed for ${site.siteId}: ${proc.stderr.slice(-800)}`,
		);
	const out = JSON.parse(proc.stdout.trim().split("\n").pop() ?? "") as {
		renderer_version?: string;
	};
	return out.renderer_version ?? "";
}

/** Remove outputs the renderer writes; inputs stay: slot-plan.json, and in
 * package mode the committed site-design package plus every 06-images input
 * the package renderer does not regenerate (image-manifest is a bootstrap
 * output it never writes, so it still goes). */
function cleanRenderOutputs(
	siteRoot: string,
	keepAssignment: boolean,
	packageMode: boolean,
): void {
	const designDir = join(siteRoot, "05-design-system");
	if (existsSync(designDir)) {
		for (const entry of readdirSync(designDir)) {
			if (packageMode && entry === "site-design") continue;
			rmSync(join(designDir, entry), { recursive: true, force: true });
		}
	}
	const imagesDir = join(siteRoot, "06-images");
	if (existsSync(imagesDir)) {
		for (const entry of readdirSync(imagesDir)) {
			if (entry === "slot-plan.json") continue;
			if (
				packageMode &&
				entry !== "image-manifest.json" &&
				entry !== "preview"
			)
				continue;
			rmSync(join(imagesDir, entry), { recursive: true, force: true });
		}
	}
	const buildDir = join(siteRoot, "07-build");
	if (existsSync(buildDir)) {
		for (const entry of readdirSync(buildDir)) {
			if (keepAssignment && entry === "variant-assignment.json") continue;
			rmSync(join(buildDir, entry), { recursive: true, force: true });
		}
	}
}

function closureCheck(versionDir: string): void {
	const closure = readJson<{ files: Record<string, string> }>(
		join(versionDir, "closure.json"),
	);
	const actual = walk(versionDir)
		.filter((name) => name !== "closure.json" && name !== "runtimes.json")
		.map((name) => name.split(sep).join("/"))
		.sort();
	const listed = Object.keys(closure.files).sort();
	if (JSON.stringify(actual) !== JSON.stringify(listed)) {
		throw new Error(
			`closure.json file list drifted: on-disk=${JSON.stringify(actual)} listed=${JSON.stringify(listed)}`,
		);
	}
	for (const rel of listed) {
		if (fileSha(join(versionDir, rel)) !== closure.files[rel])
			throw new Error(`closure.json hash mismatch for ${rel}`);
	}
}

function importCheck(versionDir: string): void {
	const src = readFileSync(join(versionDir, "render.js"), "utf8");
	const babel = require("@babel/parser") as typeof import("@babel/parser");
	const traverse = (require("@babel/traverse") as { default: unknown })
		.default as (
		ast: unknown,
		visitors: Record<string, (path: { node: Record<string, unknown> }) => void>,
	) => void;
	const ast = babel.parse(src, { sourceType: "unambiguous" });
	const specifiers = new Set<string>();

	traverse(ast, {
		ImportDeclaration(path) {
			const value = (path.node.source as { value?: unknown }).value;
			if (typeof value === "string") specifiers.add(value);
		},
		CallExpression(path) {
			const callee = path.node.callee as { type?: string; name?: string };
			const args = path.node.arguments as Array<{
				type?: string;
				value?: unknown;
			}>;
			if (callee.name === "require" && typeof args[0]?.value === "string")
				specifiers.add(String(args[0].value));
		},
		ImportExpression(path) {
			const source = path.node.source as { value?: unknown };
			if (typeof source.value === "string") specifiers.add(source.value);
		},
	});
	const { builtinModules } =
		require("node:module") as typeof import("node:module");
	const builtins = new Set([
		...builtinModules,
		...builtinModules.map((m) => `node:${m}`),
	]);
	const bad = [...specifiers].filter((spec) => !builtins.has(spec));
	if (bad.length > 0)
		throw new Error(
			`render.js imports non-builtin specifiers: ${bad.join(", ")}`,
		);
}

async function renderAllAndHash(
	versionDir: string,
	sites: SiteRef[],
	packageMode: boolean,
): Promise<Record<string, SiteExpectation>> {
	const out: Record<string, SiteExpectation> = {};
	for (const site of sites) {
		cleanRenderOutputs(site.siteRoot, false, packageMode);
		await renderWithVersion(versionDir, site);
		out[site.siteId] = {
			dist_tree_hash: await distHash(site.siteRoot),
			tokens_sha256: fileSha(
				join(site.siteRoot, "05-design-system", "tokens.yaml"),
			),
			manifest_sha256: manifestSha(site.siteRoot),
		};
	}
	return out;
}

/** Rewrite an injected renderers/<v>/ copy to claim <v> and reseal its closure. */
function resealVersionDir(versionDir: string, version: string): void {
	const modulesPath = join(versionDir, "modules.json");
	writeJson(modulesPath, {
		...readJson<Record<string, unknown>>(modulesPath),
		renderer_version: version,
	});
	writeJson(join(versionDir, "runtimes.json"), { bun: [Bun.version] });
	const closure: Record<string, string> = {};
	for (const rel of walk(versionDir)
		.filter((n) => n !== "closure.json" && n !== "runtimes.json")
		.sort()) {
		closure[rel.split(sep).join("/")] = fileSha(join(versionDir, rel));
	}
	writeJson(join(versionDir, "closure.json"), {
		renderer_version: version,
		files: closure,
	});
}

/** Copy renderers/<src> as renderers/<dst> inside a sandboxed .claude. */
function injectVersion(
	runRoot: string,
	srcVersion: string,
	dstVersion: string,
): string {
	const srcDir = join(
		runRoot,
		".claude",
		"skills",
		"dev-render-satellite",
		"renderers",
		srcVersion,
	);
	const dstDir = join(
		runRoot,
		".claude",
		"skills",
		"dev-render-satellite",
		"renderers",
		dstVersion,
	);
	copyTree(srcDir, dstDir);
	resealVersionDir(dstDir, dstVersion);
	return dstDir;
}

/** Extend site-1 with one page (content + sitemap + schema + image slots). */
function extendSite(siteRoot: string): void {
	const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
	const sitemap = readJson<{ pages: Array<Record<string, unknown>> }>(
		sitemapPath,
	);
	sitemap.pages.push({
		url_path: "/leak-detection-basics",
		slug: "leak-detection-basics",
		page_kind: "service_city",
		parent_url_path: "/",
		display_title: "Leak Detection Basics",
		depth: 1,
	});
	writeJson(sitemapPath, sitemap);
	writeFileSync(
		join(siteRoot, "04-content", "pages", "leak-detection-basics.md"),
		"---\nslug: leak-detection-basics\nkind: service_city\nurl_path: /leak-detection-basics\ntitle: Leak Detection Basics\nmeta_description: How technicians locate hidden leaks without tearing up walls.\n---\n\nModern acoustic sensors and thermal cameras find pressurized-line leaks quickly.\n\n## What a visit covers\n\n- Pressure test of the supply lines\n- Acoustic scan along slab runs\n- Written findings with photos\n",
	);
	const schemaPath = join(siteRoot, "02-schema", "schema.json");
	const schema = readJson<{ pages: Record<string, Record<string, unknown>> }>(
		schemaPath,
	);
	const templateSlug = Object.keys(schema.pages)[0] as string;
	schema.pages["leak-detection-basics"] = JSON.parse(
		JSON.stringify(schema.pages[templateSlug]),
	) as Record<string, unknown>;
	writeJson(schemaPath, schema);
	const planPath = join(siteRoot, "06-images", "slot-plan.json");
	const plan = readJson<{ pages: Array<Record<string, unknown>> }>(planPath);
	const templatePage = plan.pages[0] as Record<string, unknown>;
	plan.pages.push({
		...JSON.parse(JSON.stringify(templatePage)),
		slug: "leak-detection-basics",
	});
	writeJson(planPath, plan);
}

/** Old frozen bundles validate personas against their own frozen schema; the
 * live generator emits newer persona versions. Stage a schema-shaped copy for
 * the render and restore the original bytes after: every field the bundle
 * reads (persona_id, business_name, brand_archetype) survives unchanged. */
function stagePersonasFor(
	versionDir: string,
	siteRoots: string[],
): Map<string, string> {
	const schema = readJson<{
		properties: Record<
			string,
			{
				type?: string;
				const?: string;
				additionalProperties?: boolean;
				properties?: Record<string, unknown>;
			}
		>;
	}>(
		join(
			versionDir,
			"assets",
			".claude/skills/arch-define-entity/data/persona.schema.json",
		),
	);
	const originals = new Map<string, string>();
	for (const siteRoot of siteRoots) {
		const personaPath = join(siteRoot, "01-persona", "persona.json");
		originals.set(personaPath, readFileSync(personaPath, "utf8"));
		const persona = readJson<Record<string, unknown>>(personaPath);
		const shaped = Object.fromEntries(
			Object.entries(persona).filter(
				([key]) => key in schema.properties,
			),
		);
		// Closed nested objects (editorial_identity) drop fields the frozen
		// schema predates, the same way the top level does: live personas
		// carry about_title, old bundles reject it.
		for (const [key, subschema] of Object.entries(schema.properties)) {
			if (
				subschema.type !== "object" ||
				subschema.additionalProperties !== false
			)
				continue;
			const value = shaped[key];
			if (
				value === null ||
				typeof value !== "object" ||
				Array.isArray(value)
			) {
				delete shaped[key];
				continue;
			}
			shaped[key] = Object.fromEntries(
				Object.entries(value).filter(
					([nestedKey]) => nestedKey in (subschema.properties ?? {}),
				),
			);
		}
		shaped._schema_version = schema.properties._schema_version.const;
		writeJson(personaPath, shaped);
	}
	return originals;
}

interface ContactVocabulary {
	fieldProfiles: string[];
	layouts: string[];
}

/** Top-level object literals of the bundled array literal opened at <open>. */
function arrayEntries(src: string, open: number): string[] {
	const entries: string[] = [];
	let depth = 0;
	let entryStart = -1;
	for (let i = open; i < src.length; i++) {
		const ch = src[i];
		if (ch === "[" || ch === "{") {
			depth++;
			if (depth === 2 && ch === "{") entryStart = i;
			continue;
		}
		if (ch === "]" || ch === "}") {
			if (depth === 2 && ch === "}" && entryStart >= 0) {
				entries.push(src.slice(entryStart, i + 1));
				entryStart = -1;
			}
			depth--;
			if (depth === 0) break;
		}
	}
	return entries;
}

/** Contact vocabulary the frozen bundle can render, or null when it has none. */
function contactVocabulary(rendererPath: string): ContactVocabulary | null {
	const src = readFileSync(rendererPath, "utf8");
	const profilesAt = src.indexOf("CONTACT_FIELD_PROFILES = [");
	if (profilesAt < 0) return null;
	const fieldProfiles = arrayEntries(
		src,
		src.indexOf("[", profilesAt),
	).map((entry) => {
		const id = entry.match(/id:\s*"([^"]+)"/)?.[1];
		if (id === undefined)
			throw new Error(`unparsed contact profile in ${rendererPath}`);
		return id;
	});
	const layoutsLiteral =
		src.match(/CONTACT_LAYOUTS = \[([^\]]*)\]/)?.[1] ?? "";
	const layouts = [...layoutsLiteral.matchAll(/"([^"]+)"/g)].map(
		(match) => match[1] as string,
	);
	return { fieldProfiles, layouts };
}

/** Old frozen bundles know only the contact profiles and layouts their own
 * vocabulary snapshot shipped; the live generator draws from a wider pool.
 * Substitute a pair the bundle can render and restore the original brief bytes
 * after: slug, page_kind and every other brief field survive unchanged. */
function stageContactPairsFor(
	versionDir: string,
	sites: SiteRef[],
): Map<string, string> {
	const originals = new Map<string, string>();
	const vocabulary = contactVocabulary(join(versionDir, "render.js"));
	if (vocabulary === null) return originals;
	for (const site of sites) {
		const siteRoot = site.siteRoot;
		const sitemap = readJson<{
			pages: Array<{ slug: string; page_kind: string }>;
		}>(join(siteRoot, "03-ia", "sitemap.json"));
		for (const page of sitemap.pages) {
			if (page.page_kind !== "contact") continue;
			const briefPath = join(
				siteRoot,
				"04-content",
				"briefs",
				`${page.slug}.json`,
			);
			originals.set(briefPath, readFileSync(briefPath, "utf8"));
			const brief = readJson<{
				contact_pair?: { field_profile: string; layout: string };
			}>(briefPath);
			const pair = brief.contact_pair;
			if (pair === undefined) continue;
			const fieldProfile = vocabulary.fieldProfiles.includes(
				pair.field_profile,
			)
				? pair.field_profile
				: "minimal";
			const layout = vocabulary.layouts.includes(pair.layout)
				? pair.layout
				: (vocabulary.layouts[0] as string);
			if (fieldProfile === pair.field_profile && layout === pair.layout)
				continue;
			writeJson(briefPath, {
				...brief,
				contact_pair: { field_profile: fieldProfile, layout },
			});
		}
	}
	return originals;
}

// Package bundles that predate the contact profile contract (no
// CONTACT_FIELD_PROFILES) validate the template against a fixed
// name/email/message form. Stage the committed split_message template to
// that fixed form — the same compatible-inputs mechanism as persona and
// contact-pair staging — and restore it after the render.
const FIXED_CONTACT_TEMPLATE =
	'<main>{{page.title}}{{{body}}}<form><label>Name <input name="name" type="text" required></label><label>Email <input name="email" type="email" required></label><label>Message <textarea name="message" required></textarea></label></form></main>\n';

function stagePackageTemplatesFor(
	versionDir: string,
	sites: SiteRef[],
): Map<string, string> {
	const originals = new Map<string, string>();
	if (contactVocabulary(join(versionDir, "render.js")) !== null)
		return originals;
	for (const site of sites) {
		const templatePath = join(
			site.siteRoot,
			SITE_PACKAGE_DIR,
			"templates",
			"contact.html",
		);
		if (!existsSync(templatePath)) continue;
		originals.set(templatePath, readFileSync(templatePath, "utf8"));
		writeFileSync(templatePath, FIXED_CONTACT_TEMPLATE);
	}
	return originals;
}

async function verifyVersion(versionDir: string, ctx: RunRoot): Promise<void> {
	closureCheck(versionDir);
	importCheck(versionDir);
	const version = versionDir.split(sep).pop() as string;
	const expectations = readJson<ExpectationsFile>(
		join(
			SKILL_DIR,
			"test",
			"fixtures",
			"renderer-expectations",
			`${version}.json`,
		),
	);
	const packageMode = packageModeFor(version);
	const sites = siteRefsFor(ctx, packageMode);
	// Staging mirrors live inputs onto each bundle's frozen schema and
	// vocabulary: old pooled bundles validate personas they cannot parse,
	// and 1.12.x package bundles predate the split_message contact profile
	// the refreshed chain seed draws. Staged files restore after the render.
	const personaOriginals = stagePersonasFor(
		versionDir,
		sites.map((site) => site.siteRoot),
	);
	const contactPairOriginals = stageContactPairsFor(versionDir, sites);
	const templateOriginals = stagePackageTemplatesFor(versionDir, sites);
	let produced: Record<string, SiteExpectation>;
	try {
		produced = await renderAllAndHash(versionDir, sites, packageMode);
	} finally {
		for (const [personaPath, raw] of personaOriginals) {
			writeFileSync(personaPath, raw);
		}
		for (const [briefPath, raw] of contactPairOriginals) {
			writeFileSync(briefPath, raw);
		}
		for (const [templatePath, raw] of templateOriginals) {
			writeFileSync(templatePath, raw);
		}
	}
	for (const site of sites) {
		const expected = expectations.sites[site.siteId];
		if (expected === undefined)
			throw new Error(`expectations ${version} lacks ${site.siteId}`);
		if (
			JSON.stringify(expected) !== JSON.stringify(produced[site.siteId])
		) {
			throw new Error(
				`expectation mismatch ${version} ${site.siteId}: got ${JSON.stringify(produced[site.siteId])}`,
			);
		}
	}
	const runtimesPath = join(versionDir, "runtimes.json");
	const runtimes = readJson<{ bun: string[] }>(runtimesPath);
	if (!runtimes.bun.includes(Bun.version)) {
		runtimes.bun.push(Bun.version);
		writeJson(runtimesPath, runtimes);
	}
}

/** Source output must reproduce the current frozen version; drift without a bump fails. */
async function verifySourceDrift(ctx: RunRoot, version: string): Promise<void> {
	const { renderSiteDist } = await import(
		join(SKILL_DIR, "scripts", "site-dist.ts")
	);
	const expectations = readJson<ExpectationsFile>(
		join(
			SKILL_DIR,
			"test",
			"fixtures",
			"renderer-expectations",
			`${version}.json`,
		),
	);
	const packageMode = packageModeFor(version);
	const sites = siteRefsFor(ctx, packageMode);
	for (const site of sites) {
		cleanRenderOutputs(site.siteRoot, false, packageMode);
		await renderSiteDist({
			siteId: site.siteId,
			siteRoot: site.siteRoot,
			siteUrl: site.siteUrl,
			seed: siteSeed(site.siteRoot, site.siteId),
			// The adjacent modules.json still names the previous pooled version;
			// the running source IS `version`, so resolve it explicitly.
			rendererVersion: version,
		});
		const got: SiteExpectation = {
			dist_tree_hash: await distHash(site.siteRoot),
			tokens_sha256: fileSha(
				join(site.siteRoot, "05-design-system", "tokens.yaml"),
			),
			manifest_sha256: manifestSha(site.siteRoot),
		};
		const expected = expectations.sites[site.siteId];
		if (expected === undefined)
			throw new Error(`expectations ${version} lacks ${site.siteId}`);
		if (JSON.stringify(expected) !== JSON.stringify(got)) {
			throw new Error(
				`source output drifted from frozen ${version} for ${site.siteId} (bump RENDERER_VERSION): ${JSON.stringify(got)}`,
			);
		}
	}
}

async function scenarioOldPin(ctx: RunRoot): Promise<void> {
	const runRoot = ctx.runRoot;
	const oldDir = injectVersion(runRoot, "1.2.0", "0.9.0");
	const site1 = siteRootOf(ctx, "site-1");
	const site2 = siteRootOf(ctx, "site-2");
	const ref1 = {
		siteId: "site-1",
		siteRoot: site1,
		siteUrl: fixtureSiteUrl("site-1"),
	};
	const ref2 = {
		siteId: "site-2",
		siteRoot: site2,
		siteUrl: fixtureSiteUrl("site-2"),
	};
	// baseline renders under the pinned old version — the injected bundle
	// validates personas and contact pairs against its own frozen schema,
	// so stage the live shapes the same way verifyVersion does.
	const personaOriginals = stagePersonasFor(oldDir, [site1, site2]);
	const contactPairOriginals = stageContactPairsFor(oldDir, [ref1, ref2]);
	const restoreStaged = (): void => {
		for (const [file, raw] of personaOriginals) writeFileSync(file, raw);
		for (const [file, raw] of contactPairOriginals) writeFileSync(file, raw);
	};
	try {
	cleanRenderOutputs(site1, false, false);
	cleanRenderOutputs(site2, false, false);
	await renderWithVersion(oldDir, ref1);
	await renderWithVersion(oldDir, ref2);
	const h2baseline = await distHash(site2);
	// extend site-1 (page + image slot) and record the pinned baseline
	extendSite(site1);
	await renderWithVersion(oldDir, ref1);
	const h1extended = await distHash(site1);
	const tokensExtended = fileSha(
		join(site1, "05-design-system", "tokens.yaml"),
	);
	// mutate sandboxed live source without a version bump. Post-cutover the
	// pooled templates are frozen-only, so the mutation lands on the surviving
	// token generator (render-page is package-path only).
	const tokenPath = join(
		runRoot,
		".claude",
		"skills",
		"design-create-design-system",
		"scripts",
		"generate-satellite-tokens.ts",
	);
	const tokenSrc = readFileSync(tokenPath, "utf8");
	const personRef = '\${persona.persona_id}';
	const tokenMutated = tokenSrc.replace(
		`name: \`satellite-${personRef}\``,
		`name: \`satellite-drift-${personRef}\``,
	);
	if (tokenMutated === tokenSrc)
		throw new Error("old-pin: token mutation did not apply");
	writeFileSync(tokenPath, tokenMutated);
	// re-render pinned site under the old bundle: bytes equal the extended baseline
	cleanRenderOutputs(site1, false, false);
	await renderWithVersion(oldDir, ref1);
	const h1after = await distHash(site1);
	if (h1after !== h1extended)
		throw new Error(
			"old-pin: pinned site-1 dist drifted after source mutation",
		);
	if (
		fileSha(join(site1, "05-design-system", "tokens.yaml")) !== tokensExtended
	)
		throw new Error("old-pin: pinned site-1 tokens drifted after mutation");
	// untouched site-2 stays byte-identical to its original baseline
	cleanRenderOutputs(site2, false, false);
	await renderWithVersion(oldDir, ref2);
	const h2after = await distHash(site2);
	if (h2after !== h2baseline)
		throw new Error("old-pin: untouched site-2 dist drifted");
	// Post-cutover there is no live pooled source path to prove the mutation
	// through; the pinned-stability assertions above carry the claim.
	console.log(
		"[PASS] old-pin: pinned bytes stable across source mutation",
	);
	} finally {
		restoreStaged();
	}
}

async function scenarioRemovedModule(ctx: RunRoot): Promise<void> {
	const runRoot = ctx.runRoot;
	const oldDir = injectVersion(runRoot, "1.2.0", "0.9.0");
	// remove 'hero-split' from the newest frozen pooled module table (the
	// sandbox has no skill-root modules.json post-cutover)
	const renderersRoot = join(
		runRoot,
		".claude",
		"skills",
		"dev-render-satellite",
		"renderers",
	);
	const pooled = readdirSync(renderersRoot)
		.filter((name) => existsSync(join(renderersRoot, name, "modules.json")))
		.sort()
		.pop() as string;
	const currentModules = join(renderersRoot, pooled, "modules.json");
	const table = readJson<{ variant_modules: Record<string, string[]> }>(
		currentModules,
	);
	table.variant_modules.hero = (table.variant_modules.hero ?? []).filter(
		(id) => id !== "hero-split",
	);
	writeJson(currentModules, table);
	const site3 = siteRootOf(ctx, "site-3");
	mkdirSync(join(site3, "07-build"), { recursive: true });
	writeJson(join(site3, "07-build", "variant-assignment.json"), {
		_schema_version: "1.0.0",
		site_id: "site-3",
		renderer_version: "0.9.0",
		source: "fixture",
		slots: {
			header_nav: "brand-left",
			hero: "hero-split",
			hierarchy: "standard",
			columns: "single",
			footer: "single-line",
		},
	});
	cleanRenderOutputs(site3, true, false);
	// Same staging as old-pin: the injected frozen bundle validates personas
	// and contact pairs against its own schema.
	const ref3 = {
		siteId: "site-3",
		siteRoot: site3,
		siteUrl: fixtureSiteUrl("site-3"),
	};
	const personaOriginals = stagePersonasFor(oldDir, [site3]);
	const contactPairOriginals = stageContactPairsFor(oldDir, [ref3]);
	let version: string;
	try {
		version = await renderWithVersion(oldDir, ref3);
	} finally {
		for (const [file, raw] of personaOriginals) writeFileSync(file, raw);
		for (const [file, raw] of contactPairOriginals) writeFileSync(file, raw);
	}
	if (version !== "0.9.0")
		throw new Error(`removed-module: renderer_version ${version} != 0.9.0`);
	const html = readFileSync(
		join(site3, "07-build", "dist", "index.html"),
		"utf8",
	);
	if (!html.includes("hero-split"))
		throw new Error(
			"removed-module: emitted HTML lacks hero-split module markup",
		);
	console.log(
		"[PASS] removed-module: pinned site renders a module absent from current modules.json",
	);
}

type ScenarioName = "old-pin" | "removed-module";

/** Named sandboxed regressions, callable on a caller-prepared run root. */
export const SCENARIOS: Record<
	ScenarioName,
	(ctx: RunRoot) => Promise<void>
> = {
	"old-pin": scenarioOldPin,
	"removed-module": scenarioRemovedModule,
};

/** Copied-skills sandbox each scenario needs (injected renderers + mutations). */
const SCENARIO_SKILLS: Record<ScenarioName, string[]> = {
	"old-pin": ["dev-render-satellite", "design-create-design-system"],
	"removed-module": ["dev-render-satellite"],
};

/** Mode root under <runRoot>/<name>: .claude layout, seed clone, activation. */
function prepareModeRoot(
	runRoot: string,
	seedDir: string,
	name: string,
	skills: string[] | null,
): RunRoot {
	const ctx = makeRunRoot(join(runRoot, name));
	mkdirSync(ctx.runRoot, { recursive: true });
	linkOrSandboxClaude(ctx, REPO, skills);
	cloneFixtureSites(ctx, seedDir);
	activateRunRoot(ctx);
	return ctx;
}

/**
 * A frozen bundle renders h1-free bodies only when it carries the
 * BODY_H1_PRESENT halt; non-halting versions keep the recorded fixture
 * bodies untouched, so their recorded expectations stay byte-identical.
 * The new halting source build renders the repaired seed.
 */
const bundleHaltsBodyH1 = (versionDir: string): boolean =>
	readFileSync(join(versionDir, "render.js"), "utf8").includes(
		"BODY_H1_PRESENT",
	);

async function recordExpectations(
	version: string,
	runRoot: string,
): Promise<void> {
	const versionDir = join(SKILL_DIR, "renderers", version);
	const ctx = makeRunRoot(runRoot);
	linkOrSandboxClaude(ctx, REPO, null);
	const packageMode = packageModeFor(version);
	if (packageMode) seedPackageSites(ctx);
	// coverReachability=false: verifyVersion reproduces on seeds built without
	// coverage edits, so recorded inputs must match those seeds.
	else await buildFixtureSites(ctx, REPO, SITE_IDS, bundleHaltsBodyH1(versionDir), false);
	const sites = siteRefsFor(ctx, packageMode);
	// Same staging as verifyVersion: frozen bundles validate against their
	// own schema and vocabulary while the live inputs carry newer shapes.
	const personaOriginals = stagePersonasFor(
		versionDir,
		sites.map((site) => site.siteRoot),
	);
	const contactPairOriginals = stageContactPairsFor(versionDir, sites);
	const templateOriginals = stagePackageTemplatesFor(versionDir, sites);
	let produced: Record<string, SiteExpectation>;
	try {
		produced = await renderAllAndHash(versionDir, sites, packageMode);
	} finally {
		for (const [personaPath, raw] of personaOriginals) {
			writeFileSync(personaPath, raw);
		}
		for (const [briefPath, raw] of contactPairOriginals) {
			writeFileSync(briefPath, raw);
		}
		for (const [templatePath, raw] of templateOriginals) {
			writeFileSync(templatePath, raw);
		}
	}
	const expectations: ExpectationsFile = {
		renderer_version: version,
		recorded_with_bun: Bun.version,
		site_url_pattern: "https://<site_id>.fixture.test",
		sites: produced,
	};
	writeJson(
		join(
			SKILL_DIR,
			"test",
			"fixtures",
			"renderer-expectations",
			`${version}.json`,
		),
		expectations,
	);
	console.log(`recorded expectations for ${version}`);
}

/** Run every check and collect a result row per name; one throw never hides later failures. */
export async function runAllChecks(
	checks: NamedCheck[],
): Promise<CheckResult[]> {
	const results: CheckResult[] = [];
	for (const check of checks) {
		try {
			await check.run();
			results.push({ name: check.name, status: "pass" });
		} catch (error) {
			results.push({
				name: check.name,
				status: "fail",
				error: (error as Error).message,
			});
		}
	}
	return results;
}

/** Print one line per row; non-zero when any check failed. */
export function reportCheckResults(results: CheckResult[]): number {
	for (const result of results) {
		if (result.status === "pass") console.log(`[PASS] ${result.name}`);
		else console.error(`[FAIL] ${result.name}: ${result.error}`);
	}
	return results.some((result) => result.status === "fail") ? 1 : 0;
}

async function main(): Promise<number> {
	const argv = process.argv.slice(2);
	const valueFlags = new Set(["--record", "--scenario"]);
	const positional = argv.filter(
		(a, i) => !a.startsWith("--") && !valueFlags.has(argv[i - 1] ?? ""),
	);
	const callerOwned = positional[0] !== undefined;
	const runRoot = resolve(
		positional[0] ?? mkdtempSync(join(tmpdir(), "renderer-expectations-")),
	);
	const recordIdx = argv.indexOf("--record");
	const scenarioIdx = argv.indexOf("--scenario");
	rmSync(runRoot, { recursive: true, force: true });
	mkdirSync(runRoot, { recursive: true });
	try {
		if (recordIdx >= 0) {
			await recordExpectations(argv[recordIdx + 1] as string, runRoot);
			return 0;
		}
		if (scenarioIdx >= 0) {
			// Standalone scenario: runRoot IS the mode root; no seed exists, so
			// the network is built in place (buildFixtureSites self-activates).
			const name = argv[scenarioIdx + 1] as ScenarioName;
			const scenario = SCENARIOS[name];
			if (scenario === undefined)
				throw new Error(`unknown scenario ${String(name)}`);
			const ctx = makeRunRoot(runRoot);
			mkdirSync(ctx.runRoot, { recursive: true });
			linkOrSandboxClaude(ctx, REPO, SCENARIO_SKILLS[name]);
			await buildFixtureSites(ctx, REPO, SITE_IDS);
			await scenario(ctx);
			return 0;
		}
		// The network is built once as an immutable seed; each mode root clones
		// it: default for frozen/source-drift checks, <name> per scenario.
		// Two seeds: the repaired body seed feeds halting renderers (1.10.0,
		// source drift, and the scenarios' dev-source render), while
		// non-halting frozen versions keep reproducing their recorded
		// expectations on the original recorded bodies.
		const seedDir = join(runRoot, "seed");
		const seedCtx = makeRunRoot(seedDir);
		mkdirSync(seedCtx.runRoot, { recursive: true });
		linkOrSandboxClaude(seedCtx, REPO, null);
		// Reproduction seeds render frozen expectations byte-for-byte: no
		// reachability coverage edits (merge F4). Audit-facing fixture
		// builds keep the default coverage.
		await buildFixtureSites(seedCtx, REPO, SITE_IDS, true, false);
		const origSeedDir = join(runRoot, "seed-orig");
		const origSeedCtx = makeRunRoot(origSeedDir);
		mkdirSync(origSeedCtx.runRoot, { recursive: true });
		linkOrSandboxClaude(origSeedCtx, REPO, null);
		await buildFixtureSites(origSeedCtx, REPO, SITE_IDS, false, false);
		const defaultCtx = prepareModeRoot(runRoot, seedDir, "default", null);
		const origCtx = prepareModeRoot(runRoot, origSeedDir, "orig", null);
		const packageCtx = preparePackageRoot(runRoot);
		const renderersDir = join(SKILL_DIR, "renderers");
		const expectationsDir = join(SKILL_DIR, "test", "fixtures", "renderer-expectations");
		const versions = readdirSync(renderersDir)
			.filter((name) => existsSync(join(renderersDir, name, "render.js")))
			.sort()
			.filter((name) => {
				if (existsSync(join(expectationsDir, `${name}.json`))) return true;
				throw new Error(`bundle ${name} carries no expectations file`);
			});
		if (versions.length === 0)
			throw new Error(`no frozen versions under ${renderersDir}`);
		const checks: NamedCheck[] = versions.map((version) => {
			const versionDir = join(renderersDir, version);
			return {
				name: `expectations ${version} reproduce on Bun ${Bun.version}`,
				run: () =>
					verifyVersion(
						versionDir,
						packageModeFor(version)
							? packageCtx
							: bundleHaltsBodyH1(versionDir)
								? defaultCtx
								: origCtx,
					),
			};
		});
		checks.push({
			name: `current source reproduces frozen ${RENDERER_VERSION}`,
			run: () =>
				verifySourceDrift(
					packageModeFor(RENDERER_VERSION) ? packageCtx : defaultCtx,
					RENDERER_VERSION,
				),
		});
		for (const name of Object.keys(SCENARIOS) as ScenarioName[]) {
			checks.push({
				name: `scenario ${name}`,
				run: async () => {
					const ctx = prepareModeRoot(
						runRoot,
						seedDir,
						name,
						SCENARIO_SKILLS[name],
					);
					// The repro seed is uncovered by design; scenarios that audit
					// their own render need the coverage the seed cannot carry.
					coverSiteLinkGraph(
						ctx,
						readdirSync(ctx.artifactRoot).filter(
							(entry) => entry !== "00-network",
						),
					);
					await SCENARIOS[name](ctx);
				},
			});
		}
		return reportCheckResults(await runAllChecks(checks));
	} finally {
		process.chdir(REPO);
		if (!callerOwned) rmSync(runRoot, { recursive: true, force: true });
	}
}

if (import.meta.main) {
	try {
		process.exitCode = await main();
	} catch (error) {
		console.error(`[FAIL] ${(error as Error).message}`);
		process.exitCode = 1;
	}
}
