import { afterEach, expect, test } from "bun:test";
import { detachRm } from "./helpers/dev-boot";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import {
  menuToNavigation,
  type EmdashMenu,
  type EmdashMenuItem,
} from "../../dev-build-astro/kit/emdash/adapters";
import { copyFixture } from "./helpers/index";

const HERE = import.meta.dir;
const WRITE_PROFILE = path.join(HERE, "..", "scripts", "write-profile.ts");
const BUILD_SEED = path.join(HERE, "..", "scripts", "build-seed.ts");
const NEG = path.join(HERE, "negative", "build-seed");
const LANDING = path.join(HERE, "landing");

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U4 Seed Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u4-seed.invalid";

const scratchParents: string[] = [];

function trackScratch(dest: string): string {
  scratchParents.push(path.dirname(dest));
  return dest;
}

afterEach(async () => {
  while (scratchParents.length > 0) {
    const parent = scratchParents.pop() as string;
    detachRm(parent);
  }
});

interface RunResult {
  exitCode: number | null;
  out: string;
}

function run(script: string, args: string[]): RunResult {
  const proc = Bun.spawnSync([process.execPath, script, ...args], {
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return { exitCode: proc.exitCode, out: proc.stdout.toString() + "\n" + proc.stderr.toString() };
}

function profileArgs(projectDir: string, offerSlug: string | null): string[] {
  return [
    "--project", projectDir,
    "--deploy-config", path.join(projectDir, "inputs", "deploy.yaml"),
    "--analytics-config", path.join(projectDir, "inputs", "analytics-config.yaml"),
    "--registry", path.join(projectDir, "inputs", "deploy-registry.json"),
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    ...(offerSlug === null ? [] : ["--offer-slug", offerSlug]),
  ];
}

function seedArgs(projectDir: string, redirectMap: string | null, offerSlug: string | null): string[] {
  return [
    "--project", projectDir,
    "--composition-maps", path.join(projectDir, "inputs", "composition-maps"),
    ...(redirectMap === null ? [] : ["--redirect-map", redirectMap]),
    ...(offerSlug === null ? [] : ["--offer-slug", offerSlug]),
  ];
}

async function setupProject(offerSlug: string | null = null): Promise<string> {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  if (offerSlug !== null) {
    await cp(path.join(LANDING, "src", "offers"), path.join(projectDir, "src", "offers"), { recursive: true });
    await cp(path.join(LANDING, "public", "offers"), path.join(projectDir, "public", "offers"), { recursive: true });
  }
  const profile = run(WRITE_PROFILE, profileArgs(projectDir, offerSlug));
  expect(profile.exitCode).toBe(0);
  return projectDir;
}

async function applyNegative(projectDir: string, code: string): Promise<string | null> {
  const dir = path.join(NEG, code);
  let redirectMap: string | null = null;
  const redirectFile = path.join(dir, "redirect-map.json");
  if (existsSync(redirectFile)) redirectMap = redirectFile;
  const deleteFile = path.join(dir, "delete.txt");
  if (existsSync(deleteFile)) {
    for (const rel of readFileSync(deleteFile, "utf8").split("\n").map((l) => l.trim()).filter((l) => l.length > 0)) {
      await rm(path.join(projectDir, rel), { force: true });
    }
  }
  const filesDir = path.join(dir, "files");
  if (existsSync(filesDir)) {
    await cp(filesDir, projectDir, { recursive: true });
  }
  // IMAGE_TOO_LARGE generates its oversized input at test time instead of
  // committing a 20 MB binary: noise encodes past the 20 MB budget even at
  // quality 100 because random pixels compress poorly. The mulberry32 stream
  // is fixed-seeded so the output size is deterministic run to run.
  const oversizedTarget = path.join(projectDir, "public", "images", "gallery-1.jpg");
  const committed = path.join(filesDir, "public", "images", "gallery-1.jpg");
  if (code === "IMAGE_TOO_LARGE" && !existsSync(committed)) {
    const dim = 2800;
    const length = dim * dim * 3;
    const pixels = Buffer.allocUnsafe(length);
    let state = 12345;
    for (let i = 0; i < length; i++) {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      pixels[i] = (t ^ (t >>> 14)) >>> 24;
    }
    await mkdir(path.dirname(oversizedTarget), { recursive: true });
    await writeFile(oversizedTarget, await sharp(pixels, { raw: { width: dim, height: dim, channels: 3 } }).jpeg({ quality: 100, chromaSubsampling: "4:4:4" }).toBuffer());
  }
  return redirectMap;
}

const OFFER_COMP = {
  $schema: "custom-composition-v1",
  page: "/spring-sale",
  pageType: "offer",
  title: "Spring Sale",
  sections: [
    { order: 1, component: "comp-hero", shape: "hero", content_source: "hero" },
    { order: 2, component: "comp-section-body", shape: "body-prose", content_source: "story" },
  ],
};

async function negativeRun(code: string): Promise<RunResult> {
  const projectDir = await setupProject();
  const override = await applyNegative(projectDir, code);
  const redirectMap = override ?? path.join(projectDir, "inputs", "approved-redirect-map.json");
  return run(BUILD_SEED, seedArgs(projectDir, redirectMap, null));
}

test("happy path builds setup and fill seeds", async () => {
  const projectDir = await setupProject();
  // Footer action entries ({label, href: null, action}) ride site-chrome.json
  // through shared-data-prepass; the seed emits no menu item for them.
  const chromePath = path.join(projectDir, "src", "data", "shared", "site-chrome.json");
  const chrome = JSON.parse(readFileSync(chromePath, "utf8")) as {
    footer: { columns: Array<{ heading: string; links: Array<Record<string, unknown>> }> };
    contact: { offices?: Array<{ id: string }> };
  };
  chrome.footer.columns.push({
    heading: "Legal",
    links: [{ label: "Cookie settings", href: null, action: "consent-open" }],
  });
  // contact.offices rides site-chrome.json verbatim into the site entry; the
  // fixture already carries one office record.
  const fixtureOffices = chrome.contact.offices;
  expect(Array.isArray(fixtureOffices)).toBe(true);
  await Bun.write(chromePath, JSON.stringify(chrome, null, 2));
  const { exitCode, out } = run(BUILD_SEED, seedArgs(projectDir, path.join(projectDir, "inputs", "approved-redirect-map.json"), null));
  expect(out).not.toContain("FAILED");
  expect(exitCode).toBe(0);

  const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8"));
  expect("content" in setup).toBe(false);
  expect("menus" in setup).toBe(false);
  expect(setup.collections.map((c: { slug: string }) => c.slug)).toEqual(["pages", "locations", "site"]);
  const blockSlugs = setup.blockTypes.map((b: { slug: string }) => b.slug);
  expect(blockSlugs).toContain("faq");
  expect(blockSlugs).toContain("body_prose");
  expect(blockSlugs).toContain("client_gallery");
  const faq = setup.blockTypes.find((b: { slug: string }) => b.slug === "faq");
  expect(faq.label).toBe("Česta pitanja");
  const pagesCollection = setup.collections.find((c: { slug: string }) => c.slug === "pages");
  expect(pagesCollection.fields[0].slug).toBe("title");
  expect(pagesCollection.fields[0].label).toBe("Naslov");
  expect(pagesCollection.fields[1].slug).toBe("kind");
  expect(pagesCollection.fields[1].validation.options).toEqual(["standardna", "odredišna"]);
  expect(setup.settings.title).toBe("Fixture Site");

  expect(Object.keys(fill.content).sort()).toEqual(["locations", "pages", "site"]);
  const pageSlugs = fill.content.pages.map((e: { slug: string }) => e.slug).sort();
  expect(pageSlugs).toEqual(["about", "home"]);
  const home = fill.content.pages.find((e: { slug: string }) => e.slug === "home");
  expect(home.id).toBe("pages:home");
  expect(home.status).toBe("published");
  expect(home.data.kind).toBe("standardna");
  expect(home.data.blocks.length).toBe(6);
  // the hero body markdown rides the page fields (hero role has no blockType);
  // the fixture's comp-hero renders it as the hero paragraph copy. Dropping it
  // loses the hero body in conversion — asserted here because the crawl-compare
  // section-structure parity downstream depends on it.
  expect(home.data.body).toBe("Hero body first paragraph.\n\nHero body second paragraph about the site.");
  expect(home.data.eyebrow).toBe("Fixture");
  expect(home.data.blocks[0]._key).toBe("section_intro-home-1");
  const gallery = home.data.blocks.find((b: { _type: string }) => b._type === "client_gallery");
  expect(gallery.images[0].media_path).toBe("/images/gallery-1.jpg");
  expect(gallery.images[0].media_path_alt).toBe("Gallery image alt text");
  const northTown = fill.content.locations.find((e: { slug: string }) => e.slug === "north-town");
  expect(northTown.id).toBe("locations:north-town");
  expect(northTown.data.title).toBe("North Town");
  expect(northTown.data.blocks.map((b: { _type: string }) => b._type)).toEqual(["body_prose", "faq"]);
  expect("kind" in northTown.data).toBe(false);
  expect(fill.content.site[0].id).toBe("site:main");
  expect(fill.content.site[0].data.site_name).toBe("Fixture Site");
  expect(fill.content.site[0].data.contact.offices).toEqual(fixtureOffices);
  expect(fill.menus.map((m: { name: string }) => m.name)).toEqual(["primary", "footer"]);
  const footerMenu = fill.menus.find((m: { name: string }) => m.name === "footer");
  expect(footerMenu.items).not.toContainEqual(expect.objectContaining({ label: "Cookie settings" }));
  // Dropdown groups seed as nested items (group header -> its links) and
  // cta/mega-menu intent rides cssClasses; menuToNavigation rebuilds the
  // navigation-spec-v1 shape the typed header renders from this menu.
  const primary = fill.menus.find((m: { name: string }) => m.name === "primary");
  expect(primary.items).toEqual([
    { label: "Home", type: "custom", url: "/" },
    { label: "About", type: "custom", url: "/about" },
    {
      label: "Locations",
      type: "custom",
      url: "/locations/north-town",
      children: [
        {
          label: "Towns",
          type: "custom",
          url: "#",
          children: [
            { label: "North Town", type: "custom", url: "/locations/north-town" },
            { label: "South Ville", type: "custom", url: "/locations/south-ville" },
          ],
        },
      ],
    },
    { label: "Contact", type: "custom", url: "/about", cssClasses: "nav-cta" },
  ]);
  const toEmdashItem = (item: Record<string, unknown>, id: string): EmdashMenuItem => ({
    id,
    label: item.label as string,
    url: (item.url as string | undefined) ?? "#",
    ...(typeof item.cssClasses === "string" ? { cssClasses: item.cssClasses } : {}),
    children: ((item.children ?? []) as Record<string, unknown>[]).map((child, i) => toEmdashItem(child, id + "." + String(i))),
  });
  const menu: EmdashMenu = {
    id: "menu:primary",
    name: "primary",
    label: "Primary",
    locale: "en",
    translationGroup: null,
    items: (primary.items as Record<string, unknown>[]).map((item, i) => toEmdashItem(item, String(i))),
  };
  const sourceSpec = JSON.parse(
    readFileSync(path.join(HERE, "fixture", "src", "data", "shared", "navigation.json"), "utf8"),
  ) as { desktop: { items: unknown[] } };
  expect(menuToNavigation(menu, {}).desktop.items).toEqual(sourceSpec.desktop.items);
  expect(fill.redirects).toEqual([
    { source: "/old-about", destination: "/about", type: 301 },
    { source: "/old-services", destination: "/about", type: 301 },
  ]);
  expect(JSON.stringify(fill)).not.toContain("$media");

  const worker = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "worker-redirects.json"), "utf8"));
  expect(worker).toEqual({
    version: 1,
    rules: [
      { source: "/old.html", destination: "/about", status: 301 },
      { source: "/partner", destination: "https://example.com/partner", status: 301 },
    ],
  });
  const staticRoutes = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "static-routes.json"), "utf8"));
  expect(staticRoutes.routes.sort()).toEqual(["/categories/widgets", "/products/widget-a"]);
  const media = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "media-plan.json"), "utf8"));
  expect(media.images.length).toBe(2);
  expect(media.images[0].source).toBe("public/images/gallery-1.jpg");
  expect(media.images[0].alt).toBe("Gallery image alt text");
  expect(typeof media.images[0].sha1).toBe("string");
  expect(media.images[0].sha1.length).toBe(40);
  expect(typeof media.images[0].bytes).toBe("number");
  expect(media.images[0].bytes).toBeGreaterThan(0);
  expect(media.images[0].usages.length).toBeGreaterThan(0);
  expect(media.images[1].source).toBe("public/images/gallery-2.jpg");
  expect(media.images[1].alt).toBe("Gallery image alt text");
  expect(typeof media.images[1].sha1).toBe("string");
  expect(media.images[1].sha1.length).toBe(40);
  expect(typeof media.images[1].bytes).toBe("number");
  expect(media.images[1].bytes).toBeGreaterThan(0);
  expect(media.images[1].usages.length).toBeGreaterThan(0);

  // SEO records ride a side plan (fill-local PUTs them as body.seo into the
  // _emdash_seo table): meta title/description only. Canonical is computed by
  // the route's siteUrl, never seeded, because a stored seo_canonical drops
  // the entry from the kit sitemap when build and serve origins differ.
  const seoPlan = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seo-plan.json"), "utf8"));
  const seoByKey = new Map<string, Record<string, unknown>>(seoPlan.entries.map((e: { collection: string; slug: string; seo: Record<string, unknown> }) => [e.collection + "/" + e.slug, e.seo]));
  expect(seoByKey.get("pages/home")).toEqual({
    title: "Home | Fixture Site",
    description: "Fixture static home page for conversion tests.",
  });
  expect(seoByKey.get("pages/about")).toEqual({
    title: "About | Fixture Site",
    description: "Fixture static about page.",
  });
  expect(seoByKey.get("locations/north-town")).toEqual({
    title: "North Town | Fixture Site",
    description: "North town location page.",
  });
  // SEO is a side-table record, never an entry data key: the seed data blob
  // must not carry it or the typed-column write fails.
  for (const entry of [...fill.content.pages, ...fill.content.locations]) {
    expect("seo" in entry.data).toBe(false);
  }

  const registry = readFileSync(path.join(projectDir, "src", "emdash", "block-registry.ts"), "utf8");
  for (const slug of [...blockSlugs, "hero"]) expect(registry).toContain(slug + ":");
  expect(registry).toContain("../components/comp-");
  expect(registry).not.toContain("../components/blocks/");
  expect(existsSync(path.join(projectDir, "src", "components", "blocks"))).toBe(false);
  for (const comp of ["comp-hero", "comp-section-intro", "comp-section-body", "comp-section-gallery", "comp-section-faq", "comp-section-cta"]) {
    expect(existsSync(path.join(projectDir, "src", "components", comp + ".astro"))).toBe(true);
  }
  expect(registry).toContain("body_prose:");
  expect(registry).toContain("comp-section-body.astro");
  expect(registry).toContain("comp-hero.astro");
  const redirectSources = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "redirect-sources.json"), "utf8"));
  expect(redirectSources.version).toBe(1);
  expect(redirectSources.sources.map((s: { source: string }) => s.source)).toEqual(["/about", "/admin", "/old-about", "/old-services", "/old.html", "/partner"]);
  const bySource = new Map<string, { disposition: string; target?: string; via: string }>(redirectSources.sources.map((s: { source: string; disposition: string; target?: string; via: string }) => [s.source, s]));
  expect(bySource.get("/old-about")).toMatchObject({ disposition: "redirect", target: "/about", via: "seed" });
  expect(bySource.get("/old.html")).toMatchObject({ via: "worker" });
  expect(bySource.get("/about")).toMatchObject({ disposition: "live-route", via: "skipped" });
  expect(bySource.get("/admin")).toMatchObject({ disposition: "excluded", via: "skipped" });
}, 180000);

