const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const Ajv2020 = require("ajv/dist/2020");
const {normalizeArtifact} = require("./fixture/normalize-artifact.ts");
const {startFixtureServer} = require("./fixture/http-server.ts");

type AnchorType = "branded" | "partial_match" | "naked" | "exact_match";
type AnchorCounts = Record<AnchorType, number>;
type Page = {slug: string; page_kind: string};
type Range = {min: number; max: number};
type ModeInput = {
  network_anchor_used_so_far?: AnchorCounts;
  planned_network_client_link_total?: number;
};

const root = process.cwd();
const skillDir = path.join(root, ".claude", "skills", "write-network-link-plan");

function readJson(relativePath: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(skillDir, relativePath), "utf8"));
}

function hashNumber(value: string): number {
  return Number.parseInt(crypto.createHash("sha256").update(value).digest("hex").slice(0, 12), 16);
}

function dilutorCount(slug: string, seed: string, range: Range): number {
  return (hashNumber(`${slug}|${seed}`) % (range.max - range.min + 1)) + range.min;
}

function selectEligiblePages(pages: Page[], excludedKinds: string[], excludedSlugs: string[], rate: number, seed: string): Array<Page & {position: "footer" | "body"}> {
  const bodyCount = Math.round(rate * pages.length);
  const eligible = pages
    .filter((page) => !excludedKinds.includes(page.page_kind) && !excludedSlugs.includes(page.slug))
    .sort((left, right) => hashNumber(`${left.slug}|${seed}|body-position`) - hashNumber(`${right.slug}|${seed}|body-position`));
  if (bodyCount > eligible.length) {
    throw new Error("INSUFFICIENT_BODY_LINK_PAGES");
  }
  const bodySlugs = new Set(eligible.slice(0, bodyCount).map((page) => page.slug));
  return pages.map((page) => ({...page, position: bodySlugs.has(page.slug) ? "body" : "footer"}));
}

function largestRemainder(total: number, shares: Record<AnchorType, number>): AnchorCounts {
  const order: AnchorType[] = ["branded", "partial_match", "naked", "exact_match"];
  const raw = order.map((type) => ({type, value: shares[type] * total}));
  const counts = Object.fromEntries(raw.map((item) => [item.type, Math.floor(item.value)])) as AnchorCounts;
  let remaining = total - Object.values(counts).reduce((sum, value) => sum + value, 0);
  for (const item of raw.sort((left, right) => (right.value % 1) - (left.value % 1))) {
    if (remaining === 0) {
      break;
    }
    counts[item.type] += 1;
    remaining -= 1;
  }
  return counts;
}

function detectMode(input: ModeInput): "production" | "direct" {
  const hasRunningCounts = input.network_anchor_used_so_far !== undefined && Object.values(input.network_anchor_used_so_far).some((count) => count > 0);
  const hasPlannedTotal = input.planned_network_client_link_total !== undefined;
  if (hasRunningCounts && !hasPlannedTotal) {
    throw new Error("INVALID_MODE_INVOCATION");
  }
  return hasRunningCounts ? "production" : "direct";
}

function allocateAnchors(input: {
  mode: "production" | "direct";
  plannedSiteTotal: number;
  plannedNetworkClientLinkTotal?: number;
  used: AnchorCounts;
  distribution: Record<AnchorType, number>;
}): AnchorCounts {
  if (input.mode === "production" && input.plannedNetworkClientLinkTotal === undefined) {
    throw new Error("MISSING_REQUIRED_INPUT");
  }
  const plannedTotal = input.mode === "production" ? input.plannedNetworkClientLinkTotal as number : input.plannedSiteTotal;
  const target = largestRemainder(plannedTotal, input.distribution);
  const deficits = {
    branded: Math.max(0, target.branded - input.used.branded),
    partial_match: Math.max(0, target.partial_match - input.used.partial_match),
    naked: Math.max(0, target.naked - input.used.naked),
    exact_match: Math.max(0, target.exact_match - input.used.exact_match),
  };
  const deficitTotal = Object.values(deficits).reduce((sum, value) => sum + value, 0);
  const shares = {
    branded: deficits.branded / deficitTotal,
    partial_match: deficits.partial_match / deficitTotal,
    naked: deficits.naked / deficitTotal,
    exact_match: deficits.exact_match / deficitTotal,
  };
  return largestRemainder(input.plannedSiteTotal, shares);
}

function assertTest(name: string, fn: () => void): void {
  fn();
  console.log(`ok - ${name}`);
}

async function assertAsyncTest(name: string, fn: () => Promise<void>): Promise<void> {
  await fn();
  console.log(`ok - ${name}`);
}

