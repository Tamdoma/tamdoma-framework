import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

// Route-reuse cases for measure-text-contrast.ts (#793): real script runs at
// the CLI boundary on synthetic temp dists. Every run carries
// --composition-maps-path so .spec/workspaces discovery never runs, and the
// checker store lands under <project>/node_modules/.cache/route-verdicts/v1/.

const REPO_ROOT = resolve(__dirname, "..", "..", "..", "..");
const SCRIPT_REL = join(".claude", "skills", "test-verify", "scripts", "measure-text-contrast.ts");
const SCRIPT = join(REPO_ROOT, SCRIPT_REL);
const BUILD_ID = "contrast-reuse-test";
const ROUTES = ["/", "/404", "/404.html", "/about"];

const PASS_PAGE = (title: string, extra = "") =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head>` +
  `<body><p>${title} readable body text</p>${extra}</body></html>\n`;

interface Site {
  project: string;
  dist: string;
  maps: string;
}

const put = (dir: string, rel: string, content: string): string => {
  const file = join(dir, rel);
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, content);
  return file;
};

function makeSite(root: string, opts: { bad?: boolean; projectName?: string } = {}): Site {
  const project = join(root, opts.projectName ?? "project");
  const dist = join(root, "dist");
  const maps = join(root, "maps");
  put(project, ".build-published.json", JSON.stringify({ build_id: BUILD_ID }));
  const routes = opts.bad ? [...ROUTES, "/bad"] : ROUTES;
  put(
    dist,
    ".build-origin.json",
    JSON.stringify({ build_id: BUILD_ID, built_at: "2026-01-01T00:00:00.000Z", routes }),
  );
  put(dist, "index.html", PASS_PAGE("Home", `<p><span aria-hidden="true">decorative glyph</span></p>`));
  put(dist, join("about", "index.html"), PASS_PAGE("About"));
  put(dist, "404.html", PASS_PAGE("Not found"));
  put(dist, join("assets", "site.css"), "body { margin: 0; }\n");
  if (opts.bad) {
    put(
      dist,
      "bad.html",
      `<!doctype html><html><body><p style="color:#888888;background:#ffffff">Low contrast text</p></body></html>\n`,
    );
  }
  put(maps, join("custom", "home.json"), JSON.stringify({ page: "/", sections: [{ component: "comp-section-hero" }] }));
  return { project, dist, maps };
}

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
  report: {
    verdict: string;
    report: { routes: string[]; measured_elements: number; ran_routes?: number; reused_routes?: number };
    findings: Array<{ route: string; state: string; reason?: string; selector: string }>;
  };
}

const runContrast = (site: Site, script: string = SCRIPT): RunResult => {
  const res = spawnSync(
    "bun",
    [script, site.project, "--dist-root", site.dist, "--composition-maps-path", site.maps],
    { encoding: "utf8", timeout: 120_000 },
  );
  return {
    status: res.status ?? 1,
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
    report: JSON.parse(readFileSync(join(site.project, ".text-contrast-report.json"), "utf8")),
  };
};

const counts = (report: RunResult["report"]) => ({
  ran: report.report.ran_routes,
  reused: report.report.reused_routes,
});

const storeRoutes = (project: string): string[] =>
  Object.keys(
    JSON.parse(
      readFileSync(
        join(project, "node_modules", ".cache", "route-verdicts", "v1", "text-contrast.json"),
        "utf8",
      ),
    ).routes,
  );

test("reuse: an unchanged rebuild runs 0 routes and still reports every route", () => {
  const root = mkdtempSync(join(tmpdir(), "contrast-reuse-"));
  try {
    const site = makeSite(root);
    const cold = runContrast(site);
    expect(cold.status).toBe(0);
    expect(counts(cold.report)).toEqual({ ran: ROUTES.length, reused: 0 });
    expect(cold.report.findings.filter((f) => f.state === "unresolved").length).toBe(2);

    // A rebuild identical except .build-origin.built_at measures nothing.
    const origin = JSON.parse(readFileSync(join(site.dist, ".build-origin.json"), "utf8"));
    put(site.dist, ".build-origin.json", JSON.stringify({ ...origin, built_at: "rebuilt" }));
    const warm = runContrast(site);
    expect(warm.status).toBe(0);
    expect(counts(warm.report)).toEqual({ ran: 0, reused: ROUTES.length });
    expect([...warm.report.report.routes].sort()).toEqual(ROUTES);
    expect(warm.report.report.measured_elements).toBe(cold.report.report.measured_elements);
    expect(warm.report.findings).toEqual(cold.report.findings);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 300_000);

test("reuse: an HTML-only change runs only that page", () => {
  const root = mkdtempSync(join(tmpdir(), "contrast-reuse-"));
  try {
    const site = makeSite(root);
    const cold = runContrast(site);
    expect(cold.status).toBe(0);
    expect(counts(cold.report)).toEqual({ ran: ROUTES.length, reused: 0 });

    appendFileSync(join(site.dist, "about", "index.html"), "<!-- one page changed -->");
    const one = runContrast(site);
    expect(one.status).toBe(0);
    expect(counts(one.report)).toEqual({ ran: 1, reused: ROUTES.length - 1 });

    // /404 and /404.html key to the same served file, so both rerun (C3).
    appendFileSync(join(site.dist, "404.html"), "<!-- not found changed -->");
    const fourOhFour = runContrast(site);
    expect(fourOhFour.status).toBe(0);
    expect(counts(fourOhFour.report)).toEqual({ ran: 2, reused: ROUTES.length - 2 });

    // An HTML-only addition that flips the emitted schemes reruns every
    // route: emittedSchemes scans HTML, so the effective settings change
    // with one page's bytes (criterion 3 settings clause).
    appendFileSync(
      join(site.dist, "about", "index.html"),
      "<style>@media (prefers-color-scheme: dark) { body { } }</style>",
    );
    const dark = runContrast(site);
    expect(dark.status).toBe(0);
    expect(dark.report.report).toMatchObject({ schemes: ["light", "dark"] });
    expect(counts(dark.report)).toEqual({ ran: ROUTES.length, reused: 0 });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 300_000);

test("reuse: shared dist, attribution or dependsOn changes run every route", () => {
  const root = mkdtempSync(join(tmpdir(), "contrast-reuse-"));
  try {
    const site = makeSite(root);
    const cold = runContrast(site);
    expect(cold.status).toBe(0);
    expect(counts(cold.report)).toEqual({ ran: ROUTES.length, reused: 0 });

    // A non-HTML dist file change measures every route.
    appendFileSync(join(site.dist, "assets", "site.css"), "/* shared asset changed */\n");
    const shared = runContrast(site);
    expect(shared.status).toBe(0);
    expect(counts(shared.report)).toEqual({ ran: ROUTES.length, reused: 0 });

    // A composition-attribution change is part of the key (lock item 3).
    const mapFile = join(site.maps, "custom", "home.json");
    writeFileSync(mapFile, JSON.stringify({ page: "/", sections: [{ component: "comp-section-footer" }] }));
    const attribution = runContrast(site);
    expect(attribution.status).toBe(0);
    expect(counts(attribution.report)).toEqual({ ran: ROUTES.length, reused: 0 });

    // A change to the checker, the helper or the MIME map measures every
    // route; editing a mirror outside the checkout keeps the repo clean.
    const mirrorRoot = join(root, "mirror");
    const mirrorFiles = [
      SCRIPT_REL,
      join(".claude", "skills", "test-audit-satellite-network", "scripts", "contrast-core.ts"),
      join(".claude", "skills", "_shared", "schemas", "semantic-carrier-contract.ts"),
      join(".claude", "skills", "_shared", "libraries", "static-http.mjs"),
      join(".claude", "skills", "_shared", "libraries", "browser-owner", "index.mjs"),
      join(".claude", "skills", "_shared", "libraries", "browser-owner", "reaper.mjs"),
      join(".claude", "skills", "_shared", "libraries", "repo-paths", "index.ts"),
      join(".claude", "skills", "dev-build-astro", "scripts", "lib", "dist-dir.js"),
      join(".claude", "skills", "_shared", "libraries", "route-verdicts", "index.cjs"),
      join("integrations", "lens", "mockup-types.ts"),
    ];
    for (const rel of mirrorFiles) {
      const dest = join(mirrorRoot, rel);
      mkdirSync(join(dest, ".."), { recursive: true });
      copyFileSync(join(REPO_ROOT, rel), dest);
    }
    symlinkSync(join(REPO_ROOT, "node_modules"), join(mirrorRoot, "node_modules"), "dir");
    const mirrorScript = join(mirrorRoot, SCRIPT_REL);
    const mirrorSite = makeSite(join(root, "mirror-site"), { projectName: "project" });

    const mCold = runContrast(mirrorSite, mirrorScript);
    expect(mCold.status).toBe(0);
    expect(counts(mCold.report)).toEqual({ ran: ROUTES.length, reused: 0 });
    const mWarm = runContrast(mirrorSite, mirrorScript);
    expect(mWarm.status).toBe(0);
    expect(counts(mWarm.report)).toEqual({ ran: 0, reused: ROUTES.length });

    const helperEdit = join(mirrorRoot, ".claude", "skills", "_shared", "libraries", "route-verdicts", "index.cjs");
    appendFileSync(helperEdit, "\n// Helper code changed.\n");
    const mHelper = runContrast(mirrorSite, mirrorScript);
    expect(counts(mHelper.report)).toEqual({ ran: ROUTES.length, reused: 0 });

    appendFileSync(mirrorScript, "\n// Checker code changed.\n");
    const mChecker = runContrast(mirrorSite, mirrorScript);
    expect(counts(mChecker.report)).toEqual({ ran: ROUTES.length, reused: 0 });

    const mimeEdit = join(mirrorRoot, "integrations", "lens", "mockup-types.ts");
    appendFileSync(mimeEdit, "\n// MIME map changed.\n");
    const mMime = runContrast(mirrorSite, mirrorScript);
    expect(counts(mMime.report)).toEqual({ ran: ROUTES.length, reused: 0 });

    const coreEdit = join(mirrorRoot, ".claude", "skills", "test-audit-satellite-network", "scripts", "contrast-core.ts");
    appendFileSync(coreEdit, "\n// Contrast helper code changed.\n");
    const mCore = runContrast(mirrorSite, mirrorScript);
    expect(counts(mCore.report)).toEqual({ ran: ROUTES.length, reused: 0 });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 300_000);

test("reuse: a route with a failing finding is not stored and is measured next run", () => {
  const root = mkdtempSync(join(tmpdir(), "contrast-reuse-"));
  try {
    const site = makeSite(root, { bad: true });
    const first = runContrast(site);
    expect(first.status).toBe(1);
    expect(counts(first.report)).toEqual({ ran: ROUTES.length + 1, reused: 0 });
    expect(storeRoutes(site.project)).toContain("index.html");
    expect(storeRoutes(site.project)).not.toContain("bad.html");

    const retry = runContrast(site);
    expect(retry.status).toBe(1);
    expect(counts(retry.report)).toEqual({ ran: 1, reused: ROUTES.length });

    put(site.dist, "bad.html", PASS_PAGE("Bad"));
    const healed = runContrast(site);
    expect(healed.status).toBe(0);
    expect(counts(healed.report)).toEqual({ ran: 1, reused: ROUTES.length });
    expect(storeRoutes(site.project)).toContain("bad.html");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 300_000);

test("reuse: aliases of the same file keep separate verdicts and findings", () => {
  const root = mkdtempSync(join(tmpdir(), "contrast-reuse-"));
  try {
    const site = makeSite(root);
    put(site.dist, "404.html", PASS_PAGE("Not found", `
      <p><span aria-hidden="true">decorative glyph</span></p>
      <script>
        if (location.pathname === "/404") document.body.style.cssText = "color:#888;background:#fff";
      </script>`));

    const cold = runContrast(site);
    expect(cold.status).toBe(1);
    expect(cold.report.findings.filter((finding) => finding.state === "fail").map((finding) => finding.route))
      .toEqual(["/404", "/404"]);

    const warm = runContrast(site);
    expect(warm.status).toBe(1);
    expect(counts(warm.report)).toEqual({ ran: 1, reused: ROUTES.length - 1 });
    expect(warm.report.report.measured_elements).toBe(cold.report.report.measured_elements);
    for (const route of ["/404", "/404.html"]) {
      expect(warm.report.findings.filter((finding) => finding.route === route))
        .toEqual(cold.report.findings.filter((finding) => finding.route === route));
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 300_000);

test("reuse: the script's dependsOn names its real inputs", () => {
  const src = readFileSync(SCRIPT, "utf8");
  expect(src).toContain("openRouteVerdicts");
  // Assert inside the dependsOn array itself: an import alone never
  // satisfies the key.
  const blockStart = src.indexOf("dependsOn: [");
  const blockEnd = blockStart === -1 ? -1 : src.indexOf("]", blockStart);
  const block = blockEnd === -1 ? "" : src.slice(blockStart, blockEnd);
  for (const member of [
    "import.meta.path",
    "contrast-core",
    "semantic-carrier-contract",
    "static-http.mjs",
    "browser-owner/index.mjs",
    "reaper.mjs",
    "repo-paths",
    "dist-dir.js",
    "mockup-types.ts",
  ]) {
    expect(block).toContain(member);
  }
  // The effective schemes belong to the settings key, not only to the
  // per-run render: an HTML-only scheme flip must rerun every route.
  const settingsStart = src.indexOf("settings: {");
  const settingsEnd = settingsStart === -1 ? -1 : src.indexOf("}", settingsStart);
  const settingsBlock = settingsEnd === -1 ? "" : src.slice(settingsStart, settingsEnd);
  expect(settingsBlock).toContain("schemes");
});