test("offer slug builds a grouped offer collection", async () => {
  const projectDir = await setupProject("spring-sale");
  await Bun.write(path.join(projectDir, "inputs", "composition-maps", "custom", "spring-sale.json"), JSON.stringify(OFFER_COMP, null, 2));
  const { exitCode } = run(BUILD_SEED, seedArgs(projectDir, path.join(projectDir, "inputs", "approved-redirect-map.json"), "spring-sale"));
  expect(exitCode).toBe(0);
  const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const slugs = setup.collections.map((c: { slug: string }) => c.slug);
  expect(slugs).toContain("spring_sale");
  const offer = setup.collections.find((c: { slug: string }) => c.slug === "spring_sale");
  expect(offer.group).toBe("Offers");
  expect(offer.urlPattern).toBe("/spring-sale");
  expect(setup.blockTypes.map((b: { slug: string }) => b.slug)).toContain("spring_sale_body_prose");
  const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8"));
  expect(fill.content.spring_sale[0].id).toBe("spring_sale:spring-sale");
  expect(fill.content.spring_sale[0].data.blocks[0]._type).toBe("spring_sale_body_prose");
  expect(fill.content.pages.map((e: { slug: string }) => e.slug)).not.toContain("spring-sale");
  const registry = readFileSync(path.join(projectDir, "src", "emdash", "block-registry.ts"), "utf8");
  expect(registry).toContain("spring_sale_body_prose:");
  expect(registry).toContain("comp-section-body.astro");
  expect(registry).not.toContain("../components/blocks/");
}, 180000);

