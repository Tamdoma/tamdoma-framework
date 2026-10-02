/**
 * offer-hub-publish.ts -- harness for the add-offer routes and publish tests.
 *
 * Wraps the real local EmDash from offer-hub.ts and adds what the routes and
 * publish steps need around it:
 *  - the hub project becomes a git repo with one baseline commit, because the
 *    routes step commits through commitExactFiles;
 *  - static autumn-promo page files are planted, so the routes step has static
 *    files to delete;
 *  - the new offer's block types are registered in block-registry.ts. add-offer
 *    has no step that does this, so without it the new offer cannot render at all;
 *  - the approved static side: the static fixture plus the autumn-promo static
 *    pages, built with `astro build` and kept in a dist folder the tests serve.
 * Nothing is recorded or replayed.
 */
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync, readFileSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { captureSite } from "../../../dev-cf-workers-deploy/scripts/libraries/unchanged-output";
import { readReceipt, writeReceipt } from "../../scripts/add-offer";
import { copyFixture } from "./index";
import { startOfferHub, SECOND_OFFER, type OfferHub } from "./offer-hub";

const ADD_OFFER_FIXTURE = path.join(import.meta.dir, "..", "fixtures", "add-offer");
const REGISTRY_FILE = path.join("src", "emdash", "block-registry.ts");
const REGISTRY_ANCHOR = "  spring_sale_body_prose: CompSectionBody,\n";
const OFFER_BLOCKS = "  autumn_promo_body_prose: CompSectionBody,\n  autumn_promo_client_gallery: CompSectionGallery,\n";
const CHANGED_SENTENCE = "Autumn promo body changed on the static side.";
const ORIGINAL_SENTENCE = "Autumn promo body with unicode jesen.";

const STATIC_OFFER_PAGE = "---\n---\n<p>static autumn-promo page</p>\n";
const STATIC_VARIANT_PAGE = "---\n---\n<p>static autumn-promo variant page</p>\n";

const APPROVED_ASTRO_CONFIG = `import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.SITE,
  integrations: [svelte()],
  vite: { plugins: [tailwindcss()] },
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'directory', assets: '_assets', inlineStylesheets: 'auto' },
  compressHTML: true,
});
`;

const APPROVED_OFFER_PAGE = `---
import BaseLayout from '../layouts/BaseLayout.astro';
import data from '../offers/autumn-promo/data/pages/autumn-promo.json';
import CompHero from '../components/comp-hero.astro';
import CompSectionBody from '../components/comp-section-body.astro';
import CompSectionGallery from '../components/comp-section-gallery.astro';
const story = data.sections.story;
const gallery = data.sections.gallery;
const images = gallery.images.map((image) => ({ slot: image.slot, mediaPath: { src: image.media_path, alt: image.media_path_alt } }));
---
<BaseLayout title={data.meta.title}>
<CompHero />
<CompSectionBody heading={story.heading} body={story.body} blocks={story.blocks} />
<CompSectionGallery images={images} items={gallery.items} blocks={gallery.blocks} disclaimer={gallery.disclaimer} />
</BaseLayout>
`;

const APPROVED_VARIANT_PAGE = `---
import BaseLayout from '../../../layouts/BaseLayout.astro';
import { variants } from '../../../offers/autumn-promo/variants';
import data from '../../../offers/autumn-promo/data/pages/autumn-promo.json';
import CompHero from '../../../components/comp-hero.astro';
import CompSectionBody from '../../../components/comp-section-body.astro';
import CompSectionGallery from '../../../components/comp-section-gallery.astro';
export function getStaticPaths() {
  return Object.keys(variants).map((variant) => ({ params: { variant } }));
}
const variant = variants[Astro.params.variant as string];
const story = data.sections.story;
const gallery = data.sections.gallery;
const images = gallery.images.map((image) => ({ slot: image.slot, mediaPath: { src: image.media_path, alt: image.media_path_alt } }));
---
<BaseLayout title={data.meta.title}>
<CompHero heading={variant.heading} ctaText={variant.ctaText} ctaHref={variant.ctaHref} />
<CompSectionBody heading={story.heading} body={story.body} blocks={story.blocks} />
<CompSectionGallery images={images} items={gallery.items} blocks={gallery.blocks} disclaimer={gallery.disclaimer} />
</BaseLayout>
`;

