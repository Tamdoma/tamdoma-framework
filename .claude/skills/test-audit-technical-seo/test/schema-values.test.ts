import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const SCRIPT = join(import.meta.dir, "..", "scripts", "extract-schema-values.ts");
const RULE_FILE = join(import.meta.dir, "..", "data", "schema-value-rules.yaml");
const CONTROLLED = join(import.meta.dir, "..", "..", "..", "..", "integrations", "tests", "fixtures", "seo-spider", "sd-controlled");
const REPLAY = join(CONTROLLED, "replay");
const LIVE_FIXTURE_ROOT = join(import.meta.dir, "..", "..", "..", "..", ".claude", "hooks", "tests", "fixtures", "technical-seo-crawl", "mdconsultingny-com");

const CONTAINS_CSV = "contains_structured_data_detailed_report.csv";
const HEADER = "URL,Subject,Predicate,Object,Errors,Warnings";

interface SchemaEntity {
  format: "json-ld" | "microdata" | "rdfa";
  identifier: string | null;
  types: string[];
  properties: Record<string, unknown>;
}

interface SchemaValuesOutput {
  run_id: string;
  rules: { file: string; checked: string };
  pages: { url: string; entities: SchemaEntity[] }[];
  unplaced: { url: string; subject: string }[];
  flags: { rule: string; pages: string[]; evidence: Record<string, unknown> }[];
}

const seedRun = (csv: string | null, structuredDataExtraction: string, site = "http://localhost:18765/"): string => {
  const dir = mkdtempSync(join(tmpdir(), "schema-values-"));
  const rawDir = join(dir, "raw");
  mkdirSync(rawDir, { recursive: true });
  writeFileSync(join(dir, "manifest.json"), `${JSON.stringify({
    run_id: "test-run",
    site,
    status: "complete",
    structured_data_extraction: structuredDataExtraction,
    files: csv === null ? [] : [{ name: CONTAINS_CSV, type: "bulk-export", source: "structured data contains structured data" }],
  }, null, 2)}\n`, "utf8");
  if (csv !== null) writeFileSync(join(rawDir, CONTAINS_CSV), `${HEADER}\n${csv}`, "utf8");
  return dir;
};