test("an existing complete registry is kept, not overwritten", async () => {
  const projectDir = await setupProject();
  const registryRel = path.join("src", "emdash", "block-registry.ts");
  const kept = [
    "import CompHero from '../components/comp-hero.astro';",
    "import CompSectionBody from '../components/comp-section-body.astro';",
    "export default {",
    "  body_prose: CompSectionBody,",
    "  cta: CompSectionBody,",
    "  section_intro: CompSectionBody,",
    "  client_gallery: CompSectionBody,",
    "  faq: CompSectionBody,",
    "  hero: CompHero,",
    "};",
    "",
  ].join("\n");
  await Bun.write(path.join(projectDir, registryRel), kept);
  const { exitCode } = run(BUILD_SEED, seedArgs(projectDir, path.join(projectDir, "inputs", "approved-redirect-map.json"), null));
  expect(exitCode).toBe(0);
  expect(readFileSync(path.join(projectDir, registryRel), "utf8")).toBe(kept);
  expect(existsSync(path.join(projectDir, "src", "components", "blocks"))).toBe(false);
}, 180000);

test("blog collection appears only with templates/blog.json", async () => {
  const projectDir = await setupProject();
  await Bun.write(
    path.join(projectDir, "inputs", "composition-maps", "templates", "blog.json"),
    JSON.stringify({
      $schema: "template-composition-v1",
      templateType: "blog",
      contentArea: {
        sections: [
          { order: 1, component: "comp-hero", shape: "hero", content_mapping: "hero" },
          { order: 2, component: "comp-section-body", shape: "body-prose", content_mapping: "story" },
        ],
      },
    }),
  );
  await Bun.write(
    path.join(projectDir, "src", "data", "blog", "hello.json"),
    JSON.stringify({
      hero: { heading: "Hello" },
      story: { heading: "Story", body: "Body text." },
      meta: { title: "Hello" },
    }),
  );
  // A templated family needs its static [slug] route to be a collection.
  await Bun.write(
    path.join(projectDir, "src", "pages", "blog", "[slug].astro"),
    '---\nimport BaseLayout from \'../../layouts/BaseLayout.astro\';\nexport function getStaticPaths() {\n  return [{params: {slug: \'hello\'}}];\n}\n---\n<BaseLayout title="Blog" description="Blog">\n<h1>Blog</h1>\n</BaseLayout>\n',
  );
  const { exitCode } = run(BUILD_SEED, seedArgs(projectDir, path.join(projectDir, "inputs", "approved-redirect-map.json"), null));
  expect(exitCode).toBe(0);
  const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const slugs = setup.collections.map((c: { slug: string }) => c.slug);
  expect(slugs).toContain("blog");
  const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8"));
  expect(fill.content.blog.map((e: { slug: string }) => e.slug)).toEqual(["hello"]);
}, 180000);

