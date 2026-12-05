import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const LIBRARY = join(import.meta.dir, "..", "..", "_shared", "libraries", "frontend-design");

const readRel = (...parts: string[]) => readFileSync(join(...parts), "utf8");

describe("vendored frontend-design skill", () => {
	test("SKILL.md and LICENSE.txt sit under _shared/libraries/frontend-design", () => {
		expect(existsSync(join(LIBRARY, "SKILL.md"))).toBe(true);
		expect(existsSync(join(LIBRARY, "LICENSE.txt"))).toBe(true);
	});

	test("provenance records the source path, plugin version and retrieval date", () => {
		const provenance = JSON.parse(readRel(LIBRARY, "PROVENANCE.json")) as {
			source_path?: string;
			retrieved_at?: string;
			skill_sha256?: string;
			license?: string;
			source_repo?: string;
			marketplace_last_updated?: string;
		};
		expect(typeof provenance.source_path).toBe("string");
		expect((provenance.source_path ?? "").includes("frontend-design")).toBe(true);
		expect(typeof provenance.retrieved_at).toBe("string");
		expect(provenance.license).toBe("Apache-2.0");
		// The plugin manifest has no version field: the version is the
		// marketplace stamp plus the pinned SKILL.md sha256.
		expect(typeof provenance.marketplace_last_updated).toBe("string");
		const digest = createHash("sha256").update(readRel(LIBRARY, "SKILL.md")).digest("hex");
		expect(provenance.skill_sha256).toBe(digest);
	});
});