const run = (dir: string): { status: number; stdout: string; stderr: string } => {
  const result = spawnSync("bun", [SCRIPT, dir], { encoding: "utf8" });
  return { status: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
};

const readOutput = (dir: string): SchemaValuesOutput =>
  JSON.parse(readFileSync(join(dir, "schema-values.json"), "utf8")) as SchemaValuesOutput;

const entitiesOf = (output: SchemaValuesOutput, url: string): SchemaEntity[] =>
  output.pages.find((page) => page.url === url)?.entities ?? [];

const flagOf = (output: SchemaValuesOutput, rule: string): { rule: string; pages: string[]; evidence: Record<string, unknown> } | undefined =>
  output.flags.find((flag) => flag.rule === rule);

const line = (url: string, subject: string, predicate: string, object: string): string =>
  `"${url}","${subject}","${predicate}","${object}","0","0"`;

const TYPE = "http://www.w3.org/1999/02/22-rdf-syntax-ns#type";
const schema = (name: string): string => `http://schema.org/${name}`;

const productWithRating = (url: string): string => [
  line(url, "subject0", "JSON-LD", "subject1"),
  line(url, "subject1", TYPE, schema("Product")),
  line(url, "subject1", schema("name"), "Widget"),
  line(url, "subject1", schema("aggregateRating"), "subject2"),
  line(url, "subject2", TYPE, schema("AggregateRating")),
  line(url, "subject2", schema("ratingValue"), "4.8"),
  line(url, "subject2", schema("reviewCount"), "31"),
].join("\n");

const businessPage = (url: string, identifier: string, name: string): string => [
  line(url, "subject0", "JSON-LD", "subject1"),
  line(url, "subject1", TYPE, schema("LocalBusiness")),
  line(url, "subject1", schema("identifier"), identifier),
  line(url, "subject1", schema("name"), name),
].join("\n");

describe("extract-schema-values: entity rebuild on the controlled recording", () => {
  const dir = seedRun(readFileSync(join(CONTROLLED, CONTAINS_CSV), "utf8").split(/\r?\n/).slice(1).join("\n"), "enabled");
  const result = run(dir);

  test("exits 0 and writes schema-values.json with run metadata and rule provenance", () => {
    expect(result.status, result.stderr).toBe(0);
    const output = readOutput(dir);
    expect(output.run_id).toBe("test-run");
    expect(output.rules.file).toBe("schema-value-rules.yaml");
    expect(output.rules.checked).toBe("2026-10-13");
  });

  test("rebuilds the JSON-LD LocalBusiness with nested address and rating entities", () => {
    const entities = entitiesOf(readOutput(dir), "http://localhost:18765/");
    const localBusiness = entities.find((entity) => entity.types.includes("LocalBusiness"));
    expect(localBusiness, "no LocalBusiness entity on the crawl start page").toBeDefined();
    expect(localBusiness?.format).toBe("json-ld");
    expect(localBusiness?.identifier).toBe("https://test.local/#biz");
    expect(localBusiness?.properties.name).toBe("Proof Clinic");
    expect(localBusiness?.properties.openingHours).toBe("Mo-Fr 09:00-17:00");
    expect(localBusiness?.properties.bogusProperty).toBe("x");
    const address = localBusiness?.properties.address as SchemaEntity | undefined;
    expect(address?.types).toContain("PostalAddress");
    expect(address?.properties.streetAddress).toBe("1 Main St");
    expect(address?.properties.addressLocality).toBe("Town");
    const rating = localBusiness?.properties.aggregateRating as SchemaEntity | undefined;
    expect(rating?.types).toContain("AggregateRating");
    expect(rating?.properties.ratingValue).toBe("5");
    expect(rating?.properties.reviewCount).toBe("40");
    const product = entities.find((entity) => entity.types.includes("Product"));
    expect(product?.format).toBe("json-ld");
    const offer = (product?.properties.offers as SchemaEntity | undefined);
    expect(offer?.types).toContain("Offer");
  });

  test("rebuilds the Microdata Product and the RDFa Organization with recorded semantics", () => {
    const output = readOutput(dir);
    const micro = entitiesOf(output, "http://localhost:18765/micro");
    const product = micro.find((entity) => entity.types.includes("Product"));
    expect(product?.format).toBe("microdata");
    expect(product?.properties.name).toBe("Widget");
    const rating = product?.properties.aggregateRating as SchemaEntity | undefined;
    expect(rating?.properties.ratingValue).toBe("4.9");
    expect(rating?.properties.reviewCount).toBe("12");

    const rdfa = entitiesOf(output, "http://localhost:18765/rdfa");
    const organization = rdfa.find((entity) => entity.types.includes("Organization"));
    expect(organization?.format).toBe("rdfa");
    // Recorded behaviour: RDFa without a resource attribute exports the page URL as
    // identifier; the rule file counts an identifier equal to its page URL as none.
    expect(organization?.identifier).toBeNull();
    expect(organization?.properties.telephone).toBe("555");
  });
});

describe("extract-schema-values: flags on the controlled recording", () => {
  const dir = seedRun(readFileSync(join(CONTROLLED, CONTAINS_CSV), "utf8").split(/\r?\n/).slice(1).join("\n"), "enabled");
  const result = run(dir);

  test("self-rating T1 flags the main business entity's own aggregateRating on both pages", () => {
    expect(result.status, result.stderr).toBe(0);
    const flag = flagOf(readOutput(dir), "self-rating");
    expect(flag, "expected a self-rating flag: LocalBusiness carries aggregateRating on / and /about").toBeDefined();
    expect(flag?.pages.sort()).toEqual(["http://localhost:18765/", "http://localhost:18765/about?x=1&y=two"].sort());
    expect(JSON.stringify(flag?.evidence)).toContain("5");
    expect(JSON.stringify(flag?.evidence)).toContain("40");
  });

  test("hours-conflict flags two normalised sets for one identity", () => {
    const flag = flagOf(readOutput(dir), "hours-conflict");
    expect(flag, "expected an hours-conflict flag: same identifier, different hour sets").toBeDefined();
    expect(flag?.pages.sort()).toEqual(["http://localhost:18765/", "http://localhost:18765/about?x=1&y=two"].sort());
    const evidence = JSON.stringify(flag?.evidence);
    expect(evidence).toContain("09:00");
    expect(evidence).toContain("08:00");
  });

  test("incomplete-entity flags the missing LocalBusiness properties without accusing anyone", () => {
    const flag = flagOf(readOutput(dir), "incomplete-entity");
    expect(flag, "expected an incomplete-entity flag on the main LocalBusiness").toBeDefined();
    expect(flag?.pages).toContain("http://localhost:18765/");
    const evidence = JSON.stringify(flag?.evidence);
    for (const missing of ["openingHoursSpecification", "geo", "priceRange", "telephone", "url"]) {
      expect(evidence, `expected missing property ${missing} in incomplete-entity evidence`).toContain(missing);
    }
    // "review needed" wording only; these patterns are never policy violations.
    expect(evidence).not.toMatch(/violation/i);
    const mainEntityFlag = flagOf(readOutput(dir), "ambiguous-main-entity");
    expect(mainEntityFlag).toBeUndefined();
  });
});

describe("extract-schema-values: hand-written edge cases", () => {
  test("T2 self-rating fires only at the 3-page threshold", () => {
    const three = seedRun([
      productWithRating("http://example.test/a"),
      productWithRating("http://example.test/b"),
      productWithRating("http://example.test/c"),
    ].join("\n"), "enabled", "http://example.test/");
    const threeResult = run(three);
    expect(threeResult.status, threeResult.stderr).toBe(0);
    const flag = flagOf(readOutput(three), "self-rating");
    expect(flag, "same ratingValue/reviewCount on Product on 3 pages should flag").toBeDefined();
    expect(flag?.pages.length).toBe(3);

    const two = seedRun([
      productWithRating("http://example.test/a"),
      productWithRating("http://example.test/b"),
    ].join("\n"), "enabled", "http://example.test/");
    const twoResult = run(two);
    expect(twoResult.status, twoResult.stderr).toBe(0);
    expect(flagOf(readOutput(two), "self-rating")).toBeUndefined();
  });

  test("a main-entity tie produces ambiguous-main-entity listing both candidates", () => {
    const dir = seedRun([
      businessPage("http://example.test/a", "https://id.test/#one", "One Biz"),
      businessPage("http://example.test/b", "https://id.test/#two", "Two Biz"),
    ].join("\n"), "enabled", "http://example.test/");
    const result = run(dir);
    expect(result.status, result.stderr).toBe(0);
    const output = readOutput(dir);
    const flag = flagOf(output, "ambiguous-main-entity");
    expect(flag, "two identities on equal page counts with none on the start page is a tie").toBeDefined();
    const evidence = JSON.stringify(flag?.evidence);
    expect(evidence).toContain("https://id.test/#one");
    expect(evidence).toContain("https://id.test/#two");
    expect(flagOf(output, "incomplete-entity")).toBeUndefined();
  });

  test("a not_captured run is not processed and writes no output", () => {
    const dir = seedRun(productWithRating("http://example.test/a"), "not_captured", "http://example.test/");
    const result = run(dir);
    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(dir, "schema-values.json")), "not_captured runs must not produce schema-values.json").toBe(false);
  });

  test("a subject with no path from subject0 is reported in unplaced, never dropped", () => {
    const dir = seedRun([
      businessPage("http://example.test/a", "https://id.test/#one", "One Biz"),
      line("http://example.test/a", "subject5", schema("name"), "Orphan"),
      line("http://example.test/a", "subject5", TYPE, schema("Thing")),
    ].join("\n"), "enabled", "http://example.test/");
    const result = run(dir);
    expect(result.status, result.stderr).toBe(0);
    const output = readOutput(dir);
    expect(output.unplaced).toEqual([{ url: "http://example.test/a", subject: "subject5" }]);
  });
});