test("route-families build-seed keeps SSR family out of seeds", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const overlay = path.join(HERE, "negative", "write-profile", "SSR_FAMILY", "files");
  await cp(overlay, projectDir, { recursive: true });
  const shopRoute = path.join(projectDir, "src", "pages", "shop", "[slug].astro");
  const shopBefore = readFileSync(shopRoute, "utf8");
  const profile = run(WRITE_PROFILE, profileArgs(projectDir, null));
  expect(profile.exitCode).toBe(0);
  expect(readFileSync(shopRoute, "utf8")).toBe(shopBefore);
  const { exitCode, out } = run(BUILD_SEED, seedArgs(projectDir, path.join(projectDir, "inputs", "approved-redirect-map.json"), null));
  expect(out).not.toContain("FAILED");
  expect(exitCode).toBe(0);
  const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  expect(setup.collections.map((c: { slug: string }) => c.slug)).toEqual(["pages", "locations", "site"]);
  const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8"));
  expect("shop" in fill.content).toBe(false);
  const staticRoutes = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "static-routes.json"), "utf8"));
  expect(staticRoutes.routes).toEqual(["/categories/widgets", "/products/widget-a"]);
}, 180000);

test("no redirect map means no seed redirects", async () => { 
  const projectDir = await setupProject();
  const { exitCode } = run(BUILD_SEED, seedArgs(projectDir, null, null));
  expect(exitCode).toBe(0);
  const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8"));
  expect("redirects" in fill).toBe(false);
  const worker = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "worker-redirects.json"), "utf8"));
  expect(worker.rules).toEqual([]);
  const sources = JSON.parse(readFileSync(path.join(projectDir, "src", "emdash", "redirect-sources.json"), "utf8"));
  expect(sources).toEqual({ version: 1, sources: [] });
}, 180000);

