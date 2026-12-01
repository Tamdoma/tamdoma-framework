import { describe, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import {
	PAGE_KIND_BINDINGS,
	SITE_PACKAGE_RULES,
	parseSitePackage,
	type SitePackage,
} from "../../_shared/libraries/site-design";
import * as homepageDirections from "../scripts/check-homepage-directions";
import { checkSubroutines } from "../scripts/check-design-instructions";
import { writeHomeDisplay } from "../../dev-render-satellite/test/fixture-ctx";

const SCRIPT = join(import.meta.dir, "..", "scripts", "check-design-instructions.ts");
const SUBROUTINES = join(import.meta.dir, "..", "subroutines");

function run(args: string[]): { status: number; stdout: string; stderr: string } {
	const result = spawnSync("bun", [SCRIPT, ...args], { encoding: "utf8" });
	return {
		status: result.status ?? 1,
		stdout: result.stdout ?? "",
		stderr: result.stderr ?? "",
	};
}

const VALID_SPEC = `unit: site
site_id: site-1
industry: dental clinics
direction: mid-century editorial restraint with clinical precision
kinds:
  home: operatory-tour hero with calm instrumentation labels
  service: procedure explainer with numbered tray cards
sitemap_path: 03-ia/sitemap.json
chrome_path: 04-content/chrome.json
bodies_dir: 04-content/pages
home_display_path: 04-content/home-display.json
photos_path: 06-images/photos.json
site_root: /seo/satellite-network/net/site-1
output_dir: 05-design-system/site-design
cycle: 1
revision: 1
repairs_used: 0
repair_cycle_id: null
client_link_placement: rank
lockup: integrated
pinning: sticky
arrangements:
  home: grid
  service: two-column
constraint:
  rule_version: '1'
  heading:
    - { id: pt-sans, family: 'PT Sans' }
    - { id: unna, family: 'Unna' }
    - { id: shippori-mincho, family: 'Shippori Mincho' }
    - { id: gentium-book-plus, family: 'Gentium Book Plus' }
  body:
    - { id: yanone-kaffeesatz, family: 'Yanone Kaffeesatz' }
    - { id: ibm-plex-sans-kr, family: 'IBM Plex Sans KR' }
    - { id: koho, family: 'KoHo' }
    - { id: brawler, family: 'Brawler' }
  accent:
    hue_centre: 166
    hue_halfwidth: 15
    saturation_min: 35
`;

// The spec check refuses a key outside the declared set; a spec without
// arrangements must still pass (kind-arrangement-spread criterion 4 pins
// both halves).
const VALID_SPEC_PLAIN = VALID_SPEC.replace(/arrangements:[\s\S]*?(?=constraint:)/, "");

describe("check-design-instructions", () => {
	test("site-design.ts names every SITE_PACKAGE_ rule outside the rule statement inside SITE_PACKAGE_RULES", () => {
		// The agreement fails when either side changes alone: a new validator
		// literal not stated in the export is caught here; the designer sees
		// the export printed once by the context builder (see
		// site-package-rules-context.test.ts). The sweep excludes
		// the marked statement region itself — literals living only inside the
		// generator must not count as evidence the validator names them
		// (review-B F2).
		const source = readFileSync(join(import.meta.dir, "..", "..", "_shared", "libraries", "site-design.ts"), "utf8");
		const marked = source.match(/\/\/ --- site-package-rules begin ---[\s\S]*?\/\/ --- site-package-rules end ---/);
		expect(marked).not.toBeNull();
		const code = source.replace(marked![0], "");
		const literals = [...new Set([...code.matchAll(/\bSITE_PACKAGE_[A-Z_]+\b/g)].map((match) => match[0]))]
			.filter((literal) => literal !== "SITE_PACKAGE_RULES");
		for (const literal of literals) {
			expect(SITE_PACKAGE_RULES).toContain(literal);
		}
	});

	test("published generic, list and chrome bindings pass the real save check", (): void => {
		const rule: string = SITE_PACKAGE_RULES.split("\n").find((line: string): boolean => line.startsWith("SITE_PACKAGE_BINDING:"))!;
		const examples: { id: string; binding: string }[] = [...rule.matchAll(/\{{2,}([^{}]+)\}{2,}/g)]
			.map((match: RegExpExecArray): { id: string; binding: string } => ({ id: match[1], binding: match[0] }));
		const fixture: string = join(import.meta.dir, "../../../workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1");
		const saveCheck: string = join(import.meta.dir, "../../_shared/scripts/check-site-design.ts");
		const root: string = mkdtempSync(join(tmpdir(), "published-bindings-"));
		try {
			// network-design-draw: the save check resolves network_id from
			// this file at the artifact root (parent of each site root).
			writeFileSync(join(root, 'network.json'), JSON.stringify({ network_id: 'homepage-chain-2026-q4' }));
			for (const kind of ["home", "comparison", "chrome"]) {
				// The save check renders real page inputs through the build's
				// loader (B's F1), so stage the whole seeded site root — persona,
				// schema, sitemap, content and link plan — not a synthetic
				// sitemap.
				const siteRoot: string = join(root, kind);
				const seedSite: string = join(import.meta.dir, "../../../workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1");
				cpSync(seedSite, siteRoot, { recursive: true });
				const packageDir: string = join(siteRoot, "05-design-system/site-design");
				cpSync(fixture, packageDir, { recursive: true });
				writeHomeDisplay(siteRoot, "Published home " + kind);
				const manifestPath: string = join(packageDir, "manifest.json");
				const manifest: SitePackage = parseSitePackage(readFileSync(manifestPath, "utf8"));
				const templates: Record<string, string> = kind === "comparison"
					? { ...manifest.templates, comparison: "templates/comparison.html" }
					: manifest.templates;
				const bindings: { id: string; binding: string }[] = examples.filter(({ id }): boolean =>
					PAGE_KIND_BINDINGS[kind].text.includes(id) || PAGE_KIND_BINDINGS[kind].html.includes(id),
				);
				expect([...new Set(bindings.map(({ id }): string => id))].sort()).toEqual([
					...PAGE_KIND_BINDINGS[kind].text, ...PAGE_KIND_BINDINGS[kind].html,
				].sort());
				const target: string = kind === "chrome" ? manifest.chrome : templates[kind];
				// Render rules require a <main> on every template and each counted
				// binding exactly once; the rule line repeats shared ids across
				// sets, so write each published binding a single time inside it.
				const unique: string[] = [...new Set(bindings.map(({ binding }): string => binding))];
				const content: string = kind === "chrome"
					// The real render pass parses <body> out of chrome.html (B's F1)
					// and the audit's carrier check requires one surface+role class
					// covering every text element (review-A). {{{client_link}}} is
					// written inside its own block because the own-block rule
					// (footer-link-block) refuses a slot sharing one.
					? "<html><body class=\"bg-surface-base text-role-body\"><header>{{{nav}}}</header><footer><p>{{{client_link}}}</p></footer>" + unique.filter((b: string): boolean => b !== "{{{nav}}}" && b !== "{{{client_link}}}").join("") + "</body></html>"
					: "<main id=\"main\">" + unique.join("") + "</main>";
				writeFileSync(join(packageDir, target), content);
				writeFileSync(manifestPath, JSON.stringify({ ...manifest, templates }));
				const result: ReturnType<typeof spawnSync> = spawnSync("bun", [saveCheck, siteRoot], { encoding: "utf8", env: { ...process.env, SATELLITE_REVIEW_CAPTURE_STUB: '1' } });
				expect(result.status, String(result.stdout) + String(result.stderr)).toBe(0);
			}
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});

	test("a site or network-plan spec missing its constraint block is refused", () => {
		// network-design-draw criterion 3: every emitted site spec carries
		// the resolved constraint and every network-plan spec every config
		// site's constraints; the spec gate refuses either written without.
		const dir = mkdtempSync(join(tmpdir(), "design-spec-missing-"));
		try {
			const site = join(dir, "site.yaml");
			writeFileSync(site, VALID_SPEC.replace(/constraint:[\s\S]*$/, ""));
			const siteResult = run(["--spec", site]);
			expect(siteResult.status).toBe(1);
			expect(siteResult.stdout + siteResult.stderr).toContain("constraint");
			const plan = join(dir, "network-plan.yaml");
			writeFileSync(plan, [
				"unit: network-plan",
				"industry: dental clinics",
				"site_ids: [site-1]",
				"directions_path: 00-network/homepage-directions.json",
				"output: 00-network/homepage-directions.json",
				"network_root: /seo/satellite-network/net",
			].join("\n") + "\n");
			const planResult = run(["--spec", plan]);
			expect(planResult.status).toBe(1);
			expect(planResult.stdout + planResult.stderr).toContain("constraints");
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	test("the three subroutines carry the exported constraint rule and override text verbatim", async () => {
		// network-design-draw criterion 5: the writer-facing rule text is
		// authored once in the constraint module; a staged subroutine whose
		// rule text differs or whose override clause is missing must fail the
		// subroutine agreement while the committed files pass.
		const { SITE_DESIGN_CONSTRAINT_RULE, SITE_DESIGN_CONSTRAINT_OVERRIDE } = await import("../../_shared/libraries/site-design-constraint");
		const scannedPaths = ["units/site-design.md", "units/network-plan.md", "repairs/site-design-repair.md"];
		for (const rel of scannedPaths) {
			const content = readFileSync(join(SUBROUTINES, rel), "utf8");
			expect(content, rel + " carries the constraint rule verbatim").toContain(SITE_DESIGN_CONSTRAINT_RULE);
			expect(content, rel + " carries the override clause verbatim").toContain(SITE_DESIGN_CONSTRAINT_OVERRIDE);
		}
		const stage = (dir: string, mutate: (content: string) => string): void => {
			for (const rel of scannedPaths) {
				const source = readFileSync(join(SUBROUTINES, rel), "utf8");
				cpSync(join(SUBROUTINES, rel), join(dir, rel));
				writeFileSync(join(dir, rel), rel === "units/site-design.md" ? mutate(source) : source);
			}
		};
		const drifted = mkdtempSync(join(tmpdir(), "design-instructions-constraint-"));
		try {
			stage(drifted, (content) => content.replace(SITE_DESIGN_CONSTRAINT_RULE, SITE_DESIGN_CONSTRAINT_RULE.replace("drawn design constraint", "amended design constraint")));
			expect(checkSubroutines(drifted).length).toBeGreaterThan(0);
			stage(drifted, (content) => content.replace(SITE_DESIGN_CONSTRAINT_OVERRIDE, ""));
			expect(checkSubroutines(drifted).length).toBeGreaterThan(0);
			expect(checkSubroutines(SUBROUTINES)).toEqual([]);
		} finally {
			rmSync(drifted, { recursive: true, force: true });
		}
	});

	test("a spec file carrying only declared fields passes", () => {
		const dir = mkdtempSync(join(tmpdir(), "design-spec-"));
		const spec = join(dir, "site-1-spec.yaml");
		writeFileSync(spec, VALID_SPEC);
		const result = run(["--spec", spec]);
		expect(result.status).toBe(0);
	});

	test("a spec file with a forbidden undeclared field fails", () => {
		const dir = mkdtempSync(join(tmpdir(), "design-spec-"));
		const spec = join(dir, "site-1-spec.yaml");
		writeFileSync(spec, VALID_SPEC + "style_hints: [minimal grid, serif accent]\n");
		const result = run(["--spec", spec]);
		expect(result.status).toBe(1);
		expect(result.stdout + result.stderr).toContain("style_hints");
	});

	test("a spec carrying arrangements passes and the same spec without it also passes", () => {
		// kind-arrangement-spread criterion 4: `arrangements` is a declared
		// SITE_KEYS member beside lockup and pinning, so a spec design-prep
		// emits under the new directions shape is accepted; a spec that
		// pre-dates it is also accepted (older networks re-emit through the
		// plan repair before they reach this gate).
		const dir = mkdtempSync(join(tmpdir(), "design-spec-arr-"));
		try {
			const withArr = join(dir, "with-arr.yaml");
			writeFileSync(withArr, VALID_SPEC);
			expect(run(["--spec", withArr]).status).toBe(0);
			const without = join(dir, "without-arr.yaml");
			writeFileSync(without, VALID_SPEC_PLAIN);
			expect(run(["--spec", without]).status).toBe(0);
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	test("a rebind spec carrying repair.kind passes the spec gate", () => {
		// home-rebind-repair criterion 2: the spec names the repair family
		// through repair.kind; the gate must accept it and keep refusing
		// undeclared repair keys.
		const dir = mkdtempSync(join(tmpdir(), "design-spec-"));
		const spec = join(dir, "site-1-spec.yaml");
		writeFileSync(spec, VALID_SPEC + "repair:\n  kind: rebind\n  reasons:\n    - literal hero copy\n  revision: 4\n  repairs_used: 1\n");
		const result = run(["--spec", spec]);
		expect(result.status, result.stdout + result.stderr).toBe(0);
		const bad = join(dir, "site-2-spec.yaml");
		writeFileSync(bad, VALID_SPEC + "repair:\n  reasons: []\n  revision: 4\n  repairs_used: 1\n  note: rebind\n");
		const rejected = run(["--spec", bad]);
		expect(rejected.status).toBe(1);
		expect(rejected.stdout + rejected.stderr).toContain("note");
	});

	test("a redesign spec carrying declared redesign keys passes and an undeclared redesign key fails (redesign-carries-reason)", () => {
		const dir = mkdtempSync(join(tmpdir(), "design-spec-redesign-"));
		try {
			const spec = join(dir, "site-1-spec.yaml");
			writeFileSync(spec, VALID_SPEC + "redesign:\n  replaced_revision: 3\n  operator_reason: draw a new logo\n  gate_reasons:\n    - logo mirrors site-2\n");
			const result = run(["--spec", spec]);
			expect(result.status, result.stdout + result.stderr).toBe(0);
			const bad = join(dir, "site-2-spec.yaml");
			writeFileSync(bad, VALID_SPEC + "redesign:\n  operator_reason: draw a new logo\n  gate_reasons: []\n  note: stray\n");
			const rejected = run(["--spec", bad]);
			expect(rejected.status).toBe(1);
			expect(rejected.stdout + rejected.stderr).toContain("note");
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	});

	test("the instruction files teach the home hero shape and the rebind scope", () => {
		// home-rebind-repair criterion 4: the unit text teaches new designs the
		// bound hero; the repair text scopes a rebind to that hero only. These
		// read the prose outside every fence.
		const outsideFence = (content: string): string =>
			content.replace(/```[^\n]*\n[\s\S]*?\n```/g, " ");
		const unit = outsideFence(readFileSync(join(SUBROUTINES, "units", "site-design.md"), "utf8"));
		const repair = outsideFence(readFileSync(join(SUBROUTINES, "repairs", "site-design-repair.md"), "utf8"));
		for (const file of [unit, repair]) {
			expect(file).toContain("{{page.title}}");
			expect(file).toContain("{{{display.lines}}}");
		}
		expect(repair).toContain("rebind");
		expect(repair).toContain("check-site-design.ts");
	});

	test("the instructions point the session at the real save check", () => {
		const subroutine = readFileSync(join(SUBROUTINES, "units", "site-design.md"), "utf8");
		expect(subroutine).toContain("check-site-design.ts");
	});

	test("create and repair instructions carry the form-silence rule in the contact_profile paragraph", () => {
		// form-topic-silence criterion 3: one silence sentence lives in each
		// file's contact_profile paragraph.
		const SILENCE = "says nothing about whether a message is sent, delivered, stored, read or answered";
		for (const rel of ["units/site-design.md", "repairs/site-design-repair.md"]) {
			const content = readFileSync(join(SUBROUTINES, rel), "utf8");
			const lines = content.split("\n");
			const start = lines.findIndex((line) => line.includes("contact_profile"));
			const end = lines.findIndex((line, i) => i > start && line.trim() === "");
			const paragraph = lines.slice(start, end === -1 ? lines.length : end).join("\n");
			expect(paragraph, rel + " contact_profile paragraph carries the silence rule").toContain(SILENCE);
			expect(SITE_PACKAGE_RULES, "the published rule statement stays free of the silence sentence").not.toContain(SILENCE);
		}
	});

	test("the site-design unit keeps inline bar labels and the header CTA on one line at 1024 and wider", () => {
		// label-lines criterion 8: the unit text the design session reads holds
		// one sentence naming the inline bar labels, the header CTA, one line
		// and the 1024 floor; judged per sentence outside fences, not by wording.
		const unit = readFileSync(join(SUBROUTINES, "units", "site-design.md"), "utf8").replace(/```[^\n]*\n[\s\S]*?\n```/g, " ");
		const sentences = unit.split(/(?<=[.!?])\s+/);
		const rule = sentences.find((sentence) =>
			/inline/i.test(sentence) && /\bCTA\b/.test(sentence) && /one line/i.test(sentence) && sentence.includes("1024"));
		expect(rule, "a sentence keeping inline bar labels and the header CTA on one line at 1024 and wider").toBeDefined();
	});

	test("the published client-link rule states the own-block contract", () => {
		// footer-link-block criterion 4: the rule line the designer reads must
		// carry the own-block clause the validator enforces, or the rendered
		// link rules and the template rule can never agree. The designer reads
		// the export printed once in context (site-package-rules-context.test.ts).
		const rule: string = SITE_PACKAGE_RULES.split("\n").find((line: string): boolean => line.startsWith("SITE_PACKAGE_CLIENT_LINK:"))!;
		expect(rule).toContain("own block");
		expect(rule).toContain("nearest non-inline ancestor");
		expect(rule).toContain("span");
	});

	test("the site-design unit instructions name the spec's client_link_placement", () => {
		// The designer learns the link-plan placement only from the spec and
		// these instructions; the text must state the field (criterion 4).
		const subroutine = readFileSync(join(SUBROUTINES, "units", "site-design.md"), "utf8");
		expect(subroutine).toContain("client_link_placement");
	});

	test("network-plan carries the spread note text the directions gate exports", () => {
		// satellite-spread-copy: the spread sentence is authored once in
		// check-homepage-directions.ts and network-plan.md carries it
		// verbatim; a staged file dropping the sentence must fail agreement
		// while the committed file containing it passes.
		const rule = (homepageDirections as { DIRECTION_SPREAD_NOTE?: string }).DIRECTION_SPREAD_NOTE;
		expect(typeof rule).toBe("string");
		const tmp = mkdtempSync(join(tmpdir(), "design-instructions-spread-"));
		try {
			for (const rel of ["units/site-design.md", "units/network-plan.md", "repairs/site-design-repair.md"]) {
				const content = readFileSync(join(SUBROUTINES, rel), "utf8");
				cpSync(join(SUBROUTINES, rel), join(tmp, rel));
				writeFileSync(join(tmp, rel), rel === "units/network-plan.md" ? content.replace(rule!, "") : content);
			}
			expect(checkSubroutines(tmp).length).toBeGreaterThan(0);
			expect(checkSubroutines(SUBROUTINES)).toEqual([]);
		} finally {
			rmSync(tmp, { recursive: true, force: true });
		}
	});

	test("network-plan carries the arrangement spread note text verbatim beside the axis note", () => {
		// satellite-spread-copy: ARRANGEMENT_SPREAD_NOTE is authored once in
		// check-homepage-directions.ts beside DIRECTION_SPREAD_NOTE; the
		// instruction check refuses a network-plan missing it. A staged file
		// dropping the note fails while the committed file containing it passes.
		const rule = (homepageDirections as { ARRANGEMENT_SPREAD_NOTE?: string }).ARRANGEMENT_SPREAD_NOTE;
		expect(typeof rule).toBe("string");
		const committed = readFileSync(join(SUBROUTINES, "units", "network-plan.md"), "utf8");
		expect(committed).toContain(rule!);
		const tmp = mkdtempSync(join(tmpdir(), "design-instructions-arr-spread-"));
		try {
			for (const rel of ["units/site-design.md", "units/network-plan.md", "repairs/site-design-repair.md"]) {
				const content = readFileSync(join(SUBROUTINES, rel), "utf8");
				cpSync(join(SUBROUTINES, rel), join(tmp, rel));
				writeFileSync(join(tmp, rel), rel === "units/network-plan.md" ? content.replace(rule!, "") : content);
			}
			expect(checkSubroutines(tmp).length).toBeGreaterThan(0);
			expect(checkSubroutines(SUBROUTINES)).toEqual([]);
		} finally {
			rmSync(tmp, { recursive: true, force: true });
		}
	});

	test("the network-plan repair clause scopes arrangements-only violations to the named values", () => {
		// kind-arrangement-spread criterion 3: repair of a file whose only
		// violations are arrangements adds or replaces those values and keeps
		// every direction and idea text — the repair paragraph must state
		// that scope, not only carry the word.
		const committed = readFileSync(join(SUBROUTINES, "units", "network-plan.md"), "utf8");
		const paragraph = committed.split(/\n\n+/).find((part) => part.startsWith("When `directions_violations` is present"));
		expect(paragraph).toBeDefined();
		expect(paragraph!).toContain("arrangements");
		expect(paragraph!).toContain("direction");
		expect(paragraph!).toContain("idea");
	});

	test("create and repair instructions bind each kind's container arrangement", () => {
		// kind-arrangement-spread criterion 4: the site-design unit treats the
		// spec's per-kind `arrangements` as the container arrangement for that
		// kind's template.
		for (const rel of ["units/site-design.md", "repairs/site-design-repair.md"]) {
			const content = readFileSync(join(SUBROUTINES, rel), "utf8");
			expect(content, rel + " binds the spec's arrangements").toContain("arrangements");
			expect(content, rel + " states the container arrangement contract").toContain("container arrangement");
		}
	});

	test("the published rule list carries the pinning rule", () => {
		// criterion 3: the pinning rule lives in the shared SITE_PACKAGE_RULES
		// export, printed once into the design context by the builder.
		expect(SITE_PACKAGE_RULES).toContain("SITE_PACKAGE_PINNING");
	});

	test("the design and writer lanes name the nav-group hooks", () => {
		// grouped-site-nav criterion 8: the designer must know the
		// renderer-owned group hooks exist to style them, and the writer's
		// chrome instruction must state the selection rule.
		const siteDesign = readFileSync(join(SUBROUTINES, "units", "site-design.md"), "utf8");
		expect(siteDesign).toContain("site-nav-group");
		const networkPlan = readFileSync(join(SUBROUTINES, "units", "network-plan.md"), "utf8");
		expect(networkPlan).toMatch(/group/i);
		const chromeCopy = readFileSync(
			join(import.meta.dir, "..", "..", "write-satellite-content", "subroutines", "shared", "chrome-copy-instruction.md"),
			"utf8",
		);
		expect(chromeCopy).toContain("group");
	});
});
