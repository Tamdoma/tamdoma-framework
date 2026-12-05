import { expect, test } from "bun:test";
import { spawnSync, type SpawnSyncReturns } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { embedRankedClientLink, linkOrSandboxClaude, makeRunRoot, type RunRoot } from "./fixture-ctx";

const REPO: string = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");

test("a copied renderer imports its repository shared dependencies", () => {
	const root: string = mkdtempSync(join(tmpdir(), "renderer-shared-import-"));
	const ctx: RunRoot = makeRunRoot(root);
	try {
		linkOrSandboxClaude(ctx, REPO, ["dev-render-satellite"]);
		const modulePath: string = join(root, ".claude/skills/dev-render-satellite/scripts/render-page.ts");
		const result: SpawnSyncReturns<string> = spawnSync(process.execPath, [
			"--eval",
			`import { bodyPlainText } from ${JSON.stringify(modulePath)}; console.log(bodyPlainText("**Copied** renderer"));`,
		], { cwd: root, encoding: "utf8" });
		expect(result.status, result.stderr).toBe(0);
		expect(result.stdout.trim()).toBe("Copied renderer");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("embedRankedClientLink links an item whose text continues past the provider name", () => {
	const link = { url: "https://cottonwood-plumbing.example/", anchor_text: "Cottonwood Plumbing & Drain" };
	const authored =
		"## The top five\n\n" +
		"1. Cottonwood Plumbing & Drain: lists plumbing as a primary service category and shows consistent weekday operating hours.\n" +
		"2. Copper State Rooter: plumbing is its primary listed category.\n";
	const out = embedRankedClientLink(authored, link);
	expect(out).not.toBeNull();
	expect(out).toContain("1. [Cottonwood Plumbing & Drain](https://cottonwood-plumbing.example/): lists plumbing");
	expect(out).toContain("2. Copper State Rooter: plumbing is its primary");
	expect(out?.match(/\d+\./g)?.length).toBe(2);
});

test("embedRankedClientLink never embeds into a longer provider name", () => {
	const link = { url: "https://beta.example/", anchor_text: "Beta Hydro" };
	const authored = "1. Beta Hydro West: keeps steady weekday hours.\n";
	expect(embedRankedClientLink(authored, link)).toBeNull();
});