test("SEED_OPTION_NOT_STRING for a non-string kind", async () => {
  const { exitCode, out } = await negativeRun("SEED_OPTION_NOT_STRING");
  expect(exitCode).toBe(1);
  expect(out).toContain("SEED_OPTION_NOT_STRING");
}, 120000);

test("IMAGE_TOO_LARGE for an oversized image", async () => {
  const { exitCode, out } = await negativeRun("IMAGE_TOO_LARGE");
  expect(exitCode).toBe(1);
  expect(out).toContain("IMAGE_TOO_LARGE");
  expect(out).toContain("gallery-1.jpg");
}, 120000);

test("IMAGE_FILE_MISSING for a missing image", async () => {
  const { exitCode, out } = await negativeRun("IMAGE_FILE_MISSING");
  expect(exitCode).toBe(1);
  expect(out).toContain("IMAGE_FILE_MISSING");
  expect(out).toContain("gallery-1.jpg");
}, 120000);

test("REDIRECT_LOOP for a redirect cycle", async () => {
  const { exitCode, out } = await negativeRun("REDIRECT_LOOP");
  expect(exitCode).toBe(1);
  expect(out).toContain("REDIRECT_LOOP");
}, 120000);

test("REDIRECT_CHAIN for a redirect hop", async () => {
  const { exitCode, out } = await negativeRun("REDIRECT_CHAIN");
  expect(exitCode).toBe(1);
  expect(out).toContain("REDIRECT_CHAIN");
}, 120000);

