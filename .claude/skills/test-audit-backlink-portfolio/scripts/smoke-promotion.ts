import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type Manifest = {
  run_id: string;
  site_slug: string;
  run_root: string;
};

type FixtureManifest = {
  run_id: string;
  site_slug: string;
  target_url: string;
  run_root?: string;
  competitors?: { competitor_slug: string; host: string }[];
  [key: string]: unknown;
};

type RebuildLink = {
  url_from: string;
  anchor: string;
  is_spam: boolean | null;
  spam_score_raw?: string;
};

type RebuildResult = {
  target: {
    links: RebuildLink[];
  };
};

type ToxicSummary = {
  total_in_window: number;
};

type Findings = {
  schema_version: number;
  run_id: string;
  site_slug: string;
  brand_share: number;
  patent_findings: object[];
  service_page_coverage: object[];
};

type ValidationVerdict = "pass" | "fail";

type ValidationFailure = {
  target_report: string;
  line: number;
  case: string;
  matched_text: string;
};

type ValidationExpected = {
  verdict: ValidationVerdict;
  validator: string;
  failures: ValidationFailure[];
};

type Section = "tier-3" | "tier-1" | "tier-2" | "ss-critical" | "topicality-corroborated";

type DisavowEntry = {
  section: Section;
  entry: string;
};

const scriptDir = dirname(fileURLToPath(import.meta.url));
const skillRoot = dirname(scriptDir);
const canonicalFixtureRoot = join(skillRoot, "kit", "fixtures", "canonical-pull");
const validationScript = join(scriptDir, "verify-validation-fixtures.py");

const allowlist: readonly string[] = [
  "report-team.md",
  "report-client.md",
  "findings.json",
  "classification.csv",
  "cluster.csv",
  "competitor-benchmark.csv",
  "diff.json",
  "link-grades.json",
  "toxic-links-summary.json",
];

const topLevelExclusions: readonly string[] = [
  "disavow.txt",
  "disavow-tld-aggressive.txt",
  "disavow-cumulative.txt",
  "pass-2-note-team.md",
  "pass-2-note-client.md",
  "manifest.json",
];

const sectionOrder: readonly Section[] = ["tier-3", "tier-1", "tier-2", "ss-critical", "topicality-corroborated"];
const caveat = "Disavow recommendation caveat: analyst override recorded.";

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content, "utf8");
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function readManifest(path: string): Manifest {
  return readJson<Manifest>(path);
}

function targetPath(root: string, siteSlug: string): string {
  return join(root, ".spec", "shared", "deliverables", "seo", "backlink-portfolio-audit", siteSlug);
}

function targetSnapshot(root: string, siteSlug: string): string {
  const target = targetPath(root, siteSlug);
  return readdirSync(target)
    .sort()
    .map((entry) => `${entry}:${readFileSync(join(target, entry), "utf8")}`)
    .join("\n");
}

function copyAllowedArtifacts(runRoot: string, staging: string): void {
  for (const artifact of allowlist) {
    const source = join(runRoot, artifact);
    assert(existsSync(source), `missing source artifact: ${artifact}`);
    copyFileSync(source, join(staging, artifact));
  }
}

function promote(manifestPath: string, workspaceRoot: string): void {
  const manifest = readManifest(manifestPath);
  const target = targetPath(workspaceRoot, manifest.site_slug);
  const staging = join(target, ".staging");
  const prior = join(target, ".staging-prior");

  rmSync(staging, { recursive: true, force: true });
  rmSync(prior, { recursive: true, force: true });
  mkdirSync(staging, { recursive: true });
  mkdirSync(prior, { recursive: true });

  if (existsSync(target)) {
    for (const entry of readdirSync(target)) {
      if (entry !== ".staging" && entry !== ".staging-prior") {
        copyFileSync(join(target, entry), join(prior, entry));
      }
    }
  }

  copyAllowedArtifacts(manifest.run_root, staging);

  for (const artifact of allowlist) {
    renameSync(join(staging, artifact), join(target, artifact));
  }

  for (const artifact of allowlist) {
    assert(existsSync(join(target, artifact)), `target missing promoted artifact: ${artifact}`);
  }

  for (const artifact of topLevelExclusions) {
    assert(!existsSync(join(target, artifact)), `excluded artifact leaked: ${artifact}`);
  }
  assert(!existsSync(join(target, "raw")), "excluded raw subtree leaked");
  assert(!existsSync(join(target, "toxic-links.csv")), "raw/toxic-links.csv leaked at target root");

  const unknown = readdirSync(manifest.run_root).filter((entry) => {
    return !allowlist.includes(entry) && !topLevelExclusions.includes(entry) && entry !== "raw" && entry !== "analysis";
  });
  assert(unknown.length === 0, `unknown top-level artifact: ${unknown.join(", ")}`);

  rmSync(staging, { recursive: true, force: true });
  rmSync(prior, { recursive: true, force: true });
}

