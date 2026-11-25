import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "check-homepage-directions.ts");

function run(args: string[]): { status: number; out: string } {
	const result = spawnSync("bun", [SCRIPT, ...args], { encoding: "utf8" });
	return {
		status: result.status ?? 1,
		out: `${result.stdout ?? ""}${result.stderr ?? ""}`,
	};
}

const SITE_KINDS: Record<string, string[]> = {
	"site-1": ["home", "service", "about", "contact"],
	"site-2": ["home", "comparison", "topn_list", "contact"],
};

function kindsMap(idea: (kind: string, site: string) => string, sites: string[] = Object.keys(SITE_KINDS)): Record<string, Record<string, string>> {
	return Object.fromEntries(
		sites.map((site) => [
			site,
			Object.fromEntries((SITE_KINDS[site] ?? []).map((kind) => [kind, idea(kind, site)])),
		]),
	);
}

const DEFAULT_IDEAS = kindsMap((kind, site) => `${site} idea for ${kind} pages`);

interface Setup {
	dir: string;
	directionsPath: string;
	configPath: string;
	networkRoot: string;
}

function setup(directions: unknown, kinds: Record<string, string[]> = SITE_KINDS): Setup {
	const dir = mkdtempSync(join(tmpdir(), "directions-"));
	const networkRoot = join(dir, "network");
	for (const [siteId, kinds_] of Object.entries(kinds)) {
		const sitemapDir = join(networkRoot, siteId, "03-ia");
		mkdirSync(sitemapDir, { recursive: true });
		writeFileSync(
			join(sitemapDir, "sitemap.json"),
			JSON.stringify({ pages: kinds_.map((page_kind) => ({ page_kind, url_path: `/${page_kind}`, slug: page_kind })) })
		);
	}
	const directionsPath = join(dir, "homepage-directions.json");
	writeFileSync(directionsPath, JSON.stringify(directions));
	const configPath = join(dir, "config.json");
	writeFileSync(
		configPath,
		JSON.stringify({
			client: { name: "Bright Smile Dental", industry: "dental clinics" },
			sites: Object.keys(kinds).map((site_id, index) =>
				site_id === "site-1"
					? { site_id, business_name_override: "Sunset Family Dentistry", domain: { preferred_name: "sunset-family.example" } }
					: { site_id, domain: { preferred_name: `peer-${index}.example` } }
			),
		})
	);
	return { dir, directionsPath, configPath, networkRoot };
}

// Every sitemap kind an entry's kinds map names also declares an
// arrangement (kind-arrangement-spread D1): the helper derives the map from
// the ideas map so existing cases stay valid by construction.
const ARRANGEMENT_CYCLE = ["one-column", "two-column", "grid", "stepped", "split"] as const;

function arrangementsFor(ideas: Record<string, string>, offset = 0): Record<string, string> {
	return Object.fromEntries(
		Object.keys(ideas).map((kind, index) => [kind, ARRANGEMENT_CYCLE[(index + offset) % ARRANGEMENT_CYCLE.length]]),
	);
}

function entry(
	site_id: string,
	direction: string,
	ideas: Record<string, string> = DEFAULT_IDEAS[site_id] ?? {},
	axes: { lockup?: string; pinning?: string } = { lockup: "integrated", pinning: "sticky" },
	arrangements: Record<string, string> | null = arrangementsFor(ideas),
): unknown {
	return { site_id, direction, kinds: ideas, ...(arrangements === null ? {} : { arrangements }), ...axes };
}

// Spread fixture: n sites, one entry per site with per-value axis counts.
// Kinds ideas stay distinct per site so the printed counts are the only
// signal the cases read (satellite-spread-copy: coverage no longer refuses).
function spreadSetup(
	n: number,
	lockups: string[],
	pinnings: string[],
	withAxes = true,
): Setup {
	const sites = Array.from({ length: n }, (_, index) => `site-${index + 1}`);
	const kinds: Record<string, string[]> = Object.fromEntries(
		sites.map((site) => [site, ["home", "contact"]]),
	);
	const directions = sites.map((site_id, index) => ({
		site_id,
		direction: `direction-${index + 1}`,
		kinds: {
			home: `${site_id} home idea`,
			contact: `${site_id} contact idea`,
		},
		arrangements: {
			home: ARRANGEMENT_CYCLE[index % ARRANGEMENT_CYCLE.length],
			contact: ARRANGEMENT_CYCLE[(index + 1) % ARRANGEMENT_CYCLE.length],
		},
		...(withAxes ? { lockup: lockups[index % lockups.length], pinning: pinnings[index % pinnings.length] } : {}),
	}));
	return setup(directions, kinds);
}

