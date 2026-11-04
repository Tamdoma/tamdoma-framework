/**
 * Persona text-bound contract at the renderer boundary: the frozen default
 * bundle validates 01-persona/persona.json against its own copied schema
 * (assertSchema -> PERSONA_SCHEMA_DRIFT). Removing maxLength on
 * tone_of_voice/writing_instructions means a long-input persona renders;
 * the surviving minLength still halts; a frozen copy with a cap restored
 * halts on the long persona.
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generatePersona } from "../../arch-define-entity/scripts/generate-persona";
import { skillPoolPaths } from "../../../workspaces/seo/satellite-network/lib/pool-paths";

import {
	buildFixtureSites,
	copyTree,
	fixtureSiteUrl,
	linkOrSandboxClaude,
	makeRunRoot,
	readJson,
	siteRootOf,
	writeJson,
} from "./fixture-ctx";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(HERE, "..");
const REPO = resolve(SKILL_DIR, "..", "..", "..");
const RUN_ROOT = mkdtempSync(join(tmpdir(), "persona-bounds-"));
// The persona-bound contract lives on the frozen pooled bundle: RENDERER_VERSION
// is 1.12.0 (the package line) and its bundle renders no pooled-era fixture, so
// the target is the newest renderers/ dir that still carries modules.json.
const POOLED_RENDERER = readdirSync(join(SKILL_DIR, "renderers"))
	.filter((name: string) => /^\d+\.\d+\.\d+$/.test(name) && existsSync(join(SKILL_DIR, "renderers", name, "modules.json")))
	.sort((a: string, b: string) => {
		const pa = a.split(".").map(Number);
		const pb = b.split(".").map(Number);
		for (let index = 0; index < 3; index += 1) {
			const diff = (pa[index] ?? 0) - (pb[index] ?? 0);
			if (diff !== 0) return diff;
		}
		return 0;
	})
	.pop() as string;
const VERSION_DIR = join(SKILL_DIR, "renderers", POOLED_RENDERER);
const SITE_ID = "site-1";

// Long inputs fill {niche}/{geography} into both templates: tone_of_voice
// renders past 200 and writing_instructions past 400.
const LONG_NICHE =
	"industrial-scale leak detection and subsurface pipeline repair for cold-climate commercial properties";
const LONG_GEOGRAPHY =
	"the greater metropolitan corridor between Duluth and the Twin Ports harbor district of northeastern Minnesota, extending along the north shore toward the inland lake communities and the older mining towns of the Iron Range";
const TONE_39 = "a".repeat(39);
const INSTRUCTIONS_79 = "w".repeat(79);

function renderRequestFile(siteRoot: string): string {
	const requestPath = join(siteRoot, "07-build", ".render-request.json");
	mkdirSync(dirname(requestPath), { recursive: true });
	writeFileSync(
		requestPath,
		JSON.stringify({
			site_root: siteRoot,
			site_id: SITE_ID,
			site_url: fixtureSiteUrl(SITE_ID),
			seed: "persona-bounds",
		}),
	);
	return requestPath;
}

interface RenderResult {
	status: number;
	stderr: string;
}

function render(versionDir: string, siteRoot: string): RenderResult {
	const requestPath = renderRequestFile(siteRoot);
	const proc = spawnSync("bun", [join(versionDir, "render.js"), requestPath], {
		encoding: "utf8",
	});
	return { status: proc.status ?? -1, stderr: proc.stderr };
}

function personaPath(siteRoot: string): string {
	return join(siteRoot, "01-persona", "persona.json");
}

/** Write persona.json and keep slot-plan.json's persona_id aligned.
 * The frozen bundle validates the persona against its own schema, so the
 * staged copy is shaped to it the way record-expectations stagePersonasFor
 * does — about_title drops on bundles that predate the field. The drift
 * cases restore the long fields afterward, so bound maxima still apply. */
