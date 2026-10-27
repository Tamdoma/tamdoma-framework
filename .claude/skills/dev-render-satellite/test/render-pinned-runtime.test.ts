import { expect, test } from "bun:test";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { join, resolve } from "node:path";

const REPO: string = resolve(import.meta.dir, "..", "..", "..", "..");
const RENDER_SITES: string = join(REPO, ".claude/skills/dev-render-satellite/scripts/render-sites.ts");

test("renderer 1.12.0 accepts the repository's pinned Bun runtime", () => {
	const result: SpawnSyncReturns<string> = spawnSync(
		join(REPO, "node_modules/.bin/bun"),
		[
			"--eval",
			`import { versionDirFor } from ${JSON.stringify(RENDER_SITES)}; versionDirFor("1.12.0", "site-1");`,
		],
		{ cwd: REPO, encoding: "utf8" },
	);
	expect(result.status, result.stderr).toBe(0);
});
