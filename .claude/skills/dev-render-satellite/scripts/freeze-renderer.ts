#!/usr/bin/env bun

/**
 * Freezes the current renderer source into renderers/<RENDERER_VERSION>/:
 * bundles render-bundle-entry.ts into a self-contained render.js, copies
 * modules.json plus the .claude/ files the bundle reads at runtime into
 * assets/, then writes closure.json (sha256 per file) and runtimes.json
 * (running Bun, outside the closure). Refuses to overwrite a complete freeze.
 *
 * After the bundle is written it re-records the fixture expectations by
 * spawning test/record-expectations.ts --record (the one writer allowed to
 * touch test/fixtures/renderer-expectations/<version>.json).
 */

import { spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import {
	PACKAGE_MIN_RENDERER,
	RENDERER_VERSION,
	versionLt,
} from "./render-sites";

const SKILL_DIR = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);
const REPO_ROOT = path.resolve(SKILL_DIR, "..", "..", "..");

// Files the bundled pipeline reads through cwd-relative .claude/ paths or
// import.meta-relative paths. Assets ship under renderers/<v>/assets/.claude/.
const ASSET_FILES = [
	".claude/skills/arch-define-entity/data/persona.schema.json",
	".claude/skills/arch-discover-page-schema/schema.schema.json",
	".claude/skills/dev-render-satellite/schemas/photos.schema.json",
	".claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json",
] as const;

// Pooled/bootstrap-only assets: package renderers (>= PACKAGE_MIN_RENDERER)
// ship none of these since the bundle never reads them.
const POOLED_ASSET_FILES = [
	".claude/skills/design-bootstrap-image-slots/schemas/slot-plan.schema.json",
	".claude/skills/design-bootstrap-image-slots/data/prompt-components.json",
	".claude/skills/design-bootstrap-image-slots/data/background-pattern-weights.json",
	".claude/skills/design-bootstrap-image-slots/data/page-kind-slot-rules.json",
	".claude/shared/logo-templates/version.json",
	".claude/shared/background-patterns/version.json",
] as const;

function walkFiles(root: string, base = ""): string[] {
	if (!existsSync(root)) return [];
	return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
		const p = path.join(root, entry.name);
		return entry.isDirectory()
			? walkFiles(p, path.join(base, entry.name))
			: statSync(p).isFile()
				? [path.join(base, entry.name)]
				: [];
	});
}

