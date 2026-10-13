import { afterEach, describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Plan criterion proof: the production rebuild entry is the real boundary.
// The workspace is the scrubbed pull-slice copied into mkdtemp so the test
// exercises real provider CSV shapes without touching fixture bytes.
const skillRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureRoot = join(skillRoot, "kit", "fixtures", "pull-slice");
const entryScript = join(skillRoot, "scripts", "rebuild-analysis-inputs.ts");

const tempRoots: string[] = [];

const SITE = "fixture-heating.test";
const RUN = "2026-10-13T00-00-00Z";

const makeWorkspace = (): { root: string; runRoot: string; manifestPath: string } => {
  const root = mkdtempSync(join(tmpdir(), "pull-rebuild-"));
  tempRoots.push(root);
  const runRoot = join(root, "seo", SITE, "backlink-pulls", RUN);
  mkdirSync(runRoot, { recursive: true });
  cpSync(join(fixtureRoot, "raw"), join(runRoot, "raw"), { recursive: true });
  const manifestPath = join(runRoot, "manifest.json");
  cpSync(join(fixtureRoot, "manifest.json"), manifestPath);
  return { root, runRoot, manifestPath };
};

interface EntryResult {
  status: number;
  stdout: string;
  stderr: string;
}

const runEntry = (manifestPath: string, extraArgs: string[] = []): EntryResult => {
  const result = Bun.spawnSync(
    ["bun", entryScript, "--manifest", manifestPath, ...extraArgs],
    { stdout: "pipe", stderr: "pipe" },
  );
  return {
    status: result.exitCode,
    stdout: result.stdout.toString(),
    stderr: result.stderr.toString(),
  };
};

const parseCsv = (text: string): Array<Record<string, string>> => {
  const rows: string[][] = [];
  let field = "";
  let record: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { record.push(field); field = ""; }
    else if (ch === "\n") { record.push(field); rows.push(record); record = []; field = ""; }
    else field += ch;
  }
  if (field !== "" || record.length > 0) { record.push(field); rows.push(record); }
  const [header, ...body] = rows.filter((r) => !(r.length === 1 && r[0] === ""));
  return body.map((cells) => Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ""])));
};

const readManifest = (manifestPath: string): Record<string, unknown> =>
  JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, unknown>;

interface NormalizedPull {
  manifest: { competitor_slug?: string; target_site_tokens?: unknown };
  anchors: Array<Record<string, unknown>>;
  referring_domains: Array<Record<string, unknown>>;
  links: Array<Record<string, unknown>>;
  classified_anchors: Array<Record<string, unknown>>;
  clustered_anchors: Array<Record<string, unknown>>;
}

interface RebuildResult {
  target: NormalizedPull;
  competitors: Record<string, NormalizedPull>;
}

const normalizeLabel = (label: string): string =>
  label.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

const clusterSignature = (label: string, members: string[]): string =>
  createHash("sha1")
    .update(`${normalizeLabel(label)}|${[...members].sort().join(",")}`)
    .digest("hex");

afterEach(() => {
  while (tempRoots.length > 0) rmSync(tempRoots.pop() as string, { recursive: true, force: true });
});

