/**
 * Shared run-root builder for dev-render-satellite tests. Materializes a
 * fixture network (real upstream producers), symlinks or selectively copies
 * .claude, and patches fixture schema authors for the unmodified audit.
 *
 * realRepo is the check-out root; runRoot may point at a sandboxed tree whose
 * .claude mixes symlinks (to realRepo) with copied skill dirs so tests can
 * inject renderer versions or mutate source without touching the checkout.
 */

import { createHash } from "node:crypto";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

export const NETWORK_ID = "fixture-network-2026-q1";
export const FROZEN = "2026-05-10T12:00:00.000Z";
export const FIXTURE_REL = join(
	".claude",
	"workspaces",
	"seo",
	"satellite-network",
	"test",
	"fixture-network",
);

export const sha256 = (input: string | Uint8Array): string =>
	createHash("sha256").update(input).digest("hex");

export const walk = (root: string, base = ""): string[] =>
	!existsSync(root)
		? []
		: readdirSync(root, { withFileTypes: true }).flatMap((e) => {
				const p = join(root, e.name);
				return e.isDirectory()
					? walk(p, join(base, e.name))
					: statSync(p).isFile()
						? [join(base, e.name)]
						: [];
			});

export const copyTree = (src: string, dst: string) => {
	for (const rel of walk(src)) {
		mkdirSync(dirname(join(dst, rel)), { recursive: true });
		copyFileSync(join(src, rel), join(dst, rel));
	}
};

export const readJson = <T>(p: string): T =>
	JSON.parse(readFileSync(p, "utf8")) as T;
export const writeJson = (p: string, v: unknown): void => {
	mkdirSync(dirname(p), { recursive: true });
	writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);
};

export interface RunRoot {
	runRoot: string;
	artifactRoot: string;
	controlRoot: string;
}

export const siteRootOf = (ctx: RunRoot, siteId: string) =>
	join(ctx.artifactRoot, siteId);

export function makeRunRoot(runRoot: string): RunRoot {
	const root = runRoot;
	return {
		runRoot: root,
		artifactRoot: join(root, "seo", "satellite-network", NETWORK_ID),
		controlRoot: join(
			root,
			".spec",
			"workspaces",
			"seo",
			"satellite-network",
			NETWORK_ID,
		),
	};
}

/**
 * Prepare runRoot: symlink .claude to realRepo, or when copiedSkills is given
 * build a hybrid .claude (symlinks for everything except the named skills and
 * their parents, which are real copies a test may mutate or inject into).
 */
export function linkOrSandboxClaude(
	ctx: RunRoot,
	realRepo: string,
	copiedSkills: string[] | null,
): void {
	const claudeTarget = join(realRepo, ".claude");
	const claudeLink = join(ctx.runRoot, ".claude");
	if (copiedSkills === null || copiedSkills.length === 0) {
		if (!existsSync(claudeLink)) symlinkSync(claudeTarget, claudeLink, "dir");
	} else if (!existsSync(claudeLink)) {
		mkdirSync(claudeLink, { recursive: true });
		for (const entry of readdirSync(claudeTarget, { withFileTypes: true })) {
			const linkPath = join(claudeLink, entry.name);
			if (entry.name === "skills") {
				mkdirSync(linkPath, { recursive: true });
				const skillsSrc = join(claudeTarget, "skills");
				for (const skill of readdirSync(skillsSrc)) {
					const dst = join(linkPath, skill);
					if (copiedSkills.includes(skill))
						copyTree(join(skillsSrc, skill), dst);
					else symlinkSync(join(skillsSrc, skill), dst, "dir");
				}
			} else {
				symlinkSync(
					join(claudeTarget, entry.name),
					linkPath,
					entry.isDirectory() ? "dir" : "file",
				);
			}
		}
	}
	const nmLink = join(ctx.runRoot, "node_modules");
	if (!existsSync(nmLink))
		symlinkSync(join(realRepo, "node_modules"), nmLink, "dir");
}

/** The renderer no longer rewrites JSON-LD authors; local_qa schema payloads get the expert as Person. */
export function patchLocalQaAuthors(
	ctx: RunRoot,
	siteIds: string[],
	config: Record<string, unknown>,
): void {
	const client = (config.client ?? {}) as {
		primary_site?: string;
		expert_name?: string;
	};
	if (
		typeof client.primary_site !== "string" ||
		typeof client.expert_name !== "string" ||
		client.expert_name.length === 0
	)
		return;
	const siteTypeById = new Map(
		(
			(config.sites ?? []) as Array<{ site_id?: string; site_type?: string }>
		).map((site) => [site.site_id, site.site_type]),
	);
	const patchNode = (node: unknown): void => {
		if (Array.isArray(node)) {
			for (const entry of node) patchNode(entry);
			return;
		}
		if (typeof node !== "object" || node === null) return;
		const record = node as Record<string, unknown>;
		if (
			record["@type"] === "Organization" &&
			record.url === client.primary_site &&
			record.sameAs === client.primary_site
		) {
			record["@type"] = "Person";
			record.name = client.expert_name;
		}
		for (const value of Object.values(record)) patchNode(value);
	};
	for (const siteId of siteIds) {
		if (siteTypeById.get(siteId) !== "local_qa") continue;
		const schemaPath = join(
			siteRootOf(ctx, siteId),
			"02-schema",
			"schema.json",
		);
		const schema = readJson<{
			pages?: Record<string, { payload?: unknown[] }>;
		}>(schemaPath);
		for (const page of Object.values(schema.pages ?? {}))
			patchNode(page.payload ?? []);
		writeJson(schemaPath, schema);
	}
}

/** Build the fixture site inputs under ctx (init, providers, pools, plan, weave). */
export async function buildFixtureSites(
	ctx: RunRoot,
	realRepo: string,
	siteIds: string[],
): Promise<void> {
	mkdirSync(ctx.controlRoot, { recursive: true });
	mkdirSync(ctx.artifactRoot, { recursive: true });
	copyFileSync(
		join(realRepo, FIXTURE_REL, "control", "satellite-network-config.json"),
		join(ctx.controlRoot, "satellite-network-config.json"),
	);
	copyTree(
		join(realRepo, FIXTURE_REL, "00-network"),
		join(ctx.artifactRoot, "00-network"),
	);
	process.env.CLAUDE_PROJECT_DIR = ctx.runRoot;
	process.env.TAMDOMA_TEST_SPEC_ROOT = join(ctx.runRoot, ".spec");
	process.chdir(ctx.runRoot);
	const upstream = await import(
		join(
			realRepo,
			".claude",
			"workspaces",
			"seo",
			"satellite-network",
			"test",
			"run-fixture-network.ts",
		)
	);
	const runCtx = {
		runRoot: ctx.runRoot,
		artifactRoot: ctx.artifactRoot,
		controlRoot: ctx.controlRoot,
		report: [],
	};
	await upstream.execNetworkInit(runCtx);
	await upstream.execProviderBuild(runCtx);
	await upstream.execPoolBuild(runCtx);
	await upstream.execNetworkPlan(runCtx);
	await upstream.execWeaveCopy(runCtx);
	const config = readJson<Record<string, unknown>>(
		join(ctx.controlRoot, "satellite-network-config.json"),
	);
	patchLocalQaAuthors(ctx, siteIds, config);
}

/** Deterministic site_url for expectation renders (no ledger lookup needed). */
export function fixtureSiteUrl(siteId: string): string {
	return `https://${siteId}.fixture.test`;
}
