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
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generatePersona } from "../../arch-define-entity/scripts/generate-persona";
import { skillPoolPaths } from "../../../workspaces/seo/satellite-network/lib/pool-paths";
import { RENDERER_VERSION } from "../scripts/render-sites";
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
const VERSION_DIR = join(SKILL_DIR, "renderers", RENDERER_VERSION);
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

/** Write persona.json and keep slot-plan.json's persona_id aligned. */
function stagePersona(siteRoot: string, persona: Record<string, unknown>): void {
	writeJson(personaPath(siteRoot), persona);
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
			RENDERER_VERSION,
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
