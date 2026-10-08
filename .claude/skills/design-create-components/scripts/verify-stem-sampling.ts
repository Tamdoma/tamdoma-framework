import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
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
      (entry.unit_type !== undefined && typeof entry.unit_type !== "string") ||
      typeof entry.path !== "string" ||
      typeof entry.status !== "string"
    ) {
      throw new Error("Fixture manifest unit requires string unit_id, path, status and optional string unit_type");
    }
    // unit_type may be absent; normalize to "" so the stem resolver treats it
    // as unresolvable instead of a literal stem.
    const unitType = typeof entry.unit_type === "string" ? entry.unit_type : "";
    return { unit_id: entry.unit_id, unit_type: unitType, path: entry.path, status: entry.status };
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

  // "" counts as unresolvable: an empty frontmatter pageType cannot claim a stem.
  return parsed.pageType === "" ? undefined : parsed.pageType;
}

function resolveStem(unit: ManifestUnit, contract: StemContract, handoff: Handoff, contentDir: string): string | null {
  for (const source of contract.stemOrder) {
    if (source === "handoff_pageType") {
      const unitPath = normalizePath(unit.path);
      const page = handoff.inputs.pages.find((candidate) => {
        const candidatePath = normalizePath(candidate.contentPath);
        return candidatePath === unitPath || basename(candidatePath) === basename(unitPath);
      });
      if (page !== undefined && page.pageType !== undefined && page.pageType !== "") {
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

    // manifest_unit_type "": unresolvable. Fall through to null so the shipped
    // contract's `unstemmed: own-stem` binds unit_id in sampleUnits.
    return unit.unit_type === "" ? null : unit.unit_type;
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

// ---------------------------------------------------------------------------
// Synthetic unresolved-stem case (plan D7): completed units that are absent
// from handoff.inputs.pages, whose page files carry no pageType frontmatter,
// and whose manifest unit_type is empty or absent must each become their own
// sample. resolveStem returns null for them and the shipped contract's
// `unstemmed: own-stem` then binds unit_id. Temp files live under os.tmpdir();
// frontmatterPageType only reads the file, so no repo scratch is needed.
// ---------------------------------------------------------------------------

const syntheticContentDir = mkdtempSync(join(tmpdir(), "stem-sampling-unresolved-"));
try {
  writeFileSync(join(syntheticContentDir, "unstemmed-empty.md"), "# Untyped Page\n\nNo pageType frontmatter.\n");
  writeFileSync(join(syntheticContentDir, "unstemmed-absent.md"), "# Absent Type Page\n\nNo pageType frontmatter.\n");

  const syntheticManifest = parseManifest(
    [
      "units:",
      "  - unit_id: unstemmed-empty",
      '    unit_type: ""',
      "    path: unstemmed-empty.md",
      "    status: complete",
      "  - unit_id: unstemmed-absent",
      "    path: unstemmed-absent.md",
      "    status: complete",
      "",
    ].join("\n"),
  );
  const syntheticHandoff: Handoff = { inputs: { content_path: ".", pages: [] } };

  for (const unit of syntheticManifest.units) {
    if (resolveStem(unit, contract, syntheticHandoff, syntheticContentDir) !== null) {
      throw new Error(`unresolved-stem case: resolveStem should return null for ${unit.unit_id}`);
    }
  }

  const syntheticSampled = sampleUnits(syntheticManifest.units, contract, syntheticHandoff, syntheticContentDir);
  assertArrayEquals("synthetic unresolved-stem sampled_unit_ids", syntheticSampled, ["unstemmed-empty", "unstemmed-absent"]);
} finally {
  rmSync(syntheticContentDir, { recursive: true, force: true });
}

console.log("Unresolved-stem synthetic case passed: unstemmed-empty, unstemmed-absent");
