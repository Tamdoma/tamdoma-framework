import { expect, test } from "bun:test";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { join, resolve } from "node:path";

const REPO: string = resolve(import.meta.dir, "..", "..", "..", "..");
const RENDER_SITES: string = join(REPO, ".claude/skills/dev-render-satellite/scripts/render-sites.ts");

test("RENDERER_VERSION's frozen bundle accepts the repository's pinned Bun runtime", () => {
	const result: SpawnSyncReturns<string> = spawnSync(
		join(REPO, "node_modules/.bin/bun"),
		[
			"--eval",
			`import { RENDERER_VERSION, versionDirFor } from ${JSON.stringify(RENDER_SITES)}; versionDirFor(RENDERER_VERSION, "site-1");`,
		],
		{ cwd: REPO, encoding: "utf8" },
	);
	expect(result.status, result.stderr).toBe(0);
});
