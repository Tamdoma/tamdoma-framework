import { existsSync, readFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

type EcommerceToken = "product" | "category" | "collection" | "functional";

interface ContractRow {
  rowNumber: number;
  pageTypeTrigger: string;
  requiredUrlPattern: string;
  requiredShapeType: string;
  requiredComponentId: string;
  taxonomyCategory: string;
}

interface HandoffPage {
  title: string;
  url: string;
  pageType?: string;
  contentPath: string;
}

interface Handoff {
  inputs: {
    pages: HandoffPage[];
  };
}

interface EcommercePageType {
  token: EcommerceToken;
  url: string;
}

interface ExpectedFixture {
  ecommerce_page_types: EcommercePageType[];
  required_shape_types: string[];
  required_component_ids: string[];
}

interface InventoryEntry {
  type: string;
  status: "matched" | "needs-adaptation" | "needs-creation";
  source: "variant" | "content" | "ia";
  variant_match: string | null;
  notes: string;
}

interface FixtureResult {
  name: string;
  ecommercePageTypes: EcommercePageType[];
  requiredShapeTypes: string[];
  requiredComponentIds: string[];
  injectedInventory: InventoryEntry[];
}

const contractMarker =
  "<!-- verifier-contract: column-order Page-type Trigger | Required URL Pattern | Required Shape Type | Required Component ID | Taxonomy Category -->";

const expectedHeaders = [
  "Page-type Trigger",
  "Required URL Pattern",
  "Required Shape Type",
  "Required Component ID",
  "Taxonomy Category",
];

const canonicalTokens = new Map<string, EcommerceToken>([
  ["PRODUCT", "product"],
  ["CATEGORY", "category"],
  ["COLLECTION", "collection"],
  ["FUNCTIONAL", "functional"],
]);

const ecommerceComponentIds = new Set<string>([
  "comp-section-pdp-layout",
  "comp-section-product-specs",
  "comp-block-subscribe-save",
  "comp-section-cross-sell",
  "comp-section-category-grid",
  "comp-block-category-sidebar",
  "comp-block-breadcrumb-trail",
  "comp-section-cart-summary",
  "comp-block-cart-line-item",
  "comp-section-checkout-steps",
  "comp-block-trust-signal-bar",
  "comp-block-service-cross-link",
]);

const scriptDir = dirname(fileURLToPath(import.meta.url));
const skillRoot = resolve(scriptDir, "..");
const contractPath = join(skillRoot, "kit", "contracts.md");
const fixtureRoot = join(skillRoot, "kit", "fixtures", "ecommerce-coverage");

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function splitMarkdownRow(line: string): string[] {
  const trimmed = line.trim();
  const body = trimmed.slice(1, trimmed.endsWith("|") ? -1 : undefined);
  const cells: string[] = [];
  let current = "";
  let escaped = false;

  for (const character of body) {
    if (escaped) {
      current += character;
      escaped = false;
      continue;
    }

    if (character === "\\") {
      escaped = true;
      continue;
    }

    if (character === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }

    current += character;
  }

  cells.push(current.trim());
  return cells;
}

function parseContractRows(markdown: string): ContractRow[] {
  const markerIndex = markdown.indexOf(contractMarker);
  if (markerIndex === -1) {
    throw new Error(`Missing e-commerce verifier contract marker in ${contractPath}`);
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
    throw new Error(`E-commerce verifier contract table is incomplete in ${contractPath}`);
  }

  const header = splitMarkdownRow(tableLines[0]);
  assertArrayEquals("contract header", header, expectedHeaders);

  return tableLines.slice(2).map((line, index) => {
    const cells = splitMarkdownRow(line);
    if (cells.length !== expectedHeaders.length) {
      throw new Error(`E-commerce contract row ${index + 1} has ${cells.length} cells`);
    }

    return {
      rowNumber: index + 1,
      pageTypeTrigger: cells[0],
      requiredUrlPattern: cells[1],
      requiredShapeType: cells[2],
      requiredComponentId: cells[3],
      taxonomyCategory: cells[4],
    };
  });
}

function deriveEcommercePageTypes(pages: HandoffPage[]): EcommercePageType[] {
  return pages
    .map((page) => {
      const token = page.pageType === undefined ? undefined : canonicalTokens.get(page.pageType.toUpperCase());
      return token === undefined ? null : { token, url: page.url };
    })
    .filter((pageType): pageType is EcommercePageType => pageType !== null);
}

function tokensFromTrigger(trigger: string): EcommerceToken[] {
  const rawTokens = trigger.startsWith("Any ") ? trigger.slice("Any ".length).split("|") : [trigger];

  return rawTokens.map((rawToken) => {
    const token = canonicalTokens.get(rawToken);
    if (token === undefined) {
      throw new Error(`Unknown e-commerce trigger token: ${rawToken}`);
    }

    return token;
  });
}

function rowIsSatisfied(row: ContractRow, ecommercePageTypes: EcommercePageType[]): boolean {
  const tokens = tokensFromTrigger(row.pageTypeTrigger);
  return ecommercePageTypes.some((pageType) => {
    const tokenMatches = tokens.includes(pageType.token);
    const urlMatches =
      row.requiredUrlPattern === "---" ? true : new RegExp(row.requiredUrlPattern).test(pageType.url);

    return tokenMatches && urlMatches;
  });
}

function satisfiedRows(rows: ContractRow[], ecommercePageTypes: EcommercePageType[]): ContractRow[] {
  return rows.filter((row) => rowIsSatisfied(row, ecommercePageTypes));
}

function uniqueInOrder(values: string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) === index);
}

