#!/usr/bin/env bun
/**
 * Photo gate CLI (plan D1-D5 gate half).
 *
 * For each affected site: resolve the renderer through the render-sites rule
 * (recorded build version, else RENDERER_VERSION), halt
 * PHOTO_RENDERER_UNSUPPORTED below the photo-capable version, create
 * 06-images/pages/<slug>/ drop folders for every sitemap slug except
 * thank_you / not_found / /404, write <networkRoot>/photo-request.md and print
 * the same operator message, then run the frozen bundle's prepare mode so
 * tokens, the variant assignment and the no-photo preview exist before any
 * placement input is consumed. A site resolving at or above the package
 * floor with no site-design package skips prepare entirely: it still gets
 * drop folders, photo-request.md and photos.json, but no render outputs.
 *
 * Reply input: "skip" or "done" with empty folders writes an empty photos.json
 * per site; "done" with placements validates the canned entries (ajv schema
 * plus the U1 entry/target validators) and writes per-site photos.json with
 * _content_hashes of each placed page body; "keep" runs the same validation
 * on the existing photos.json entries and re-records hashes for non-inline
 * placements, but a page holding an inline target whose recorded body hash
 * differs or is missing halts PHOTO_BODY_CHANGED naming site and page —
 * re-placement runs --reply done --placements. The gate never writes a
 * renderer pin or a build record.
 *
 * Usage:
 *   bun photo-gate.ts --network <id> [--sites a,b] [--reply done|skip|keep]
 *                     [--placements <json-path>] [--upgrade <json-path>]
 *
 * --placements reads a JSON array of {site_id, entries: PhotoEntry[]}; it is
 * refused alongside --reply keep because keep reads the existing photos.json.
 * --upgrade reads {to_version, site_ids[]} exactly like run-sites.ts: the
 * listed sites resolve to to_version and their assignments migrate in the
 * shared pre-pass before prepare runs.
 * Without --reply the gate prepares folders, the request and previews, prints
 * the operator message and exits 0.
 */

import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import {
	networkArtifactRoot,
	siteArtifactRoot,
} from "../../../workspaces/seo/satellite-network/lib/network-paths";
import { affectedSites } from "../../../workspaces/seo/satellite-network/lib/update-cycle";
import {
	readNetworkLedger,
	readSatelliteConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import {
	INLINE_TARGET_RE,
	PhotoHalt,
	type PhotoEntry,
	validatePhotoEntries,
} from "./photo-image";
import { loadSitemap } from "../../arch-differentiate-satellite-anatomy/scripts/sitemap-contract";
import { listPhotoTargets } from "./photo-targets";
import {
	PACKAGE_MIN_RENDERER,
	RENDERER_VERSION,
	RenderNetworkHalt,
	resolveRendererVersion,
	versionDirFor,
	versionLt,
} from "./render-sites";
import { hasSitePackage } from "../../_shared/libraries/site-design";
import {
	stageContactPairFor,
	stagePersonasFor,
} from "../../_shared/libraries/frozen-bundle-inputs";
import { prepareSiteDist, SiteRenderHalt } from "./site-dist";
import {
	ensureNetworkAssignments,
	VariantAssignmentHalt,
} from "./variant-assignment";
import {
	commitFavicon,
	commitPackageFavicon,
	FAVICON_MIN_VERSION,
	faviconRecordPath,
	planFavicons,
	verifyFaviconRecord,
	type FaviconVerification,
} from "./favicon-assign";

const SKILL_DIR = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);

/** Lowest frozen renderer that ships photo emission (plan D6). */
const PHOTO_MIN_VERSION = "1.2.0";

const NO_FOLDER_KINDS = new Set(["thank_you", "not_found"]);

export class PhotoGateHalt extends Error {
	constructor(
		public readonly code: string,
		public readonly siteId: string | null,
		message: string,
	) {
		super(message);
		this.name = "PhotoGateHalt";
	}
}

export interface PhotoGatePlacements {
	site_id: string;
	entries: PhotoEntry[];
}

