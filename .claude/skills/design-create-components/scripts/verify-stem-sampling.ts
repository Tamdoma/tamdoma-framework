import { readFileSync } from "fs";
import { basename, dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

import { load } from "js-yaml";

import { assertArrayEquals, readJson } from "./lib/coverage-verifier-helpers";

const contractMarker = "<!-- verifier-contract: stem-sampling -->";

const stemSources = ["handoff_pageType", "frontmatter_pageType", "manifest_unit_type"] as const;
type StemSource = (typeof stemSources)[number];

interface StemContract {
  customToken: string;
  stemOrder: StemSource[];
  representative: string;
  unstemmed: string;
}

interface ManifestUnit {
  unit_id: string;
  unit_type: string;
  path: string;
  status: string;
}

interface ContentManifest {
  units: ManifestUnit[];
}

interface HandoffPage {
  title: string;
  url: string;
  pageType?: string;
  contentPath: string;
}

interface Handoff {
  inputs: {
    content_path: string;
    pages: HandoffPage[];
  };
}

interface ExpectedFixture {
  sampled_unit_ids: string[];
}

const scriptDir = dirname(fileURLToPath(import.meta.url));
const skillRoot = resolve(scriptDir, "..");
const contractPath = join(skillRoot, "subroutines", "phases", "whole-skill-default.md");
const fixtureRoot = join(skillRoot, "kit", "fixtures", "stem-sampling");

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseStemContract(markdown: string): StemContract {
  const markerIndex = markdown.indexOf(contractMarker);
  if (markerIndex === -1) {
    throw new Error(`Missing stem-sampling verifier contract marker in ${contractPath}`);
  }

  const afterMarker = markdown.slice(markerIndex + contractMarker.length);
  const fenceMatch = afterMarker.match(/^\s*```yaml\r?\n([\s\S]*?)```/m);
  if (fenceMatch === null) {
    throw new Error(`Missing fenced yaml block after stem-sampling marker in ${contractPath}`);
  }

  const parsed: unknown = load(fenceMatch[1]);
  if (!isRecord(parsed)) {
    throw new Error("Stem-sampling contract block is not a yaml mapping");
  }

  const { custom_token, stem_order, representative, unstemmed } = parsed;
  if (typeof custom_token !== "string" || !Array.isArray(stem_order)) {
    throw new Error("Stem-sampling contract requires custom_token and stem_order");
  }

  const stemOrder = stem_order.map((entry: unknown): StemSource => {
    const source = stemSources.find((candidate) => candidate === entry);
    if (source === undefined) {
      throw new Error(`Unknown stem_order entry in stem-sampling contract: ${String(entry)}`);
    }
    return source;
  });

  if (representative !== "first-in-manifest-order" || unstemmed !== "own-stem") {
    throw new Error(
      `Unsupported stem-sampling contract semantics: representative=${String(representative)} unstemmed=${String(unstemmed)}`,
    );
  }

  return { customToken: custom_token, stemOrder, representative, unstemmed };
}

function parseManifest(yamlText: string): ContentManifest {
  const parsed: unknown = load(yamlText);
  if (!isRecord(parsed) || !Array.isArray(parsed.units)) {
    throw new Error("Fixture manifest.yaml must be a mapping with a units array");
  }

  const units = parsed.units.map((entry: unknown): ManifestUnit => {
    if (
      !isRecord(entry) ||
      typeof entry.unit_id !== "string" ||
      typeof entry.unit_type !== "string" ||
      typeof entry.path !== "string" ||
      typeof entry.status !== "string"
    ) {
      throw new Error("Fixture manifest unit requires string unit_id, unit_type, path, status");
    }
    return { unit_id: entry.unit_id, unit_type: entry.unit_type, path: entry.path, status: entry.status };
  });

  return { units };
}

function normalizePath(path: string): string {
  return path.replace(/^\.\//, "").replace(/\/+$/, "");
}

function frontmatterPageType(pagePath: string): string | undefined {
  const text = readFileSync(pagePath, "utf8");
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (match === null) {
    return undefined;
  }

  const parsed: unknown = load(match[1]);
  if (!isRecord(parsed) || typeof parsed.pageType !== "string") {
    return undefined;
  }

  return parsed.pageType;
}

function resolveStem(unit: ManifestUnit, contract: StemContract, handoff: Handoff, contentDir: string): string | null {
  for (const source of contract.stemOrder) {
    if (source === "handoff_pageType") {
      const unitPath = normalizePath(unit.path);
      const page = handoff.inputs.pages.find((candidate) => {
        const candidatePath = normalizePath(candidate.contentPath);
        return candidatePath === unitPath || basename(candidatePath) === basename(unitPath);
      });
      if (page !== undefined && page.pageType !== undefined) {
        return page.pageType;
      }
      continue;
    }

    if (source === "frontmatter_pageType") {
      const pageType = frontmatterPageType(join(contentDir, unit.path));
      if (pageType !== undefined) {
        return pageType;
      }
      continue;
    }

    return unit.unit_type;
  }

  return null;
}

function sampleUnits(units: ManifestUnit[], contract: StemContract, handoff: Handoff, contentDir: string): string[] {
  const seenStems = new Set<string>();
  const sampled: string[] = [];

  for (const unit of units) {
    if (unit.status !== "complete") {
      continue;
    }

    const stem = resolveStem(unit, contract, handoff, contentDir) ?? unit.unit_id;
    if (stem === contract.customToken || !seenStems.has(stem)) {
      sampled.push(unit.unit_id);
    }
    seenStems.add(stem);
  }

  return sampled;
}

const contractMarkdown = readFileSync(contractPath, "utf8");
const contract = parseStemContract(contractMarkdown);
const manifest = parseManifest(readFileSync(join(fixtureRoot, "content", "manifest.yaml"), "utf8"));
const handoff = readJson<Handoff>(join(fixtureRoot, "handoff.json"));
const expected = readJson<ExpectedFixture>(join(fixtureRoot, "expected.json"));
const contentDir = join(fixtureRoot, handoff.inputs.content_path);

const sampledUnitIds = sampleUnits(manifest.units, contract, handoff, contentDir);
assertArrayEquals("sampled_unit_ids", sampledUnitIds, expected.sampled_unit_ids);

console.log(`Stem-sampling verification passed: ${sampledUnitIds.join(", ")}`);