test("REDIRECT_DUPLICATE_SOURCE for a repeated source", async () => {
  const { exitCode, out } = await negativeRun("REDIRECT_DUPLICATE_SOURCE");
  expect(exitCode).toBe(1);
  expect(out).toContain("REDIRECT_DUPLICATE_SOURCE");
}, 120000);

test("LOSSY_MARKDOWN for markdown that does not round trip", async () => {
  const { exitCode, out } = await negativeRun("LOSSY_MARKDOWN");
  expect(exitCode).toBe(1);
  expect(out).toContain("LOSSY_MARKDOWN");
}, 120000);

test("METADATA_IN_CONTENT for text past the boundary", async () => {
  const { exitCode, out } = await negativeRun("METADATA_IN_CONTENT");
  expect(exitCode).toBe(1);
  expect(out).toContain("METADATA_IN_CONTENT");
}, 120000);

test("BLOCK_RENDERER_MISSING for a missing component file", async () => {
  const projectDir = await setupProject();
  await applyNegative(projectDir, "BLOCK_RENDERER_MISSING");
  expect(existsSync(path.join(projectDir, "src", "components", "comp-section-body.astro"))).toBe(false);
  expect(existsSync(path.join(projectDir, "src", "emdash", "block-registry.ts"))).toBe(false);
  const { exitCode, out } = run(BUILD_SEED, seedArgs(projectDir, path.join(projectDir, "inputs", "approved-redirect-map.json"), null));
  expect(exitCode).toBe(1);
  expect(out).toContain("BLOCK_RENDERER_MISSING");
  expect(out).toContain("comp-section-body.astro");
  expect(existsSync(path.join(projectDir, "src", "emdash", "block-registry.ts"))).toBe(false);
  expect(existsSync(path.join(projectDir, "src", "components", "blocks"))).toBe(false);
}, 120000);