describe("extract-schema-values: rule data and recorded run fixtures", () => {
  test("the committed rule file is the verbatim copy of the chart rule draft", () => {
    const digest = createHash("sha256").update(readFileSync(RULE_FILE)).digest("hex");
    expect(digest, "data/schema-value-rules.yaml must be the verbatim copy of issues/chart/seo-crawl-evidence/rules/schema-value-rules.yaml").toBe("57bc507504b8fe368326191ab7adc4af584e906955b36fc17e8c22b3b447f161");
  });

  test("the recorded replay run carries the export, schema-values.json and schema-review findings", () => {
    expect(existsSync(join(REPLAY, "raw", CONTAINS_CSV)), `MISSING_PREREQ(replay ${CONTAINS_CSV}): copy sd-controlled/${CONTAINS_CSV} into replay/raw/ and list it in replay/manifest.json files[]`).toBe(true);
    expect(existsSync(join(REPLAY, "schema-values.json")), "MISSING_PREREQ(replay schema-values.json): run bun .claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts integrations/tests/fixtures/seo-spider/sd-controlled/replay").toBe(true);
    const findings = JSON.parse(readFileSync(join(REPLAY, "deliverable", "findings.json"), "utf8")) as { findings: { category?: string; evidence?: Record<string, unknown> }[] };
    const review = findings.findings.filter((finding) => finding.category === "schema-review");
    expect(review.length, "ingest replay must emit schema-review findings from schema-values.json").toBeGreaterThanOrEqual(3);
    const evidence = JSON.stringify(review);
    expect(evidence).toContain("self-rating");
    expect(evidence).toContain("hours-conflict");
    expect(evidence).toContain("incomplete-entity");
    expect(evidence).toContain("http://localhost:18765/about?x=1&y=two");

    const triaged = JSON.parse(readFileSync(join(REPLAY, "deliverable", "findings-triaged.json"), "utf8")) as { findings: { category?: string; severity?: string; fixability?: string }[] };
    const flagged = triaged.findings.filter((finding) => finding.category === "schema-review");
    for (const finding of flagged) {
      expect(finding.fixability).toBe("review-needed");
      expect(["warning", "info"]).toContain(finding.severity ?? "");
    }
  });

  test("the live mdconsultingny run fixture carries the export, values output and provenance", () => {
    const crawlsDir = join(LIVE_FIXTURE_ROOT, "crawls");
    const latest = JSON.parse(readFileSync(join(LIVE_FIXTURE_ROOT, "latest.json"), "utf8")) as { path?: string };
    const latestRef = latest.path ?? "";
    const runDir = join(LIVE_FIXTURE_ROOT, latestRef);
    expect(latestRef, "MISSING_PREREQ(live fixture): advance latest.json to the U4 mdconsultingny pull run").not.toBe("crawls/2026-10-13T22-03-40Z-7c409a23");
    expect(existsSync(join(runDir, "raw", CONTAINS_CSV)), `MISSING_PREREQ(live fixture ${CONTAINS_CSV}): copy the real pull's export into ${runDir}/raw/`).toBe(true);
    expect(existsSync(join(runDir, "schema-values.json")), "MISSING_PREREQ(live fixture schema-values.json): run extract-schema-values.ts on the pulled run and copy the output").toBe(true);
    expect(existsSync(join(runDir, "provenance.json")), "MISSING_PREREQ(live fixture provenance.json)").toBe(true);
    const manifest = JSON.parse(readFileSync(join(runDir, "manifest.json"), "utf8")) as { files?: { name: string }[] };
    expect(manifest.files?.some((file) => file.name === CONTAINS_CSV), "live fixture manifest.files must name the contains export").toBe(true);
    expect(readdirSync(join(crawlsDir))).toContain("2026.08.11.04.53.58");
  });
});