export interface PhotoGateInput {
	network_id: string;
	reply?: "done" | "skip" | "keep";
	placements?: PhotoGatePlacements[];
	site_ids?: string[];
	renderer_upgrade?: { to_version: string; site_ids: string[] };
}

interface SitemapPageRow {
	slug: string;
	url_path: string;
	page_kind: string;
}

interface SitePlan {
	siteId: string;
	siteRoot: string;
	rendererVersion: string;
	slugs: string[]; // sitemap slugs that get drop folders
	slugToUrlPath: Map<string, string>;
}

export interface PhotoGateResult {
	status: "awaiting_reply" | "completed";
	requestPath: string;
	folders: string[];
	written: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

function readSitemapRows(siteRoot: string): SitemapPageRow[] {
	return loadSitemap(path.join(siteRoot, "03-ia", "sitemap.json")).pages;
}

const FM_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/;
const SLUG_RE = /^slug:\s*"?([^"\n]+?)"?\s*$/m;

/** Post-frontmatter body per slug, the content photos.json hashes record. */
function pageBodiesBySlug(siteRoot: string): Map<string, string> {
	const pagesDir = path.join(siteRoot, "04-content", "pages");
	const map = new Map<string, string>();
	if (!existsSync(pagesDir)) return map;
	for (const file of readdirSync(pagesDir)) {
		if (!file.endsWith(".md")) continue;
		const match = readFileSync(path.join(pagesDir, file), "utf8").match(FM_RE);
		if (match === null) continue;
		const slug = (match[1] as string).match(SLUG_RE)?.[1];
		if (typeof slug === "string") map.set(slug, match[2] as string);
	}
	return map;
}

interface PhotosDoc {
	_schema_version: "1.0.0";
	entries: PhotoEntry[];
	_content_hashes: Record<string, string>;
}

let photosValidator:
	| { path: string; mtimeMs: number; size: number; validate: ValidateFunction }
	| null = null;

function photosSchemaValidator(): ValidateFunction {
	const schemaPath = path.join(SKILL_DIR, "schemas", "photos.schema.json");
	const { mtimeMs, size } = statSync(schemaPath);
	if (
		!photosValidator ||
		photosValidator.path !== schemaPath ||
		photosValidator.mtimeMs !== mtimeMs ||
		photosValidator.size !== size
	) {
		photosValidator = {
			path: schemaPath,
			mtimeMs,
			size,
			validate: new Ajv2020({ allErrors: true, strict: false }).compile(
				JSON.parse(readFileSync(schemaPath, "utf8")) as object,
			),
		};
	}
	return photosValidator.validate;
}

/** The frozen bundle's prepare mode for one site (plan D4). */
function prepareSite(plan: SitePlan): string[] {
	const requestPath = path.join(
		plan.siteRoot,
		"07-build",
		".photo-prepare-request.json",
	);
	mkdirSync(path.dirname(requestPath), { recursive: true });
	writeFileSync(
		requestPath,
		JSON.stringify({
			mode: "prepare",
			site_root: plan.siteRoot,
			site_id: plan.siteId,
		}),
	);
	let version: ReturnType<typeof versionDirFor>;
	try {
		version = versionDirFor(plan.rendererVersion, plan.siteId);
	} catch (error) {
		if (error instanceof RenderNetworkHalt) {
			throw new PhotoGateHalt(error.code, plan.siteId, error.message);
		}
		throw error;
	}
	// Prepare feeds the bundle the same era-shaped inputs the render
	// staging uses; restored before any placement input is consumed.
	const personaOriginals = stagePersonasFor(version.dir, [plan.siteRoot]);
	const contactOriginals = stageContactPairFor(
		version.dir,
		plan.siteRoot,
		version.bundlePath,
	);
	try {
		const proc = spawnSync("bun", [version.bundlePath, requestPath], {
			encoding: "utf8",
		});
		if (proc.status !== 0) {
			let code = "RENDER_FAILED";
			let message = proc.stderr.trim();
			try {
				const parsed = JSON.parse(
					proc.stderr.trim().split("\n").pop() ?? "",
				) as { code?: string; message?: string };
				if (typeof parsed.code === "string") code = parsed.code;
				if (typeof parsed.message === "string") message = parsed.message;
			} catch {
				// non-JSON stderr: surface raw text
			}
			throw new PhotoGateHalt(code, plan.siteId, message);
		}
		const line = proc.stdout.trim().split("\n").pop() ?? "";
		const out = JSON.parse(line) as { written?: unknown };
		return Array.isArray(out.written) ? (out.written as string[]) : [];
	} finally {
		rmSync(requestPath, { force: true });
		for (const [personaPath, raw] of personaOriginals) {
			writeFileSync(personaPath, raw);
		}
		for (const [stagedPath, raw] of contactOriginals) {
			writeFileSync(stagedPath, raw);
		}
	}
}