async function main(): Promise<number> {
	const pooled = versionLt(RENDERER_VERSION, PACKAGE_MIN_RENDERER);
	const assetFiles = pooled
		? [...ASSET_FILES, ...POOLED_ASSET_FILES]
		: [...ASSET_FILES];
	const versionDir = path.join(SKILL_DIR, "renderers", RENDERER_VERSION);
	const bundlePath = path.join(versionDir, "render.js");
	const expectationsPath = path.join(
		SKILL_DIR,
		"test",
		"fixtures",
		"renderer-expectations",
		`${RENDERER_VERSION}.json`,
	);
	if (existsSync(bundlePath)) {
		console.error(
			`HALT: RENDERER_VERSION_FROZEN: ${versionDir} already contains render.js; bump RENDERER_VERSION`,
		);
		return 1;
	}
	// Check output paths before publishing files that would freeze this version.
	const versionGitPrefix = path.join("renderers", RENDERER_VERSION);
	const ignored = spawnSync(
		"git",
		[
			"check-ignore",
			...[
				"render.js",
				...(pooled ? ["modules.json"] : []),
				...assetFiles.map((rel) => path.join("assets", rel)),
			]
				.map((rel) => path.join(versionGitPrefix, rel)),
		],
		{ encoding: "utf8", cwd: SKILL_DIR },
	);
	if (ignored.status !== 0 && ignored.status !== 1) {
		console.error(
			`HALT: FREEZE_IGNORED_FILES: git check-ignore failed: ${ignored.stderr.trim() || ignored.error}`,
		);
		return 1;
	}
	const tracked = spawnSync(
		"git",
		["ls-files", versionGitPrefix],
		{ encoding: "utf8", cwd: SKILL_DIR },
	);
	const trackedSet = new Set(tracked.stdout.trim().split("\n"));
	const masked = ignored.stdout
		.trim()
		.split("\n")
		.filter((name) => name !== "" && !trackedSet.has(name));
	if (masked.length > 0) {
		console.error(
			`HALT: FREEZE_IGNORED_FILES: gitignore masks frozen files; fix the rule and rerun:\n${masked.join("\n")}`,
		);
		return 1;
	}

	const build = await Bun.build({
		entrypoints: [path.join(SKILL_DIR, "scripts", "render-bundle-entry.ts")],
		outdir: versionDir,
		naming: "render.js",
		target: "bun",
		minify: false,
	});
	if (!build.success || !existsSync(bundlePath)) {
		for (const log of build.logs) console.error(String(log));
		return 1;
	}
	if (pooled) {
		copyFileSync(
			path.join(SKILL_DIR, "modules.json"),
			path.join(versionDir, "modules.json"),
		);
		// Profile closure (design-profiles): the pool, font manifest, woff2 faces
		// and header measurements freeze with the renderer so a site pinned on
		// this version resolves identical data forever.
		const PROFILE_FILES = ["profiles.json", "fonts.json", "header-measurements.json"];
		for (const rel of PROFILE_FILES) {
			const src = path.join(SKILL_DIR, rel);
			if (!existsSync(src)) {
				rmSync(versionDir, { recursive: true, force: true });
				console.error(`HALT: FREEZE_ASSET_MISSING: ${src}`);
				return 1;
			}
			copyFileSync(src, path.join(versionDir, rel));
		}
		const fontsSrc = path.join(SKILL_DIR, "fonts");
		if (existsSync(fontsSrc)) {
			for (const rel of walkFiles(fontsSrc)) {
				const dest = path.join(versionDir, "fonts", rel);
				mkdirSync(path.dirname(dest), { recursive: true });
				copyFileSync(path.join(fontsSrc, rel), dest);
			}
		}
	}
	const assetsRoot = path.join(versionDir, "assets");
	for (const rel of assetFiles) {
		const src = path.join(REPO_ROOT, rel);
		if (!existsSync(src)) {
			rmSync(versionDir, { recursive: true, force: true });
			console.error(`HALT: FREEZE_ASSET_MISSING: ${src}`);
			return 1;
		}
		const dest = path.join(assetsRoot, rel);
		mkdirSync(path.dirname(dest), { recursive: true });
		copyFileSync(src, dest);
	}
	const closure: Record<string, string> = {};
	for (const rel of walkFiles(versionDir)
		.filter((name) => name !== "closure.json" && name !== "runtimes.json")
		.sort()) {
		closure[rel.split(path.sep).join("/")] = sha256Hex(
			readFileSync(path.join(versionDir, rel)),
		);
	}
	writeFileSync(
		path.join(versionDir, "closure.json"),
		`${JSON.stringify({ renderer_version: RENDERER_VERSION, files: closure }, null, 2)}\n`,
	);
	writeFileSync(
		path.join(versionDir, "runtimes.json"),
		`${JSON.stringify({ bun: [Bun.version] }, null, 2)}\n`,
	);
	if (!existsSync(expectationsPath)) {
		const rec = spawnSync(
			"bun",
			[
				path.join(SKILL_DIR, "test", "record-expectations.ts"),
				"--record",
				RENDERER_VERSION,
			],
			{
				encoding: "utf8",
				cwd: REPO_ROOT,
			},
		);
		process.stdout.write(rec.stdout);
		process.stderr.write(rec.stderr);
		if (rec.status !== 0) {
			console.error(
				`HALT: FREEZE_EXPECTATIONS_FAILED: expectations recording failed for ${RENDERER_VERSION}`,
			);
			return 1;
		}
	}
	console.log(
		`froze renderer ${RENDERER_VERSION} -> ${versionDir} (${Object.keys(closure).length} closure files, bun ${Bun.version})`,
	);
	return 0;
}

process.exitCode = await main();
