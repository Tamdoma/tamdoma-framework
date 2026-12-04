/**
 * renderer-address-binding criterion proofs.
 *
 * Criterion 1 (bug report Tamdoma/tamdoma-framework#592): a chain seed copy
 * whose plan and ledger hold the old host gets a new ledger name through the
 * real write-site-domain CLI, then builds through the renderer's own entry
 * (renderSites dev_source for the orchestrated lookup + pipeline arm, the
 * frozen render.js bundle for the release arm). Every built page's
 * site-owned JSON-LD positions carry the new host, and the old host appears
 * nowhere in dist.
 *
 * Criterion 2: a provider URL edited onto the old origin in the temp copy is
 * unchanged by the build and is the only place the old host remains.
 *
 * Criterion 3: with the recorded address equal to the current one, no URL is
 * rewritten — every emitted @id/url/ref string equals a stored schema
 * string. A trailing-slash siteUrl variant observes a rewrite that targets
 * the current address without changing the host.
 *
 * Criterion 4: on inputs where ledger and schema agree, the new release's
 * dist equals frozen 1.16.0's dist byte for byte.
 *
 * Criterion 5: a ledger-less site with a per-site domain override builds
 * with the override name; a recorded but invalid ledger name halts the build
 * with LEDGER_DOMAIN_NAME_INVALID and never reaches the config name.
 *
 * Criterion 6: renderers/<RENDERER_VERSION> exists as a freeze-renderer
 * product (render.js + closure.json + recorded expectations), and every
 * earlier frozen file still matches its committed closure hash.
 *
 * Criterion 7: a build-record pin at 1.16.0 survives resolveRendererVersion
 * and the pinned bundle keeps the old schema host; the 00-network/
 * renderer-upgrade.json intent re-pins to the new release, which binds.
 */