function requestMessage(plans: SitePlan[]): { text: string; folders: string[] } {
	const folders = plans.flatMap((plan) =>
		plan.slugs.map((slug) =>
			path.join(plan.siteRoot, "06-images", "pages", slug),
		),
	);
	const text =
		[
			"# Photo request",
			"",
			"Drop JPEG or WebP photos for each site into these folders (one per page):",
			"",
			...folders.map((folder) => `- ${folder}`),
			"",
			"Supplying photos is optional, but layouts look better and more varied with real photos.",
			'Reply "done" when photos are in place, "skip" to build without photos, or "keep" to confirm existing placements after edited page bodies.',
			"",
		].join("\n");
	return { text, folders };
}

/** Parse one canned placements element into a validated group. */
function parsePlacementGroup(value: unknown): PhotoGatePlacements {
	if (
		!isRecord(value) ||
		typeof value.site_id !== "string" ||
		!Array.isArray(value.entries)
	) {
		throw new PhotoGateHalt(
			"PHOTO_PLACEMENT_INVALID",
			null,
			"placements entries must be {site_id, entries[]}",
		);
	}
	return { site_id: value.site_id, entries: value.entries as PhotoEntry[] };
}

/** Validate the canned placements for one site and build its photos.json doc. */
function buildPhotosDoc(
	plan: SitePlan,
	entries: PhotoEntry[],
	validate: ReturnType<typeof photosSchemaValidator>,
): PhotosDoc {
	const doc: PhotosDoc = {
		_schema_version: "1.0.0",
		entries,
		_content_hashes: {},
	};
	if (!validate(doc)) {
		const findings = (validate.errors ?? [])
			.map((error) => `${error.instancePath || "/"} ${error.message}`)
			.join(", ");
		throw new PhotoGateHalt(
			"PHOTO_PLACEMENT_INVALID",
			plan.siteId,
			`site ${plan.siteId} placements: ${findings}`,
		);
	}
	if (entries.length === 0) return doc;
	const bodies = pageBodiesBySlug(plan.siteRoot);
	const byPage = new Map<string, PhotoEntry[]>();
	for (const entry of entries) {
		if (!plan.slugToUrlPath.has(entry.page) || !bodies.has(entry.page)) {
			throw new PhotoGateHalt(
				"PHOTO_TARGET_UNRESOLVED",
				plan.siteId,
				`site ${plan.siteId} page ${entry.page} photo ${entry.file}: slug is not in the sitemap`,
			);
		}
		const list = byPage.get(entry.page) ?? [];
		list.push(entry);
		byPage.set(entry.page, list);
	}
	for (const [slug, pageEntries] of byPage) {
		const photoDir = path.join(plan.siteRoot, "06-images", "pages", slug);
		const fileBytes = (name: string): Uint8Array | null => {
			const filePath = path.join(photoDir, name);
			const relative = path.relative(photoDir, filePath);
			if (
				relative.startsWith("..") ||
				path.isAbsolute(relative) ||
				!existsSync(filePath)
			)
				return null;
			return readFileSync(filePath);
		};
		try {
			validatePhotoEntries(pageEntries, listPhotoTargets(plan.siteRoot, slug), {
				siteId: plan.siteId,
				page: plan.slugToUrlPath.get(slug) ?? slug,
				file: fileBytes,
			});
		} catch (error) {
			if (error instanceof PhotoHalt) {
				throw new PhotoGateHalt(error.code, plan.siteId, error.message);
			}
			throw error;
		}
		doc._content_hashes[slug] = sha256Hex(bodies.get(slug) ?? "");
	}
	return doc;
}

