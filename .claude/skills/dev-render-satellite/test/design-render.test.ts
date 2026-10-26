/**
 * design-render-path unit proofs: version freeze, binding resolution and the
 * three pre-output halts. Halts run against resolveHomepageDesign on a
 * materialized design dir + site facts — the same function the pipeline calls
 * before any write (plan D5–D10).
 */

import { afterAll, expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { RENDERER_VERSION } from "../scripts/render-sites";
import {
  DesignRenderHalt,
  resolveHomepageDesign,
  type DesignSiteFacts,
} from "../scripts/homepage-design-render";
import { HOMEPAGE_DESIGN_DIR } from "../../_shared/libraries/homepage-design";
import { validateStaticSemanticCarrier } from "../../test-audit-satellite-network/scripts/contrast-core";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, "..", "..", "..", "..");
const roots: string[] = [];
afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

const makeSite = (): string => {
  const root = mkdtempSync(join(tmpdir(), "design-render-test-"));
  roots.push(root);
  return root;
};

const FACTS: DesignSiteFacts = {
  siteId: "site-1",
  // section groups as parseBodyBlocks reports them: opening + two h2 sections
  copySections: ["opening", "services", "about"],
  copySectionHtml: {
    opening: '<p class="text-role-body">Welcome <a class="text-role-link" href="/contact">in</a>.</p>\n',
    services: '<h2 id="services" class="text-role-heading">Services</h2>\n<ul><li class="text-role-body">Crowns</li></ul>\n',
    about: '<h2 id="about" class="text-role-heading">About</h2>\n<p class="text-role-body">Family run.</p>\n',
  },
  headline: "Denton's calm dental studio",
  lines: ["Same-day crowns", "Evening appointments"],
  navEntries: [
    { id: "services", label: "Services", urlPath: "/services" },
    { id: "contact", label: "Contact", urlPath: "/contact" },
  ],
  routePaths: { services: "/services", contact: "/contact", home: "/" },
  contactUrlPath: "/contact",
  photoSlots: {
    hero: { href: "/assets/hero.aaa111.webp", alt: "Surgery room", decorative: false },
  },
};

const writeDesign = (siteRoot: string, homeHtml: string, extra?: { manifest?: Record<string, unknown>; css?: string }): string => {
  const dir = join(siteRoot, HOMEPAGE_DESIGN_DIR);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "manifest.json"),
    JSON.stringify(
      extra?.manifest ?? {
        manifest_version: 1,
        revision: 1,
        direction: "clinical editorial",
        palette: { meta: { name: "design" } },
        fonts: [],
        repairs_used: 0,
        acceptance: null,
      },
    ),
  );
  writeFileSync(join(dir, "home.html"), homeHtml);
  writeFileSync(join(dir, "home.css"), extra?.css ?? "h1{font-family:var(--design-font-heading)}");
  return dir;
};

const VALID_HTML = [
  '<main class="bg-surface-base">',
  '  <h1 class="text-role-heading">{{display.headline}}</h1>',
  '  <p class="text-role-body">{{display.line.1}} · {{display.line.2}}</p>',
  '  <nav><a class="text-role-link" href="{{route.services}}">{{nav.services}}</a>',
  '  <a class="text-role-link" href="{{contact}}">{{nav.contact}}</a></nav>',
  '  <section class="bg-surface-card">{{copy.opening}}</section>',
  '  <section class="bg-surface-card">{{copy.services}}</section>',
  '  <section class="bg-surface-elevated">{{copy.about}}</section>',
  '  <img src="{{photo.hero}}" alt="{{photo.hero.alt}}">',
  "</main>",
].join("\n");

test("renderer is frozen at the current version", () => {
  expect(RENDERER_VERSION).toBe("1.11.3");
  expect(existsSync(join(REPO, ".claude", "skills", "dev-render-satellite", "renderers", RENDERER_VERSION, "render.js"))).toBe(true);
});

test("resolveHomepageDesign emits bound body html with contextual escaping", () => {
  const siteRoot = makeSite();
  writeDesign(siteRoot, VALID_HTML);
  const resolved = resolveHomepageDesign({ siteRoot, facts: FACTS });
  expect(resolved.bodyHtml).toContain(FACTS.headline);
  expect(resolved.bodyHtml).toContain('id="services"');
  expect(resolved.bodyHtml).toContain('class="text-role-link" href="/contact"');
  expect(resolved.bodyHtml).toContain('href="/services"');
  expect(resolved.bodyHtml).toContain(">Services<");
  expect(resolved.bodyHtml).toContain('src="/assets/hero.aaa111.webp"');
  expect(resolved.bodyHtml).toContain('alt="Surgery room"');
  expect(resolved.bodyHtml).not.toContain("{{");
});

const expectHalt = (siteRoot: string, code: string): DesignRenderHalt => {
  try {
    resolveHomepageDesign({ siteRoot, facts: FACTS });
  } catch (error) {
    expect(error).toBeInstanceOf(DesignRenderHalt);
    const halt = error as DesignRenderHalt;
    expect(halt.code).toBe(code);
    return halt;
  }
  throw new Error("expected " + code);
};

