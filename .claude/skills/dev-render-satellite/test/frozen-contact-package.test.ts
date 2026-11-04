import { expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_PACKAGE_DIR } from "../../_shared/libraries/site-design";
import { runFrozenBundle, versionDirFor } from "../scripts/render-sites";

const REPO: string = resolve(fileURLToPath(new URL(".", import.meta.url)), "../../../..");
const CHAIN: string = ".claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain";

interface ContactPage {
	page_kind: string;
	slug: string;
	url_path: string;
}

for (const [revision, version] of [
	["c660cdb05e64008553943247b36b8910a64e7198", "1.12.0"],
	["1b0d7cb9f187cc10a3095fc7a18bb5de7fa53d70", "1.15.0"],
] as const) {
	test(`frozen ${version} preserves its compatible saved contact package`, async (): Promise<void> => {
		const root: string = mkdtempSync(join(tmpdir(), "frozen-contact-package-"));
		try {
			const archive: Buffer = execFileSync("git", [
				"archive", revision, `${CHAIN}/seed/sites/site-1`, `${CHAIN}/site-packages/site-1`,
			], { cwd: REPO });
			execFileSync("tar", ["-xf", "-", "-C", root], { input: archive });
			const siteRoot: string = join(root, CHAIN, "seed/sites/site-1");
			cpSync(join(root, CHAIN, "site-packages/site-1"), join(siteRoot, SITE_PACKAGE_DIR), { recursive: true });
			const sitemapPath: string = join(siteRoot, "03-ia/sitemap.json");
			const sitemap: { seed: string; pages: ContactPage[] } = JSON.parse(readFileSync(sitemapPath, "utf8"));
			const contact: ContactPage = sitemap.pages.find((page: ContactPage): boolean => page.page_kind === "contact") as ContactPage;
			const inputs: string[] = [
				sitemapPath,
				join(siteRoot, SITE_PACKAGE_DIR, "templates/contact.html"),
				join(siteRoot, "04-content/briefs", `${contact.slug}.json`),
				join(siteRoot, "01-persona/persona.json"),
			];
			const originals: string[] = inputs.map((file: string): string => readFileSync(file, "utf8"));
			const frozen: ReturnType<typeof versionDirFor> = versionDirFor(version, "site-1");
			const request: string = join(root, "native-render.json");
			writeFileSync(request, JSON.stringify({
				site_root: siteRoot, site_id: "site-1", site_url: "https://site-1.fixture.test", seed: sitemap.seed,
			}));
			execFileSync(process.execPath, [frozen.bundlePath, request]);
			const output: string = join(siteRoot, "07-build/dist", contact.url_path.slice(1), "index.html");
			const native: string = readFileSync(output, "utf8");
			await runFrozenBundle(version, frozen, "site-1", siteRoot, "https://site-1.fixture.test", sitemap.seed);
			expect(readFileSync(output, "utf8")).toBe(native);
			expect(inputs.map((file: string): string => readFileSync(file, "utf8"))).toEqual(originals);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	}, 30_000);
}
