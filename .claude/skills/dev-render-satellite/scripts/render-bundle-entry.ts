#!/usr/bin/env bun

/**
 * Bundle entry for frozen renderers/<version>/render.js. Reads a RenderRequest
 * JSON file, runs production steps 1, 3 and 4 (site-dist.ts), prints one JSON
 * line on stdout. Halts print one JSON line {code, message} on stderr and exit 1.
 *
 * Bootstrap modules read shipped data via cwd-relative .claude/ paths, so the
 * process moves into the frozen asset root before importing the pipeline.
 */

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

interface RenderRequest {
	mode?: "render" | "prepare";
	site_root: string;
	site_id: string;
	site_url: string;
	seed: string;
}

async function main(): Promise<number> {
	const requestPath = process.argv[2];
	if (requestPath === undefined) {
		process.stderr.write(
			`${JSON.stringify({ code: "RENDER_REQUEST_MISSING", message: "usage: render.js <request_path>" })}\n`,
		);
		return 1;
	}
	const bundleDir = dirname(fileURLToPath(import.meta.url));
	process.chdir(join(bundleDir, "assets"));
	const { prepareSiteDist, renderSiteDist } = await import("./site-dist");
	const request = JSON.parse(
		await Bun.file(requestPath).text(),
	) as RenderRequest;
	if (request.mode === "prepare") {
		const prepared = await prepareSiteDist({
			siteId: request.site_id,
			siteRoot: request.site_root,
		});
		process.stdout.write(
			`${JSON.stringify({ renderer_version: prepared.rendererVersion, written: prepared.written })}\n`,
		);
		return 0;
	}
	const { written, rendererVersion } = await renderSiteDist({
		siteId: request.site_id,
		siteRoot: request.site_root,
		siteUrl: request.site_url,
		seed: request.seed,
	});
	process.stdout.write(
		`${JSON.stringify({ renderer_version: rendererVersion, written })}\n`,
	);
	return 0;
}

try {
	process.exitCode = await main();
} catch (error) {
	const code =
		typeof (error as { code?: unknown }).code === "string"
			? (error as { code: string }).code
			: "RENDER_FAILED";
	process.stderr.write(
		`${JSON.stringify({ code, message: (error as Error).message })}\n`,
	);
	process.exitCode = 1;
}