function buildFixtureArtifacts(input: ModeInput) {
  const mode = detectMode(input);
  const pages = [
    {slug: "home", page_kind: "home"},
    {slug: "services", page_kind: "service"},
    {slug: "contact", page_kind: "contact"},
  ];
  const range = {min: 2, max: 4};
  const positions = selectEligiblePages(pages, ["home", "about", "contact"], [], 0.4, "seed-artifact");
  const used = input.network_anchor_used_so_far ?? {branded: 0, partial_match: 0, naked: 0, exact_match: 0};
  const anchorSummary = allocateAnchors({
    mode,
    plannedSiteTotal: pages.length,
    plannedNetworkClientLinkTotal: input.planned_network_client_link_total,
    used,
    distribution: {branded: 0.6, partial_match: 0.25, naked: 0.1, exact_match: 0.05},
  });
  const pool = (readJson("authority-pools/chicago-il-us.json") as {entries: Array<{url: string; title: string}>}).entries;
  const dilutors = {
    schema_version: "0.1.0",
    site_id: "site-fixture",
    mode,
    generated_at: "2026-05-05T00:00:00.000Z",
    dilutor_count_range: range,
    pages: pages.map((page, pageIndex) => ({
      slug: page.slug,
      dilutors: pool.slice(pageIndex * range.max, pageIndex * range.max + dilutorCount(page.slug, "seed-artifact", range)).map((entry) => ({
        url: entry.url,
        title: entry.title,
        source: "pool",
        verified_at: "2026-05-05T00:00:00.000Z",
      })),
    })),
  };
  const linkPlan = {
    schema_version: "0.1.0",
    site_id: "site-fixture",
    mode,
    generated_at: "2026-05-05T00:00:00.000Z",
    client_url: "https://www.lakefrontcomfort.example",
    total_pages: pages.length,
    anchor_summary: anchorSummary,
    pages: positions.map((page) => ({
      slug: page.slug,
      page_kind: page.page_kind,
      client_link: page.position === "body"
        ? {
          url: "https://www.lakefrontcomfort.example",
          anchor_type: "branded",
          anchor_text: "Lakefront Comfort Systems",
          position: "body",
          body_link_planning: {
            target_slug: page.slug,
            suggested_anchor: "Lakefront Comfort Systems",
            suggested_anchor_type: "branded",
            context_hint: "Use only in a natural recommendation sentence.",
          },
        }
        : {
          url: "https://www.lakefrontcomfort.example",
          anchor_type: "branded",
          anchor_text: "Lakefront Comfort Systems",
          position: "footer",
        },
      cross_links: [],
    })),
  };
  return {dilutors, linkPlan};
}

assertTest("per-page count distribution stays within range at scale", () => {
  const range = {min: 2, max: 4};
  const counts = Array.from({length: 100}, (_value, index) => dilutorCount(`page-${index}`, "seed-1", range));
  assert.ok(counts.every((count) => count >= 2 && count <= 4));
  for (const expected of [2, 3, 4]) {
    const share = counts.filter((count) => count === expected).length / counts.length;
    assert.ok(Math.abs(share - 1 / 3) <= 0.1);
  }
});

assertTest("body-vs-footer split uses total page count", () => {
  const pages = [
    {slug: "home", page_kind: "home"},
    {slug: "services", page_kind: "service"},
    {slug: "about", page_kind: "about"},
  ];
  const result = selectEligiblePages(pages, ["home", "about", "contact"], [], 0.4, "seed-2");
  assert.equal(result.filter((page) => page.position === "body").length, 1);
});

assertTest("anchor allocator hits 60/25/10/5 on a 100-link production network", () => {
  const used = {branded: 0, partial_match: 0, naked: 0, exact_match: 0};
  const distribution = {branded: 0.6, partial_match: 0.25, naked: 0.1, exact_match: 0.05};
  const summary = allocateAnchors({mode: "production", plannedSiteTotal: 100, plannedNetworkClientLinkTotal: 100, used, distribution});
  assert.deepEqual(summary, {branded: 60, partial_match: 25, naked: 10, exact_match: 5});
});

assertTest("direct mode allocates locally and production mode requires planned total", () => {
  const used = {branded: 0, partial_match: 0, naked: 0, exact_match: 0};
  const distribution = {branded: 0.6, partial_match: 0.25, naked: 0.1, exact_match: 0.05};
  assert.deepEqual(allocateAnchors({mode: "direct", plannedSiteTotal: 10, used, distribution}), {branded: 6, partial_match: 3, naked: 1, exact_match: 0});
  assert.throws(() => allocateAnchors({mode: "production", plannedSiteTotal: 10, used, distribution}), /MISSING_REQUIRED_INPUT/);
});

