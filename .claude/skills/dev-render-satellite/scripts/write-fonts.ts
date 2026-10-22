#!/usr/bin/env bun
/**
 * Regenerates the renderer font closure from profiles.json: copies the latin
 * 400/700 woff2 faces plus the LICENSE of each used @fontsource package into
 * fonts/ and rewrites fonts.json with sha256 per file (design-profiles D3).
 * Run after editing profiles.json font picks or bumping @fontsource pins:
 *
 *   bun .claude/skills/dev-render-satellite/test/write-fonts.ts
 */

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = resolve(SKILL_DIR, "..", "..", "..");
const FONTS_DIR = join(SKILL_DIR, "fonts");

// The conventional latin subset range (same set Google Fonts declares).
const LATIN_RANGE =
	"U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

const WEIGHTS = [400, 700] as const;

interface ProfileFonts {
	fonts: { heading: { family: string; package: string }; body: { family: string; package: string } };
}

const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

const pool = JSON.parse(readFileSync(join(SKILL_DIR, "profiles.json"), "utf8")) as {
	profiles: ProfileFonts[];
};

const used = new Map<string, string>();
for (const profile of pool.profiles) {
	for (const face of [profile.fonts.heading, profile.fonts.body]) {
		used.set(face.family, face.package);
	}
}

if (import.meta.main) {
	mkdirSync(FONTS_DIR, { recursive: true });
	mkdirSync(join(FONTS_DIR, "licenses"), { recursive: true });

	const faces: Array<Record<string, unknown>> = [];
	for (const [family, pkg] of [...used.entries()].sort()) {
		const pkgName = pkg.replace(/^@fontsource\//, "").replace(/@[\d.]+$/, "");
		const pkgDir = join(REPO, "node_modules", pkg);
		const pkgJson = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8")) as {
			version: string;
			license?: string;
		};
		if (pkgJson.license !== "OFL-1.1") {
			throw new Error(`font package ${pkg} license is ${String(pkgJson.license)}, expected OFL-1.1`);
		}
		const licenseSrc = join(pkgDir, "LICENSE");
		copyFileSync(licenseSrc, join(FONTS_DIR, "licenses", pkgName + ".txt"));
		for (const weight of WEIGHTS) {
			const fileName = `${pkgName}-latin-${weight}-normal.woff2`;
			const src = join(pkgDir, "files", fileName);
			const bytes = readFileSync(src);
			copyFileSync(src, join(FONTS_DIR, fileName));
			faces.push({
				family,
				package: `${pkg}@${pkgJson.version}`,
				weight,
				file: fileName,
				license: "OFL-1.1",
				licenseFile: `licenses/${pkgName}.txt`,
				subset: "latin",
				unicodeRange: LATIN_RANGE,
				sha256: sha256(bytes),
			});
		}
	}

	writeFileSync(
		join(SKILL_DIR, "fonts.json"),
		JSON.stringify({ _schema_version: "1.0.0", faces }, null, 2) + "\n",
	);
	console.log(`wrote fonts.json with ${faces.length} faces for ${used.size} families`);
}
