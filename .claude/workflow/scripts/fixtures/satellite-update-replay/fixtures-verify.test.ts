import { describe, expect, test } from "bun:test";
import { createHash } from "crypto";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join, resolve, sep } from "path";
import { tmpdir } from "os";

// Verifies the satellite-update-replay fixtures: C1 canned-file naming/contract,
// C2 the AC4 six-idea mix, C3 the wrangler-kill-shim behavior.

const WORKTREE = resolve(import.meta.dir, "..", "..", "..", "..", "..");
const FIXTURE_DIR = import.meta.dir;
const CANNED_DIR = join(FIXTURE_DIR, "canned-llm-output");
const SHIM = join(FIXTURE_DIR, "wrangler-kill-shim");
const TEMPLATE_DIR = join(
  WORKTREE,
  ".claude",
  "skills",
  "write-satellite-publish-cadence",
  "kit",
  "prompt-templates"
);
const PAGES_DIR = join(
  WORKTREE,
  ".claude",
  "workspaces",
  "seo",
  "satellite-network",
  "test",
  "fixture-network",
  "sites"
);
const SITE_IDS = ["site-1", "site-2", "site-3", "site-4"];

// C2: cadence cap uppers asserted by validatePostSuggest in run-drip-cadence.ts.
const CAPS = { new_articles: 8, internal_links: 30, outbound_authority_links: 10 } as const;

const TEMPLATES = [
  "new-article",
  "refresh-without-rewrite",
  "internal-linking",
  "outbound-authority-linking",
  "dilutor-refresh"
] as const;
type TemplateName = (typeof TEMPLATES)[number];

const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");
const templateHash = (name: TemplateName): string =>
  sha256(readFileSync(join(TEMPLATE_DIR, name + ".md"), "utf8"));

const readCanned = (name: TemplateName): CannedFile => {
  const path = join(CANNED_DIR, templateHash(name) + ".json");
  return JSON.parse(readFileSync(path, "utf8")) as CannedFile;
};

type Suggestion = Record<string, unknown> & { readonly idea_id: string };
type CannedFile = {
  readonly _schema_version: string;
  readonly prompt_template: string;
  readonly prompt_hash: string;
  readonly model_used: string;
  readonly suggestions: readonly Suggestion[];
};

const fixturePageBodies = (): { readonly path: string; readonly body: string }[] =>
  SITE_IDS.flatMap((siteId) =>
    readdirSync(join(PAGES_DIR, siteId, "04-content", "pages"))
      .filter((file) => file.endsWith(".md"))
      .map((file) => ({
        path: join(siteId, "04-content", "pages", file),
        body: readFileSync(join(PAGES_DIR, siteId, "04-content", "pages", file), "utf8")
      }))
  );

describe("C1 canned-llm-output files", () => {
  test("exactly one file per template, named by sha256 of its template bytes", () => {
    const files = readdirSync(CANNED_DIR).filter((name) => name.endsWith(".json"));
    expect(files.sort()).toEqual(TEMPLATES.map((name) => templateHash(name) + ".json").sort());
  });

  test.each([...TEMPLATES])("%s file is a valid CannedIdeationOutput", (name) => {
    const canned = readCanned(name);
    expect(canned._schema_version).toBe("1.0.0");
    expect(canned.prompt_template).toBe(name);
    expect(canned.prompt_hash).toBe(templateHash(name));
    expect(typeof canned.model_used).toBe("string");
    expect(canned.suggestions.length).toBeGreaterThan(0);
    for (const suggestion of canned.suggestions) {
      expect(typeof suggestion.idea_id).toBe("string");
    }
  });
});