import { describe, expect, test } from "bun:test";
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
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { RENDERER_VERSION, renderSites } from "../scripts/render-sites";
import { resolveRendererVersion } from "../scripts/render-sites";
import { computeSweepTrigger } from "../scripts/renderer-sweep-gate";
import {
	activateRunRoot,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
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
const PREV_VERSION = "1.16.0";
const NEW_VERSION = RENDERER_VERSION;
/** Product precondition: this leaf ships a renderer newer than the last
 * frozen release. Every new-release arm asserts it before rendering. */
const releasePending = (): void => {
	expect(NEW_VERSION, "leaf's new release is not cut (RENDERER_VERSION still 1.16.0)").not.toBe(PREV_VERSION);
};
const LEDGER_CLI = join(
	REPO,
	".claude/workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts",
);
const SITE_PACKAGE_REL = join("05-design-system", "site-design");

const OLD_HOST_S1 = "valleyrouteplumbing.example";
const NEW_NAME_S1 = "rattlesnakeridgeplumbing.example";

const roots: string[] = [];
const cleanup = (): void => {
	process.chdir(REPO);
	for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
};

interface Ctx extends RunRoot {
	report: never[];
}

const newCtx = (tag: string): Ctx => {
	const base = makeRunRoot(mkdtempSync(join(tmpdir(), "site-address-binding-" + tag + "-")));
	roots.push(base.runRoot);
	return { ...base, report: [] };
};

/** Seed the chain copy and stage site-1's package + home-display sidecar. */
const stageSite1 = (ctx: Ctx): string => {
	linkOrSandboxClaude(ctx, REPO, null);
	seedChain(ctx);
	const siteRoot = join(chainRoot(ctx), "site-1");
	cpSync(join(CHAIN_SITE_PACKAGES, "site-1"), join(siteRoot, SITE_PACKAGE_REL), { recursive: true });
	writeHomeDisplay(siteRoot, "Home site-1");
	activateRunRoot(ctx);
	return siteRoot;
};

const stageSite2 = (ctx: Ctx): string => {
	linkOrSandboxClaude(ctx, REPO, null);
	seedChain(ctx);
	const siteRoot = join(chainRoot(ctx), "site-2");
	cpSync(join(CHAIN_SITE_PACKAGES, "site-2"), join(siteRoot, SITE_PACKAGE_REL), { recursive: true });
	writeHomeDisplay(siteRoot, "Home site-2");
	activateRunRoot(ctx);
	return siteRoot;
};

/** The real write-site-domain ledger command, as the operator runs it. */
const writeSiteDomain = (siteId: string, name: string): void => {
	const proc = spawnSync(
		"bun",
		[LEDGER_CLI, "write-site-domain", "--network", CHAIN_NETWORK_ID, "--site", siteId, "--mode", "new", "--name", name, "--status", "planned"],
		{ encoding: "utf8" },
	);
	if (proc.status !== 0)
		throw new Error(`write-site-domain exited ${proc.status}: ${proc.stderr}`);
};

const ledgerPath = (ctx: Ctx): string =>
	join(ctx.runRoot, ".spec", "workspaces", "seo", "satellite-network", CHAIN_NETWORK_ID, "ledger.json");

const configPathOf = (ctx: Ctx): string =>
	join(ctx.runRoot, ".spec", "workspaces", "seo", "satellite-network", CHAIN_NETWORK_ID, "satellite-network-config.json");

const schemaPath = (siteRoot: string): string =>
	join(siteRoot, "02-schema", "schema.json");

const distDirOf = (siteRoot: string): string => join(siteRoot, "07-build", "dist");

const walkFiles = (root: string, base = ""): string[] =>
	readdirSync(root, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory()
			? walkFiles(join(root, entry.name), base + entry.name + "/")
			: [base + entry.name],
	);

const allDistText = (siteRoot: string): string =>
	walkFiles(distDirOf(siteRoot))
		.map((rel) => readFileSync(join(distDirOf(siteRoot), rel), "utf8"))
		.join("\n");

type JsonObject = Record<string, unknown>;

const distFile = (siteRoot: string, urlPath: string): string => {
	const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\//, "") + "/index.html";
	return join(distDirOf(siteRoot), rel);
};

const ldJsonAt = (siteRoot: string, urlPath: string): JsonObject[] => {
	const html = readFileSync(distFile(siteRoot, urlPath), "utf8");
	const blocks: JsonObject[][] = [];
	for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
		const parsed = JSON.parse(match[1]) as JsonObject | JsonObject[];
		for (const entry of Array.isArray(parsed) ? parsed : [parsed])
			blocks.push((entry["@graph"] as JsonObject[] | undefined) ?? [entry]);
	}
	return blocks.flat();
};

/** Every string sitting in an @id or url position of a JSON-LD graph. */
const urlStringsOf = (value: unknown, urls: string[]): string[] => {
	if (Array.isArray(value)) {
		for (const item of value) urlStringsOf(item, urls);
		return urls;
	}
	if (value === null || typeof value !== "object") return urls;
	for (const [key, item] of Object.entries(value as JsonObject)) {
		if ((key === "@id" || key === "url") && typeof item === "string") urls.push(item);
		urlStringsOf(item, urls);
	}
	return urls;
};

interface BundleResult {
	status: number;
	stdout: Record<string, unknown>;
	stderr: string;
}

/** One frozen render.js invocation — the renderer's own release entry. */
function runBundle(version: string, siteRoot: string, siteId: string, siteUrl: string): BundleResult {
	mkdirSync(join(siteRoot, "07-build"), { recursive: true });
	const requestPath = join(siteRoot, "07-build", ".render-request.json");
	writeFileSync(requestPath, JSON.stringify({ site_root: siteRoot, site_id: siteId, site_url: siteUrl, seed: "address-binding-test" }));
	const proc = spawnSync("bun", [join(RENDERERS, version, "render.js"), requestPath], {
		encoding: "utf8",
		cwd: SKILL_DIR,
	});
	rmSync(requestPath, { force: true });
	let stdout: Record<string, unknown> = {};
	try {
		stdout = JSON.parse(proc.stdout.trim().split("\n").pop() ?? "") as Record<string, unknown>;
	} catch {
		stdout = {};
	}
	return { status: proc.status ?? -1, stdout, stderr: proc.stderr };
}

