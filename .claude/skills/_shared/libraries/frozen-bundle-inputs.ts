/** Compatible-input staging for frozen renderer bundles. A frozen bundle
 * carries its era's persona schema and contact vocabulary; the live
 * generator keeps emitting the current contract, so a recorded site
 * re-rendered on an older bundle feeds it files it cannot parse. These
 * helpers shape the live inputs down to the bundle's era for the duration
 * of one render, leaving the untouched bytes so callers can restore them
 * after the bundle exits. Every field the bundle reads survives unchanged;
 * only fields it cannot parse are substituted. */

import {
	existsSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { join, sep } from "node:path";
import { SITE_PACKAGE_DIR } from "./site-design";

/** Top-level object literals of the bundled array literal opened at <open>. */
export function arrayEntries(src: string, open: number): string[] {
	const entries: string[] = [];
	let depth = 0;
	let entryStart = -1;
	for (let i = open; i < src.length; i++) {
		const ch = src[i];
		if (ch === "[" || ch === "{") {
			depth++;
			if (depth === 2 && ch === "{") entryStart = i;
			continue;
		}
		if (ch === "]" || ch === "}") {
			if (depth === 2 && ch === "}" && entryStart >= 0) {
				entries.push(src.slice(entryStart, i + 1));
				entryStart = -1;
			}
			depth--;
			if (depth === 0) break;
		}
	}
	return entries;
}

export interface ContactVocabulary {
	fieldProfiles: string[];
	layouts: string[];
	fields: Record<string, { id: string; label: string; type: string; required: boolean }[]>;
}

/** Contact vocabulary the frozen bundle can render, or null when it has none. */
export function contactVocabulary(rendererPath: string): ContactVocabulary | null {
	const src = readFileSync(rendererPath, "utf8");
	const profilesAt = src.indexOf("CONTACT_FIELD_PROFILES = [");
	if (profilesAt < 0) return null;
	const entries = arrayEntries(src, src.indexOf("[", profilesAt));
	const fields: ContactVocabulary["fields"] = {};
	for (const entry of entries) {
		const id = entry.match(/id:\s*"([^"]+)"/)?.[1];
		if (id === undefined)
			throw new Error(`unparsed contact profile in ${rendererPath}`);
		const fieldEntries = arrayEntries(entry, entry.indexOf("["));
		fields[id] = fieldEntries.map((fieldEntry) => {
			const get = (key: string): string => {
				const match = fieldEntry.match(new RegExp(`${key}:\\s*"([^"]+)"`));
				if (match === null)
					throw new Error(`unparsed contact field ${key} in ${rendererPath}`);
				return match[1] as string;
			};
			return {
				id: get("id"),
				label: get("label"),
				type: get("type"),
				required: /required:\s*true/.test(fieldEntry),
			};
		});
	}
	const layoutsLiteral =
		src.match(/CONTACT_LAYOUTS = \[([^\]]*)\]/)?.[1] ?? "";
	const layouts = [...layoutsLiteral.matchAll(/"([^"]+)"/g)].map(
		(match) => match[1] as string,
	);
	return { fieldProfiles: Object.keys(fields), layouts, fields };
}

/** Old frozen bundles validate personas against their own frozen schema; the
 * live generator emits newer persona versions. Stage a schema-shaped copy for
 * the render and restore the original bytes after: every field the bundle
 * reads (persona_id, business_name, brand_archetype) survives unchanged. */
export function stagePersonasFor(
	versionDir: string,
	siteRoots: string[],
): Map<string, string> {
	const schema = JSON.parse(
		readFileSync(
			join(
				versionDir,
				"assets",
				".claude/skills/arch-define-entity/data/persona.schema.json",
			),
			"utf8",
		),
	) as {
		properties: Record<
			string,
			{
				type?: string;
				const?: string;
				additionalProperties?: boolean;
				properties?: Record<string, unknown>;
			}
		>;
	};
	const originals = new Map<string, string>();
	for (const siteRoot of siteRoots) {
		const personaPath = join(siteRoot, "01-persona", "persona.json");
		originals.set(personaPath, readFileSync(personaPath, "utf8"));
		const persona = JSON.parse(readFileSync(personaPath, "utf8")) as Record<
			string,
			unknown
		>;
		const shaped = Object.fromEntries(
			Object.entries(persona).filter(
				([key]) => key in schema.properties,
			),
		);
		// Closed nested objects (editorial_identity) drop fields the frozen
		// schema predates, the same way the top level does: live personas
		// carry about_title, old bundles reject it.
		for (const [key, subschema] of Object.entries(schema.properties)) {
			if (
				subschema.type !== "object" ||
				subschema.additionalProperties !== false
			)
				continue;
			const value = shaped[key];
			if (
				value === null ||
				typeof value !== "object" ||
				Array.isArray(value)
			) {
				delete shaped[key];
				continue;
			}
			shaped[key] = Object.fromEntries(
				Object.entries(value).filter(
					([nestedKey]) => nestedKey in (subschema.properties ?? {}),
				),
			);
		}
		shaped._schema_version = schema.properties._schema_version.const;
		writeFileSync(personaPath, JSON.stringify(shaped, null, "\t") + "\n");
	}
	return originals;
}