describe("check-homepage-directions", () => {
	test("F7: refuses directions naming the client's primary domain", (): void => {
		const dir: string = mkdtempSync(join(tmpdir(), 'directions-client-domain-'));
		try {
			const networkRoot: string = join(dir, 'network');
			mkdirSync(join(networkRoot, 'site-1', '03-ia'), { recursive: true });
			writeFileSync(join(networkRoot, 'site-1', '03-ia', 'sitemap.json'), JSON.stringify({ pages: [{ page_kind: 'home', url_path: '/', slug: 'home' }] }));
			const directionsPath: string = join(dir, 'directions.json');
			const configPath: string = join(dir, 'config.json');
			writeFileSync(configPath, JSON.stringify({
				client: { name: 'Lakefront Comfort Systems', primary_site: 'https://lakefrontcomfortsystems.com' },
				sites: [{ site_id: 'site-1', domain: { preferred_name: 'indoor-air.example' } }],
			}));
			writeFileSync(directionsPath, JSON.stringify([{ site_id: 'site-1', direction: 'Use lakefrontcomfortsystems.com as the visual reference', kinds: { home: 'duct-schematic editorial' }, arrangements: { home: 'one-column' } }]));
			expect(run([directionsPath, configPath, networkRoot]).status).toBe(1);
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("accepts a set-exact, distinct, clean widened directions file", () => {
		const { dir, directionsPath, configPath, networkRoot } = setup([
			entry("site-1", "mid-century editorial restraint"),
			entry("site-2", "brutalist typographic posters"),
		]);
		try {
			expect(run([directionsPath, configPath, networkRoot]).status).toBe(0);
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("refuses a site missing its whole-site direction", () => {
		const { dir, directionsPath, configPath, networkRoot } = setup([
			{ site_id: "site-1", kinds: DEFAULT_IDEAS["site-1"] },
			entry("site-2", "swiss grid minimalism"),
		]);
		try {
			const result = run([directionsPath, configPath, networkRoot]);
			expect(result.status).toBe(1);
			expect(result.out).toContain("site-1");
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("refuses a site lacking an idea for a page kind its sitemap uses", () => {
		const ideas = { ...DEFAULT_IDEAS["site-2"] };
		delete ideas["topn_list"];
		const { dir, directionsPath, configPath, networkRoot } = setup([
			entry("site-1", "mid-century editorial restraint"),
			entry("site-2", "brutalist typographic posters", ideas),
		]);
		try {
			const result = run([directionsPath, configPath, networkRoot]);
			expect(result.status).toBe(1);
			expect(result.out).toContain("topn_list");
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("refuses a kinds entry naming a page kind the sitemap does not use", () => {
		const ideas = { ...DEFAULT_IDEAS["site-1"], article: "extra article idea" };
		const { dir, directionsPath, configPath, networkRoot } = setup([
			entry("site-1", "mid-century editorial restraint", ideas),
			entry("site-2", "brutalist typographic posters"),
		]);
		try {
			const result = run([directionsPath, configPath, networkRoot]);
			expect(result.status).toBe(1);
			expect(result.out).toContain("article");
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("refuses two sites repeating the same idea for a shared page kind", () => {
		const ideas1 = { ...DEFAULT_IDEAS["site-1"], contact: "calm triage card with one field row" };
		const ideas2 = { ...DEFAULT_IDEAS["site-2"], contact: "calm triage card with one field row" };
		const { dir, directionsPath, configPath, networkRoot } = setup([
			entry("site-1", "mid-century editorial restraint", ideas1),
			entry("site-2", "brutalist typographic posters", ideas2),
		]);
		try {
			const result = run([directionsPath, configPath, networkRoot]);
			expect(result.status).toBe(1);
			expect(result.out.toLowerCase()).toContain("idea");
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("refuses a direction or idea carrying a client, business-name or domain token", () => {
		for (const bad of [
			[entry("site-1", "Sunset Family Dentistry homepage look"), entry("site-2", "swiss grid minimalism")],
			[entry("site-1", "mid-century editorial restraint", { ...DEFAULT_IDEAS["site-1"], home: "sunset-family.example hero" }), entry("site-2", "swiss grid minimalism")],
		]) {
			const { dir, directionsPath, configPath, networkRoot } = setup(bad);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(1);
				expect(result.out).toContain("site-1");
			} finally {
				rmSync(dir, { recursive: true });
			}
		}
	});

	test("accepts a direction naming only industry vocabulary the client name shares", () => {
		// A.F4 realistic source: a client name carrying the industry word
		// ("Bright Smile Dental"). Directions must name only industry-derived
		// ideas, so the industry token itself can never be denied.
		const { dir, directionsPath, configPath, networkRoot } = setup([
			entry("site-1", "dental clinical warmth"),
			entry("site-2", "swiss grid minimalism"),
		]);
		try {
			expect(run([directionsPath, configPath, networkRoot]).status).toBe(0);
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("refuses duplicate directions", () => {
		const { dir, directionsPath, configPath, networkRoot } = setup([
			entry("site-1", "brutalist typographic posters"),
			entry("site-2", "brutalist typographic posters"),
		]);
		try {
			const result = run([directionsPath, configPath, networkRoot]);
			expect(result.status).toBe(1);
			expect(result.out.toLowerCase()).toContain("duplicate");
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("refuses a non-covering site set", () => {
		const { dir, directionsPath, configPath, networkRoot } = setup([
			entry("site-1", "one"),
		]);
		try {
			const result = run([directionsPath, configPath, networkRoot]);
			expect(result.status).toBe(1);
			expect(result.out).toContain("site-2");
		} finally {
			rmSync(dir, { recursive: true });
		}
	});

	test("the gate file binds this check to the network-plan route", () => {
		const gates = JSON.parse(
			readFileSync(join(import.meta.dir, "..", "verification-gates.json"), "utf8")
		);
		const gate = gates.gates.find(
			(entry: { id: string }) => entry.id === "homepage-directions-valid"
		);
		expect(gate).toBeDefined();
		expect(gate.routes).toEqual(["network-plan"]);
		expect(gate.blocking).toBe(true);
	});

	describe("declared variety axes", () => {
		// satellite-spread-copy: coverage stops refusing; the gate prints every
		// axis's value counts as evidence for the designer's judgment.
		test("a 10-site file where every site declares separate passes and prints the axis counts", () => {
			const { dir, directionsPath, configPath, networkRoot } = spreadSetup(
				10,
				Array(10).fill("separate"),
				["sticky", "sticky", "sticky", "sticky", "sticky", "static", "static", "static", "static", "static"],
			);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(0);
				expect(result.out).toContain("lockup");
				expect(result.out).toContain("separate=10");
				expect(result.out).toContain("sticky=5");
				expect(result.out).toContain("static=5");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("a 10-site file where 7 of 10 declare static pinning passes and prints both axis counts", () => {
			const { dir, directionsPath, configPath, networkRoot } = spreadSetup(
				10,
				["integrated", "separate"],
				["sticky", "sticky", "sticky", "static", "static", "static", "static", "static", "static", "static"],
			);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(0);
				expect(result.out).toContain("pinning");
				expect(result.out).toContain("static=7");
				expect(result.out).toContain("sticky=3");
				expect(result.out).toContain("integrated=5");
				expect(result.out).toContain("separate=5");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("accepts a 10-site file at 5/5 lockup and 6/4 pinning", () => {
			const { dir, directionsPath, configPath, networkRoot } = spreadSetup(
				10,
				["integrated", "separate"],
				["sticky", "sticky", "sticky", "sticky", "sticky", "sticky", "static", "static", "static", "static"],
			);
			try {
				expect(run([directionsPath, configPath, networkRoot]).status).toBe(0);
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("refuses an entry missing either field and an entry carrying another value", () => {
			const site1Ideas = DEFAULT_IDEAS["site-1"];
			for (const bad of [
				[{ site_id: "site-1", direction: "one", kinds: site1Ideas, pinning: "sticky" }, entry("site-2", "two")],
				[{ site_id: "site-1", direction: "one", kinds: site1Ideas, lockup: "separate" }, entry("site-2", "two")],
				[{ site_id: "site-1", direction: "one", kinds: site1Ideas, lockup: "wordmark", pinning: "sticky" }, entry("site-2", "two")],
				[{ site_id: "site-1", direction: "one", kinds: site1Ideas, lockup: "separate", pinning: "pinned" }, entry("site-2", "two")],
			]) {
				const { dir, directionsPath, configPath, networkRoot } = setup(bad);
				try {
					const result = run([directionsPath, configPath, networkRoot]);
					expect(result.status).toBe(1);
					expect(result.out).toContain("site-1");
				} finally {
					rmSync(dir, { recursive: true });
				}
			}
		});

		test("a 2-site network validates and prints its counts", () => {
			const { dir, directionsPath, configPath, networkRoot } = spreadSetup(2, ["separate"], ["static"]);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(0);
				expect(result.out).toContain("separate=2");
				expect(result.out).toContain("static=2");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("two identical direction records and an invalid enum still fail", () => {
			// satellite-spread-copy criterion 1: dropping the spread refusal
			// never drops the kept checks — identical records still collide and
			// an unknown axis value still refuses.
			const kinds: Record<string, string[]> = {
				"site-1": ["home"],
				"site-2": ["home"],
				"site-3": ["home"],
			};
			const record = (site_id: string, lockup = "separate") => ({
				site_id,
				direction: "one shared direction",
				kinds: { home: "the same home idea" },
				arrangements: { home: "grid" },
				lockup,
				pinning: "static",
			});
			const { dir, directionsPath, configPath, networkRoot } = setup(
				[record("site-1"), record("site-2"), record("site-3", "floating")],
				kinds,
			);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(1);
				expect(result.out.toLowerCase()).toContain("duplicate");
				expect(result.out).toContain("site-3");
				expect(result.out).toContain("floating");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});
	});

	describe("declared kind arrangements", () => {
		test("refuses an entry missing the whole arrangements map, naming site and kind", () => {
			const { dir, directionsPath, configPath, networkRoot } = setup([
				entry("site-1", "mid-century editorial restraint", DEFAULT_IDEAS["site-1"], { lockup: "integrated", pinning: "sticky" }, null),
				entry("site-2", "brutalist typographic posters"),
			]);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(1);
				expect(result.out).toContain("site-1");
				expect(result.out).toContain("home");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("refuses an entry whose arrangements map misses one sitemap kind, naming site and kind", () => {
			const arrangements = arrangementsFor(DEFAULT_IDEAS["site-2"]);
			delete arrangements["topn_list"];
			const { dir, directionsPath, configPath, networkRoot } = setup([
				entry("site-1", "mid-century editorial restraint"),
				entry("site-2", "brutalist typographic posters", DEFAULT_IDEAS["site-2"], { lockup: "integrated", pinning: "sticky" }, arrangements),
			]);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(1);
				expect(result.out).toContain("site-2");
				expect(result.out).toContain("topn_list");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("refuses an arrangement value outside the declared set and a kind outside the sitemap", () => {
			for (const arrangements of [
				{ ...arrangementsFor(DEFAULT_IDEAS["site-1"]), about: "magazine" },
				{ ...arrangementsFor(DEFAULT_IDEAS["site-1"]), article: "grid" },
			]) {
				const { dir, directionsPath, configPath, networkRoot } = setup([
					entry("site-1", "mid-century editorial restraint", DEFAULT_IDEAS["site-1"], { lockup: "integrated", pinning: "sticky" }, arrangements),
					entry("site-2", "swiss grid minimalism"),
				]);
				try {
					const result = run([directionsPath, configPath, networkRoot]);
					expect(result.status).toBe(1);
					expect(result.out).toContain("site-1");
				} finally {
					rmSync(dir, { recursive: true });
				}
			}
		});

		// The counts denominator is the sites using the kind, not the config
		// count: 'home' is used by all five, 'blog_post' by a three-site
		// subset — each kind prints its own participating-site counts.
		function kindSpreadSetup(homeValues: string[], subsetValues: string[]): Setup {
			const sites = Array.from({ length: 5 }, (_, index) => `site-${index + 1}`);
			const kinds: Record<string, string[]> = {
				"site-1": ["home"],
				"site-2": ["home", "blog_post"],
				"site-3": ["home", "blog_post"],
				"site-4": ["home", "blog_post"],
				"site-5": ["home"],
			};
			const subset = ["site-2", "site-3", "site-4"];
			const directions = sites.map((site_id, index) => {
				const siteKinds = kinds[site_id];
				const arrangements: Record<string, string> = { home: homeValues[index] };
				if (subset.includes(site_id)) {
					arrangements["blog_post"] = subsetValues[subset.indexOf(site_id)];
				}
				return {
					site_id,
					direction: `direction-${index + 1}`,
					kinds: Object.fromEntries(siteKinds.map((kind) => [kind, `${site_id} ${kind} idea`])),
					arrangements,
					lockup: ["integrated", "separate"][index % 2],
					pinning: ["sticky", "static"][index % 2],
				};
			});
			return setup(directions, kinds);
		}

		test("a kind at 3/3 on its participating sites passes and prints the kind counts", () => {
			const { dir, directionsPath, configPath, networkRoot } = kindSpreadSetup(
				["one-column", "grid", "one-column", "grid", "one-column"],
				["one-column", "one-column", "one-column"],
			);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(0);
				expect(result.out).toContain("blog_post");
				expect(result.out).toContain("one-column=3");
				expect(result.out).toContain("grid=2");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("a kind with only one arrangement value across its participating sites passes and prints it", () => {
			const { dir, directionsPath, configPath, networkRoot } = kindSpreadSetup(
				["one-column", "grid", "one-column", "grid", "one-column"],
				["grid", "grid", "grid"],
			);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(0);
				expect(result.out).toContain("blog_post");
				expect(result.out).toContain("grid=3");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		// Counts fixture (satellite-spread-copy): six sites, 'home' on all six,
		// 'blog_post' on a four-site subset. A 3/1 arrangement split prints
		// its own participating-site counts and passes; a 2/2 split prints
		// and passes the same way.
		function capSetup(blogPostValues: string[]): Setup {
			const sites = Array.from({ length: 6 }, (_, index) => `site-${index + 1}`);
			const subset = ["site-1", "site-2", "site-3", "site-4"];
			const kinds: Record<string, string[]> = Object.fromEntries(
				sites.map((site) => [site, subset.includes(site) ? ["home", "blog_post"] : ["home"]]),
			);
			const directions = sites.map((site_id, index) => {
				const arrangements: Record<string, string> = { home: ARRANGEMENT_CYCLE[index % ARRANGEMENT_CYCLE.length] };
				if (subset.includes(site_id)) {
					arrangements["blog_post"] = blogPostValues[subset.indexOf(site_id)];
				}
				return {
					site_id,
					direction: `direction-${index + 1}`,
					kinds: Object.fromEntries(kinds[site_id].map((kind) => [kind, `${site_id} ${kind} idea`])),
					arrangements,
					lockup: ["integrated", "separate"][index % 2],
					pinning: ["sticky", "static"][index % 2],
				};
			});
			return setup(directions, kinds);
		}

		test("a kind value covering three quarters of its participating sites passes and prints the count", () => {
			const { dir, directionsPath, configPath, networkRoot } = capSetup(["grid", "grid", "grid", "split"]);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(0);
				expect(result.out).toContain("blog_post");
				expect(result.out).toContain("grid=3");
				expect(result.out).toContain("split=1");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("a kind split evenly across its participating sites prints both values", () => {
			const { dir, directionsPath, configPath, networkRoot } = capSetup(["grid", "grid", "split", "split"]);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(0);
				expect(result.out).toContain("grid=2");
				expect(result.out).toContain("split=2");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("a kind used by one or two sites takes any declared value", () => {
			const { dir, directionsPath, configPath, networkRoot } = setup([
				entry("site-1", "mid-century editorial restraint", DEFAULT_IDEAS["site-1"], { lockup: "integrated", pinning: "sticky" }, Object.fromEntries(Object.keys(DEFAULT_IDEAS["site-1"]).map((kind) => [kind, "split"]))),
				entry("site-2", "swiss grid minimalism", DEFAULT_IDEAS["site-2"], { lockup: "integrated", pinning: "sticky" }, Object.fromEntries(Object.keys(DEFAULT_IDEAS["site-2"]).map((kind) => [kind, "split"]))),
			]);
			try {
				expect(run([directionsPath, configPath, networkRoot]).status).toBe(0);
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("accepts a network whose shared kinds spread across the participating sites", () => {
			const { dir, directionsPath, configPath, networkRoot } = kindSpreadSetup(
				["one-column", "grid", "one-column", "grid", "one-column"],
				["one-column", "grid", "one-column"],
			);
			try {
				expect(run([directionsPath, configPath, networkRoot]).status).toBe(0);
			} finally {
				rmSync(dir, { recursive: true });
			}
		});
	});

	describe("repeated site rows", () => {
		test("refuses two otherwise valid rows for one configured site, naming the site and the one-row remedy", () => {
			// directions-repeat-refusal criterion 1: a repeat is a coverage
			// violation, so the file is otherwise complete. The two site-1 rows
			// are not adjacent — a scan that only compares neighboring rows
			// never sees the repeat.
			const { dir, directionsPath, configPath, networkRoot } = setup([
				entry("site-1", "mid-century editorial restraint"),
				entry("site-2", "brutalist typographic posters"),
				entry("site-1", "a revised direction for the same site"),
			]);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(1);
				// One line names the site and the remedy — delete a row so one
				// complete row remains (design L3: no sentence pin).
				const line = result.out.split("\n").find((candidate) =>
					candidate.includes("site-1") && /one (complete )?row/i.test(candidate) && /delet|remov/i.test(candidate)
				);
				expect(line, result.out).toBeDefined();
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("lists a repeat and a missing site in one refusal", () => {
			// directions-repeat-refusal criterion 4: the refusal is per site and
			// collected — a row count alone would not see the missing site.
			const { dir, directionsPath, configPath, networkRoot } = setup(
				[
					entry("site-1", "mid-century editorial restraint"),
					entry("site-3", "a different site-3 direction", {}, { lockup: "separate", pinning: "static" }),
					entry("site-1", "a revised direction for the same site"),
				],
				{
					"site-1": SITE_KINDS["site-1"],
					"site-2": SITE_KINDS["site-2"],
					"site-3": ["home", "contact"],
				},
			);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(1);
				const line = result.out.split("\n").find((candidate) =>
					candidate.includes("site-1") && /one (complete )?row/i.test(candidate)
				);
				expect(line, result.out).toBeDefined();
				expect(result.out).toContain("missing direction for site site-2");
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("a repeated site the config does not list keeps only its unknown-site line", () => {
			// directions-repeat-refusal D3 (scope): "keep one row" is wrong
			// advice for a site that should have no row, so the repeat line is
			// for configured sites only.
			const { dir, directionsPath, configPath, networkRoot } = setup(
				[
					entry("ghost-1", "one direction"),
					entry("ghost-1", "another direction"),
					entry("site-1", "mid-century editorial restraint"),
				],
				{ "site-1": SITE_KINDS["site-1"] },
			);
			try {
				const result = run([directionsPath, configPath, networkRoot]);
				expect(result.status).toBe(1);
				const lines = result.out.split("\n").filter((line) => line.length > 0);
				expect(lines).toEqual([`${directionsPath}: direction for unknown site ghost-1`]);
			} finally {
				rmSync(dir, { recursive: true });
			}
		});

		test("one complete row per configured site passes in any row order", () => {
			// directions-repeat-refusal criterion 3: the check ignores row
			// order; the committed chain plan's pass is already proven by the
			// spine case over the fixture.
			for (const rows of [
				[entry("site-1", "mid-century editorial restraint"), entry("site-2", "brutalist typographic posters")],
				[entry("site-2", "brutalist typographic posters"), entry("site-1", "mid-century editorial restraint")],
			]) {
				const { dir, directionsPath, configPath, networkRoot } = setup(rows);
				try {
					expect(run([directionsPath, configPath, networkRoot]).status).toBe(0);
				} finally {
					rmSync(dir, { recursive: true });
				}
			}
		});
	});

	// homepage-art-fits-subject criterion 2: subject words (client industry,
	// every site's persona_angle and target_keywords, and every override's
	// target_keywords) stay allowed even when a site name or domain shares
	// them; any other name or domain token stays refused.
	describe("subject-word exemption", () => {
		interface ConfigSiteRow { site_id: string; [field: string]: unknown }

		function subjectSetup(
			directions: unknown,
			siteExtras: Record<string, Record<string, unknown>>,
			overrides: unknown[] = [],
		): Setup {
			const created: Setup = setup(directions);
			const config = JSON.parse(readFileSync(created.configPath, "utf8")) as { client: unknown; sites: ConfigSiteRow[] };
			writeFileSync(created.configPath, JSON.stringify({
				...config,
				sites: config.sites.map((site: ConfigSiteRow): ConfigSiteRow => ({ ...site, ...(siteExtras[site.site_id] ?? {}) })),
				per_site_overrides: overrides,
			}));
			return created;
		}

		function statusOf(created: Setup): { status: number; out: string } {
			try {
				return run([created.directionsPath, created.configPath, created.networkRoot]);
			} finally {
				rmSync(created.dir, { recursive: true });
			}
		}

		test("accepts a word from another site's persona_angle that site-1's business name and domain carry", () => {
			const result = statusOf(subjectSetup(
				[entry("site-1", "family album warmth"), entry("site-2", "swiss grid minimalism")],
				{ "site-2": { persona_angle: "Family-first care for nervous patients" } },
			));
			expect(result.out).not.toContain("denied token");
			expect(result.status).toBe(0);
		});

		test("accepts an idea naming a target_keywords word that the site's business name carries", () => {
			const result = statusOf(subjectSetup(
				[
					entry("site-1", "mid-century editorial restraint", { ...DEFAULT_IDEAS["site-1"], home: "sunset horizon hero band" }),
					entry("site-2", "swiss grid minimalism"),
				],
				{ "site-1": { target_keywords: ["Sunset hours dentist"] } },
			));
			expect(result.out).not.toContain("denied token");
			expect(result.status).toBe(0);
		});

		test("accepts a word from per_site_overrides target_keywords that the site's domain carries", () => {
			const result = statusOf(subjectSetup(
				[entry("site-1", "mid-century editorial restraint"), entry("site-2", "peer circle portraits")],
				{},
				[{ site_id: "site-2", overrides: { target_keywords: ["peer support dentist"] } }],
			));
			expect(result.out).not.toContain("denied token");
			expect(result.status).toBe(0);
		});

		test("still refuses client and site name tokens no subject source carries", () => {
			const result = statusOf(subjectSetup(
				[entry("site-1", "sunset family warmth"), entry("site-2", "bright smile poster")],
				{ "site-2": { persona_angle: "Family-first care for nervous patients", target_keywords: ["nervous patient dentist"] } },
				[{ site_id: "site-1", overrides: { target_keywords: ["calm dental visits"] } }],
			));
			expect(result.status).toBe(1);
			expect(result.out).toContain('site-1 direction carries denied token "sunset"');
			expect(result.out).toContain('site-2 direction carries denied token "bright"');
			expect(result.out).toContain('site-2 direction carries denied token "smile"');
			expect(result.out).not.toContain('denied token "family"');
		});
	});
});