/** A site's existing photos.json: placed entries plus the body hashes
 * recorded beside them. Missing or unparseable is the empty set. */
function readExistingPhotos(siteRoot: string): {
	entries: PhotoEntry[];
	hashes: Record<string, string>;
} {
	const photosPath = path.join(siteRoot, "06-images", "photos.json");
	if (!existsSync(photosPath)) return { entries: [], hashes: {} };
	let existing: { entries?: unknown; _content_hashes?: unknown };
	try {
		existing = JSON.parse(readFileSync(photosPath, "utf8")) as {
			entries?: unknown;
			_content_hashes?: unknown;
		};
	} catch {
		return { entries: [], hashes: {} };
	}
	return {
		entries: Array.isArray(existing.entries)
			? (existing.entries as PhotoEntry[])
			: [],
		hashes: isRecord(existing._content_hashes)
			? (existing._content_hashes as Record<string, string>)
			: {},
	};
}

/** Entries a reply feeds buildPhotosDoc: done takes the canned group, keep
 * re-reads the site's existing photos.json (missing or unparseable is the
 * empty set), and every other reply clears. */
function replyEntries(
	reply: PhotoGateInput["reply"],
	plan: SitePlan,
	group: PhotoGatePlacements | undefined,
): PhotoEntry[] {
	if (reply === "done") return group?.entries ?? [];
	if (reply !== "keep") return [];
	return readExistingPhotos(plan.siteRoot).entries;
}