function promoteAfterValidation(manifestPath: string, workspaceRoot: string, verdict: ValidationVerdict): "promoted" | "blocked-by-source-citation-check" {
  if (verdict === "fail") {
    return "blocked-by-source-citation-check";
  }
  promote(manifestPath, workspaceRoot);
  return "promoted";
}

function assertTargetPack(root: string, siteSlug: string): void {
  const target = targetPath(root, siteSlug);
  const entries = readdirSync(target).sort();
  assert(entries.join("|") === [...allowlist].sort().join("|"), `target artifact set mismatch: ${entries.join(", ")}`);
}

function assertDiffReadyPack(packPath: string): void {
  for (const artifact of allowlist) {
    assert(existsSync(join(packPath, artifact)), `diff-ready pack missing artifact: ${artifact}`);
  }
  const findings = readJson<Findings>(join(packPath, "findings.json"));
  assert(findings.schema_version === 1, `diff-ready pack schema_version=${findings.schema_version}`);
  const linkGrades = readJson<object[]>(join(packPath, "link-grades.json"));
  assert(linkGrades.length > 0, "diff-ready pack has no link grades");
  const toxicSummary = readJson<ToxicSummary>(join(packPath, "toxic-links-summary.json"));
  assert(toxicSummary.total_in_window > 0, "diff-ready pack has empty toxic summary");
}

function createLinkGrades(links: RebuildLink[]): object[] {
  const graded = links.filter((link) => link.spam_score_raw !== undefined).slice(0, 6);
  assert(graded.length === 6, "rebuilt fixture links must provide six spam-score rows for link grades");
  return graded.map((link) => ({
    link: {
      source_url: link.url_from,
      anchor: link.anchor,
    },
    grade: link.is_spam === true ? "critical" : "clean",
    spam_score_raw: link.spam_score_raw,
  }));
}

function assertCanonicalFixtureEvidence(): void {
  const targetRaw = join(canonicalFixtureRoot, "raw");
  const competitorRoot = join(targetRaw, "competitors");
  const competitors = readdirSync(competitorRoot).sort();
  assert(existsSync(join(targetRaw, "backlinks.csv")), "canonical target backlinks fixture missing");
  assert(competitors.join("|") === "acme-services-test|northside-services-test", `competitor fixture set mismatch: ${competitors.join(", ")}`);
  for (const slug of competitors) {
    assert(existsSync(join(competitorRoot, slug, "backlinks.csv")), `competitor backlinks fixture missing: ${slug}`);
  }
}