test("shared nested subjects expand on every acyclic reference while cycles stay bounded", () => {
  const url = "http://example.test/";
  const dir = seedRun([
    businessPage(url, "https://id.test/#one", "One Biz"),
    line(url, "subject1", schema("address"), "subject2"),
    line(url, "subject1", schema("location"), "subject2"),
    line(url, "subject2", TYPE, schema("PostalAddress")),
    line(url, "subject2", schema("streetAddress"), "1 Main St"),
    line(url, "subject2", schema("parentOrganization"), "subject1"),
  ].join("\n"), "enabled", url);
  try {
    const result = run(dir);
    expect(result.status, result.stderr).toBe(0);
    const entity = entitiesOf(readOutput(dir), url)[0];
    expect(entity.properties.location).toEqual(entity.properties.address);
    expect(entity.properties.location).toEqual({
      types: ["PostalAddress"],
      properties: { streetAddress: "1 Main St", parentOrganization: "subject1" },
    });
  } finally {
    rmSync(dir, { recursive: true });
  }
});


test("main selection includes the recorded unidentified RDFa business on the start page", () => {
  const url = "http://localhost:18765/rdfa";
  const csv = readFileSync(join(CONTROLLED, CONTAINS_CSV), "utf8").split(/\r?\n/).slice(1).join("\n");
  const dir = seedRun(csv, "enabled", url);
  try {
    const result = run(dir);
    expect(result.status, result.stderr).toBe(0);
    const flag = flagOf(readOutput(dir), "incomplete-entity");
    expect(flag?.pages).toEqual([url]);
    expect(flag?.evidence.type).toBe("Organization");
    expect(flag?.evidence.missing).toContain("address");
    expect(flagOf(readOutput(dir), "self-rating")).toBeUndefined();
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("main selection keeps unidentified incomplete businesses separate across pages", () => {
  const url = "http://example.test/";
  const csv = [url, "http://example.test/about"].flatMap((page) => [
    line(page, "subject0", "JSON-LD", "subject1"),
    line(page, "subject1", TYPE, schema("LocalBusiness")),
    line(page, "subject1", schema("name"), "One Biz"),
  ]).join("\n");
  const dir = seedRun(csv, "enabled", url);
  try {
    const result = run(dir);
    expect(result.status, result.stderr).toBe(0);
    const flag = flagOf(readOutput(dir), "incomplete-entity");
    expect(flag?.pages).toEqual([url]);
    expect(flag?.evidence.type).toBe("LocalBusiness");
    expect(flag?.evidence.missing).toContain("address");
  } finally {
    rmSync(dir, { recursive: true });
  }
});


test("self-rating evidence includes values when only a later business page is rated", () => {
  const url = "http://example.test/";
  const rated = "http://example.test/about";
  const dir = seedRun([
    businessPage(url, "https://id.test/#one", "One Biz"),
    businessPage(rated, "https://id.test/#one", "One Biz"),
    line(rated, "subject1", schema("aggregateRating"), "subject2"),
    line(rated, "subject2", TYPE, schema("AggregateRating")),
    line(rated, "subject2", schema("ratingValue"), "4.2"),
    line(rated, "subject2", schema("reviewCount"), "17"),
  ].join("\n"), "enabled", url);
  try {
    const result = run(dir);
    expect(result.status, result.stderr).toBe(0);
    const flag = flagOf(readOutput(dir), "self-rating");
    expect(flag?.pages).toEqual([rated]);
    expect(flag?.evidence.rating).toEqual({ ratingValue: "4.2", reviewCount: "17" });
  } finally {
    rmSync(dir, { recursive: true });
  }
});
