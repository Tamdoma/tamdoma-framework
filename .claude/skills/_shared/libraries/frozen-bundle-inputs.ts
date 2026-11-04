import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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