test("ROLE_UNMAPPED for an unknown composition shape", async () => {
  const { exitCode, out } = await negativeRun("ROLE_UNMAPPED");
  expect(exitCode).toBe(1);
  expect(out).toContain("ROLE_UNMAPPED");
  expect(out).toContain("nope-not-a-shape");
}, 120000);

// seed-fits-emdash criterion 2: a multi-bucket family labels its root bucket
// with the family label and every other bucket "<family label>: <parent
// path>"; no two collections share a label. Main copies the family label onto
// every bucket, so the uniqueness and suffix assertions are red there.
test("multi-bucket families label the root bucket with the family label and others with their parent path", async () => {
  const projectDir = trackScratch(await copyFixture("fixture-root-routes", os.tmpdir()));
  // No-offer input correction (production-compare F6): the offer composition
  // is handoff input, so a run without the offer slug drops it like a real
  // no-offer conversion.
  await rm(path.join(projectDir, "inputs", "composition-maps", "custom", "spring-sale.json"));
  const { exitCode, out } = run(BUILD_SEED, seedArgs(projectDir, null, null));
  expect(out).not.toContain("FAILED");
  expect(exitCode).toBe(0);
  const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8")) as {
    collections: Array<{ slug: string; label: string }>;
  };
  const labelOf = (slug: string): string | undefined => setup.collections.find((c) => c.slug === slug)?.label;
  expect(labelOf("pages")).toBe("Stranice");
  expect(labelOf("pages_about")).toBe("Stranice: about");
  expect(labelOf("service_location_bed_bugs")).toBe("Service Location: bed-bugs");
  expect(labelOf("service_location_services_termites")).toBe("Service Location: services/termites");
  const labels = setup.collections.map((c) => c.label);
  expect(new Set(labels).size).toBe(labels.length);
}, 180000);