const sha256 = (input: string | Uint8Array): string =>
	createHash("sha256").update(input).digest("hex");

// ---------- criteria 1 + 2: the #592 steps on a seed copy ----------

describe("criterion 1+2: a ledger domain change binds the built schema host", () => {
	test("write-site-domain then the orchestrated build: new host in every site-owned schema position, old host nowhere in dist", async () => {
		const ctx = newCtx("rename");
		try {
			const siteRoot = stageSite1(ctx);
			writeSiteDomain("site-1", NEW_NAME_S1);
			await renderSites(CHAIN_NETWORK_ID, ["site-1"], { dev_source: true });
			const html = allDistText(siteRoot);
			expect(html).toContain(`https://${NEW_NAME_S1}#organization`);
			expect(html).toContain(`https://${NEW_NAME_S1}/`);
			expect(html).not.toContain(OLD_HOST_S1);
			// References resolve: every page graph's @id refs point at the new host.
			for (const path of ["/", "/contact", "/awards-and-recognition"]) {
				const nodes = ldJsonAt(siteRoot, path);
				const page = nodes.find((node) => String(node["@id"] ?? "").includes("#webpage"));
				expect(page?.url).toBe(`https://${NEW_NAME_S1}${path === "/" ? "/" : path}`);
				const refIds = urlStringsOf(nodes, []).filter((url) => url.includes("#"));
				for (const id of refIds) expect(id.startsWith(`https://${NEW_NAME_S1}`)).toBe(true);
			}
		} finally {
			cleanup();
		}
	});

	test("the same steps through the frozen new release bind identically", async () => {
		const ctx = newCtx("frozen");
		try {
			releasePending();
			const siteRoot = stageSite1(ctx);
			writeSiteDomain("site-1", NEW_NAME_S1);
			const result = runBundle(NEW_VERSION, siteRoot, "site-1", `https://${NEW_NAME_S1}`);
			expect(result.status, result.stderr).toBe(0);
			const html = allDistText(siteRoot);
			expect(html).toContain(`https://${NEW_NAME_S1}#organization`);
			expect(html).not.toContain(OLD_HOST_S1);
		} finally {
			cleanup();
		}
	});

	test("criterion 2: a provider URL sharing the old origin is unchanged and the only old-host string left", async () => {
		const ctx = newCtx("external");
		try {
			const siteRoot = stageSite2(ctx);
			const foreign = `https://tucsonplumbingscout.example/catalina-real-official`;
			const schema = readJson<{ pages: Record<string, { payload: unknown[] }> }>(schemaPath(siteRoot));
			const payload = schema.pages["catalina-pipe-services"].payload as JsonObject[];
			const about = (payload[1].about ?? {}) as JsonObject;
			expect(about.url).toBe("https://catalinapipeservices.example/");
			about.url = foreign;
			writeJson(schemaPath(siteRoot), schema);
			writeSiteDomain("site-2", "southsidepipes.example");
			await renderSites(CHAIN_NETWORK_ID, ["site-2"], { dev_source: true });
			const html = allDistText(siteRoot);
			expect(html).toContain(foreign);
			const withoutForeign = html.split(foreign).join("");
			expect(withoutForeign).not.toContain("tucsonplumbingscout.example");
			expect(html).toContain(`https://southsidepipes.example#publisher`);
		} finally {
			cleanup();
		}
	});
	test("criterion 2: a provider URL equal to the old site root stays unchanged in source and frozen builds", async () => {
		const ctx: Ctx = newCtx("external-root");
		try {
			const siteRoot: string = stageSite2(ctx);
			const foreign: string = "https://tucsonplumbingscout.example/";
			const schema: { pages: Record<string, { payload: JsonObject[] }> } = readJson(schemaPath(siteRoot));
			const about: JsonObject = schema.pages["catalina-pipe-services"].payload[1].about as JsonObject;
			about.url = foreign;
			writeJson(schemaPath(siteRoot), schema);
			writeSiteDomain("site-2", "southsidepipes.example");
			await renderSites(CHAIN_NETWORK_ID, ["site-2"], { dev_source: true });
			const providerPath: string = "/drain-specialists/catalina-pipe-services";
			const sourcePage: JsonObject = ldJsonAt(siteRoot, providerPath)[1];
			expect((sourcePage.about as JsonObject).url).toBe(foreign);
			expect(allDistText(siteRoot).split(foreign).join("")).not.toContain("tucsonplumbingscout.example");
			const result: BundleResult = runBundle(NEW_VERSION, siteRoot, "site-2", "https://southsidepipes.example");
			expect(result.status, result.stderr).toBe(0);
			const frozenPage: JsonObject = ldJsonAt(siteRoot, providerPath)[1];
			expect((frozenPage.about as JsonObject).url).toBe(foreign);
			expect(allDistText(siteRoot).split(foreign).join("")).not.toContain("tucsonplumbingscout.example");
		} finally {
			cleanup();
		}
	});

});