assertTest("mode detection follows input shape and rejects partial orchestrator state", () => {
  assert.equal(detectMode({}), "direct");
  assert.equal(detectMode({
    network_anchor_used_so_far: {branded: 1, partial_match: 0, naked: 0, exact_match: 0},
    planned_network_client_link_total: 10,
  }), "production");
  assert.throws(() => detectMode({
    network_anchor_used_so_far: {branded: 1, partial_match: 0, naked: 0, exact_match: 0},
  }), /INVALID_MODE_INVOCATION/);
});

assertTest("artifact mode is derived from inputs and identical runs normalize byte-identically", () => {
  const directFirst = normalizeArtifact(buildFixtureArtifacts({}));
  const directSecond = normalizeArtifact(buildFixtureArtifacts({}));
  assert.equal(JSON.stringify(directFirst), JSON.stringify(directSecond));
  assert.equal(directFirst.linkPlan.mode, "direct");
  const production = buildFixtureArtifacts({
    network_anchor_used_so_far: {branded: 1, partial_match: 0, naked: 0, exact_match: 0},
    planned_network_client_link_total: 10,
  });
  assert.equal(production.linkPlan.mode, "production");
});

assertTest("niche filter rejects URL alone", () => {
  const stopWords = ["hvac", "heating", "cooling"];
  const url = "https://example-hvac-repair.com/".toLowerCase();
  assert.equal(stopWords.some((word) => url.includes(word)), true);
});

assertTest("schemas validate pool and reference examples", () => {
  const ajv = new Ajv2020({allErrors: true, strict: false, validateFormats: false});
  const files = [
    ["authority-pool.schema.json", "authority-pools/chicago-il-us.json"],
    ["dilutors.schema.json", "examples/dilutors.example.fake_business.json"],
    ["dilutors.schema.json", "examples/dilutors.example.info_or_blog.json"],
    ["dilutors.schema.json", "examples/dilutors.example.review_or_comparison.json"],
    ["link-plan.schema.json", "examples/link-plan.example.fake_business.json"],
    ["link-plan.schema.json", "examples/link-plan.example.info_or_blog.json"],
    ["link-plan.schema.json", "examples/link-plan.example.review_or_comparison.json"],
  ];
  const validators = new Map<string, (data: unknown) => boolean>();
  for (const [schemaPath, dataPath] of files) {
    const validate = validators.get(schemaPath) ?? ajv.compile(readJson(schemaPath));
    validators.set(schemaPath, validate);
    const valid = validate(readJson(dataPath));
    assert.equal(valid, true, `${dataPath}: ${JSON.stringify(validate.errors)}`);
  }
});

assertTest("examples preserve runtime invariants", () => {
  for (const siteType of ["fake_business", "info_or_blog", "review_or_comparison"]) {
    const dilutors = readJson(`examples/dilutors.example.${siteType}.json`) as {dilutor_count_range: Range; pages: Array<{dilutors: unknown[]}>};
    assert.ok(dilutors.pages.every((page) => page.dilutors.length >= dilutors.dilutor_count_range.min && page.dilutors.length <= dilutors.dilutor_count_range.max));
    const linkPlan = readJson(`examples/link-plan.example.${siteType}.json`) as {total_pages: number; anchor_summary: AnchorCounts; pages: Array<{client_link: {position: string}; cross_links: unknown[]}>};
    assert.equal(linkPlan.pages.length, linkPlan.total_pages);
    assert.equal(Object.values(linkPlan.anchor_summary).reduce((sum, value) => sum + value, 0), linkPlan.total_pages);
    assert.equal(linkPlan.pages.filter((page) => page.client_link.position === "body").length, Math.round(0.4 * linkPlan.total_pages));
    assert.ok(linkPlan.pages.every((page) => page.cross_links.length === 0));
  }
});

assertTest("input running totals are not mutated", () => {
  const used = {branded: 1, partial_match: 2, naked: 0, exact_match: 0};
  const before = JSON.stringify(used);
  allocateAnchors({
    mode: "production",
    plannedSiteTotal: 3,
    plannedNetworkClientLinkTotal: 10,
    used,
    distribution: {branded: 0.6, partial_match: 0.25, naked: 0.1, exact_match: 0.05},
  });
  assert.equal(JSON.stringify(used), before);
});

await assertAsyncTest("local fixture HTTP server exposes authority and niche pages", async () => {
  const server = startFixtureServer(0);
  try {
    const authority = await fetch(`http://127.0.0.1:${server.port}/authority`);
    assert.equal(authority.status, 200);
    assert.match(await authority.text(), /Chicago Public Library/);
    const niche = await fetch(`http://127.0.0.1:${server.port}/hvac-repair`);
    assert.equal(niche.status, 200);
    assert.match(await niche.text(), /HVAC Repair/);
  } finally {
    server.stop(true);
  }
});
