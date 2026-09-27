import { mkdir, rm, writeFile } from "fs/promises";
import path from "path";

export type FixturePaths = {
  root: string;
  distPath: string;
  configPath: string;
  handoffPath: string;
  ledgerPath: string;
};

export const structuralFixtureHtml = {
  observedCorrupt: "<!doctype html><html><head><title>Corrupt</title><main><section>Broken</section></header></main></body></html>",
  deletionReparenting: "<!doctype html><html><head><link rel=\"stylesheet\" href=\"/style.css\"></head><body><header><nav>Home</nav></header><main><section>Content</section></main></body></html>",
  malformedCommentHypothesis: "<!doctype html><html><head><!-- generated </head><body><header>fake</header></body></html>",
  intactMultiStylesheet: "<!doctype html><html><head><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"><link rel=\"stylesheet\" href=\"/extra.css\"></head><body><header>Header</header><main class=\"bg-red flex\">Content</main><script src=\"/_astro/app.abc123.js\"></script></body></html>",
} as const;

export const defaultConfig = (ledgerPath: string, overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> => ({
  structural_similarity_threshold: 0.6,
  class_hash_length: 8,
  asset_dir_prefix_format: "_a-<site-hash>",
  reversibility_map_emit: false,
  dom_permutation_enabled: false,
  network_filename_ledger_path: ledgerPath,
  idempotency_exclusion_extra: [],
  ...overrides,
});

export const buildDistFixture = async (name: string, siteSeed = "seed-a", configOverrides: Partial<Record<string, unknown>> = {}): Promise<FixturePaths> => {
  const root = path.join(".temp", "dev-anonymize-dom-tests", name);
  const distPath = path.join(root, "07-build", "dist");
  const ledgerPath = path.join(root, "network-ledger.json");
  const configPath = path.join(root, "network-config.json");
  const handoffPath = path.join(root, "handoff.json");
  await rm(root, { recursive: true, force: true });
  await mkdir(path.join(distPath, "_astro"), { recursive: true });
  await writeFile(path.join(distPath, "index.html"), [
    "<!doctype html>",
    "<html><head>",
    "<meta name=\"generator\" content=\"Astro v5\">",
    "<style>.inline-only{letter-spacing:0}</style>",
    "<link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\">",
    "<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\"}</script>",
    "</head><body data-astro-cid-a=\"x\">",
    "<main data-role=\"service-grid\"><section class=\"bg-red flex card\">Hello</section><section class=\"text-blue grid inline-only sm:bg-red w-[10px]\">World</section></main>",
    "<svg class=\"icon text-blue\"><style>.icon{display:block}</style></svg>",
    "<script src=\"/_astro/app.abc123.js\"></script>",
    "</body></html>",
  ].join(""));
  await writeFile(path.join(distPath, "_astro", "style.abc123.css"), ".bg-red{color:red}.flex{display:flex}.card:hover{color:blue}.text-blue,.grid{display:grid}.icon{width:1rem}@media (min-width: 640px){.sm\\:bg-red{color:red}}@supports (display:grid){.w-\\[10px\\]{width:10px}}");
  await writeFile(path.join(distPath, "_astro", "app.abc123.js"), "document.body.classList.add(\"bg-red\"); document.body.className = \"flex card\"; document.body.setAttribute(\"class\", \"text-blue grid\");");
  const config = defaultConfig(ledgerPath, configOverrides);
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`);
  await writeFile(handoffPath, `${JSON.stringify({ $schema: "handoff-v1", inputs: { dist_path: distPath, site_seed: siteSeed, network_config_path: configPath, site_id: name }, outputs: { log_path: path.join(root, "run.log") } }, null, 2)}\n`);
  return { root, distPath, configPath, handoffPath, ledgerPath };
};

export const buildCarrierDistFixture = async (name: string, siteSeed = "seed-a"): Promise<FixturePaths> => {
  const root = path.join(".temp", "dev-anonymize-dom-tests", name);
  const distPath = path.join(root, "07-build", "dist");
  const ledgerPath = path.join(root, "network-ledger.json");
  const configPath = path.join(root, "network-config.json");
  const handoffPath = path.join(root, "handoff.json");
  await rm(root, { recursive: true, force: true });
  await mkdir(path.join(distPath, "_astro"), { recursive: true });
  await writeFile(path.join(distPath, "index.html"), [
    "<!doctype html>",
    "<html><head><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"></head><body class=\"bg-surface-unknown text-role-custom\">",
    "<main class=\"bg-red flex\">Unknown</main><section class=\"bg-surface-card card\"><h2 class=\"bg-surface-base text-role-heading\">Card</h2></section>",
    "<svg class=\"icon bg-surface-elevated\"></svg>",
    "<script>document.body.setAttribute(\"class\", \"bg-surface-base card\");</script>",
    "</body></html>",
  ].join(""));
  await writeFile(path.join(distPath, "audit-page.html"), [
    "<!doctype html>",
    "<html><head><link rel=\"stylesheet\" href=\"/_astro/style.abc123.css\"></head><body class=\"bg-surface-base text-role-body\">",
    "<main><section class=\"bg-surface-card card\"><h2 class=\"text-role-heading\">Audit</h2></section></main>",
    "</body></html>",
  ].join(""));
  await writeFile(path.join(distPath, "_astro", "style.abc123.css"), ".bg-red{color:red}.flex{display:flex}.card{color:blue}.icon{width:1rem}.bg-surface-unknown{background:white}.bg-surface-base{background:white}.bg-surface-card{background:white}.bg-surface-elevated{background:black}.text-role-custom{color:black}.text-role-heading{color:black}");
  const config = defaultConfig(ledgerPath);
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`);
  await writeFile(handoffPath, `${JSON.stringify({ $schema: "handoff-v1", inputs: { dist_path: distPath, site_seed: siteSeed, network_config_path: configPath, site_id: name }, outputs: { log_path: path.join(root, "run.log") } }, null, 2)}\n`);
  return { root, distPath, configPath, handoffPath, ledgerPath };
};
