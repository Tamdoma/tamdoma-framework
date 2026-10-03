import { existsSync, readFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

interface ComponentEntry {
  source?: string;
  category?: string;
  markdownFields?: string[];
  content_source?: string;
  content_mapping?: string | string[];
}

interface ComponentMap {
  components: Record<string, ComponentEntry>;
  expected_halt?: string;
}

interface ValidationFinding {
  componentId: string;
  reason: string;
}

const haltCode = "MARKDOWN_FIELD_COVERAGE_FAILED";
const scriptDir = dirname(fileURLToPath(import.meta.url));
const fixtureRoot = resolve(scriptDir, "..", "kit", "fixtures", "markdown-piping");

function readFixture(name: string): ComponentMap {
  return JSON.parse(readFileSync(join(fixtureRoot, name), "utf8")) as ComponentMap;
}

function readComponentLibrary(): string {
  const libraryPath = join(fixtureRoot, "_component-library.html");
  if (!existsSync(libraryPath)) {
    throw new Error(`${libraryPath} is required for markdown field coverage fixtures`);
  }
  return readFileSync(libraryPath, "utf8");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function componentRoot(componentId: string): string {
  return componentId.replace(/^comp-section-/, "").replace(/^comp-block-/, "").replace(/^comp-/, "");
}

function componentMarkup(componentLibraryHtml: string, componentId: string): string {
  const pattern = new RegExp(
    `<[a-z][a-z0-9:-]*\\b(?=[^>]*\\bid=["']${escapeRegExp(componentId)}["'])[^>]*>[\\s\\S]*?(?=<[a-z][a-z0-9:-]*\\b[^>]*\\bid=["']comp-|$)`,
    "i"
  );
  return componentLibraryHtml.match(pattern)?.[0] || "";
}

function hasDataSectionProse(componentHtml: string, componentId: string): boolean {
  const root = escapeRegExp(componentRoot(componentId));
  return new RegExp(`\\bdata-section=["']${root}["']`, "i").test(componentHtml)
    && /\bclass=["'][^"']*\bprose(?:\b|-)[^"']*["']/i.test(componentHtml);
}

function hasWriterParagraph(componentHtml: string): boolean {
  const paragraphPattern = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let match = paragraphPattern.exec(componentHtml);
  while (match !== null) {
    const text = match[1].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    if (/[A-Za-z{]/.test(text)) return true;
    match = paragraphPattern.exec(componentHtml);
  }
  return false;
}

function hasCompositionSlot(componentHtml: string, entry: ComponentEntry): boolean {
  const contentTargets = [
    entry.content_source,
    ...(Array.isArray(entry.content_mapping) ? entry.content_mapping : [entry.content_mapping])
  ].filter((value): value is string => typeof value === "string" && value.length > 0);

  return contentTargets.length > 0 && contentTargets.some(target =>
    new RegExp(`\\b(?:slot|data-slot|data-content-source)=["']${escapeRegExp(target)}["']`, "i").test(componentHtml)
  );
}

function fieldIsRendered(componentHtml: string, field: string): boolean {
  const escapedField = escapeRegExp(field);
  return new RegExp(`\\b(?:data-prop|data-field|data-bind)=["']${escapedField}["']`, "i").test(componentHtml)
    || new RegExp(`\\{\\{?\\s*${escapedField}\\s*\\}?\\}`).test(componentHtml)
    || new RegExp(`\\b${escapedField}\\b`, "i").test(componentHtml);
}

function requiresMarkdownFields(componentId: string, entry: ComponentEntry, componentHtml: string): boolean {
  const writerOwnedSource = entry.source === "content" || entry.source === "ia";
  return writerOwnedSource && (
    hasDataSectionProse(componentHtml, componentId)
    || hasWriterParagraph(componentHtml)
    || hasCompositionSlot(componentHtml, entry)
  );
}

function validateComponentMap(componentMap: ComponentMap, componentLibraryHtml: string): ValidationFinding[] {
  return Object.entries(componentMap.components).flatMap(([componentId, entry]) => {
    const findings: ValidationFinding[] = [];
    const html = componentMarkup(componentLibraryHtml, componentId);

    if (Array.isArray(entry.markdownFields) && entry.markdownFields.length === 0) {
      findings.push({ componentId, reason: "markdownFields must be omitted instead of empty" });
    }

    if (requiresMarkdownFields(componentId, entry, html) && !Array.isArray(entry.markdownFields)) {
      findings.push({ componentId, reason: "writer-content component is missing markdownFields" });
    }

    if (Array.isArray(entry.markdownFields)) {
      for (const field of entry.markdownFields) {
        if (!fieldIsRendered(html, field)) {
          findings.push({ componentId, reason: `markdownFields value ${field} is not rendered by the component` });
        }
      }
    }

    return findings;
  });
}

function haltMessage(finding: ValidationFinding): string {
  return `${haltCode}: ${finding.componentId} ${finding.reason}`;
}

function assertPass(name: string): void {
  const findings = validateComponentMap(readFixture(name), readComponentLibrary());
  if (findings.length > 0) {
    throw new Error(`${name} should pass, got ${haltMessage(findings[0])}`);
  }
}

function assertHalt(name: string): void {
  const fixture = readFixture(name);
  const findings = validateComponentMap(fixture, readComponentLibrary());
  if (findings.length === 0) {
    throw new Error(`${name} should halt with ${fixture.expected_halt || haltCode}`);
  }

  const message = haltMessage(findings[0]);
  if (!message.startsWith(fixture.expected_halt || haltCode)) {
    throw new Error(`${name} halt mismatch: expected ${fixture.expected_halt}, got ${message}`);
  }
}

interface CaseResult {
  name: string;
  status: "pass" | "fail";
  reason: string;
}

function runCase(name: string, action: () => void): CaseResult {
  try {
    action();
    return { name, status: "pass", reason: "" };
  } catch (error) {
    return { name, status: "fail", reason: error instanceof Error ? error.message : String(error) };
  }
}

const results = [
  runCase("positive-component-map.json", () => assertPass("positive-component-map.json")),
  runCase("negative-missing-markdown-fields.json", () => assertHalt("negative-missing-markdown-fields.json")),
  runCase("negative-unrendered-markdown-field.json", () => assertHalt("negative-unrendered-markdown-field.json")),
];

let failures = 0;
for (const entry of results) {
  if (entry.status === "fail") failures += 1;
  console.log(entry.status === "fail" ? `FAIL ${entry.name} ${entry.reason}` : `PASS ${entry.name}`);
}
if (failures > 0) {
  process.exit(1);
}

console.log("Markdown field coverage verification passed: positive fixture passed and negative fixtures halted.");
