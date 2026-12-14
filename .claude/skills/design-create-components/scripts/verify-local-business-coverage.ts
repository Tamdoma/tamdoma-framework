import { existsSync, readFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

import { assertArrayEquals, readJson, splitMarkdownRow, uniqueInOrder } from "./lib/coverage-verifier-helpers";

type BusinessScope = "PLB" | "SAB";

interface ContractRow {
  rowNumber: number;
  businessScopeTrigger: string;
  industryTrigger: string;
  pageTypeTrigger: string;
  requiredComponentId: string;
  taxonomyCategory: string;
  consumesShape: string;
  referenceTemplate: string;
}

interface HandoffPage {
  title: string;
  url: string;
  pageType?: string;
  contentPath: string;
}

interface Handoff {
  inputs: {
    business_scope: string;
    industry?: string;
    pages: HandoffPage[];
  };
}

interface ExpectedFixture {
  required_component_ids: string[];
}

interface FixtureResult {
  name: string;
  requiredComponentIds: string[];
  negative: boolean;
}

const contractMarker =
  "<!-- verifier-contract: column-order Business Scope Trigger | Industry Trigger | Page Type Trigger | Required Component ID | Taxonomy Category | consumes_shape | Reference Template -->";

const expectedHeaders = [
  "Business Scope Trigger",
  "Industry Trigger",
  "Page Type Trigger",
  "Required Component ID",
  "Taxonomy Category",
  "consumes_shape",
  "Reference Template",
];

const localBusinessScopes = new Set<BusinessScope>(["PLB", "SAB"]);
const localBusinessComponentIds = new Set<string>([
  "comp-section-client-gallery",
  "comp-section-service-area-grid",
  "comp-section-services-directory",
]);

const scriptDir = dirname(fileURLToPath(import.meta.url));
const skillRoot = resolve(scriptDir, "..");
const contractPath = join(skillRoot, "kit", "contracts.md");
const fixtureRoot = join(skillRoot, "kit", "fixtures", "local-business-coverage");

function parseContractRows(markdown: string): ContractRow[] {
  const markerIndex = markdown.indexOf(contractMarker);
  if (markerIndex === -1) {
    throw new Error(`Missing local-business verifier contract marker in ${contractPath}`);
  }

  const lines = markdown.slice(markerIndex + contractMarker.length).split(/\r?\n/);
  const tableLines: string[] = [];

  for (const line of lines) {
    if (line.trim() === "" && tableLines.length === 0) {
      continue;
    }

    if (!line.trim().startsWith("|")) {
      break;
    }

    tableLines.push(line);
  }

  if (tableLines.length < 3) {
    throw new Error(`Local-business verifier contract table is incomplete in ${contractPath}`);
  }

  const header = splitMarkdownRow(tableLines[0]);
  assertArrayEquals("contract header", header, expectedHeaders);

  return tableLines.slice(2).map((line, index) => {
    const cells = splitMarkdownRow(line);
    if (cells.length !== expectedHeaders.length) {
      throw new Error(`Local-business contract row ${index + 1} has ${cells.length} cells`);
    }

    return {
      rowNumber: index + 1,
      businessScopeTrigger: cells[0],
      industryTrigger: cells[1],
      pageTypeTrigger: cells[2],
      requiredComponentId: cells[3],
      taxonomyCategory: cells[4],
      consumesShape: cells[5],
      referenceTemplate: cells[6],
    };
  });
}

function normalizePageType(pageType: string | undefined): string | null {
  return pageType === undefined ? null : pageType.trim().toLowerCase().replace(/_/g, "-");
}

function pageTypeSet(pages: HandoffPage[]): Set<string> {
  const normalized = pages
    .map((page) => normalizePageType(page.pageType))
    .filter((pageType): pageType is string => pageType !== null);
  return new Set(normalized);
}

function triggerContains(trigger: string, value: string): boolean {
  return trigger.split("|").includes(value);
}

function industrySatisfied(row: ContractRow, industry: string | undefined): boolean {
  return row.industryTrigger === "Any" || (typeof industry === "string" && triggerContains(row.industryTrigger, industry.toLowerCase()));
}

function rowIsSatisfied(row: ContractRow, handoff: Handoff): boolean {
  const businessScope = handoff.inputs.business_scope.toUpperCase();
  const pageTypes = pageTypeSet(handoff.inputs.pages);

  return (
    localBusinessScopes.has(businessScope as BusinessScope) &&
    triggerContains(row.businessScopeTrigger, businessScope) &&
    industrySatisfied(row, handoff.inputs.industry) &&
    normalizePageType(row.pageTypeTrigger) === "service" &&
    pageTypes.has("service")
  );
}

function satisfiedRows(rows: ContractRow[], handoff: Handoff): ContractRow[] {
  return rows.filter((row) => rowIsSatisfied(row, handoff));
}

function localBusinessCoverageHalt(requiredComponentIds: string[], gapTableComponentIds: string[]): string | null {
  if (requiredComponentIds.length === 0) {
    return null;
  }

  const present = new Set(gapTableComponentIds);
  const missing = requiredComponentIds.filter((componentId) => !present.has(componentId));

  return missing.length === 0 ? null : `HALT: LOCAL_BUSINESS_COVERAGE_FAILED: ${missing.join(", ")}`;
}

function runFixture(
  name:
    | "plb-plumbing-positive"
    | "plb-pest-control-positive"
    | "plb-no-industry-positive"
    | "plb-cleaning-positive-gallery"
    | "plb-plumbing-negative-no-detail"
    | "b2b-negative-scope",
  rows: ContractRow[],
): FixtureResult {
  const fixturePath = join(fixtureRoot, name);
  const handoffPath = join(fixturePath, "handoff.json");
  const expectedPath = join(fixturePath, "expected.json");

  if (!existsSync(handoffPath)) {
    throw new Error(`Missing fixture handoff: ${handoffPath}`);
  }

  if (!existsSync(expectedPath)) {
    throw new Error(`Missing fixture expected output: ${expectedPath}`);
  }

  const handoff = readJson<Handoff>(handoffPath);
  const expected = readJson<ExpectedFixture>(expectedPath);
  const requiredRows = satisfiedRows(rows, handoff);
  const requiredComponentIds = uniqueInOrder(requiredRows.map((row) => row.requiredComponentId));

  assertArrayEquals(`${name} required_component_ids`, requiredComponentIds, expected.required_component_ids);

  const completeHalt = localBusinessCoverageHalt(requiredComponentIds, requiredComponentIds);
  if (completeHalt !== null) {
    throw new Error(`${name} complete gap table should not halt: ${completeHalt}`);
  }

  if (requiredComponentIds.length > 0) {
    const incompleteHalt = localBusinessCoverageHalt(requiredComponentIds, requiredComponentIds.slice(1));
    const expectedHalt = `HALT: LOCAL_BUSINESS_COVERAGE_FAILED: ${requiredComponentIds[0]}`;
    if (incompleteHalt !== expectedHalt) {
      throw new Error(`${name} halt mismatch: expected "${expectedHalt}", got "${incompleteHalt}"`);
    }
  }

  return {
    name,
    requiredComponentIds,
    negative: expected.required_component_ids.length === 0,
  };
}

interface CaseResult<T> {
  name: string;
  status: "pass" | "fail";
  reason: string;
  result?: T;
}

function runCase<T>(name: string, action: () => T): CaseResult<T> {
  try {
    return { name, status: "pass", reason: "", result: action() };
  } catch (error) {
    return { name, status: "fail", reason: error instanceof Error ? error.message : String(error) };
  }
}

const contractMarkdown = readFileSync(contractPath, "utf8");
const rows = parseContractRows(contractMarkdown);

const results: Array<CaseResult<FixtureResult | undefined>> = (
  ["plb-plumbing-positive", "plb-pest-control-positive", "plb-no-industry-positive", "plb-cleaning-positive-gallery", "plb-plumbing-negative-no-detail", "b2b-negative-scope"] as const
).map((name) => runCase(name, () => runFixture(name, rows)));

const negativeIds = results
  .filter((entry) => entry.result !== undefined && entry.result.negative)
  .flatMap((entry) => (entry.result === undefined ? [] : entry.result.requiredComponentIds));

results.push(
  runCase("negative fixtures produce no local-business components", () => {
    const unexpected = negativeIds.filter((componentId) => localBusinessComponentIds.has(componentId));
    if (unexpected.length > 0) {
      throw new Error(`negative fixtures produced local-business component IDs: ${unexpected.join(", ")}`);
    }
    return undefined;
  }),
);

let failures = 0;
for (const entry of results) {
  if (entry.status === "fail") failures += 1;
  if (entry.status === "fail") {
    console.log(`FAIL ${entry.name} ${entry.reason}`);
  } else {
    const ids = entry.result === undefined || entry.result.requiredComponentIds.length === 0 ? "" : ` ${entry.result.requiredComponentIds.join(", ")}`;
    console.log(`PASS ${entry.name}${ids}`);
  }
}
if (failures > 0) {
  process.exit(1);
}

const positive = results[0].result as FixtureResult;
console.log(
  `Local-business coverage verification passed: ${positive.requiredComponentIds.length} positive components, ${negativeIds.filter((componentId) => localBusinessComponentIds.has(componentId)).length} inert components.`,
);