describe("C2 AC4 six-idea mix", () => {
  const newArticles = readCanned("new-article").suggestions;
  const refreshes = readCanned("refresh-without-rewrite").suggestions;
  const internalLinks = readCanned("internal-linking").suggestions;
  const outboundLinks = readCanned("outbound-authority-linking").suggestions;
  const dilutorRefreshes = readCanned("dilutor-refresh").suggestions;

  test("one new_article suggestion with the draft shape", () => {
    expect(newArticles.length).toBe(1);
    const suggestion = newArticles[0]!;
    for (const key of ["subject", "title", "slug", "page_kind", "topic_tags", "rationale"]) {
      expect(suggestion[key]).not.toBeUndefined();
    }
    expect(["blog_post", "article"]).toContain(suggestion.page_kind as string);
    if (suggestion.page_kind === "article") {
      expect(typeof suggestion.group).toBe("string");
    } else {
      expect(suggestion.group).toBeNull();
    }
  });

  test("one refresh suggestion targeting the recorded page", () => {
    expect(refreshes.length).toBe(1);
    expect(refreshes[0]!.page_id).toBe("products-we-use");
    expect(typeof refreshes[0]!.angle).toBe("string");
    expect(typeof refreshes[0]!.rationale).toBe("string");
  });

  test("internal_link and outbound_authority share one page id", () => {
    expect(internalLinks.length).toBe(1);
    expect(outboundLinks.length).toBe(1);
    const internal = internalLinks[0]!;
    const outbound = outboundLinks[0]!;
    expect(internal.source_page_id).toBe(outbound.source_page_id);
    expect(internal.source_page_id).not.toBe(internal.target_page_id);
    expect(Array.isArray(internal.anchor_text_options)).toBe(true);
    expect(Array.isArray(outbound.anchor_text_options)).toBe(true);
    for (const key of ["target_url", "target_domain", "authority_rationale"]) {
      expect(outbound[key]).not.toBeUndefined();
    }
  });

  test("two dilutor_refresh suggestions: one choiceable, one placeholder", () => {
    expect(dilutorRefreshes.length).toBe(2);
    for (const suggestion of dilutorRefreshes) {
      const candidates = suggestion.candidates as readonly { url: string; title: string; verified: boolean }[];
      expect(candidates.length).toBe(3);
      for (const candidate of candidates) {
        expect(candidate.url).not.toBe(suggestion.replace_url);
        expect(candidate.verified).toBe(false);
      }
      expect(typeof suggestion.rationale).toBe("string");
    }
  });

  test("choiceable replace_url occurs in exactly three seeded fixture page bodies", () => {
    const choiceable = dilutorRefreshes.find(
      (suggestion) => suggestion.replace_url === "https://cottonwood-plumbing.example/"
    )!;
    const pages = fixturePageBodies();
    const hits = pages.filter((page) => page.body.includes(choiceable.replace_url as string));
    expect(hits.map((page) => page.path).sort()).toEqual([
      "site-1/04-content/pages/home.md",
      "site-2/04-content/pages/leak-detection-services.md",
      "site-4/04-content/pages/home.md"
    ]);
  });

  test("placeholder replace_url occurs in zero seeded fixture page bodies", () => {
    const placeholder = dilutorRefreshes.find(
      (suggestion) => suggestion.replace_url === "https://old-dilutor.example/resource"
    )!;
    const pages = fixturePageBodies();
    expect(pages.filter((page) => page.body.includes(placeholder.replace_url as string)).length).toBe(0);
  });

  test("mix counts stay within cadence caps", () => {
    expect(newArticles.length).toBeLessThanOrEqual(CAPS.new_articles);
    expect(internalLinks.length).toBeLessThanOrEqual(CAPS.internal_links);
    expect(outboundLinks.length).toBeLessThanOrEqual(CAPS.outbound_authority_links);
  });
});

describe("C3 wrangler-kill-shim", () => {
  const makeLayout = (realExit: number): { root: string; realWrangler: string; env: NodeJS.ProcessEnv } => {
    const root = mkdtempSync(join(tmpdir(), "wrangler-shim-"));
    const shimDir = join(root, "shim-bin");
    const realDir = join(root, "real-bin");
    mkdirSync(shimDir, { recursive: true });
    mkdirSync(realDir, { recursive: true });
    const realWrangler = join(realDir, "wrangler");
    writeFileSync(
      realWrangler,
      '#!/usr/bin/env bash\nprintf "%s\\n" "$@" > "$FAKE_WRANGLER_LOG"\necho fake-wrangler-out\nexit ' + realExit + "\n"
    );
    chmodSync(realWrangler, 0o755);
    const logPath = join(root, "argv.log");
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PATH: [shimDir, realDir, process.env.PATH].join(sep === "\\" ? ";" : ":"),
      FAKE_WRANGLER_LOG: logPath
    };
    const link = join(shimDir, "wrangler");
    writeFileSync(link, readFileSync(SHIM, "utf8"));
    chmodSync(link, 0o755);
    return { root, realWrangler, env };
  };

  const run = (env: NodeJS.ProcessEnv, args: readonly string[]): { status: number | null; signal: NodeJS.Signals | null; argv: string[] } => {
    const proc = Bun.spawnSync(["wrangler", ...args], { env, stdout: "pipe", stderr: "pipe" });
    const argv = readFileSync(env.FAKE_WRANGLER_LOG as string, "utf8").split("\n").filter((line) => line.length > 0);
    return { status: proc.exitCode, signal: (proc.signalCode ?? null) as NodeJS.Signals | null, argv };
  };

  test("passes identical arguments to the real wrangler and exits with its code", () => {
    const { env } = makeLayout(0);
    const result = run(env, ["versions", "upload", "--name", "worker-1", "--tag", "v1"]);
    expect(result.status).toBe(0);
    expect(result.argv).toEqual(["versions", "upload", "--name", "worker-1", "--tag", "v1"]);
  });

  test("non-deploy subcommand at exit 0 does not kill its parent", () => {
    const { env } = makeLayout(0);
    const proc = Bun.spawnSync(["bash", "-c", "wrangler whoami --json; echo survived-$?"], { env, stdout: "pipe" });
    expect(proc.exitCode).toBe(0);
    expect(proc.stdout.toString()).toContain("survived-0");
  });

  test("versions deploy with a non-zero exit does not kill its parent", () => {
    const { env } = makeLayout(1);
    const proc = Bun.spawnSync(["bash", "-c", "wrangler versions deploy abc@100 --name w; echo survived-$?"], { env, stdout: "pipe" });
    expect(proc.exitCode).toBe(0);
    expect(proc.stdout.toString()).toContain("survived-1");
  });

  test("versions deploy at exit 0 kills its parent process", () => {
    const { env } = makeLayout(0);
    const proc = Bun.spawnSync(["bash", "-c", "wrangler versions deploy abc@100 --name w; echo survived"], { env, stdout: "pipe" });
    expect(proc.signalCode).toBe("SIGKILL");
    expect(proc.stdout.toString()).not.toContain("survived");
  });
});