export interface PublishHub {
  hub: OfferHub;
  /** Static build of the autumn-promo routes: the approved side of every compare. */
  approvedDist: string;
  /** Copy of approvedDist whose offer route carries one changed sentence. */
  makeChangedDist: () => Promise<string>;
  stop: () => Promise<void>;
}

const RESTART_START_WINDOW_MS = 20000;
const RESTART_READY_TIMEOUT_MS = 180000;
const RESTART_POLL_MS = 250;

const answers = async (origin: string): Promise<boolean> => {
  try {
    return (await fetch(origin + "/_emdash/api/setup/dev-bypass?token=1")).ok;
  } catch {
    return false;
  }
};

/**
 * The dev server restarts when astro.config.mjs changes (the routes step adds
 * routeRules). Waits for it to go down, then for it to answer again. A restart
 * that never starts inside the window is not waited for. Returns a fresh admin
 * token: the old session does not survive the restart.
 */
export async function waitForRestart(origin: string): Promise<string> {
  const windowEnd = Date.now() + RESTART_START_WINDOW_MS;
  while (Date.now() < windowEnd && (await answers(origin))) await Bun.sleep(RESTART_POLL_MS);
  const readyEnd = Date.now() + RESTART_READY_TIMEOUT_MS;
  while (!(await answers(origin))) {
    if (Date.now() > readyEnd) throw new Error("the hub at " + origin + " did not answer again after the restart");
    await Bun.sleep(RESTART_POLL_MS);
  }
  const bypass = (await (await fetch(origin + "/_emdash/api/setup/dev-bypass?token=1")).json()) as { data: { token: string } };
  return bypass.data.token;
}

/**
 * The restart gives the dev server a new /@vite/client (its bytes carry a
 * per-start token), so a capture taken before it can never equal one taken
 * after it. A deployed hub has no such token. This takes the receipt's
 * captures_before again, on the restarted server, for the same routes, so the
 * publish run compares two captures from one server lifetime.
 */
export async function recaptureBefore(hub: OfferHub, offerSlug: string, collection: string): Promise<void> {
  const receipt = await readReceipt(hub.evidenceDir, offerSlug, collection);
  if (receipt.captures_before === null) throw new Error("the receipt has no captures_before to take again");
  const captures = await captureSite({ baseUrl: hub.origin, routes: Object.keys(receipt.captures_before.routes) });
  await writeReceipt(hub.evidenceDir, { ...receipt, captures_before: captures });
}

/** Runs git in the hub project and returns trimmed stdout; a failing command throws with its stderr. */
export function git(projectDir: string, ...args: string[]): string {
  const proc = Bun.spawnSync(["git", ...args], { cwd: projectDir, stdout: "pipe", stderr: "pipe" });
  if (proc.exitCode !== 0) throw new Error("git " + args.join(" ") + " exited " + String(proc.exitCode) + ": " + proc.stderr.toString());
  return proc.stdout.toString().trim();
}

async function replaceInFile(file: string, from: string, to: string): Promise<void> {
  await writeFile(file, (await readFile(file, "utf8")).replaceAll(from, to));
}

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => (entry.isDirectory() ? filesUnder(path.join(dir, entry.name)) : Promise.resolve([path.join(dir, entry.name)]))));
  return nested.flat();
}

async function plantStaticPages(projectDir: string): Promise<void> {
  const pages = path.join(projectDir, "src", "pages");
  await writeFile(path.join(pages, SECOND_OFFER + ".astro"), STATIC_OFFER_PAGE);
  await Bun.write(path.join(pages, SECOND_OFFER, "v", "[variant].astro"), STATIC_VARIANT_PAGE);
}

async function registerOfferBlocks(projectDir: string): Promise<void> {
  const file = path.join(projectDir, REGISTRY_FILE);
  const source = await readFile(file, "utf8");
  if (!source.includes(REGISTRY_ANCHOR)) throw new Error(file + " has no spring_sale_body_prose entry to register the offer blocks after");
  await writeFile(file, source.replace(REGISTRY_ANCHOR, REGISTRY_ANCHOR + OFFER_BLOCKS));
}

