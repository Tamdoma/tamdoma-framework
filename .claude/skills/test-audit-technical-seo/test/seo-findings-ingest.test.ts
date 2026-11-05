import { describe, expect, test } from "bun:test";
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { buildScreamingFrogCommand, getSeoSpiderSettings } from "../../../../integrations/seo-spider/shared";
import { parseCsv } from "../scripts/lib/parse-csv";
import { parseIngestRegistry } from "../scripts/lib/ingest-registry";

// Criterion proofs for export-ingest (leaf plan D1-D8):
// - drift: every Export Selector declared in the ingest registry is requested
//   by the real built command at its declared tier (criterion 1)
// - columns: registry required/optional columns exist in the real 24.3 G2b
//   recording headers (criterion 2)
// - preflight: check-ingest-input-completeness.ts stops incomplete full-tier
//   bundles and leaves lower tiers and run artifacts alone (criterion 4)
// - driver: capture-page-inventory-ingest.ts accepts --manifest/--dest
//   (criterion 5)

const SKILL_DIR = join(import.meta.dir, "..");
const INGEST_MD = join(SKILL_DIR, "subroutines", "validation", "spider-findings-ingest.md");
const COMPLETENESS = join(SKILL_DIR, "scripts", "check-ingest-input-completeness.ts");
const CAPTURE_DRIVER = join(SKILL_DIR, "scripts", "capture-page-inventory-ingest.ts");
const G2B = join(SKILL_DIR, "kit", "fixtures", "modernmedicalfl-g2b-full");
const PAGESPEED_FIXTURE = join(SKILL_DIR, "..", "..", "..", "integrations", "tests", "fixtures", "pagespeed", "recorded-run", "pagespeed.json");

const makeTemp = (): string => mkdtempSync(join(tmpdir(), "seo-ingest-"));

const csvHeaders = (absPath: string): string[] => {
  const content = readFileSync(absPath, "utf8").replace(/^﻿/, "");
  return parseCsv(content.split(/\r?\n/, 1)[0])[0];
};

const builtCommand = (tier: "core" | "extended" | "full"): string =>
  buildScreamingFrogCommand({
    settings: getSeoSpiderSettings({
      ssh_host_env: "SEO_SPIDER_SSH_HOST",
      ssh_user_env: "SEO_SPIDER_SSH_USER",
      sf_cli_path: "C:/Program Files (x86)/Screaming Frog SEO Spider/ScreamingFrogSEOSpiderCli.exe",
      sf_config_dir: "C:/Users/<ssh-user>/.ScreamingFrogSEOSpider",
      default_output_dir: "C:/data/crawls",
      default_export_tier: tier,
    }),
    sshUser: "crawlbot",
    url: "https://example.com",
    remoteCrawlDir: "C:/data/crawls/example-com/run-id/crawl",
    exportTier: tier,
  });

const flagGroup = (command: string, flag: string): string => {
  const match = command.match(new RegExp(`${flag} '([^']*)'`));
  return match ? match[1] : "";
};

describe("ingest registry declarations", () => {
  test("every registry row declares Export Selectors or an explicit —", () => {
    const rows = parseIngestRegistry(INGEST_MD);
    expect(rows.length).toBeGreaterThan(20);
    for (const row of rows) {
      expect(
        row.selectors !== null,
        `handler ${row.handler} lacks an Export Selector declaration`,
      ).toBe(true);
      for (const sel of row.selectors ?? []) {
        expect(["core", "extended", "full"]).toContain(sel.tier);
        expect(sel.name.length).toBeGreaterThan(0);
      }
    }
    const security = rows.find((r) => r.handler === "security-missing-header");
    expect(security, "registry needs one security-missing-header row covering the five filters").toBeDefined();
    expect(security!.selectors!.map((s) => s.name).sort()).toEqual([
      "Security:Missing Content-Security-Policy Header",
      "Security:Missing HSTS Header",
      "Security:Missing Secure Referrer-Policy Header",
      "Security:Missing X-Content-Type-Options Header",
      "Security:Missing X-Frame-Options Header",
    ]);
  });

  test("declared selectors are requested by the built command at their tier (drift check)", () => {
    const rows = parseIngestRegistry(INGEST_MD);
    const commands = {
      core: builtCommand("core"),
      extended: builtCommand("extended"),
      full: builtCommand("full"),
    } as const;
    const failures: string[] = [];
    for (const row of rows) {
      for (const sel of row.selectors ?? []) {
        const command = commands[sel.tier];
        const requested =
          flagGroup(command, "--export-tabs").includes(sel.name) ||
          flagGroup(command, "--bulk-export").includes(sel.name) ||
          flagGroup(command, "--save-report").includes(sel.name);
        if (!requested) failures.push(`${row.handler} declares ${sel.name}@${sel.tier} but the built command omits it`);
      }
    }
    expect(failures).toEqual([]);
  });

  test("required and optional columns exist in the G2b recording headers", () => {
    expect(existsSync(join(G2B, "manifest.json")), "G2b input fixture missing").toBe(true);
    const rows = parseIngestRegistry(INGEST_MD);
    const failures: string[] = [];
    for (const row of rows) {
      for (const pattern of row.patterns) {
        const csv = join(G2B, "raw", `${pattern}.csv`);
        if (!existsSync(csv)) continue; // files the fixture lacks are preflight territory, not column drift
        const headers = new Set(csvHeaders(csv));
        for (const col of row.requiredColumns) {
          if (!headers.has(col)) failures.push(`${row.handler} requires ${col} absent from ${pattern}.csv`);
        }
        for (const col of row.optionalColumns) {
          if (!headers.has(col)) failures.push(`${row.handler} declares obsolete optional ${col} absent from ${pattern}.csv`);
        }
      }
    }
    expect(failures).toEqual([]);
  });
});