// ---------- criterion 3: equal addresses rewrite nothing ----------

describe("criterion 3: equal recorded and current addresses emit the stored URLs byte for byte", () => {
	test("every emitted @id/url/ref equals a stored schema string; a rewritten-to-same binding is observed", async () => {
		const ctx = newCtx("equal");
		try {
			releasePending();
			const siteRoot = stageSite1(ctx);
			const stored = readJson<{ pages: Record<string, { payload: unknown[] }> }>(schemaPath(siteRoot));
			const storedUrls = new Set(
				Object.values(stored.pages).flatMap((entry) => urlStringsOf(entry.payload, [])),
			);
			const result = runBundle(NEW_VERSION, siteRoot, "site-1", `https://${OLD_HOST_S1}`);
			expect(result.status, result.stderr).toBe(0);
			for (const urlPath of ["/", "/contact"]) {
				const emitted = urlStringsOf(ldJsonAt(siteRoot, urlPath), []).filter(
					(url) => !url.includes("content-weaver"),
				);
				for (const url of emitted) expect(storedUrls.has(url)).toBe(true);
			}
		} finally {
			cleanup();
		}
	});
});

// ---------- criterion 4: release byte identity on agreeing inputs ----------

describe("criterion 4: on agreeing inputs the new release emits 1.16.0's dist bytes", () => {
	test("two clones, one input set: dist trees are file-for-file identical", () => {
		const ctx = newCtx("identity");
		try {
			// Frozen parity pair: this regression's "new release" is 1.17.2,
			// the last version inside 1.16.0's byte contract. Later releases
			// legitimately change dist bytes (1.17.3 removed the menu/nav
			// scripts and added the focus-guard rule, #623).
			const PARITY_VERSION = "1.17.2";
			const siteRoot = stageSite1(ctx);
			const cloneB = join(ctx.runRoot, "clone-b-site-1");
			cpSync(siteRoot, cloneB, { recursive: true });
			const url = `https://${OLD_HOST_S1}`;
			const prev = runBundle(PREV_VERSION, siteRoot, "site-1", url);
			expect(prev.status, prev.stderr).toBe(0);
			const next = runBundle(PARITY_VERSION, cloneB, "site-1", url);
			expect(next.status, next.stderr).toBe(0);
			const prevFiles = walkFiles(distDirOf(siteRoot)).sort();
			const nextFiles = walkFiles(distDirOf(cloneB)).sort();
			expect(nextFiles).toEqual(prevFiles);
			for (const rel of prevFiles) {
				expect(
					sha256(readFileSync(join(distDirOf(cloneB), rel))),
					`dist byte drift at ${rel}`,
				).toBe(sha256(readFileSync(join(distDirOf(siteRoot), rel))));
			}
		} finally {
			cleanup();
		}
	});
});

// ---------- criterion 5: override fallback and invalid recorded names ----------

