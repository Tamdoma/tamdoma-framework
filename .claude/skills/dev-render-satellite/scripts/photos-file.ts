// photos.json parsing and the hashed dist href, kept apart from site-dist.ts
// so the review records module reads photos without loading the renderer.
import { existsSync, readFileSync, statSync } from "node:fs";

/** Lowest frozen renderer that ships photo emission (plan D6 floor rule):
 * the photo gate refuses a site resolving below this version. */
export const PHOTO_MIN_VERSION = "1.2.0";

import path from "node:path";
import Ajv2020, { type ValidateFunction } from "ajv/dist/2020";
import { sha256 as sha256Hex } from "../../../hooks/infrastructure/hash-canonical";
import type { PhotoEntry } from "./photo-image";
import { SiteRenderHalt } from "./site-render-halt";

function halt(siteId: string, code: string, message: string): never {
	throw new SiteRenderHalt(code, siteId, message);
}

// The dist href an asset's bytes ship under; the photo verdict key
// (satellite-review-records photoInputKey) names a photo by the same rule.
export function hashedAssetHref(baseName: string, bytes: Buffer, ext: string): string {
	return `/assets/${baseName}.${sha256Hex(bytes).slice(0, 16)}.${ext}`;
}

const photosValidators = new Map<
	string,
	{ mtimeMs: number; size: number; validate: ValidateFunction }
>();

function photosValidator(schemaPath: string): ValidateFunction {
	const key = path.resolve(schemaPath);
	const schemaStat = statSync(schemaPath);
	let entry = photosValidators.get(key);
	if (
		!entry ||
		entry.mtimeMs !== schemaStat.mtimeMs ||
		entry.size !== schemaStat.size
	) {
		const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as object;
		// Fresh instance per schema version: photos.schema.json carries $id,
		// so recompiling a mutated file on a shared instance throws
		// "schema id already exists".
		const compiler = new Ajv2020({ allErrors: true, strict: false });
		entry = {
			mtimeMs: schemaStat.mtimeMs,
			size: schemaStat.size,
			validate: compiler.compile(schema),
		};
		photosValidators.set(key, entry);
	}
	return entry.validate;
}

export function loadPhotosFile(
	siteRoot: string,
	siteId: string,
): { entries: PhotoEntry[]; contentHashes: Record<string, string> } {
	const photosPath = path.join(siteRoot, "06-images", "photos.json");
	if (!existsSync(photosPath)) return { entries: [], contentHashes: {} };
	let raw: unknown;
	try {
		raw = JSON.parse(readFileSync(photosPath, "utf8"));
	} catch (error) {
		halt(
			siteId,
			"PHOTOS_SCHEMA_DRIFT",
			`site ${siteId}: unparseable photos.json: ${(error as Error).message}`,
		);
	}
	// Schema ships inside the frozen bundle assets; cwd is the asset root there
	// and the repo root in source, matching the bootstrap loader's layout.
	const schemaPath =
		".claude/skills/dev-render-satellite/schemas/photos.schema.json";
	const validate = photosValidator(schemaPath);
	if (!validate(raw)) {
		const findings = (validate.errors ?? [])
			.map((error) => `${error.instancePath || "/"} ${error.message}`)
			.join(", ");
		halt(
			siteId,
			"PHOTOS_SCHEMA_DRIFT",
			`site ${siteId} photos.json: ${findings}`,
		);
	}
	const doc = raw as {
		entries: PhotoEntry[];
		_content_hashes: Record<string, string>;
	};
	return { entries: doc.entries, contentHashes: doc._content_hashes };
}
