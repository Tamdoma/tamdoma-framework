import { expect, test } from "bun:test";
import { execFileSync, spawnSync, type SpawnSyncReturns } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const REPO: string = resolve(import.meta.dir, "../../../..");
const SKILL: string = ".claude/skills/dev-render-satellite";

test("an ignored freeze output can be corrected and retried without a partial freeze", () => {
	const root: string = mkdtempSync(join(tmpdir(), "freeze-retry-"));
	try {
		const archive: string = join(root, "source.tar");
		execFileSync("git", ["archive", "--output", archive, "HEAD"], { cwd: REPO });
		execFileSync("tar", ["-xf", archive, "-C", root]);
		symlinkSync(join(REPO, "node_modules"), join(root, "node_modules"), "dir");
		execFileSync("git", ["init", "-q"], { cwd: root });
		copyFileSync(join(REPO, SKILL, "scripts/freeze-renderer.ts"), join(root, SKILL, "scripts/freeze-renderer.ts"));
		const renderer: string = join(root, SKILL, "scripts/render-sites.ts");
		writeFileSync(renderer, readFileSync(join(REPO, SKILL, "scripts/render-sites.ts"), "utf8")
			.replace(/RENDERER_VERSION = "[^"]+"/, 'RENDERER_VERSION = "1.7.99"'));
		const exclude: string = join(root, ".git/info/exclude");
		writeFileSync(exclude, "seo/\n");
		const freeze = (): SpawnSyncReturns<string> => spawnSync(process.execPath, [join(SKILL, "scripts/freeze-renderer.ts")], {
			cwd: root,
			encoding: "utf8",
			timeout: 90_000,
		});
		// The 90s subprocess timeout bounds each real freeze call; the outer
		// test budget must exceed three calls plus the repo archive/extract
		// under merge-suite parallelism (observed 129-142s wall on red runs,
		// vs 104-129s for the same passing subprocess work).
		const blocked: SpawnSyncReturns<string> = freeze();
		expect(blocked.status).toBe(1);
		expect(blocked.stderr).toContain("FREEZE_IGNORED_FILES");
		const bundle: string = join(root, SKILL, "renderers/1.7.99/render.js");
		expect(existsSync(bundle)).toBe(false);
		writeFileSync(exclude, "");
		const retried: SpawnSyncReturns<string> = freeze();
		expect(retried.status, retried.stderr).toBe(0);
		expect(existsSync(join(root, SKILL, "test/fixtures/renderer-expectations/1.7.99.json"))).toBe(true);
		const frozen: string = readFileSync(bundle, "utf8");
		const repeated: SpawnSyncReturns<string> = freeze();
		expect(repeated.status).toBe(1);
		expect(repeated.stderr).toContain("RENDERER_VERSION_FROZEN");
		expect(readFileSync(bundle, "utf8")).toBe(frozen);
	} finally {
		rmSync(root, { recursive: true, force: true });
		expect(existsSync(root)).toBe(false);
	}
}, 300_000);