// seed-fits-emdash criterion 4 English arm: the page-kind options come from
// the label catalog of the site's lang. An English fixture seeds standard and
// landing with standard as the default; main hard-codes the Croatian words,
// so this is red there. The Croatian arm is the happy-path test above on the
// lang=hr fixture, unchanged.
test("an English fixture seeds kind options standard and landing with standard as the default", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  const layout = readFileSync(layoutPath, "utf8");
  expect(layout).toContain('lang="hr"');
  await Bun.write(layoutPath, layout.replace('lang="hr"', 'lang="en"'));
  const profile = run(WRITE_PROFILE, profileArgs(projectDir, null));
  expect(profile.exitCode).toBe(0);
  const { exitCode, out } = run(BUILD_SEED, seedArgs(projectDir, path.join(projectDir, "inputs", "approved-redirect-map.json"), null));
  expect(out).not.toContain("FAILED");
  expect(exitCode).toBe(0);
  const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8")) as {
    collections: Array<{ slug: string; fields: Array<{ slug: string; validation?: { options?: unknown[] } }> }>;
  };
  const pagesCollection = setup.collections.find((c) => c.slug === "pages") as {
    fields: Array<{ slug: string; validation?: { options?: unknown[] } }>;
  };
  const kindField = pagesCollection.fields.find((field) => field.slug === "kind");
  expect(kindField?.validation?.options).toEqual(["standard", "landing"]);
  const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8")) as {
    content: { pages: Array<{ slug: string; data: Record<string, unknown> }> };
  };
  const home = fill.content.pages.find((entry) => entry.slug === "home");
  expect(home?.data["kind"]).toBe("standard");
}, 180000);

test("a project block-map row seeds a new block type and keeps content_source binding", async () => {
  const projectDir = trackScratch(await copyFixture("fixture", os.tmpdir()));
  const mapsDir = path.join(projectDir, "inputs", "composition-maps");
  await Bun.write(path.join(mapsDir, "block-map.project.json"), JSON.stringify([
    {
      role: "promo-banner",
      blockType: "promo-banner",
      pageFields: null,
      fields: [
        { name: "heading", type: "text", required: true },
        { name: "body", type: "text", required: false, markdown: true },
      ],
    },
  ], null, 2));
  const aboutPath = path.join(mapsDir, "custom", "about.json");
  const about = JSON.parse(readFileSync(aboutPath, "utf8")) as { sections: Array<Record<string, unknown>> };
  const story = about.sections.find((section) => section["shape"] === "body-prose");
  if (story === undefined) throw new Error("fixture about.json lost its story section");
  story["shape"] = "promo-banner";
  story["component"] = "comp-promo-banner";
  story["content_source"] = "story";
  await Bun.write(aboutPath, JSON.stringify(about, null, 2));
  await Bun.write(
    path.join(projectDir, "src", "components", "comp-promo-banner.astro"),
    "---\nconst { heading, body } = Astro.props;\n---\n<section><h2>{heading}</h2><p>{body}</p></section>\n",
  );

  const profile = run(WRITE_PROFILE, profileArgs(projectDir, null));
  expect(profile.exitCode).toBe(0);
  const { exitCode, out } = run(BUILD_SEED, seedArgs(projectDir, path.join(projectDir, "inputs", "approved-redirect-map.json"), null));
  expect(out).not.toContain("FAILED");
  expect(exitCode).toBe(0);

  const setup = JSON.parse(readFileSync(path.join(projectDir, "seed", "seed.json"), "utf8"));
  const blockSlugs = setup.blockTypes.map((b: { slug: string }) => b.slug);
  expect(blockSlugs).toContain("promo_banner");
  expect(blockSlugs).toContain("body_prose");
  const registry = readFileSync(path.join(projectDir, "src", "emdash", "block-registry.ts"), "utf8");
  expect(registry).toContain("promo_banner: CompPromoBanner");

  const fill = JSON.parse(readFileSync(path.join(projectDir, ".emdash", "seed.json"), "utf8"));
  const aboutEntry = fill.content.pages.find((entry: { slug: string }) => entry.slug === "about");
  const promoBlock = aboutEntry.data.blocks.find((block: { _type: string }) => block._type === "promo_banner");
  expect(promoBlock.heading).toBe("About story");
}, 180000);