/** Contact form markup matching one vocabulary field profile: every field
 * the profile declares, no others, so the staged pair's template passes the
 * bundle's SITE_PACKAGE_CONTACT_FORM rule. */
export function contactTemplateFor(
	profile: string,
	vocabulary: ContactVocabulary,
): string {
	const fields = vocabulary.fields[profile];
	if (fields === undefined)
		throw new Error(`contact profile ${profile} not in bundle vocabulary`);
	const inputs = fields
		.map((field) =>
			field.type === "textarea"
				? `<label>${field.label} <textarea name="${field.id}"${field.required ? " required" : ""}></textarea></label>`
				: `<label>${field.label} <input name="${field.id}" type="${field.type}"${field.required ? " required" : ""}></label>`,
		)
		.join("");
	return `<main>{{page.title}}{{{body}}}<form>${inputs}</form></main>\n`;
}

/** Bundle-era packages validated the template against a fixed
 * name/email/message form. */
export const FIXED_CONTACT_TEMPLATE =
	'<main>{{page.title}}{{{body}}}<form><label>Name <input name="name" type="text" required></label><label>Email <input name="email" type="email" required></label><label>Message <textarea name="message" required></textarea></label></form></main>\n';

/** Old frozen bundles know only the contact profiles and layouts their own
 * vocabulary snapshot shipped; the live generator draws from a wider pool.
 * Substitute a pair the bundle can render (and the sitemap page's pair, so
 * the package validator sees a consistent pair) and stage a matching
 * template; restore the original bytes after. */
export function stageContactPairFor(
	versionDir: string,
	siteRoot: string,
	bundlePath: string,
): Map<string, string> {
	const originals = new Map<string, string>();
	const vocabulary = contactVocabulary(bundlePath);
	const templatePath = join(
		siteRoot,
		SITE_PACKAGE_DIR,
		"templates",
		"contact.html",
	);
	if (vocabulary === null) {
		// The bundle predates the contact profile contract entirely: it
		// validates the template against the fixed form.
		if (existsSync(templatePath)) {
			originals.set(templatePath, readFileSync(templatePath, "utf8"));
			writeFileSync(templatePath, FIXED_CONTACT_TEMPLATE);
		}
		return originals;
	}
	const sitemapPath = join(siteRoot, "03-ia", "sitemap.json");
	const sitemap = JSON.parse(readFileSync(sitemapPath, "utf8")) as {
		pages: Array<Record<string, unknown>>;
	};
	const contact = sitemap.pages.find(
		(page) => page.page_kind === "contact",
	);
	if (contact === undefined) return originals;
	const pair = contact.contact_pair as
		| { field_profile: string; layout: string }
		| undefined;
	if (pair === undefined) return originals;
	const fieldProfile = vocabulary.fieldProfiles.includes(pair.field_profile)
		? pair.field_profile
		: "minimal";
	const layout = vocabulary.layouts.includes(pair.layout)
		? pair.layout
		: (vocabulary.layouts[0] as string);
	if (fieldProfile === pair.field_profile && layout === pair.layout) {
		return originals;
	}
	originals.set(sitemapPath, readFileSync(sitemapPath, "utf8"));
	contact.contact_pair = { field_profile: fieldProfile, layout };
	writeFileSync(sitemapPath, JSON.stringify(sitemap, null, "\t") + "\n");
	const briefPath = join(
		siteRoot,
		"04-content",
		"briefs",
		`${contact.slug}.json`,
	);
	if (existsSync(briefPath)) {
		const brief = JSON.parse(readFileSync(briefPath, "utf8")) as Record<
			string,
			unknown
		>;
		if (brief.contact_pair !== undefined) {
			originals.set(briefPath, readFileSync(briefPath, "utf8"));
			writeFileSync(
				briefPath,
				JSON.stringify(
					{ ...brief, contact_pair: { field_profile: fieldProfile, layout } },
					null,
					"\t",
				) + "\n",
			);
		}
	}
	// A staged template matching the staged pair: the committed package
	// template answers the recorded profile the bundle cannot render.
	if (existsSync(templatePath)) {
		originals.set(templatePath, readFileSync(templatePath, "utf8"));
		writeFileSync(
			templatePath,
			contactTemplateFor(fieldProfile, vocabulary),
		);
	}
	return originals;
}