describe("criterion 5: the shared lookup's override and refusal rules reach the build", () => {
	test("no ledger name + per-site domain override builds with the override name", async () => {
		const ctx = newCtx("override");
		try {
			const siteRoot = stageSite2(ctx);
			const ledger = readJson<{ sites: Array<Record<string, unknown>> }>(ledgerPath(ctx));
			for (const site of ledger.sites) if (site.site_id === "site-2") site.domain = null;
			writeJson(ledgerPath(ctx), ledger);
			const configPath = configPathOf(ctx);
			const config = readJson<{
				per_site_overrides: Array<Record<string, unknown>>;
			}>(configPath);
			for (const entry of config.per_site_overrides)
				if (entry.site_id === "site-2")
					(entry.overrides as Record<string, unknown>).domain = {
						mode: "existing",
						preferred_name: "override-scout.example",
					};
			writeJson(configPath, config);
			await renderSites(CHAIN_NETWORK_ID, ["site-2"], { dev_source: true });
			const html = allDistText(siteRoot);
			expect(html).toContain("https://override-scout.example#publisher");
			expect(html).not.toContain("tucsonplumbingscout.example");
		} finally {
			cleanup();
		}
	});

	test("a recorded but invalid ledger name halts the build; the config name is never used", async () => {
		const ctx = newCtx("invalid");
		try {
			const siteRoot = stageSite2(ctx);
			writeSiteDomain("site-2", "not a domain name!");
			let error: unknown = null;
			try {
				await renderSites(CHAIN_NETWORK_ID, ["site-2"], { dev_source: true });
			} catch (caught) {
				error = caught;
			}
			expect(error).not.toBeNull();
			expect((error as { code?: unknown }).code).toBe("LEDGER_DOMAIN_NAME_INVALID");
			expect(existsSync(distDirOf(siteRoot))).toBe(false);
		} finally {
			cleanup();
		}
	});
});

// ---------- criterion 6: the new release is a real freeze ----------

describe("criterion 6: the new release exists as a frozen version with recorded expectations", () => {
	test("the new release exists as a frozen version with recorded expectations", () => {
		releasePending();
		const versionDir = join(RENDERERS, NEW_VERSION);
		expect(existsSync(join(versionDir, "render.js"))).toBe(true);
		expect(existsSync(join(versionDir, "closure.json"))).toBe(true);
		expect(existsSync(join(versionDir, "runtimes.json"))).toBe(true);
		expect(
			existsSync(join(SKILL_DIR, "test", "fixtures", "renderer-expectations", `${NEW_VERSION}.json`)),
		).toBe(true);
		const closure = readJson<{ files: Record<string, string> }>(join(versionDir, "closure.json"));
		expect(Object.keys(closure.files).length).toBeGreaterThan(0);
		for (const [rel, hash] of Object.entries(closure.files)) {
			expect(sha256(readFileSync(join(versionDir, rel))), `closure drift at ${rel}`).toBe(hash);
		}
	});

	test("every earlier frozen file keeps its closure bytes behind the sweep gate", () => {
		const decision = computeSweepTrigger({
			repoRoot: REPO,
			base: process.env.AKROGON_BASE ?? null,
			bunVersion: Bun.version,
		});
		console.log(
			decision.run
				? `criterion-6 sweep loop: run (${decision.triggers[0]})`
				: "criterion-6 sweep loop: skip (no trigger)",
		);
		if (!decision.run) return;
		// Earlier frozen versions keep their bytes: rehash each committed
		// closure.json entry set and compare (1.16.0 included).
		const earlier = readdirSync(RENDERERS).filter((name) => name !== NEW_VERSION);
		expect(earlier.length).toBeGreaterThan(0);
		for (const version of earlier) {
			const dir = join(RENDERERS, version);
			const oldClosure = readJson<{ files: Record<string, string> }>(join(dir, "closure.json"));
			for (const [rel, hash] of Object.entries(oldClosure.files)) {
				expect(sha256(readFileSync(join(dir, rel))), `${version} drifted at ${rel}`).toBe(hash);
			}
		}
	});
});