export async function runPhotoGate(
	input: PhotoGateInput,
): Promise<PhotoGateResult> {
	const config = await readSatelliteConfig(input.network_id);
	const ledger = await readNetworkLedger(input.network_id);
	const targets = input.site_ids ?? affectedSites(ledger, config);
	if (targets.length === 0) {
		throw new PhotoGateHalt(
			"NO_SITES",
			null,
			`no affected sites for network ${input.network_id}`,
		);
	}
	const configSiteIds = new Set(config.sites.map((site) => site.site_id));
	for (const siteId of targets) {
		if (!configSiteIds.has(siteId)) {
			throw new PhotoGateHalt(
				"CONFIG_SITE_MISSING",
				siteId,
				`site ${siteId} is not in the network config`,
			);
		}
	}
	const networkRoot = networkArtifactRoot(input.network_id);

	// Renderer support check runs before any folder exists (criterion 2).
	const plans: SitePlan[] = [];
	for (const siteId of targets) {
		const siteRoot = siteArtifactRoot(input.network_id, siteId);
		let rendererVersion: string;
		try {
			rendererVersion = await resolveRendererVersion({
				siteRoot,
				siteId,
				upgrade: input.renderer_upgrade,
			});
		} catch (error) {
			if (error instanceof RenderNetworkHalt) {
				throw new PhotoGateHalt(error.code, siteId, error.message);
			}
			throw error;
		}
		if (versionLt(rendererVersion, PHOTO_MIN_VERSION)) {
			throw new PhotoGateHalt(
				"PHOTO_RENDERER_UNSUPPORTED",
				siteId,
				`site ${siteId} resolved renderer ${rendererVersion} has no photo support; upgrade the site to ${RENDERER_VERSION} or newer`,
			);
		}
		const rows = readSitemapRows(siteRoot);
		const eligible = rows.filter(
			(row) => !NO_FOLDER_KINDS.has(row.page_kind) && row.url_path !== "/404",
		);
		plans.push({
			siteId,
			siteRoot,
			rendererVersion,
			slugs: eligible.map((row) => row.slug),
			slugToUrlPath: new Map(rows.map((row) => [row.slug, row.url_path])),
		});
	}

	// Shared network pre-pass before any folder or prepare write: variant
	// assignments exist, migrate and release duplicates here, so the bundle's
	// prepare mode only ever reads a version-correct file.
	try {
		await ensureNetworkAssignments({
			networkId: input.network_id,
			configSiteIds: config.sites.map((site) => site.site_id).sort(),
			siteRootFor: (siteId: string): string =>
				siteArtifactRoot(input.network_id, siteId),
			targets: plans
				.map((plan) => ({
					siteId: plan.siteId,
					siteRoot: plan.siteRoot,
					rendererVersion: plan.rendererVersion,
				})),
			upgrade: input.renderer_upgrade,
			currentVersion: RENDERER_VERSION,
		});
	} catch (error) {
		if (error instanceof VariantAssignmentHalt) {
			throw new PhotoGateHalt(error.code, null, error.message);
		}
		throw error;
	}

	// Favicon plan before any folder or preview write (header-mark): mark
	// assignments live on the network, so a fresh site's mark is allocated
	// once here and the per-site commit below writes its record and PNG
	// beside the preview pages.
	let faviconPlan: ReturnType<typeof planFavicons>;
	try {
		faviconPlan = planFavicons({
			networkId: input.network_id,
			config,
			ledger,
			targets: new Map(
				plans.map((plan) => [plan.siteId, plan.rendererVersion]),
			),
			favicon_reassign: [],
		});
	} catch (error) {
		if (error instanceof RenderNetworkHalt) {
			throw new PhotoGateHalt(error.code, error.siteId, error.message);
		}
		throw error;
	}

	const folders: string[] = [];
	for (const plan of plans) {
		for (const slug of plan.slugs) {
			const dir = path.join(plan.siteRoot, "06-images", "pages", slug);
			mkdirSync(dir, { recursive: true });
			folders.push(dir);
		}
	}
	const request = requestMessage(plans);
	const requestPath = path.join(networkRoot, "photo-request.md");
	writeFileSync(requestPath, request.text);
	process.stdout.write(request.text);

	// Bundle prepare per site before any placement input is consumed
	// (criterion 5): tokens, variant assignment and 06-images/preview exist.
	// A site resolving to a bundle below the favicon floor gets no favicon
	// verification or PNG commit: those bundles emit no favicon reference.
	const written: string[] = ["photo-request.md"];
	for (const plan of plans) {
		// Package sites prepare through the source pipeline and commit the
		// mark.svg favicon (renderer-package-cutover D7); the catalog plan
		// already skipped them.
		if (hasSitePackage(plan.siteRoot)) {
			try {
				const prepared = await prepareSiteDist({
					siteId: plan.siteId,
					siteRoot: plan.siteRoot,
					rendererVersion: plan.rendererVersion,
				});
				written.push(
					...prepared.written.map((rel) => `${plan.siteId}/${rel}`),
				);
			} catch (error) {
				if (error instanceof SiteRenderHalt) {
					throw new PhotoGateHalt(error.code, plan.siteId, error.message);
				}
				throw error;
			}
			const hadRecord = existsSync(faviconRecordPath(plan.siteRoot));
			try {
				const committed = await commitPackageFavicon({
					siteId: plan.siteId,
					siteRoot: plan.siteRoot,
					distDir: path.join(plan.siteRoot, "06-images"),
				});
				if (committed !== null) {
					written.push(`${plan.siteId}/06-images/favicon.png`);
					if (!hadRecord)
						written.push(`${plan.siteId}/07-build/favicon-assignment.json`);
				}
			} catch (error) {
				if (error instanceof RenderNetworkHalt) {
					throw new PhotoGateHalt(error.code, plan.siteId, error.message);
				}
				throw error;
			}
			continue;
		}
		// Package-era site without a package: folders, request and
		// photos.json only — no prepare, no favicon, no variant assignment.
		if (!versionLt(plan.rendererVersion, PACKAGE_MIN_RENDERER)) continue;
		if (versionLt(plan.rendererVersion, FAVICON_MIN_VERSION)) {
			written.push(
				...prepareSite(plan).map((rel) => `${plan.siteId}/${rel}`),
			);
			continue;
		}
		const favicon = faviconPlan.get(plan.siteId);
		let verified: FaviconVerification | null;
		try {
			verified = await verifyFaviconRecord({
				siteId: plan.siteId,
				siteRoot: plan.siteRoot,
				favicon,
			});
		} catch (error) {
			if (error instanceof RenderNetworkHalt) {
				throw new PhotoGateHalt(error.code, plan.siteId, error.message);
			}
			throw error;
		}
		written.push(
			...prepareSite(plan).map((rel) => `${plan.siteId}/${rel}`),
		);
		const hadRecord = existsSync(faviconRecordPath(plan.siteRoot));
		try {
			const committed = await commitFavicon({
				siteId: plan.siteId,
				siteRoot: plan.siteRoot,
				distDir: path.join(plan.siteRoot, "06-images"),
				favicon,
				verified,
			});
			if (committed !== null) {
				written.push(`${plan.siteId}/06-images/favicon.png`);
				if (!hadRecord)
					written.push(`${plan.siteId}/07-build/favicon-assignment.json`);
			}
		} catch (error) {
			if (error instanceof RenderNetworkHalt) {
				throw new PhotoGateHalt(error.code, plan.siteId, error.message);
			}
			throw error;
		}
	}

	if (input.reply === undefined) {
		return { status: "awaiting_reply", requestPath, folders, written };
	}

	const placements = (input.placements ?? []).map(parsePlacementGroup);
	const targetIds = new Set(plans.map((plan) => plan.siteId));
	for (const group of placements) {
		if (!targetIds.has(group.site_id)) {
			throw new PhotoGateHalt(
				"PHOTO_PLACEMENT_INVALID",
				group.site_id,
				`site ${group.site_id} is not an affected site of network ${input.network_id}`,
			);
		}
	}
	// A done reply omitting a site that already holds placements would erase
	// its photos.json, so halt before any doc is built or written.
	if (input.reply === "done") {
		for (const plan of plans) {
			if (placements.some((group) => group.site_id === plan.siteId)) continue;
			const photosPath = path.join(plan.siteRoot, "06-images", "photos.json");
			if (!existsSync(photosPath)) continue;
			let existing: { entries?: unknown };
			try {
				existing = JSON.parse(readFileSync(photosPath, "utf8")) as { entries?: unknown };
			} catch {
				continue; // a broken photos.json is replaced, not preserved
			}
			if (Array.isArray(existing.entries) && existing.entries.length > 0) {
				throw new PhotoGateHalt(
					"PHOTO_PLACEMENT_INVALID",
					plan.siteId,
					`site ${plan.siteId} has placed photos but no placements entry in this reply; include it or reply skip`,
				);
			}
		}
	}
	// Keep refuses before any photos.json write when a page holding an
	// inline placement has a changed or unrecorded body hash: the inline
	// target anchors to a body block, so its photo must be re-placed.
	if (input.reply === "keep") {
		const violations: Array<{ siteId: string; urlPath: string }> = [];
		for (const plan of plans) {
			const { entries, hashes } = readExistingPhotos(plan.siteRoot);
			const inlineSlugs = new Set(
				entries
					.filter((entry) => INLINE_TARGET_RE.test(entry.target))
					.map((entry) => entry.page),
			);
			if (inlineSlugs.size === 0) continue;
			const bodies = pageBodiesBySlug(plan.siteRoot);
			for (const slug of inlineSlugs) {
				if (hashes[slug] !== sha256Hex(bodies.get(slug) ?? "")) {
					violations.push({
						siteId: plan.siteId,
						urlPath: plan.slugToUrlPath.get(slug) ?? slug,
					});
				}
			}
		}
		if (violations.length > 0) {
			throw new PhotoGateHalt(
				"PHOTO_BODY_CHANGED",
				violations.at(0)?.siteId ?? null,
				violations
					.map(
						(violation) =>
							`site ${violation.siteId} page ${violation.urlPath}`,
					)
					.join(", ") +
					": re-place these photos with --reply done --placements",
			);
		}
	}
	const validate = photosSchemaValidator();
	const docs: Array<{ plan: SitePlan; doc: PhotosDoc }> = [];
	for (const plan of plans) {
		const group = placements.find((entry) => entry.site_id === plan.siteId);
		docs.push({
			plan,
			doc: buildPhotosDoc(
				plan,
				replyEntries(input.reply, plan, group),
				validate,
			),
		});
	}
	for (const { plan, doc } of docs) {
		const photosPath = path.join(plan.siteRoot, "06-images", "photos.json");
		writeFileSync(photosPath, JSON.stringify(doc, null, 2) + "\n");
		written.push(`${plan.siteId}/06-images/photos.json`);
		const bindingRepairPath: string = path.join(plan.siteRoot, "05-design-system", "site-design", "binding-repair.json");
		if (existsSync(bindingRepairPath)) {
			const repair: { missing: "copy" | "photo" | "design" } = JSON.parse(readFileSync(bindingRepairPath, "utf8"));
			if (repair.missing === "photo") {
				writeFileSync(bindingRepairPath, JSON.stringify({ ...repair, photo_gate_completed_at: new Date().toISOString() }, null, 2) + "\n");
				written.push(`${plan.siteId}/05-design-system/site-design/binding-repair.json`);
			}
		}
	}
	return { status: "completed", requestPath, folders, written };
}

