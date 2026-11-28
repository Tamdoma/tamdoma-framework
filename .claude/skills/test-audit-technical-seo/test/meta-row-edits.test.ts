import { describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

// meta-row-change: scripts/apply-meta-row-edits.ts is the only writer of
// meta-mapping.md in the targeted/apply-change route. It rewrites the Quick
// Reference cell, the matching Page-by-Page block cell with its character
// count, and the route's Summary row cells whose header names the edited
// field (a number becomes the new length, the old H1 text becomes the new H1,
// any other cell stays), prints meta-plan-summary.js plan_violations for the
// changed rows, fails naming the route on an unknown route and leaves every
// other byte unchanged. A file without ## Summary gets none.

const SCRIPT = join(import.meta.dir, "..", "scripts", "apply-meta-row-edits.ts");
const REQUIRE = createRequire(import.meta.url);
const { parseMetaMapping, normalizeRouteKey } = REQUIRE("../../_shared/libraries/meta-slice/meta-mapping.js") as {
  parseMetaMapping: (markdown: string) => Map<string, { route: string; title: string; description: string; h1: string }>;
  normalizeRouteKey: (route: string) => string;
};

const LOCAL = join(import.meta.dir, "../../../hooks/tests/fixtures/schema-spine/recordings/producer-local/output/meta-mapping.md");
const NATIONAL = join(import.meta.dir, "../../../hooks/tests/fixtures/schema-spine/recordings/producer-national/output/meta-mapping.md");
const ECOMMERCE = join(import.meta.dir, "../../../hooks/tests/fixtures/ia-spine/seo-planning/ecommerce/output/meta-mapping.md");
const NO_SUMMARY = join(import.meta.dir, "..", "kit", "fixtures", "meta-row-edits", "no-summary.md");
const PRODUCER_ECOMMERCE = join(import.meta.dir, "../../../hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/meta-mapping.md");

type Field = "title" | "description" | "h1";
interface Edit {
  route: string;
  field: Field;
  value: string;
}

const FIELD_LABEL: Record<Field, string> = {
  title: "Title Tag",
  description: "Meta Description",
  h1: "H1",
};

const withTemp = (fn: (dir: string) => void): void => {
  const dir = mkdtempSync(join(tmpdir(), "meta-row-edits-"));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const stage = (dir: string, fixture: string): string => {
  const target = join(dir, "meta-mapping.md");
  cpSync(fixture, target);
  return target;
};

const runScript = (mappingPath: string, edits: Edit[]): { status: number; stdout: string; stderr: string } => {
  const editsPath = `${mappingPath}.edits.json`;
  writeFileSync(editsPath, JSON.stringify(edits, null, 2) + "\n", "utf8");
  try {
    const result = spawnSync("bun", [SCRIPT, "--mapping", mappingPath, "--edits", editsPath], { encoding: "utf8" });
    return { status: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
  } finally {
    rmSync(editsPath, { force: true });
  }
};

// --- independent byte oracle ------------------------------------------------
// The oracle rebuilds expected bytes without the script's span machinery:
// fixture rows are split on plain pipes and reconstructed with single-space
// padding, and every row the oracle touches must round-trip exactly or the
// oracle itself fails, so drift in fixture shape never passes silently.

function cellsOf(row: string): string[] {
  return row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

function rebuildRow(cells: string[]): string {
  return "| " + cells.join(" | ") + " |";
}

function trustedCells(row: string): string[] {
  const cells = cellsOf(row);
  if (rebuildRow(cells) !== row) {
    throw new Error(`oracle: row padding is not uniform: ${row.slice(0, 80)}`);
  }
  return cells;
}

function unique<T>(items: T[], what: string): T {
  if (items.length !== 1) throw new Error(`oracle: expected exactly one ${what}, got ${items.length}`);
  return items[0];
}

function quickRefDataRowIndices(lines: string[]): number[] {
  const headerIndex = lines.findIndex((line) => {
    const normalized = line.toLowerCase();
    return normalized.includes("| page url |") && normalized.includes("| title tag |") && normalized.includes("| meta description |");
  });
  if (headerIndex === -1) throw new Error("oracle: no Quick Reference header");
  const indices: number[] = [];
  for (let index = headerIndex + 2; index < lines.length; index += 1) {
    if (!lines[index].trim().startsWith("|")) break;
    indices.push(index);
  }
  return indices;
}

function summaryRowIndices(lines: string[]): { headerIndex: number; headerCells: string[]; dataIndices: number[] } | null {
  const heading = lines.findIndex((line) => /^##\s+Summary\s*$/.test(line.trim()));
  if (heading === -1) return null;
  const headerIndex = lines.findIndex((line, index) => index > heading && line.trim().startsWith("|"));
  if (headerIndex === -1) return null;
  const dataIndices: number[] = [];
  for (let index = headerIndex + 2; index < lines.length; index += 1) {
    if (!lines[index].trim().startsWith("|")) break;
    dataIndices.push(index);
  }
  return { headerIndex, headerCells: trustedCells(lines[headerIndex]), dataIndices };
}

function replaceCell(line: string, cellIndex: number, next: string): string {
  const cells = trustedCells(line);
  cells[cellIndex] = next;
  return rebuildRow(cells);
}

function replaceDigitsInCell(line: string, cellIndex: number, digits: string): string {
  const cells = trustedCells(line);
  const cell = cells[cellIndex];
  if (!/\d/.test(cell)) throw new Error(`oracle: notes cell holds no digits: ${cell}`);
  cells[cellIndex] = cell.replace(/\d+/, digits);
  return rebuildRow(cells);
}

// Apply one edit's expected byte effect to the oracle's line array, using the
// pre-edit file. Exactly the rows the script may touch change; the caller then
// asserts whole-file byte equality against the script's output.
function applyOracleEdit(lines: string[], edit: Edit): void {
  const routeKey = normalizeRouteKey(edit.route);
  const mapping = parseMetaMapping(lines.join("\n"));
  const record = mapping.get(routeKey);
  if (!record) throw new Error(`oracle: route ${edit.route} not in mapping`);
  const oldValue = edit.field === "title" ? record.title : edit.field === "description" ? record.description : record.h1;
  if (oldValue === "") throw new Error(`oracle: no old ${edit.field} for ${edit.route}`);
  const newLength = String(edit.value.length);

  // Quick Reference: the data row for the route replaces the whole edited-field cell.
  const qrRowIndex = unique(
    quickRefDataRowIndices(lines).filter((index) => normalizeRouteKey(cellsOf(lines[index])[0]) === routeKey),
    "quick-reference row for " + edit.route
  );
  const qrCells = trustedCells(lines[qrRowIndex]);
  const fieldIndex = unique(
    qrCells.map((cell, index) => (cell === oldValue ? index : -1)).filter((index) => index !== -1),
    "quick-reference cell holding the old value"
  );
  lines[qrRowIndex] = replaceCell(lines[qrRowIndex], fieldIndex, edit.value);

  // Page-by-Page block: the row labeled with the field inside the route's block.
  let blockStart = -1;
  let blockEnd = lines.length;
  for (let index = 0; index < lines.length; index += 1) {
    if (!lines[index].startsWith("### ")) continue;
    const nextHeading = lines.findIndex((other, otherIndex) => otherIndex > index && other.startsWith("### "));
    const end = nextHeading === -1 ? lines.length : nextHeading;
    const urlLine = lines.slice(index + 1, end).find((line) => line.trim().startsWith("| **URL**"));
    if (urlLine && normalizeRouteKey(cellsOf(urlLine)[1]) === routeKey) {
      blockStart = index;
      blockEnd = end;
      break;
    }
  }
  if (blockStart === -1) throw new Error(`oracle: no page block for ${edit.route}`);
  const labelRowIndex = unique(
    lines
      .map((line, index) => ({ line, index }))
      .filter(({ line, index }) => index > blockStart && index < blockEnd && line.trim().startsWith(`| **${FIELD_LABEL[edit.field]}**`))
      .map(({ index }) => index),
    "page block row for " + FIELD_LABEL[edit.field]
  );
  lines[labelRowIndex] = replaceCell(lines[labelRowIndex], 1, edit.value);
  if (edit.field !== "h1") {
    lines[labelRowIndex] = replaceDigitsInCell(lines[labelRowIndex], 2, newLength);
  }

  // Summary: the route row's cells under a header naming the edited field.
  // A summary whose data rows match no mapping route is an aggregate table
  // (shape: Check | Result) and carries no per-route cells: no summary edit.
  const summary = summaryRowIndices(lines);
  if (summary !== null) {
    const isAggregate = !summary.dataIndices.some((index) => mapping.has(normalizeRouteKey(cellsOf(lines[index])[0])));
    if (!isAggregate) {
    const summaryRowIndex = unique(
      summary.dataIndices.filter((index) => normalizeRouteKey(cellsOf(lines[index])[0]) === routeKey),
      "summary row for " + edit.route
    );
    summary.headerCells.forEach((header, column) => {
      if (!header.toLowerCase().includes(edit.field)) return;
      const cells = trustedCells(lines[summaryRowIndex]);
      const cell = cells[column];
      if (/^\d+$/.test(cell)) {
        lines[summaryRowIndex] = replaceCell(lines[summaryRowIndex], column, newLength);
        return;
      }
      if (edit.field === "h1" && cell === oldValue) {
        lines[summaryRowIndex] = replaceCell(lines[summaryRowIndex], column, edit.value);
      }
    });
    }
  }
}

function expectedBytes(original: string, edits: Edit[]): string {
  const lines = original.split("\n");
  for (const edit of edits) {
    applyOracleEdit(lines, edit);
  }
  return lines.join("\n");
}

function readBack(mappingPath: string, route: string): { route: string; title: string; description: string; h1: string } {
  const mapping = parseMetaMapping(readFileSync(mappingPath, "utf8"));
  const record = mapping.get(normalizeRouteKey(route));
  if (!record) throw new Error(`read-back: route ${route} missing`);
  return record;
}

// Values are fixed fixtures of this test; lengths are computed from them so
// expectations never rot with wording tweaks.
const T1_DESCRIPTION = "Drain cleaning in Harrison that clears blocked drains for homes and shops on a scheduled visit. Call Spine Plumbing Co at 555-013-4477 to book a drain cleaning visit this week.";
const T2_H1 = "Cloud Inventory Software for Every Warehouse";
const T3_TITLE = "Sencha Green Tea Loose-Leaf - Fernhollow Tea Co.";
const T4_TITLE = "Fixture Plumbing Repipes - Maple Grove, MN";
const T8_H1 = "Loose-Leaf Sencha, Brewed Hot or Iced";
const T5_TITLE = "Contact Spine Plumbing Co - Harrison Plumbers";
const T5_DESCRIPTION = "Contact Spine Plumbing Co, your Harrison plumber. Call 555-013-4477 weekdays 8am-6pm, or send the form and the office calls back the same business day.";

describe("apply-meta-row-edits over the recorded mappings", () => {
  test("producer-local description edit: 'NN chars' count form, summary length cells and violation print", () => withTemp((dir) => {
    const mappingPath = stage(dir, LOCAL);
    const original = readFileSync(mappingPath, "utf8");
    const edits: Edit[] = [{ route: "/services/drain-cleaning/", field: "description", value: T1_DESCRIPTION }];
    const result = runScript(mappingPath, edits);

    expect(result.status, `stderr: ${result.stderr}`).toBe(0);
    expect(T1_DESCRIPTION.length > 160, "the new description must exercise the over-cap violation print").toBe(true);
    expect(result.stdout).toContain(`plan_violations`);
    expect(result.stdout).toContain(`/services/drain-cleaning/`);
    expect(result.stdout).toContain(`META_PLAN_DESCRIPTION_OVERCAP`);

    const actual = readFileSync(mappingPath, "utf8");
    expect(actual).toBe(expectedBytes(original, edits));
    const record = readBack(mappingPath, "/services/drain-cleaning/");
    expect(record.description).toBe(T1_DESCRIPTION);
    expect(record.title).toBe("Drain Cleaning - Harrison, OH - Call Us Today!");
    expect(record.h1).toBe("Drain Cleaning for Harrison Homes and Shops");
    // Untouched rows read back unchanged.
    expect(readBack(mappingPath, "/").description).toContain("Scheduled plumber service for Harrison homes");
  }));

  test("producer-national H1 edit: 'yes' presence cells stay, bare-number counts untouched", () => withTemp((dir) => {
    const mappingPath = stage(dir, NATIONAL);
    const original = readFileSync(mappingPath, "utf8");
    const edits: Edit[] = [{ route: "/", field: "h1", value: T2_H1 }];
    const result = runScript(mappingPath, edits);

    expect(result.status, `stderr: ${result.stderr}`).toBe(0);
    expect(result.stdout).toContain(`plan_violations`);
    expect(result.stdout).toContain(`/: none`);

    const actual = readFileSync(mappingPath, "utf8");
    expect(actual).toBe(expectedBytes(original, edits));
    // The oracle leaves the summary line untouched; pin that intent on the raw bytes.
    expect(actual).toContain("| / | yes | 158 | yes | none |");
    const record = readBack(mappingPath, "/");
    expect(record.h1).toBe(T2_H1);
    expect(record.title).toBe("Inventory Software - Spine Cloud Systems");
    expect(record.description).toContain("Inventory software for mid-market distributors.");
  }));

  test("ecommerce title edit: summary H1-name column untouched, bare-number notes form", () => withTemp((dir) => {
    const mappingPath = stage(dir, ECOMMERCE);
    const original = readFileSync(mappingPath, "utf8");
    const edits: Edit[] = [{ route: "/shop/sencha", field: "title", value: T3_TITLE }];
    const result = runScript(mappingPath, edits);

    expect(result.status, `stderr: ${result.stderr}`).toBe(0);
    const actual = readFileSync(mappingPath, "utf8");
    expect(actual).toBe(expectedBytes(original, edits));
    // Title Chars takes the new length; H1 text and the H1 column stay.
    expect(actual).toContain(`| /shop/sencha | ${T3_TITLE.length} | 155 | Loose-Leaf Sencha Green Tea | none |`);
    const record = readBack(mappingPath, "/shop/sencha");
    expect(record.title).toBe(T3_TITLE);
    expect(record.h1).toBe("Loose-Leaf Sencha Green Tea");
  }));

  test("template mapping without ## Summary: same edits, no summary written, nothing else changes", () => withTemp((dir) => {
    const mappingPath = stage(dir, NO_SUMMARY);
    const original = readFileSync(mappingPath, "utf8");
    expect(original.includes("## Summary"), "fixture must carry no Summary section").toBe(false);
    const edits: Edit[] = [{ route: "/", field: "title", value: T4_TITLE }];
    const result = runScript(mappingPath, edits);

    expect(result.status, `stderr: ${result.stderr}`).toBe(0);
    const actual = readFileSync(mappingPath, "utf8");
    expect(actual.includes("## Summary"), "no Summary section may appear").toBe(false);
    expect(actual).toBe(expectedBytes(original, edits));
    expect(readBack(mappingPath, "/").title).toBe(T4_TITLE);
  }));

  test("ecommerce H1 edit: the summary's H1-text cell becomes the new H1, numeric cells stay", () => withTemp((dir) => {
    const mappingPath = stage(dir, ECOMMERCE);
    const original = readFileSync(mappingPath, "utf8");
    const edits: Edit[] = [{ route: "/shop/sencha", field: "h1", value: T8_H1 }];
    const result = runScript(mappingPath, edits);

    expect(result.status, `stderr: ${result.stderr}`).toBe(0);
    const actual = readFileSync(mappingPath, "utf8");
    expect(actual).toBe(expectedBytes(original, edits));
    // Under the H1 header: the old H1 text becomes the new H1; 37 and 155 stay.
    expect(actual).toContain(`| /shop/sencha | 37 | 155 | ${T8_H1} | none |`);
    const record = readBack(mappingPath, "/shop/sencha");
    expect(record.h1).toBe(T8_H1);
    expect(record.title).toBe("Sencha Green Tea - Fernhollow Tea Co.");
  }));

  test("batch edits in one file apply atomically with sequential count updates", () => withTemp((dir) => {
    const mappingPath = stage(dir, LOCAL);
    const original = readFileSync(mappingPath, "utf8");
    const edits: Edit[] = [
      { route: "/contact/", field: "title", value: T5_TITLE },
      { route: "/contact/", field: "description", value: T5_DESCRIPTION },
    ];
    const result = runScript(mappingPath, edits);

    expect(result.status, `stderr: ${result.stderr}`).toBe(0);
    const actual = readFileSync(mappingPath, "utf8");
    expect(actual).toBe(expectedBytes(original, edits));
    expect(actual).toContain(`| /contact/ | ${T5_TITLE.length} | ${T5_DESCRIPTION.length} | plumber contact harrison |`);
    expect(result.stdout).toContain(`/contact/`);
    const record = readBack(mappingPath, "/contact/");
    expect(record.title).toBe(T5_TITLE);
    expect(record.description).toBe(T5_DESCRIPTION);
    expect(record.h1).toBe("Contact Your Harrison Plumber");
  }));

  test("aggregate summary (Check | Result shape) stays byte-identical while the route's rows edit", () => withTemp((dir) => {
    const mappingPath = stage(dir, PRODUCER_ECOMMERCE);
    const original = readFileSync(mappingPath, "utf8");
    expect(original).toContain("| Check | Result |");
    const edits: Edit[] = [{ route: "/", field: "h1", value: "Outdoor Gear, Sold Direct from Bend" }];
    const result = runScript(mappingPath, edits);

    expect(result.status, `stderr: ${result.stderr}`).toBe(0);
    const actual = readFileSync(mappingPath, "utf8");
    expect(actual).toBe(expectedBytes(original, edits));
    expect(actual).toContain("| / | Outdoor Gear - Spine Outfitters |");
    expect(actual).toContain("| Outdoor Gear, Sold Direct from Bend |");
    expect(actual).toContain("| **H1** | Outdoor Gear, Sold Direct from Bend | - |");
    expect(actual).toContain("| Titles present | 4 of 4 |");
    expect(actual).toContain("| H1s present | 4 of 4 |");
    const record = readBack(mappingPath, "/");
    expect(record.h1).toBe("Outdoor Gear, Sold Direct from Bend");
  }));

  test("escaped pipes in the old summary H1 cell still match the parsed H1", () => withTemp((dir) => {
    const mappingPath = stage(dir, ECOMMERCE);
    const original = readFileSync(mappingPath, "utf8");
    const escaped = original.split("Loose-Leaf Sencha Green Tea").join("Loose-Leaf Sencha \\| Green Tea");
    writeFileSync(mappingPath, escaped, "utf8");
    expect(parseMetaMapping(escaped).get(normalizeRouteKey("/shop/sencha"))?.h1).toBe("Loose-Leaf Sencha | Green Tea");

    const edits: Edit[] = [{ route: "/shop/sencha", field: "h1", value: "Fresh Loose-Leaf Sencha" }];
    const result = runScript(mappingPath, edits);
    expect(result.status, `stderr: ${result.stderr}`).toBe(0);

    const actual = readFileSync(mappingPath, "utf8");
    const beforeLines = escaped.split("\n");
    const afterLines = actual.split("\n");
    expect(afterLines.length).toBe(beforeLines.length);
    const differing = beforeLines.filter((line, index) => line !== afterLines[index]);
    expect(differing.length).toBe(3);
    expect(actual).toContain("| /shop/sencha | 37 | 155 | Fresh Loose-Leaf Sencha | none |");
    expect(actual).not.toContain("| /shop/sencha | 37 | 155 | Loose-Leaf Sencha \\| Green Tea | none |");
    expect(actual).toContain("| **H1** | Fresh Loose-Leaf Sencha | - |");
    const record = readBack(mappingPath, "/shop/sencha");
    expect(record.h1).toBe("Fresh Loose-Leaf Sencha");
  }));

  test("unknown route exits non-zero naming it and leaves the file unchanged, solo and in a batch", () => withTemp((dir) => {
    const mappingPath = stage(dir, LOCAL);
    const original = readFileSync(mappingPath, "utf8");

    const solo = runScript(mappingPath, [{ route: "/does-not-exist/", field: "title", value: "x" }]);
    expect(solo.status !== 0, `expected non-zero exit, got ${solo.status}: ${solo.stdout}`).toBe(true);
    expect(solo.stdout + solo.stderr).toContain("/does-not-exist/");
    expect(readFileSync(mappingPath, "utf8")).toBe(original);

    const batch = runScript(mappingPath, [
      { route: "/contact/", field: "title", value: T5_TITLE },
      { route: "/does-not-exist/", field: "description", value: "y" },
    ]);
    expect(batch.status !== 0, `expected non-zero exit, got ${batch.status}: ${batch.stdout}`).toBe(true);
    expect(batch.stdout + batch.stderr).toContain("/does-not-exist/");
    expect(readFileSync(mappingPath, "utf8")).toBe(original);
  }));

  test("edit values holding a pipe or newline exit non-zero and leave the file unchanged", () => withTemp((dir) => {
    const mappingPath = stage(dir, LOCAL);
    const original = readFileSync(mappingPath, "utf8");
    for (const bad of ["a | b", "line one\nline two"]) {
      const result = runScript(mappingPath, [{ route: "/contact/", field: "title", value: bad }]);
      expect(result.status !== 0, `expected non-zero exit for ${JSON.stringify(bad)}, got ${result.status}`).toBe(true);
      expect(readFileSync(mappingPath, "utf8")).toBe(original);
    }
  }));
});