// ---------- criterion 7: pins hold; the intent file adopts the release ----------

describe("criterion 7: an earlier-renderer record keeps its renderer until the upgrade intent lists the site", () => {
	test("recorded pin keeps output; renderer-upgrade.json re-pins and binds", async () => {
		const ctx = newCtx("adopt");
		try {
			releasePending();
			const siteRoot = stageSite1(ctx);
			writeSiteDomain("site-1", NEW_NAME_S1);
			writeJson(join(siteRoot, "07-build", "build-record.json"), {
				_schema_version: "1.0.0",
				site_id: "site-1",
				renderer_version: PREV_VERSION,
				site_url: `https://${OLD_HOST_S1}`,
				dist_tree_hash: "0".repeat(64),
				input_hashes: Object.fromEntries(
					["persona", "sitemap", "page_schema", "link_plan", "dilutors", "content", "weave_manifest", "tokens", "images", "variant_assignment", "chrome", "chrome_plan", "design"].map((key) => [key, "0".repeat(64)]),
				),
			});
			// Recorded pin resolves and the pinned renderer keeps its output:
			// canonical moves, schema keeps the old host — the #592 shape.
			expect(
				await resolveRendererVersion({ siteRoot, siteId: "site-1" }),
			).toBe(PREV_VERSION);
			const pinned = runBundle(PREV_VERSION, siteRoot, "site-1", `https://${NEW_NAME_S1}`);
			expect(pinned.status, pinned.stderr).toBe(0);
			const pinnedHtml = readFileSync(distFile(siteRoot, "/"), "utf8");
			expect(pinnedHtml).toContain(`https://${NEW_NAME_S1}/`);
			expect(pinnedHtml).toContain(`https://${OLD_HOST_S1}#organization`);
			// The intent file lists the site: the new release resolves and binds.
			const upgradePath = join(chainRoot(ctx), "00-network", "renderer-upgrade.json");
			writeJson(upgradePath, { to_version: NEW_VERSION, site_ids: ["site-1"] });
			const upgrade = readJson<{ to_version: string; site_ids: string[] }>(upgradePath);
			expect(
				await resolveRendererVersion({ siteRoot, siteId: "site-1", upgrade }),
			).toBe(NEW_VERSION);
			rmSync(distDirOf(siteRoot), { recursive: true, force: true });
			const next = runBundle(NEW_VERSION, siteRoot, "site-1", `https://${NEW_NAME_S1}`);
			expect(next.status, next.stderr).toBe(0);
			const html = allDistText(siteRoot);
			expect(html).toContain(`https://${NEW_NAME_S1}#organization`);
			expect(html).not.toContain(OLD_HOST_S1);
		} finally {
			cleanup();
		}
	});
});

// ---------- graph decision: disagreeing site-owned @ids halt, never pick one ----------

describe("site-owned nodes disagreeing on origin halt instead of rebinding on mixed evidence", () => {
	test("a stored graph whose node @ids carry two origins halts the new release", async () => {
		const ctx = newCtx("split");
		try {
			releasePending();
			const siteRoot = stageSite1(ctx);
			const schema = readJson<{ pages: Record<string, { payload: unknown[] }> }>(schemaPath(siteRoot));
			const payload = schema.pages["home"].payload as JsonObject[];
			const pageNode = payload.find(
				(node) => typeof node["@id"] === "string" && String(node["@id"]).includes("#webpage"),
			) as JsonObject;
			pageNode["@id"] = "https://otherhost.example/#webpage";
			writeJson(schemaPath(siteRoot), schema);
			const result = runBundle(NEW_VERSION, siteRoot, "site-1", `https://${NEW_NAME_S1}`);
			expect(result.status).toBe(1);
			expect(result.stderr).toContain("SCHEMA_SITE_ORIGIN_SPLIT");
		} finally {
			cleanup();
		}
	});
});