function commitBaseline(projectDir: string): void {
  git(projectDir, "init", "--quiet");
  git(projectDir, "config", "user.name", "offer-hub-publish");
  git(projectDir, "config", "user.email", "offer-hub-publish@example.invalid");
  git(projectDir, "config", "commit.gpgsign", "false");
  git(projectDir, "add", "--", "src", "astro.config.mjs");
  git(projectDir, "commit", "--quiet", "-m", "baseline before add-offer routes");
}

/**
 * The static fixture plus the autumn-promo static pages, built with astro. The
 * installed packages are the hub project's (the static fixture has none). The
 * build uses the origin the hub's static build was pinned to.
 */
async function buildApprovedDist(hubProjectDir: string): Promise<{ dist: string; root: string }> {
  const staticOrigin = (JSON.parse(readFileSync(path.join(hubProjectDir, "dist-static", ".build-origin.json"), "utf8")) as { site: string }).site;
  const projectDir = await copyFixture("fixture", os.tmpdir());
  const root = path.dirname(projectDir);
  await rm(path.join(projectDir, "dist"), { recursive: true, force: true });
  symlinkSync(path.join(hubProjectDir, "node_modules"), path.join(projectDir, "node_modules"));
  await writeFile(path.join(projectDir, "astro.config.mjs"), APPROVED_ASTRO_CONFIG);
  // Astro bundles a plain <script>; the static fixture was built with these scripts untouched.
  for (const file of (await filesUnder(path.join(projectDir, "src"))).filter((name) => name.endsWith(".astro"))) {
    await replaceInFile(file, "<script>", "<script is:inline>");
    await replaceInFile(file, '<script src="/gtm.js', '<script is:inline src="/gtm.js');
  }
  await cp(path.join(ADD_OFFER_FIXTURE, "src", "offers"), path.join(projectDir, "src", "offers"), { recursive: true });
  await cp(path.join(ADD_OFFER_FIXTURE, "public"), path.join(projectDir, "public"), { recursive: true });
  await writeFile(path.join(projectDir, "src", "pages", SECOND_OFFER + ".astro"), APPROVED_OFFER_PAGE);
  await Bun.write(path.join(projectDir, "src", "pages", SECOND_OFFER, "v", "[variant].astro"), APPROVED_VARIANT_PAGE);
  const build = Bun.spawnSync([path.join(projectDir, "node_modules", ".bin", "astro"), "build"], {
    cwd: projectDir,
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env, SITE: staticOrigin },
  });
  if (build.exitCode !== 0) {
    await rm(root, { recursive: true, force: true });
    throw new Error("approved static build exited " + String(build.exitCode) + ": " + build.stdout.toString() + "\n" + build.stderr.toString());
  }
  return { dist: path.join(projectDir, "dist"), root };
}

export async function startPublishHub(): Promise<PublishHub> {
  const hub = await startOfferHub();
  const scratchRoots: string[] = [];
  const stop = async (): Promise<void> => {
    try {
      await hub.stop();
    } finally {
      await Promise.all(scratchRoots.map((root) => rm(root, { recursive: true, force: true })));
    }
  };
  try {
    await plantStaticPages(hub.projectDir);
    await registerOfferBlocks(hub.projectDir);
    commitBaseline(hub.projectDir);
    const approved = await buildApprovedDist(hub.projectDir);
    scratchRoots.push(approved.root);
    const makeChangedDist = async (): Promise<string> => {
      const root = await mkdtemp(path.join(os.tmpdir(), "changed-dist-"));
      scratchRoots.push(root);
      const dist = path.join(root, "dist");
      await cp(approved.dist, dist, { recursive: true });
      const offerPage = path.join(dist, SECOND_OFFER, "index.html");
      if (!existsSync(offerPage) || !readFileSync(offerPage, "utf8").includes(ORIGINAL_SENTENCE)) {
        throw new Error(offerPage + " does not hold the sentence the changed copy replaces");
      }
      await replaceInFile(offerPage, ORIGINAL_SENTENCE, CHANGED_SENTENCE);
      return dist;
    };
    return { hub, approvedDist: approved.dist, makeChangedDist, stop };
  } catch (error: unknown) {
    await stop();
    throw error;
  }
}