function stagePersona(siteRoot: string, persona: Record<string, unknown>): void {
	const schema = readJson<{
		properties: Record<
			string,
			{
				type?: string;
				const?: string;
				additionalProperties?: boolean;
				properties?: Record<string, unknown>;
			}
		>;
	}>(
		join(
			VERSION_DIR,
			"assets",
			".claude/skills/arch-define-entity/data/persona.schema.json",
		),
	);
	const shaped = Object.fromEntries(
		Object.entries(persona).filter(([key]) => key in schema.properties),
	);
	for (const [key, subschema] of Object.entries(schema.properties)) {
		if (subschema.type !== "object" || subschema.additionalProperties !== false) continue;
		const value = shaped[key];
		if (value === null || typeof value !== "object" || Array.isArray(value)) {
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
	writeJson(personaPath(siteRoot), shaped);
	const planPath = join(siteRoot, "06-images", "slot-plan.json");
	if (existsSync(planPath)) {
		const plan = readJson<Record<string, unknown>>(planPath);
		plan.persona_id = persona.persona_id;
		writeJson(planPath, plan);
	}
}

interface LongPersona {
	persona: Record<string, unknown>;
	personaFile: string;
}

/**
 * The exact persona generatePersona would write for the long-input handoff.
 * The generator's own validatePersona is the enforcement point under test:
 * while the source schema still carries maxLength, composeLongPersona throws
 * persona_schema_invalid (that is the red this leaf removes). Once the caps
 * are gone it returns the persona that generatePersona writes to disk.
 */
function composeLongPersona(siteRoot: string): LongPersona {
	const personaFile = personaPath(siteRoot);
	generatePersona({
		$schema: "handoff-v1",
		inputs: {
			niche: LONG_NICHE,
			geography: LONG_GEOGRAPHY,
			site_type: "partner_business",
			seed: "persona-bounds-long",
			business_name_override: "Fixture Persona Bounds Business",
			archetype_blacklist: [],
			identity_blacklist: [],
			pool_paths: skillPoolPaths(LONG_NICHE, {
				city: "Duluth",
				region: "MN",
				country: "US",
			}),
		},
		outputs: {
			persona_path: personaFile,
			log_path: join(dirname(personaFile), "persona-log.json"),
		},
	});
	return { persona: readJson<Record<string, unknown>>(personaFile), personaFile };
}

describe("frozen renderer persona bounds", () => {
	beforeAll(async () => {
		const ctx = makeRunRoot(RUN_ROOT);
		linkOrSandboxClaude(ctx, REPO, null);
		await buildFixtureSites(ctx, REPO, [SITE_ID]);
	}, 300_000);

	test("long-input persona renders a site without PERSONA_SCHEMA_DRIFT", async () => {
		const ctx = makeRunRoot(RUN_ROOT);
		const siteRoot = siteRootOf(ctx, SITE_ID);
		const { persona } = composeLongPersona(siteRoot);
		stagePersona(siteRoot, persona);
		expect((persona.tone_of_voice as string).length).toBeGreaterThan(200);
		expect((persona.writing_instructions as string).length).toBeGreaterThan(
			400,
		);
		const result = render(VERSION_DIR, siteRoot);
		expect(result.stderr).not.toContain("PERSONA_SCHEMA_DRIFT");
		expect(result.status).toBe(0);
		expect(
			existsSync(join(siteRoot, "07-build", "dist", "index.html")),
		).toBe(true);
	}, 300_000);

	test("short tone_of_voice and writing_instructions still halt PERSONA_SCHEMA_DRIFT", async () => {
		const ctx = makeRunRoot(RUN_ROOT);
		const siteRoot = siteRootOf(ctx, SITE_ID);
		const persona = readJson<Record<string, unknown>>(personaPath(siteRoot));
		for (const [field, value] of [
			["tone_of_voice", TONE_39],
			["writing_instructions", INSTRUCTIONS_79],
		] as const) {
			stagePersona(siteRoot, { ...persona, [field]: value });
			const result = render(VERSION_DIR, siteRoot);
			expect(result.status).toBe(1);
			expect(result.stderr).toContain("PERSONA_SCHEMA_DRIFT");
			expect(result.stderr).toContain(field);
		}
		stagePersona(siteRoot, persona);
	}, 300_000);

	test("a frozen copy with one maxLength restored halts on the long persona", async () => {
		const ctx = makeRunRoot(RUN_ROOT);
		const siteRoot = siteRootOf(ctx, SITE_ID);
		const { persona } = composeLongPersona(siteRoot);
		stagePersona(siteRoot, persona);
		const breakDir = join(
			mkdtempSync(join(tmpdir(), "persona-bounds-break-")),
			POOLED_RENDERER,
		);
		copyTree(VERSION_DIR, breakDir);
		// Force the copied bundle through loadModel: a matched bootstrap stamp
		// skips the persona validation the restored cap must trip.
		rmSync(
			join(siteRoot, "06-images", ".bootstrap-stamp.json"),
			{ force: true },
		);
		const frozenSchemaPath = join(
			breakDir,
			"assets",
			".claude/skills/arch-define-entity/data/persona.schema.json",
		);
		const frozenSchema = readJson<{
			properties: Record<string, Record<string, unknown>>;
		}>(frozenSchemaPath);
		(frozenSchema.properties.tone_of_voice as Record<string, unknown>).maxLength = 200;
		writeJson(frozenSchemaPath, frozenSchema);
		const result = render(breakDir, siteRoot);
		expect(result.status).toBe(1);
		expect(result.stderr).toContain("PERSONA_SCHEMA_DRIFT");
	}, 300_000);
});