function injectRequiredShapes(
  rows: ContractRow[],
  ecommercePageTypes: EcommercePageType[],
  baseInventory: InventoryEntry[] = [],
): InventoryEntry[] {
  const inventory: InventoryEntry[] = baseInventory.map((entry) => ({ ...entry }));

  for (const row of satisfiedRows(rows, ecommercePageTypes)) {
    if (inventory.some((entry) => entry.type === row.requiredShapeType)) {
      continue;
    }

    inventory.push({
      type: row.requiredShapeType,
      status: "needs-creation",
      source: "content",
      variant_match: null,
      notes: `required by ecommerce coverage contract row ${row.rowNumber}`,
    });
  }

  return inventory;
}

function ecommerceCoverageHalt(
  ecommercePageTypes: EcommercePageType[],
  requiredComponentIds: string[],
  gapTableComponentIds: string[],
): string | null {
  if (ecommercePageTypes.length === 0) {
    return null;
  }

  const present = new Set(gapTableComponentIds);
  const missing = requiredComponentIds.filter((componentId) => !present.has(componentId));

  return missing.length === 0 ? null : `HALT: ECOMMERCE_COVERAGE_FAILED: ${missing.join(", ")}`;
}

function runFixture(name: "shop-positive" | "shop-negative", rows: ContractRow[]): FixtureResult {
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
  const ecommercePageTypes = deriveEcommercePageTypes(handoff.inputs.pages);
  const requiredRows = satisfiedRows(rows, ecommercePageTypes);
  const requiredShapeTypes = uniqueInOrder(requiredRows.map((row) => row.requiredShapeType));
  const requiredComponentIds = uniqueInOrder(requiredRows.map((row) => row.requiredComponentId));
  const injectedInventory = injectRequiredShapes(rows, ecommercePageTypes);

  assertArrayEquals(`${name} ecommerce_page_types`, ecommercePageTypes, expected.ecommerce_page_types);
  assertArrayEquals(`${name} required_shape_types`, requiredShapeTypes, expected.required_shape_types);
  assertArrayEquals(`${name} required_component_ids`, requiredComponentIds, expected.required_component_ids);
  assertArrayEquals(
    `${name} injected inventory shape types`,
    injectedInventory.map((entry) => entry.type),
    expected.required_shape_types,
  );

  if (expected.required_shape_types.length > 0) {
    const seededInventory: InventoryEntry[] = [
      {
        type: expected.required_shape_types[0],
        status: "matched",
        source: "variant",
        variant_match: "seeded-existing-component",
        notes: "seeded existing inventory",
      },
    ];
    const seededResult = injectRequiredShapes(rows, ecommercePageTypes, seededInventory);
    const seededShapeTypes = seededResult.map((entry) => entry.type);
    const firstRequiredShapeCount = seededShapeTypes.filter((shapeType) => shapeType === expected.required_shape_types[0])
      .length;

    assertArrayEquals(`${name} seeded inventory shape types`, seededShapeTypes, expected.required_shape_types);
    if (firstRequiredShapeCount !== 1) {
      throw new Error(`${name} duplicate injection for ${expected.required_shape_types[0]}`);
    }

    const productCardSeed: InventoryEntry[] = [
      {
        type: "product-card",
        status: "matched",
        source: "content",
        variant_match: "comp-block-product-card",
        notes: "seeded product-card content shape",
      },
    ];
    const productCardSeededResult = injectRequiredShapes(rows, ecommercePageTypes, productCardSeed);
    assertArrayEquals(
      `${name} product-card seed keeps distinct required shapes`,
      productCardSeededResult.map((entry) => entry.type),
      ["product-card", ...expected.required_shape_types],
    );
  }

  const nonEcommerceSeed: InventoryEntry[] = [
    {
      type: "service-summary",
      status: "matched",
      source: "variant",
      variant_match: "comp-section-service-summary",
      notes: "seeded non-commerce inventory",
    },
  ];
  const nonEcommerceSeededResult = injectRequiredShapes(rows, ecommercePageTypes, nonEcommerceSeed);
  if (expected.required_shape_types.length === 0) {
    assertArrayEquals(`${name} negative seeded inventory unchanged`, nonEcommerceSeededResult, nonEcommerceSeed);
  }

  const completeHalt = ecommerceCoverageHalt(ecommercePageTypes, requiredComponentIds, requiredComponentIds);
  if (completeHalt !== null) {
    throw new Error(`${name} complete gap table should not halt: ${completeHalt}`);
  }

  if (requiredComponentIds.length > 0) {
    const incompleteHalt = ecommerceCoverageHalt(ecommercePageTypes, requiredComponentIds, requiredComponentIds.slice(1));
    const expectedHalt = `HALT: ECOMMERCE_COVERAGE_FAILED: ${requiredComponentIds[0]}`;
    if (incompleteHalt !== expectedHalt) {
      throw new Error(`${name} halt mismatch: expected "${expectedHalt}", got "${incompleteHalt}"`);
    }
  }

  return {
    name,
    ecommercePageTypes,
    requiredShapeTypes,
    requiredComponentIds,
    injectedInventory,
  };
}