// ---------- CLI ----------

interface CliArgs {
	networkId: string;
	siteIds?: string[];
	reply?: "done" | "skip" | "keep";
	placementsPath?: string;
	upgrade?: { to_version: string; site_ids: string[] };
}

function usage(): never {
	console.error(
		"usage: photo-gate.ts --network <id> [--sites a,b] [--reply done|skip|keep] " +
			"[--placements placements.json] [--upgrade file.json]",
	);
	process.exit(2);
}

function parseArgs(argv: string[]): CliArgs {
	const out: CliArgs = { networkId: "" };
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] as string;
		const next = (): string => {
			const value = argv[index + 1];
			if (value === undefined) usage();
			index += 1;
			return value;
		};
		if (arg === "--network") out.networkId = next();
		else if (arg === "--sites")
			out.siteIds = next()
				.split(",")
				.filter((id) => id.length > 0);
		else if (arg === "--reply") {
			const value = next();
			if (value !== "done" && value !== "skip" && value !== "keep") usage();
			out.reply = value;
		} else if (arg === "--placements") out.placementsPath = next();
		else if (arg === "--upgrade") {
			const file = next();
			if (!existsSync(file)) usage();
			const raw = JSON.parse(readFileSync(file, "utf8")) as {
				to_version?: string;
				site_ids?: string[];
			};
			if (typeof raw.to_version !== "string" || !Array.isArray(raw.site_ids))
				usage();
			out.upgrade = { to_version: raw.to_version, site_ids: raw.site_ids };
		} else usage();
	}
	if (out.networkId.length === 0) usage();
	if (out.reply === "keep" && out.placementsPath !== undefined) usage();
	return out;
}

async function main(): Promise<number> {
	const args = parseArgs(process.argv.slice(2));
	let placements: PhotoGatePlacements[] | undefined;
	if (args.placementsPath !== undefined) {
		if (!existsSync(args.placementsPath)) usage();
		placements = JSON.parse(
			readFileSync(args.placementsPath, "utf8"),
		) as PhotoGatePlacements[];
	}
	try {
		const result = await runPhotoGate({
			network_id: args.networkId,
			reply: args.reply,
			placements,
			site_ids: args.siteIds,
			renderer_upgrade: args.upgrade,
		});
		console.log(
			`photo-gate ${result.status}: ${result.folders.length} folders, ` +
				`${result.written.length} writes, request=${result.requestPath}`,
		);
		return 0;
	} catch (error) {
		if (error instanceof PhotoGateHalt) {
			console.error(
				`HALT ${error.code}${error.siteId === null ? "" : ` site=${error.siteId}`}: ${error.message}`,
			);
			return 1;
		}
		throw error;
	}
}

if (import.meta.main) {
	process.exitCode = await main();
}

