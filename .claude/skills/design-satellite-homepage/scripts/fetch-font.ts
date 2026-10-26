#!/usr/bin/env bun
/**
 * Open-licence font fetch (plan D8, note N7).
 *
 * Queries api.fontsource.org/v1/fonts/<family>, refuses licences outside
 * {OFL-1.1, Apache-2.0} before any write, downloads the default-subset woff2
 * files plus LICENSE from the versioned npm CDN under
 * <design_dir>/fonts/<family>/, sha256s every woff2, decodes weight and
 * style from each file name (the validator's decode) and prints the
 * manifest fonts[] entry as one JSON object on stdout: {family, role,
 * licence, licence_path, files: [{path, sha256, weight, style,
 * first_screen}]} with first_screen false — the session flips it on the
 * faces the first screen uses. A fonts dir already holding woff2 +
 * LICENSE prints the entry without touching the API or the files.
 *
 * Usage:
 *   bun fetch-font.ts <family_id> <heading|body> <fallback> [design_dir]
 *
 * <fallback> is the CSS fallback stack string (e.g. "Georgia, serif").
 * DESIGN_FONT_OUT_DIR overrides design_dir (tests); DESIGN_FONT_FIXTURES_DIR
 * replays recorded responses from <dir>/fontsource-<family>.json plus
 * <dir>/<family>-*.woff2 and <dir>/<family>-license.txt, never the network.
 * External API calls retry once with a warning, then raise the last error
 * with URL, status and body.
 */

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OPEN_LICENCES = new Set(['OFL-1.1', 'Apache-2.0']);

const args = process.argv.slice(2);
if (args.length < 3 || args.length > 4) {
	console.error('usage: bun fetch-font.ts <family_id> <heading|body> <fallback> [design_dir]');
	process.exit(2);
}
const [family, role, fallback, designDirArg] = args;
if (role !== 'heading' && role !== 'body') {
	console.error('role must be heading or body, got ' + role);
	process.exit(2);
}
const designDir = process.env.DESIGN_FONT_OUT_DIR ?? designDirArg;
if (designDir === undefined) {
	console.error('usage: bun fetch-font.ts <family_id> <heading|body> <fallback> [design_dir] (or DESIGN_FONT_OUT_DIR)');
	process.exit(2);
}

const fixturesDir = process.env.DESIGN_FONT_FIXTURES_DIR;
const fontsDir = join(designDir, 'fonts', family);
const licencePath = join(fontsDir, 'LICENSE');
const sidecarPath = join(fontsDir, '.fontsource.json');

interface FontsourceMeta {
	family: string;
	license: string;
	defSubset: string;
	weights: number[];
	styles: string[];
	npmVersion: string;
}

interface FontEntry {
	family: string;
	role: string;
	licence: string;
	licence_path: string;
	files: { path: string; sha256: string; weight: number; style: 'normal' | 'italic'; first_screen: boolean }[];
}

const sha256 = (path: string): string => createHash('sha256').update(readFileSync(path)).digest('hex');

// Same decode the package validator runs: weight and style come from the
// file name, never the manifest fields.
const FONT_FACE_NAME = /^(.+)-([a-z0-9]+)-(\d{3})-(normal|italic)\.woff2$/;

const decodeFace = (name: string): { weight: number; style: 'normal' | 'italic' } => {
	const match = name.match(FONT_FACE_NAME);
	if (match === null) {
		throw new Error(name + ': expected <family>-<subset>-<weight>-<style>.woff2');
	}
	return { weight: Number.parseInt(match[3], 10), style: match[4] as 'normal' | 'italic' };
};

function manifestEntry(meta: { family: string; license: string; npmVersion: string }, names: string[]): FontEntry {
	return {
		family: meta.family,
		role,
		licence: meta.license,
		licence_path: 'fonts/' + family + '/LICENSE',
		files: names
			.filter((name) => name.endsWith('.woff2'))
			.map((name) => ({
				path: 'fonts/' + family + '/' + name,
				sha256: sha256(join(fontsDir, name)),
				...decodeFace(name),
				first_screen: false,
			})),
	};
}

// Idempotence (D8): repairs and re-runs never re-fetch — a fonts dir with
// woff2 files and LICENSE answers from its recorded sidecar alone.
if (existsSync(fontsDir) && existsSync(licencePath) && readdirSync(fontsDir).some((name) => name.endsWith('.woff2'))) {
	const sidecar = JSON.parse(readFileSync(sidecarPath, 'utf8')) as { family: string; license: string; npmVersion: string };
	process.stdout.write(JSON.stringify(manifestEntry(sidecar, readdirSync(fontsDir).sort())) + '\n');
	process.exit(0);
}

async function fetchJson(url: string): Promise<unknown> {
	for (let attempt = 0; attempt < 2; attempt += 1) {
		const response = await fetch(url);
		if (response.ok) return response.json();
		const body = await response.text();
		if (attempt === 0) {
			console.error('warning: ' + url + ' returned ' + response.status + ', retrying once');
			continue;
		}
		throw new Error('fontsource ' + url + ': status ' + response.status + ': ' + body);
	}
	throw new Error('unreachable');
}

async function fetchBinary(url: string): Promise<ArrayBuffer> {
	for (let attempt = 0; attempt < 2; attempt += 1) {
		const response = await fetch(url);
		if (response.ok) return response.arrayBuffer();
		const body = await response.text();
		if (attempt === 0) {
			console.error('warning: ' + url + ' returned ' + response.status + ', retrying once');
			continue;
		}
		throw new Error('fontsource ' + url + ': status ' + response.status + ': ' + body);
	}
	throw new Error('unreachable');
}

const meta = (fixturesDir !== undefined
	? (JSON.parse(readFileSync(join(fixturesDir, 'fontsource-' + family + '.json'), 'utf8')) as FontsourceMeta)
	: ((await fetchJson('https://api.fontsource.org/v1/fonts/' + family)) as FontsourceMeta));

if (!OPEN_LICENCES.has(meta.license)) {
	console.error('refused: ' + family + ' carries licence ' + meta.license + ' (open licences: ' + [...OPEN_LICENCES].join(', ') + ')');
	process.exit(1);
}

mkdirSync(fontsDir, { recursive: true });
const written: string[] = [];
if (fixturesDir !== undefined) {
	for (const name of readdirSync(fixturesDir).filter((name) => name.startsWith(family + '-') && name.endsWith('.woff2'))) {
		copyFileSync(join(fixturesDir, name), join(fontsDir, name));
		written.push(name);
	}
	copyFileSync(join(fixturesDir, family + '-license.txt'), licencePath);
} else {
	for (const weight of meta.weights) {
		for (const style of meta.styles) {
			const name = family + '-' + meta.defSubset + '-' + weight + '-' + style + '.woff2';
			const url = 'https://cdn.jsdelivr.net/npm/@fontsource/' + family + '@' + meta.npmVersion + '/files/' + name;
			writeFileSync(join(fontsDir, name), Buffer.from(await fetchBinary(url)));
			written.push(name);
		}
	}
	const licenceUrl = 'https://cdn.jsdelivr.net/npm/@fontsource/' + family + '@' + meta.npmVersion + '/LICENSE';
	writeFileSync(licencePath, Buffer.from(await fetchBinary(licenceUrl)));
}
writeFileSync(sidecarPath, JSON.stringify({ family: meta.family, license: meta.license, npmVersion: meta.npmVersion }) + '\n');
process.stdout.write(JSON.stringify(manifestEntry(meta, written.sort())) + '\n');