function assertFunctionalUrlDisambiguation(rows: ContractRow[]): void {
  const cases: { label: string; pageTypes: EcommercePageType[]; expectedComponentIds: string[] }[] = [
    {
      label: "functional cart",
      pageTypes: [{ token: "functional", url: "/cart/" }],
      expectedComponentIds: [
        "comp-section-cart-summary",
        "comp-block-cart-line-item",
        "comp-block-trust-signal-bar",
      ],
    },
    {
      label: "functional checkout",
      pageTypes: [{ token: "functional", url: "/checkout/" }],
      expectedComponentIds: ["comp-section-checkout-steps", "comp-block-trust-signal-bar"],
    },
    {
      label: "functional account",
      pageTypes: [{ token: "functional", url: "/account/" }],
      expectedComponentIds: ["comp-block-trust-signal-bar"],
    },
    {
      label: "functional shipping",
      pageTypes: [{ token: "functional", url: "/shipping/" }],
      expectedComponentIds: ["comp-block-trust-signal-bar"],
    },
  ];

  for (const testCase of cases) {
    assertArrayEquals(
      `${testCase.label} URL disambiguation`,
      uniqueInOrder(satisfiedRows(rows, testCase.pageTypes).map((row) => row.requiredComponentId)),
      testCase.expectedComponentIds,
    );
  }
}

function assertArrayEquals<T>(label: string, actual: T[], expected: T[]): void {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`${label} mismatch\nexpected: ${expectedJson}\nactual:   ${actualJson}`);
  }
}

const contractMarkdown = readFileSync(contractPath, "utf8");
const rows = parseContractRows(contractMarkdown);
const positive = runFixture("shop-positive", rows);
const negative = runFixture("shop-negative", rows);
assertFunctionalUrlDisambiguation(rows);
const unexpectedNegativeIds = negative.requiredComponentIds.filter((componentId) => ecommerceComponentIds.has(componentId));

if (unexpectedNegativeIds.length > 0) {
  throw new Error(`shop-negative produced e-commerce component IDs: ${unexpectedNegativeIds.join(", ")}`);
}

console.log(
  `E-commerce coverage verification passed: ${positive.requiredComponentIds.length} positive components, ${negative.requiredComponentIds.length} negative components.`,
);