function createRun(root: string, name: string, justified: boolean): string {
  assertCanonicalFixtureEvidence();
  const fixtureManifest = readJson<FixtureManifest>(join(canonicalFixtureRoot, "manifest.json"));
  const runRoot = join(root, "seo", fixtureManifest.site_slug, "backlink-pulls", name);
  mkdirSync(runRoot, { recursive: true });
  cpSync(join(canonicalFixtureRoot, "raw"), join(runRoot, "raw"), { recursive: true });

  const manifestPath = join(runRoot, "manifest.json");
  const manifest: FixtureManifest = {
    ...fixtureManifest,
    run_id: name,
    run_root: runRoot,
  };
  write(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  const rebuilt = spawnSync("bun", [join(scriptDir, "rebuild-analysis-inputs.ts"), "--manifest", manifestPath], { cwd: skillRoot, encoding: "utf8" });
  assert(rebuilt.status === 0, `rebuild-analysis-inputs failed: status=${rebuilt.status}\n${rebuilt.stderr}`);
  const rebuildResult = JSON.parse(rebuilt.stdout) as RebuildResult;

  const reportSuffix = justified ? "" : `\n${caveat}\n`;
  const findings: Findings = {
    schema_version: 1,
    run_id: name,
    site_slug: fixtureManifest.site_slug,
    brand_share: 0.5,
    patent_findings: [],
    service_page_coverage: [],
  };

  write(join(runRoot, "report-team.md"), `# Team report\n${reportSuffix}`);
  write(join(runRoot, "report-client.md"), `# Client report\n${reportSuffix}`);
  write(join(runRoot, "findings.json"), `${JSON.stringify(findings, null, 2)}\n`);
  write(join(runRoot, "competitor-benchmark.csv"), "competitor,links\nacme-services-test,3\nnorthside-services-test,3\n");
  write(join(runRoot, "diff.json"), `${JSON.stringify({ baseline: name === "clean", current_run_id: name }, null, 2)}\n`);
  write(join(runRoot, "link-grades.json"), `${JSON.stringify(createLinkGrades(rebuildResult.target.links), null, 2)}\n`);
  copyFileSync(join(runRoot, "raw", "toxic-links-summary.json"), join(runRoot, "toxic-links-summary.json"));
  write(join(runRoot, "disavow.txt"), `${justified ? "" : `${caveat}\n`}domain:spam.test\n`);
  write(join(runRoot, "disavow-tld-aggressive.txt"), `${justified ? "" : `${caveat}\n`}domain:zip\n`);
  write(join(runRoot, "disavow-cumulative.txt"), `${justified ? "" : `${caveat}\n`}domain:spam.test\n`);
  write(join(runRoot, "pass-2-note-team.md"), "validator note\n");
  write(join(runRoot, "pass-2-note-client.md"), "validator note\n");
  for (const side of ["team", "client"] as const) {
    const report = `report-${side}.md`;
    const reportSha256 = createHash("sha256").update(readFileSync(join(runRoot, report))).digest("hex");
    const result = { report, status: "pass", findings: [], report_sha256: reportSha256 };
    for (const stem of ["validation-pass-1", "source-citation"]) {
      write(join(runRoot, "analysis", `${stem}-${side}.json`), `${JSON.stringify(result, null, 2)}\n`);
    }
  }
  return runRoot;
}

function verifySourceCitationFixtures(): void {
  const result = spawnSync("python", [validationScript], { cwd: skillRoot, encoding: "utf8" });
  assert(result.status === 0, `validation fixture verification failed: status=${result.status}\n${result.stdout}\n${result.stderr}`);
}

function sourceCitationFixtureBlocksPromotion(): boolean {
  const expected = readJson<ValidationExpected>(
    join(canonicalFixtureRoot, "..", "validation", "source-citation-check", "04-team-folklore-percentage", "expected.json"),
  );
  return expected.validator === "validation/source-citation-check"
    && expected.verdict === "fail"
    && expected.failures.some((failure) => failure.case === "FOLKLORE_PERCENTAGE" && failure.matched_text === "Branded 35-55%");
}

function assertNoCompetitorToxicArtifacts(runRoot: string): void {
  const competitorRoot = join(runRoot, "raw", "competitors");
  for (const slug of readdirSync(competitorRoot)) {
    assert(!existsSync(join(competitorRoot, slug, "toxic-links.csv")), `competitor toxic links leaked: ${slug}`);
    assert(!existsSync(join(competitorRoot, slug, "toxic-links-summary.json")), `competitor toxic summary leaked: ${slug}`);
  }
}

function cleanPass(root: string): void {
  const runRoot = createRun(root, "clean", true);
  const result = promoteAfterValidation(join(runRoot, "manifest.json"), root, "pass");
  assert(result === "promoted", `clean pass did not promote: ${result}`);
  assertTargetPack(root, "fixture-serviceco.test");
  assertDiffReadyPack(targetPath(root, "fixture-serviceco.test"));
  assertNoCompetitorToxicArtifacts(runRoot);
}

function poisonPass(root: string): void {
  const before = targetSnapshot(root, "fixture-serviceco.test");
  const runRoot = createRun(root, "poison", true);
  assert(sourceCitationFixtureBlocksPromotion(), "source-citation-check folklore fixture does not block promotion");
  const result = promoteAfterValidation(join(runRoot, "manifest.json"), root, "fail");
  assert(result === "blocked-by-source-citation-check", `poison pass was not blocked: ${result}`);
  const after = targetSnapshot(root, "fixture-serviceco.test");
  assert(after === before, "poison pass mutated canonical target");
}

function unjustifiedPass(root: string): void {
  const runRoot = createRun(root, "unjustified", false);
  for (const artifact of ["disavow.txt", "disavow-tld-aggressive.txt", "disavow-cumulative.txt", "report-team.md", "report-client.md"]) {
    assert(readFileSync(join(runRoot, artifact), "utf8").includes(caveat), `missing caveat: ${artifact}`);
  }
  const result = promoteAfterValidation(join(runRoot, "manifest.json"), root, "pass");
  assert(result === "promoted", `unjustified pass did not promote: ${result}`);
  assertTargetPack(root, "fixture-serviceco.test");
  assert(existsSync(join(runRoot, "disavow.txt")), "raw disavow file was not preserved at run path");
}

function buildCumulativeDisavow(priorCount: number, newCount: number, entries: readonly DisavowEntry[]): string {
  const buckets: Record<Section, string[]> = {
    "tier-3": [],
    "tier-1": [],
    "tier-2": [],
    "ss-critical": [],
    "topicality-corroborated": [],
  };

  for (const item of entries) {
    const normalized = item.entry.toLowerCase();
    if (!buckets[item.section].includes(normalized)) {
      buckets[item.section].push(normalized);
    }
  }

  const lines = [`# Submitting REPLACES all prior disavow rules at GSC. Includes ${priorCount} prior + ${newCount} new entries.`];
  for (const section of sectionOrder) {
    lines.push(`# ${section}`);
    lines.push(...buckets[section].sort());
  }
  return `${lines.join("\n")}\n`;
}

function cumulativePass(root: string): void {
  const priorRun = createRun(root, "prior", true);
  write(join(priorRun, "disavow.txt"), "domain:Prior-Spam.test\ndomain:prior-spam.test\n");

  const currentRun = createRun(root, "current", true);
  const cumulative = buildCumulativeDisavow(1, 5, [
    { section: "tier-3", entry: "domain:Prior-Spam.test" },
    { section: "tier-3", entry: "domain:prior-spam.test" },
    { section: "tier-1", entry: "domain:tier-one.test" },
    { section: "tier-2", entry: "domain:tier-two.test" },
    { section: "ss-critical", entry: "domain:ss-critical.test" },
    { section: "topicality-corroborated", entry: "domain:topic.test" },
  ]);
  write(join(currentRun, "disavow-cumulative.txt"), cumulative);
  assert(
    cumulative === "# Submitting REPLACES all prior disavow rules at GSC. Includes 1 prior + 5 new entries.\n# tier-3\ndomain:prior-spam.test\n# tier-1\ndomain:tier-one.test\n# tier-2\ndomain:tier-two.test\n# ss-critical\ndomain:ss-critical.test\n# topicality-corroborated\ndomain:topic.test\n",
    "cumulative file did not lowercase, dedupe, or preserve section order",
  );
  assert(readFileSync(join(currentRun, "disavow.txt"), "utf8").trim() === "domain:spam.test", "per-domain disavow is not this-run-only");
  const result = promoteAfterValidation(join(currentRun, "manifest.json"), root, "pass");
  assert(result === "promoted", `cumulative pass did not promote: ${result}`);
  assertTargetPack(root, "fixture-serviceco.test");
  assertDiffReadyPack(targetPath(root, "fixture-serviceco.test"));
}

const root = mkdtempSync(join(tmpdir(), "backlink-promotion-smoke-"));
verifySourceCitationFixtures();
cleanPass(root);
poisonPass(root);
unjustifiedPass(root);
cumulativePass(root);
rmSync(root, { recursive: true, force: true });
console.log(`promotion smoke passed: ${basename(root)}`);