describe("rebuild-analysis-inputs", () => {
  test("rebuilds normalized rows and writes classification.csv, cluster.csv, and analysis/shares.json", () => {
    const { runRoot, manifestPath } = makeWorkspace();
    const result = runEntry(manifestPath);
    expect(result.status).toBe(0);

    const rebuilt = JSON.parse(result.stdout) as RebuildResult;
    expect(rebuilt.target.anchors.length).toBeGreaterThan(0);
    expect(rebuilt.target.links.length).toBeGreaterThan(0);
    expect(rebuilt.target.referring_domains.length).toBeGreaterThan(0);
    expect(Object.keys(rebuilt.competitors)).toContain("fixture-rival-test");

    // documented contract: every pull carries classified_anchors (pre-cluster
    // classified rows) and clustered_anchors (the clustered superset). The
    // consumer patent-branded-share reads classified_anchors directly.
    const assertClassified = (pull: NormalizedPull): void => {
      expect(Array.isArray(pull.classified_anchors)).toBe(true);
      expect(pull.classified_anchors.length).toBe(pull.anchors.length);
      for (const row of pull.classified_anchors) {
        expect(typeof row.bucket).toBe("string");
        expect(row.cluster_id).toBeUndefined();
      }
      expect(Array.isArray(pull.clustered_anchors)).toBe(true);
      expect(pull.clustered_anchors.length).toBe(pull.classified_anchors.length);
    };
    assertClassified(rebuilt.target);
    assertClassified(rebuilt.competitors["fixture-rival-test"]);

    const classification = readFileSync(join(runRoot, "classification.csv"), "utf8");
    const cluster = readFileSync(join(runRoot, "cluster.csv"), "utf8");
    const sharesPath = join(runRoot, "analysis", "shares.json");
    expect(classification.startsWith("bucket,count\n")).toBe(true);
    expect(cluster.startsWith("cluster_signature,normalized_label,member_anchor_set,link_count\n")).toBe(true);
    expect(existsSync(sharesPath)).toBe(true);
    expect(existsSync(join(runRoot, "analysis", "clustered-anchors.json"))).toBe(true);
  });

  test("refuses a missing raw CSV with its path and writes no outputs", () => {
    const { runRoot, manifestPath } = makeWorkspace();
    const removed = join(runRoot, "raw", "anchors.csv");
    rmSync(removed);
    const result = runEntry(manifestPath);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain(removed);
    expect(existsSync(join(runRoot, "classification.csv"))).toBe(false);
    expect(existsSync(join(runRoot, "cluster.csv"))).toBe(false);
    expect(existsSync(join(runRoot, "analysis", "shares.json"))).toBe(false);
  });

  test("refuses a required-column-missing CSV", () => {
    const { runRoot, manifestPath } = makeWorkspace();
    const refdomains = join(runRoot, "raw", "referring-domains.csv");
    writeFileSync(refdomains, "domain_rating,links_to_target\n25,2\n", "utf8");
    const result = runEntry(manifestPath);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("referring-domains.csv");
    expect(existsSync(join(runRoot, "classification.csv"))).toBe(false);
  });

  test("cluster.csv rows carry run-diff cluster_signature", () => {
    const { runRoot, manifestPath } = makeWorkspace();
    const result = runEntry(manifestPath);
    expect(result.status).toBe(0);
    const rows = parseCsv(readFileSync(join(runRoot, "cluster.csv"), "utf8"));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.cluster_signature).toMatch(/^[0-9a-f]{40}$/);
      const members = row.member_anchor_set.split("|").filter((m) => m !== "");
      expect(row.cluster_signature).toBe(clusterSignature(row.normalized_label, members));
    }
  });

  test("competitor folders leave target files byte-identical", () => {
    const withComp = makeWorkspace();
    const first = runEntry(withComp.manifestPath);
    expect(first.status).toBe(0);

    const withoutComp = makeWorkspace();
    rmSync(join(withoutComp.runRoot, "raw", "competitors"), { recursive: true, force: true });
    const manifest = readManifest(withoutComp.manifestPath);
    manifest.competitors = [];
    writeFileSync(withoutComp.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    const second = runEntry(withoutComp.manifestPath);
    expect(second.status).toBe(0);

    for (const file of ["classification.csv", "cluster.csv", join("analysis", "shares.json")]) {
      expect(readFileSync(join(withComp.runRoot, file), "utf8"))
        .toBe(readFileSync(join(withoutComp.runRoot, file), "utf8"));
    }
  });

  test("shares.json holds referring-domain shares for buckets, clusters and brand", () => {
    const { runRoot, manifestPath } = makeWorkspace();
    const result = runEntry(manifestPath);
    expect(result.status).toBe(0);

    const classification = parseCsv(readFileSync(join(runRoot, "classification.csv"), "utf8"));
    const countOf: Record<string, number> = {};
    for (const row of classification) countOf[row.bucket] = Number(row.count);

    const shares = JSON.parse(readFileSync(join(runRoot, "analysis", "shares.json"), "utf8")) as {
      schema_version: number;
      refdomains_total: number;
      bucket_shares: Record<string, number>;
      cluster_shares: Record<string, number>;
      brand_share: number;
    };
    const total = Object.values(countOf).reduce((a, b) => a + b, 0);
    expect(shares.refdomains_total).toBe(total);
    for (const [bucket, share] of Object.entries(shares.bucket_shares)) {
      expect(share).toBeCloseTo(countOf[bucket] / total, 9);
    }
    expect(shares.brand_share).toBeCloseTo(countOf.branded / total, 9);

    const cluster = parseCsv(readFileSync(join(runRoot, "cluster.csv"), "utf8"));
    for (const row of cluster) {
      expect(shares.cluster_shares[row.cluster_signature])
        .toBeCloseTo(Number(row.link_count) / total, 9);
    }
  });

  test("rows without cluster_id stay in classification.csv evidence", () => {
    const { runRoot, manifestPath } = makeWorkspace();
    const result = runEntry(manifestPath);
    expect(result.status).toBe(0);
    const clustered = JSON.parse(readFileSync(join(runRoot, "analysis", "clustered-anchors.json"), "utf8")) as Array<Record<string, unknown>>;
    const anchors = parseCsv(readFileSync(join(runRoot, "raw", "anchors.csv"), "utf8"));
    expect(clustered.length).toBe(anchors.length);
    expect(clustered.some((row) => row.cluster_id === undefined)).toBe(true);
    const classification = parseCsv(readFileSync(join(runRoot, "classification.csv"), "utf8"));
    const total = classification.reduce((sum, row) => sum + Number(row.count), 0);
    const refTotal = anchors.reduce((sum, row) => sum + Number(row.refdomains), 0);
    expect(total).toBe(refTotal);
  });

  test("competitor host comes from the manifest discovery record, never the folder slug", () => {
    const { manifestPath } = makeWorkspace();
    const result = runEntry(manifestPath);
    expect(result.status).toBe(0);
    const rebuilt = JSON.parse(result.stdout) as RebuildResult;
    const competitor = rebuilt.competitors["fixture-rival-test"];
    expect(competitor.manifest.competitor_slug).toBe("fixture-rival-test");
    const tokens = competitor.manifest.target_site_tokens as { domain_tokens: string[] };
    expect(tokens.domain_tokens.join(" ")).toContain("fixture-rival.test");
    expect(tokens.domain_tokens.join(" ")).not.toContain("fixture.rival.test");
    for (const link of competitor.links) {
      expect(String(link.url_from_domain)).not.toContain("fixture.rival.test");
    }
  });

  test("ghost competitor folder without a recorded host refuses by slug", () => {
    const { runRoot, manifestPath } = makeWorkspace();
    const ghost = join(runRoot, "raw", "competitors", "ghost-rival-test");
    mkdirSync(ghost, { recursive: true });
    cpSync(join(runRoot, "raw", "anchors.csv"), join(ghost, "anchors.csv"));
    cpSync(join(runRoot, "raw", "referring-domains.csv"), join(ghost, "referring-domains.csv"));
    cpSync(join(runRoot, "raw", "backlinks.csv"), join(ghost, "backlinks.csv"));
    const result = runEntry(manifestPath);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("ghost-rival-test");
  });

  test("--record-pulled-at stamps manifest.pulled_at; default run leaves it unchanged", () => {
    const { manifestPath } = makeWorkspace();
    const before = readManifest(manifestPath).pulled_at;
    const plain = runEntry(manifestPath);
    expect(plain.status).toBe(0);
    expect(readManifest(manifestPath).pulled_at).toBe(before);

    const stamped = runEntry(manifestPath, ["--record-pulled-at"]);
    expect(stamped.status).toBe(0);
    const pulledAt = readManifest(manifestPath).pulled_at as string;
    expect(pulledAt).not.toBe(before);
    expect(pulledAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
  });

  // Review C3 replay: each committed recording is evidence of a real
  // 'claude -p' run of a changed stage. Replaying the recorded input tree
  // through the committed entry must reproduce the recorded entry-owned
  // outputs byte-for-byte; the recorded session must carry exactly one
  // test-audit-backlink-portfolio dispatch on the stage's route.
  const RECORDED_STAGES: Array<{ name: string; route: string; tokens: string[]; entryOwned: string[] }> = [
    { name: "csv-normalise", route: "csv-normalise", tokens: ["rebuild-analysis-inputs.ts"], entryOwned: ["classification.csv", "cluster.csv", "analysis/shares.json", "analysis/clustered-anchors.json"] },
    { name: "anchor-classification", route: "anchor-classification", tokens: ["rebuild-analysis-inputs.ts"], entryOwned: ["classification.csv", "cluster.csv", "analysis/shares.json", "analysis/clustered-anchors.json"] },
    { name: "anchor-cluster-keywords", route: "anchor-cluster-keywords", tokens: ["rebuild-analysis-inputs.ts"], entryOwned: ["classification.csv", "cluster.csv", "analysis/shares.json", "analysis/clustered-anchors.json"] },
    { name: "whole-skill-pull", route: "pull", tokens: ["rebuild-analysis-inputs.ts", "--record-pulled-at"], entryOwned: ["classification.csv", "cluster.csv", "analysis/shares.json", "analysis/clustered-anchors.json"] },
    { name: "whole-skill-analysis", route: "analysis", tokens: ["rebuild-analysis-inputs.ts"], entryOwned: ["classification.csv", "cluster.csv", "analysis/shares.json", "analysis/clustered-anchors.json"] },
    { name: "competitor-discovery", route: "competitor-discovery", tokens: ["competitor-discovery", "clustered-anchors.json"], entryOwned: [] },
  ];

  const RUN_AHREFS = join(skillRoot, "scripts", "run-ahrefs.ts");

  // Pull the runner invocation the recorded child actually executed out of
  // its transcript, then rebind every seo/... path into the temp workspace.
  const recordedRunnerCommand = (transcriptPath: string): { manifest: string; clusteredAnchors: string } => {
    const lines = readFileSync(transcriptPath, "utf8").split("\n").filter((l) => l.trim() !== "");
    const commands: string[] = [];
    for (const line of lines) {
      const entry = JSON.parse(line) as { message?: { content?: unknown } };
      const content = entry.message?.content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (typeof block === "object" && block !== null && (block as { type?: unknown }).type === "tool_use") {
          const input = (block as { input?: { command?: unknown } }).input;
          if (typeof input?.command === "string" && input.command.includes("competitor-discovery")) {
            commands.push(input.command);
          }
        }
      }
    }
    const cmd = commands.find((c) => c.includes("run-ahrefs.ts competitor-discovery"));
    if (cmd === undefined) throw new Error("recorded transcript has no run-ahrefs.ts competitor-discovery invocation");
    const flag = (name: string): string => {
      const m = cmd.match(new RegExp(name + "\\s+(\\S+)"));
      if (m === null) throw new Error("recorded invocation missing " + name);
      return m[1];
    };
    return { manifest: flag("--manifest"), clusteredAnchors: flag("--clustered-anchors-json") };
  };

  const collect = (dir: string): string[] =>
    !existsSync(dir) ? [] : readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
      d.isDirectory() ? collect(join(dir, d.name)).map((p) => join(d.name, p)) : [d.name],
    );

  for (const stage of RECORDED_STAGES) {
    test(`recorded ${stage.name} stage replays through the committed entry`, () => {
      const rec = join(skillRoot, "kit", "fixtures", "recordings", "pull-rebuild-scripts", stage.name);
      const inputDir = join(rec, "input");
      const outputDir = join(rec, "output");
      expect(existsSync(join(rec, "session.json"))).toBe(true);
      expect(existsSync(join(rec, "transcript-child.jsonl"))).toBe(true);

      const session = JSON.parse(readFileSync(join(rec, "session.json"), "utf8")) as {
        dispatches: Array<{ skill: string; handoff_path: string }>;
      };
      expect(session.dispatches.length).toBe(1);
      expect(session.dispatches[0].skill).toBe("test-audit-backlink-portfolio");

      const handoff = JSON.parse(readFileSync(join(rec, "handoff.json"), "utf8")) as {
        $schema: string;
        route: string;
      };
      expect(handoff.$schema).toBe("handoff-v1");
      expect(handoff.route).toBe(stage.route);

      const transcript = readFileSync(join(rec, "transcript-child.jsonl"), "utf8");
      for (const token of stage.tokens) expect(transcript).toContain(token);

      const meta = JSON.parse(readFileSync(join(rec, "meta.json"), "utf8")) as Record<string, unknown>;
      for (const key of ["source", "revision_hint", "captured_at", "command"]) {
        expect(typeof meta[key]).toBe("string");
      }

      if (stage.name === "competitor-discovery") {
        // The recorded run ended in a credential HALT before any API call;
        // replay executes the recorded invocation against the recorded inputs
        // with AHREFS_API_KEY stripped and asserts the same halt plus an
        // unchanged manifest. The halt fires while the client is created —
        // before the clustered file is opened — matching the recorded session.
        const recRoot = mkdtempSync(join(tmpdir(), "pull-rebuild-replay-"));
        tempRoots.push(recRoot);
        const runDir = join(recRoot, "seo", SITE, "backlink-pulls", RUN);
        mkdirSync(runDir, { recursive: true });
        cpSync(inputDir, runDir, { recursive: true });
        const { manifest, clusteredAnchors } = recordedRunnerCommand(join(rec, "transcript-child.jsonl"));
        const rebind = (p: string): string => {
          expect(p.startsWith("seo/")).toBe(true);
          const rebound = join(recRoot, p);
          expect(existsSync(rebound)).toBe(true);
          return rebound;
        };
        const manifestBefore = readFileSync(rebind(manifest), "utf8");
        rebind(clusteredAnchors);
        const env = { ...process.env };
        delete env.AHREFS_API_KEY;
        const replay = Bun.spawnSync(
          ["bun", RUN_AHREFS, "competitor-discovery", "--manifest", rebind(manifest), "--clustered-anchors-json", rebind(clusteredAnchors)],
          { cwd: recRoot, env, stdout: "pipe", stderr: "pipe" },
        );
        expect(replay.exitCode).not.toBe(0);
        expect(`${replay.stdout}\n${replay.stderr}`).toContain("AHREFS_API_KEY");
        expect(readFileSync(rebind(manifest), "utf8")).toBe(manifestBefore);
        return;
      }

      const runRoot = join(mkdtempSync(join(tmpdir(), "pull-rebuild-replay-")), "run");
      tempRoots.push(runRoot);
      mkdirSync(runRoot, { recursive: true });
      cpSync(inputDir, runRoot, { recursive: true });
      const result = runEntry(join(runRoot, "manifest.json"));
      expect(result.status).toBe(0);

      for (const rel of stage.entryOwned) {
        const produced = join(runRoot, rel);
        expect(existsSync(produced)).toBe(true);
        expect(readFileSync(produced, "utf8")).toBe(readFileSync(join(outputDir, rel), "utf8"));
      }
      // Agent-authored non-entry files are recorded evidence, not replayed
      // bytes; assert nothing about them beyond their capture above.
      for (const rel of collect(outputDir)) {
        expect(stage.entryOwned.includes(rel) || rel === "manifest.json" || !rel.startsWith("raw/")).toBe(true);
      }
    });
  }
});