test("a binding naming a missing or stale id halts and writes binding-repair.json", () => {
  for (const [label, html, binding, missing] of [
    ["stale copy id", VALID_HTML.replace("{{copy.services}}", "{{copy.vanished}}"), "copy.vanished", "design"],
    ["unknown nav id", VALID_HTML.replace("{{nav.services}}", "{{nav.vanished}}"), "nav.vanished", "design"],
    ["unknown route slug", VALID_HTML.replace("{{route.services}}", "{{route.vanished}}"), "route.vanished", "design"],
    ["missing display line", VALID_HTML.replace("{{display.line.2}}", "{{display.line.9}}"), "display.line.9", "copy"],
    ["missing photo slot", VALID_HTML.replace('src="{{photo.hero}}"', 'src="{{photo.nope}}"'), "photo.nope", "photo"],
  ] as const) {
    const siteRoot = makeSite();
    writeDesign(siteRoot, html);
    const halt = expectHalt(siteRoot, "DESIGN_BINDING_UNRESOLVED");
    expect(halt.message).toContain("site-1");
    expect(halt.message).toContain(binding);
    const repair = JSON.parse(
      readFileSync(join(siteRoot, HOMEPAGE_DESIGN_DIR, "binding-repair.json"), "utf8"),
    ) as { site: string; binding: string; evidence: string; missing: string };
    expect(repair.site).toBe("site-1");
    expect(repair.binding).toBe(binding);
    expect(repair.missing).toBe(missing);
    expect(repair.evidence.length).toBeGreaterThan(0);
  }
});

test("a repaired binding clears its stale repair request", () => {
  const siteRoot: string = makeSite();
  const designDir: string = writeDesign(siteRoot, VALID_HTML.replace("{{copy.services}}", "{{copy.vanished}}"));
  const repairPath: string = join(designDir, "binding-repair.json");
  expectHalt(siteRoot, "DESIGN_BINDING_UNRESOLVED");
  expect(existsSync(repairPath)).toBe(true);

  writeDesign(siteRoot, VALID_HTML);
  expect(resolveHomepageDesign({ siteRoot, facts: FACTS }).bodyHtml).toContain('id="services"');
  expect(existsSync(repairPath)).toBe(false);
});

test("an unbound copy section halts the build", () => {
  const siteRoot = makeSite();
  writeDesign(siteRoot, VALID_HTML.replace(/\s*<section class="bg-surface-card">\{\{copy\.about\}\}<\/section>/, ""));
  // about section now unbound: the design must consume every copy group
  writeDesign(
    siteRoot,
    VALID_HTML.replace('<section class="bg-surface-elevated">{{copy.about}}</section>', ""),
  );
  expectHalt(siteRoot, "DESIGN_BINDING_UNBOUND");
});

test("the h1 must bind the display headline", () => {
  const siteRoot = makeSite();
  writeDesign(siteRoot, VALID_HTML.replace("{{display.headline}}", "Hardcoded Title"));
  expectHalt(siteRoot, "DESIGN_BINDING_UNRESOLVED");
  expect(existsSync(join(siteRoot, HOMEPAGE_DESIGN_DIR, "binding-repair.json"))).toBe(true);
});

test("design html carrying script, inline handler or javascript: url halts naming the file", () => {
  for (const html of [
    VALID_HTML + "<script>alert(1)</script>",
    VALID_HTML.replace("<main", "<main onclick=\"x()\""),
    VALID_HTML.replace('href="{{route.services}}"', 'href="javascript:alert(1)"'),
  ]) {
    const siteRoot = makeSite();
    writeDesign(siteRoot, html);
    const halt = expectHalt(siteRoot, "DESIGN_SCRIPT_FORBIDDEN");
    expect(halt.message).toContain("home.html");
  }
});

test("an unreadable manifest version halts before resolution", () => {
  const siteRoot = makeSite();
  writeDesign(siteRoot, VALID_HTML, { manifest: { manifest_version: 99 } });
  expectHalt(siteRoot, "DESIGN_MANIFEST_VERSION");
});

test("a design text element without semantic surface or role classes fails the contrast check", () => {
  const siteRoot = makeSite();
  writeDesign(
    siteRoot,
    VALID_HTML.replace(
      '<p class="text-role-body">{{display.line.1}} · {{display.line.2}}</p>',
      "<p>{{display.line.1}}</p>",
    ),
  );
  const resolved = resolveHomepageDesign({ siteRoot, facts: FACTS });
  const findings = validateStaticSemanticCarrier(
    '<body class="bg-surface-base">' + resolved.bodyHtml + "</body>",
  );
  expect(findings.length).toBeGreaterThan(0);
  const clean = resolveHomepageDesign({ siteRoot: (() => { const r = makeSite(); writeDesign(r, VALID_HTML); return r; })(), facts: FACTS });
  expect(validateStaticSemanticCarrier('<body class="bg-surface-base">' + clean.bodyHtml + "</body>")).toEqual([]);
});