describe("check-ingest-input-completeness", () => {
  const runScript = (manifestPath: string, extra: string[] = []) =>
    spawnSync("bun", [COMPLETENESS, "--manifest-path", manifestPath, ...extra], { encoding: "utf8" });

  const copyBundle = (dest: string): void => {
    cpSync(G2B, dest, { recursive: true });
  };

  test("complete G2b full-tier bundle exits 0", () => {
    const dir = makeTemp();
    try {
      copyBundle(dir);
      const run = runScript(join(dir, "manifest.json"));
      expect(run.status).toBe(0);
      expect(JSON.parse(run.stdout)).toEqual({ complete: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("each promised security filter needs its own file and Address column", () => {
    const files: string[] = [
      "security_missing_contentsecuritypolicy_header.csv",
      "security_missing_hsts_header.csv",
      "security_missing_secure_referrerpolicy_header.csv",
      "security_missing_xcontenttypeoptions_header.csv",
      "security_missing_xframeoptions_header.csv",
    ];
    for (const file of files) {
      for (const missingFile of [true, false]) {
        const dir: string = makeTemp();
        try {
          copyBundle(dir);
          const target: string = join(dir, "raw", file);
          if (missingFile) rmSync(target);
          else writeFileSync(target, readFileSync(target, "utf8").replace('"Address"', '"RemovedAddress"'));
          const run: ReturnType<typeof spawnSync> = runScript(join(dir, "manifest.json"));
          expect(run.status, `${file}: missing ${missingFile ? "file" : "Address"}`).toBe(1);
          const out: { incomplete: { missing_files: string[]; missing_columns: { file: string; columns: string[] }[] }[] } = JSON.parse(String(run.stdout));
          if (missingFile) expect(out.incomplete.flatMap((entry) => entry.missing_files)).toContain(file);
          else expect(out.incomplete.flatMap((entry) => entry.missing_columns)).toContainEqual({ file, columns: ["Address"] });
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
      }
    }
  });

  test("missing images_all.csv in a full-tier bundle exits 1 naming the file", () => {
    const dir = makeTemp();
    try {
      copyBundle(dir);
      rmSync(join(dir, "raw", "images_all.csv"));
      const run = runScript(join(dir, "manifest.json"));
      expect(run.status).toBe(1);
      const out = JSON.parse(run.stdout) as { incomplete: { missing_files: string[] }[] };
      const missing = out.incomplete.flatMap((i) => i.missing_files);
      expect(missing).toContain("images_all.csv");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("images_all.csv without the Dimensions column exits 1 naming the column", () => {
    const dir = makeTemp();
    try {
      copyBundle(dir);
      const target = join(dir, "raw", "images_all.csv");
      const csv = readFileSync(target, "utf8");
      writeFileSync(target, csv.replace(/^.*$/m, (line) => line.replace(/,"Dimensions"$/, "")));
      const run = runScript(join(dir, "manifest.json"));
      expect(run.status).toBe(1);
      const out = JSON.parse(run.stdout) as { incomplete: { missing_columns: { columns: string[] }[] }[] };
      expect(out.incomplete.flatMap((i) => i.missing_columns.flatMap((c) => c.columns))).toContain("Dimensions");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // sitemap-membership-mapper criterion 3: a full-tier bundle missing the
  // promised link export keeps the preflight stop before the mapper runs.
  test("missing all_inlinks.csv in a full-tier bundle exits 1 naming the file", () => {
    const dir = makeTemp();
    try {
      copyBundle(dir);
      rmSync(join(dir, "raw", "all_inlinks.csv"));
      const run = runScript(join(dir, "manifest.json"));
      expect(run.status).toBe(1);
      const out = JSON.parse(run.stdout) as { incomplete: { missing_files: string[] }[] };
      expect(out.incomplete.flatMap((i) => i.missing_files)).toContain("all_inlinks.csv");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("core-tier bundle without images_all.csv exits 0 (partial ingest keeps the gap finding)", () => {
    const dir = makeTemp();
    try {
      mkdirSync(join(dir, "raw"), { recursive: true });
      // Partial bundle: a promised core export (response_codes_4xx) is absent
      // and the completeness stop must not fire — lower tiers keep the
      // nonblocking gap behavior (B review F2).
      writeFileSync(
        join(dir, "manifest.json"),
        JSON.stringify({
          site: "https://example.com/",
          site_slug: "example-com",
          export_tier: "core",
          status: "complete",
          files: [{ name: "internal_all.csv" }, { name: "crawl_overview.csv" }],
        }),
      );
      writeFileSync(
        join(dir, "raw", "internal_all.csv"),
        '"Address","Status Code","Indexability"\n"https://example.com/","200","Indexable"\n',
      );
      writeFileSync(join(dir, "raw", "crawl_overview.csv"), '"Site Crawled"\n"https://example.com/"\n');
      const run = runScript(join(dir, "manifest.json"));
      expect(run.status).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("partial core and extended bundles bypass the full-tier completeness stop", () => {
    for (const tier of ["core", "extended"]) {
      const dir: string = makeTemp();
      try {
        copyBundle(dir);
        const manifestPath: string = join(dir, "manifest.json");
        const manifest: { export_tier: string } = JSON.parse(readFileSync(manifestPath, "utf8"));
        writeFileSync(manifestPath, JSON.stringify({ ...manifest, export_tier: tier }));
        rmSync(join(dir, "raw", "response_codes_client_error_(4xx).csv"));
        const internal: string = join(dir, "raw", "internal_all.csv");
        writeFileSync(internal, readFileSync(internal, "utf8").replace('"Status Code"', '"RemovedStatusCode"'));
        const run: ReturnType<typeof spawnSync> = runScript(manifestPath);
        expect(run.status, tier).toBe(0);
        expect(JSON.parse(String(run.stdout))).toEqual({ complete: true });
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  test("absent pagespeed-ranked.json never appears in the incomplete set", () => {
    const dir = makeTemp();
    try {
      copyBundle(dir);
      expect(existsSync(join(dir, "pagespeed.json"))).toBe(false);
      expect(existsSync(join(dir, "pagespeed-ranked.json"))).toBe(false);
      const run = runScript(join(dir, "manifest.json"));
      expect(run.status).toBe(0);
      expect(existsSync(join(dir, "pagespeed-ranked.json"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  // pagespeed-rank-preflight (criterion 1): the preflight ranks
  // <crawl root>/pagespeed.json itself on every tier, so a crawl folder
  // holding measured PageSpeed data always reads a fresh ranked file.
  const seedPagespeed = (dir: string, content: string | null = null): void => {
    writeFileSync(
      join(dir, "pagespeed.json"),
      content ?? readFileSync(PAGESPEED_FIXTURE, "utf8"),
    );
  };

  const setTier = (dir: string, tier: string): void => {
    const manifestPath = join(dir, "manifest.json");
    const manifest: { export_tier: string } = JSON.parse(readFileSync(manifestPath, "utf8"));
    writeFileSync(manifestPath, JSON.stringify({ ...manifest, export_tier: tier }));
  };

  const FIELD_BANDED = new Set(["largest_contentful_paint", "interaction_to_next_paint", "cumulative_layout_shift"]);
  const LAB_BANDED = new Set(["largest-contentful-paint", "cumulative-layout-shift"]);

  interface RankedSlot {
    status: string;
    metrics?: Record<string, { band?: string; source?: string }>;
  }

  const expectRanked = (dir: string): void => {
    const input = JSON.parse(readFileSync(join(dir, "pagespeed.json"), "utf8")) as {
      urls: { lab: Record<string, RankedSlot>; field: Record<string, RankedSlot> }[];
      origin_field: Record<string, Record<string, RankedSlot>>;
    };
    const ranked = JSON.parse(readFileSync(join(dir, "pagespeed-ranked.json"), "utf8")) as {
      urls: { lab: Record<string, RankedSlot>; field: Record<string, RankedSlot> }[];
      origin_field: Record<string, Record<string, RankedSlot>>;
      rules: { source: string[]; checked: string };
    };
    expect(typeof ranked.rules.checked).toBe("string");
    expect(ranked.rules.source.length).toBeGreaterThan(0);
    let banded = 0;
    const slots: [inSlot: RankedSlot, outSlot: RankedSlot, bandedIds: Set<string>][] = [];
    input.urls.forEach((urlIn, i) => {
      const urlOut = ranked.urls[i]!;
      for (const strategy of Object.keys(urlIn.lab)) slots.push([urlIn.lab[strategy]!, urlOut.lab[strategy]!, LAB_BANDED]);
      for (const form of Object.keys(urlIn.field)) slots.push([urlIn.field[form]!, urlOut.field[form]!, FIELD_BANDED]);
    });
    for (const [origin, inSlots] of Object.entries(input.origin_field)) {
      for (const form of Object.keys(inSlots)) slots.push([inSlots[form]!, ranked.origin_field[origin]![form]!, FIELD_BANDED]);
    }
    for (const [inSlot, outSlot, bandedIds] of slots) {
      expect(outSlot.status).toBe(inSlot.status);
      if (inSlot.status !== "measured") {
        expect(JSON.stringify(outSlot)).not.toContain('"band"');
        continue;
      }
      for (const [id, metric] of Object.entries(outSlot.metrics ?? {})) {
        if (!bandedIds.has(id)) continue;
        expect(metric.band, `${id} carries a band`).toMatch(/^(good|needs_improvement|poor)$/);
        expect(typeof metric.source, `${id} carries a source`).toBe("string");
        banded += 1;
      }
    }
    expect(banded).toBeGreaterThan(0);
  };

  test("check-ingest-input-completeness writes pagespeed-ranked.json at all tiers", () => {
    for (const tier of ["core", "extended", "full"]) {
      const dir = makeTemp();
      try {
        copyBundle(dir);
        setTier(dir, tier);
        seedPagespeed(dir);
        const run = runScript(join(dir, "manifest.json"));
        expect(run.status, tier).toBe(0);
        expect(run.stdout, tier).toBe('{"complete":true}\n');
        expect(existsSync(join(dir, "pagespeed-ranked.json")), tier).toBe(true);
        expectRanked(dir);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  test("check-ingest-input-completeness replaces a stale pagespeed-ranked.json", () => {
    const dir = makeTemp();
    try {
      copyBundle(dir);
      seedPagespeed(dir);
      writeFileSync(join(dir, "pagespeed-ranked.json"), JSON.stringify({ stale: true, urls: [] }));
      const run = runScript(join(dir, "manifest.json"));
      expect(run.status).toBe(0);
      const ranked = JSON.parse(readFileSync(join(dir, "pagespeed-ranked.json"), "utf8")) as { stale?: boolean; urls: unknown[] };
      expect(ranked.stale).toBeUndefined();
      expect(ranked.urls.length).toBe(27);
      expectRanked(dir);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("check-ingest-input-completeness exits 2 naming pagespeed.json when it is malformed", () => {
    const dir = makeTemp();
    try {
      copyBundle(dir);
      seedPagespeed(dir, "not json");
      const run = runScript(join(dir, "manifest.json"));
      expect(run.status).toBe(2);
      expect(`${run.stdout}${run.stderr}`).toContain("pagespeed.json");
      expect(existsSync(join(dir, "pagespeed-ranked.json"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("usage error exits 2 without a manifest path", () => {
    const run = spawnSync("bun", [COMPLETENESS], { encoding: "utf8" });
    expect(run.status).toBe(2);
    expect(`${run.stdout}${run.stderr}`).toMatch(/manifest-path/);
  });
});

describe("capture-page-inventory-ingest driver arguments", () => {
  test("--manifest and --dest parse; a missing manifest is rejected", () => {
    const dir = makeTemp();
    try {
      const bad = spawnSync("bun", [CAPTURE_DRIVER, "--manifest", join(dir, "absent.json"), "--dest", dir], {
        encoding: "utf8",
      });
      expect(bad.status).not.toBe(0);
      expect(`${bad.stdout}${bad.stderr}`).toMatch(/manifest/i);
      const usage = spawnSync("bun", [CAPTURE_DRIVER, "--bogus-flag"], { encoding: "utf8" });
      expect(usage.status).not.toBe(0);
      expect(`${usage.stdout}${usage.stderr}`).toMatch(/manifest|dest/i);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
