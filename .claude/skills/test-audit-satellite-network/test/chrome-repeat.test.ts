import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { AuditHalt, type Payload } from "../scripts/audit-core";
import { checkChromeRepeat, compareChromeStrings } from "../scripts/chrome-repeat";

const roots: string[] = [];

const payload = (siteId: string): Payload => ({
  _schema_version: "3.1.0",
  site_id: siteId,
  audit_run_id: "run",
  source_artifact_hashes: {
    dist_tree_hash: "d",
    image_manifest_hash: "i",
    link_plan_hash: "l",
    persona_hash: "p"
  },
  content_shingles: [],
  structural_digests: [],
  url_slugs: [],
  archetype: "a",
  voice_seed: "v",
  design_system_slug: "t"
});

const chrome = (siteId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  _schema_version: "1.0.0",
  site_id: siteId,
  nav_labels: { "/services": "Services " + siteId },
  menu_label: "Menu " + siteId,
  not_found: { heading: "Not found " + siteId, body: "Missing " + siteId, return_link: "Return " + siteId },
  footer_line: "Footer " + siteId,
  ...overrides
});

const makeSite = (siteId: string, value: Record<string, unknown> | string): string => {
  const root = mkdtempSync(join(tmpdir(), "chrome-repeat-test-"));
  roots.push(root);
  const chromePath = join(root, "04-content", "chrome.json");
  mkdirSync(dirname(chromePath), { recursive: true });
  writeFileSync(chromePath, typeof value === "string" ? value : JSON.stringify(value));
  mkdirSync(join(root, "08-audit"), { recursive: true });
  writeFileSync(join(root, "08-audit", "per-site-comparison-payload.json"), "{}");
  return root;
};

const payloadPath = (siteRoot: string): string =>
  join(siteRoot, "08-audit", "per-site-comparison-payload.json");

const haltCode = (fn: () => void): string | null => {
  try {
    fn();
    return null;
  } catch (error) {
    if (error instanceof AuditHalt) return error.code + ": " + error.message;
    throw error;
  }
};

afterAll(() => {
  roots.forEach((root) => {
    rmSync(root, { recursive: true, force: true });
  });
});

test("compareChromeStrings is a pure compare over normalized strings", () => {
  const left = [{ field: "footer_line", value: "Alpha visits every town daily" }];
  const right = [{ field: "menu_label", value: "alpha visits! every TOWN daily" }];
  expect(compareChromeStrings(left, right)).toEqual({
    leftField: "footer_line",
    rightField: "menu_label",
    value: "Alpha visits every town daily"
  });
  expect(compareChromeStrings(left, [{ field: "footer_line", value: "a different footer line entirely" }])).toBeNull();
});

test("compareChromeStrings ignores shared strings under four words", () => {
  const left = [{ field: "menu_label", value: "Menu" }];
  const right = [{ field: "menu_label", value: "MENU!" }];
  expect(compareChromeStrings(left, right)).toBeNull();
  const left3 = [{ field: "not_found.heading", value: "Page not found" }];
  const right3 = [{ field: "footer_line", value: "page not found" }];
  expect(compareChromeStrings(left3, right3)).toBeNull();
});

test("checkChromeRepeat passes silently when all chrome strings differ", () => {
  const site1 = makeSite("site-1", chrome("site-1"));
  const site2 = makeSite("site-2", chrome("site-2"));
  expect(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  )).not.toThrow();
});

test("checkChromeRepeat halts CHROME_COPY_REPEAT on same normalized string different field", () => {
  const site1 = makeSite("site-1", chrome("site-1", { menu_label: "Same shared menu line" }));
  const site2 = makeSite("site-2", chrome("site-2", { not_found: { heading: "Missing here", body: "same  SHARED menu line!", return_link: "Back home" } }));
  const result = haltCode(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  ));
  expect(result).not.toBeNull();
  expect(result).toContain("CHROME_COPY_REPEAT");
  expect(result).toContain("site-1:menu_label");
  expect(result).toContain("site-2:not_found.body");
  expect(result).toContain("Same shared menu line");
});

test("checkChromeRepeat passes when two sites share short conventional prose strings", () => {
  const shared = {
    menu_label: "Menu",
    not_found: { heading: "Page not found", body: "Missing page copy." }
  };
  // return_link is a label field now, so it stays site-distinct.
  const site1 = makeSite("site-1", chrome("site-1", { ...shared, not_found: { ...shared.not_found, return_link: "Home site-1" } }));
  const site2 = makeSite("site-2", chrome("site-2", { ...shared, not_found: { ...shared.not_found, return_link: "Home site-2" } }));
  expect(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  )).not.toThrow();
});

test("compareChromeStrings flags a shared short label value", () => {
  const left = [{ field: "nav_labels:/about", value: "About" }];
  const right = [{ field: "nav_labels:/about", value: "About" }];
  expect(compareChromeStrings(left, right)).toEqual({
    leftField: "nav_labels:/about",
    rightField: "nav_labels:/about",
    value: "About"
  });
});

test("compareChromeStrings flags a label value that repeats a prose field", () => {
  // The refusal is on the repeated string, not on a same-class pair: a label
  // colliding with an under-floor prose string still repeats.
  const left = [{ field: "nav_labels:/about", value: "Menu" }];
  const right = [{ field: "menu_label", value: "Menu" }];
  expect(compareChromeStrings(left, right)).toEqual({
    leftField: "nav_labels:/about",
    rightField: "menu_label",
    value: "Menu"
  });
  const proseLeft = [{ field: "footer_line", value: "Shared tagline for all" }];
  const labelRight = [{ field: "not_found.return_link", value: "shared tagline for all" }];
  expect(compareChromeStrings(proseLeft, labelRight)).toEqual({
    leftField: "footer_line",
    rightField: "not_found.return_link",
    value: "Shared tagline for all"
  });
});

test("checkChromeRepeat halts CHROME_COPY_REPEAT on pooled sites sharing a short label", () => {
  const site1 = makeSite("site-1", chrome("site-1", { nav_labels: { "/services": "Services site-1", "/about": "About" } }));
  const site2 = makeSite("site-2", chrome("site-2", { nav_labels: { "/services": "Services site-2", "/about": "About" } }));
  const result = haltCode(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  ));
  expect(result).not.toBeNull();
  expect(result).toContain("CHROME_COPY_REPEAT");
  expect(result).toContain("site-1:nav_labels:/about");
  expect(result).toContain("site-2:nav_labels:/about");
});

test("checkChromeRepeat refuses a label shadowed by same-value prose in either site order", () => {
  const site1: string = makeSite("site-1", chrome("site-1", { menu_label: "Explore" }));
  const site2: string = makeSite("site-2", chrome("site-2", {
    nav_labels: { "/services": "Explore" },
    menu_label: "Explore"
  }));
  const sites: { root: string; id: string }[] = [
    { root: site1, id: "site-1" },
    { root: site2, id: "site-2" }
  ];
  for (const order of [sites, [...sites].reverse()]) {
    const result: string | null = haltCode(() => checkChromeRepeat(
      order.map((site) => payloadPath(site.root)),
      order.map((site) => payload(site.id))
    ));
    expect(result).toContain("CHROME_COPY_REPEAT");
    expect(result).toContain("site-1:menu_label");
    expect(result).toContain("site-2:nav_labels:/services");
  }
});

test("checkChromeRepeat passes when two pooled sites differ on every label field", () => {
  const site1 = makeSite("site-1", chrome("site-1"));
  const site2 = makeSite("site-2", chrome("site-2"));
  expect(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  )).not.toThrow();
});

test("checkChromeRepeat skips a package site whose chrome.json collides with a pooled site", () => {
  const site1 = makeSite("site-1", chrome("site-1", { nav_labels: { "/about": "About" } }));
  const site2 = makeSite("site-2", chrome("site-2", { nav_labels: { "/about": "About" } }));
  // Package sites author chrome inside the design package, so chrome.json is
  // never read for them even when a stray file is on disk.
  mkdirSync(join(site2, "05-design-system", "site-design"), { recursive: true });
  writeFileSync(join(site2, "05-design-system", "site-design", "manifest.json"), "{}");
  expect(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  )).not.toThrow();
});

test("checkChromeRepeat halts CHROME_COPY_REPEAT on a shared four-plus word string", () => {
  const site1 = makeSite("site-1", chrome("site-1", { footer_line: "Curated notes for every reader." }));
  const site2 = makeSite("site-2", chrome("site-2", { strapline: "curated notes   for every reader" }));
  const result = haltCode(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  ));
  expect(result).not.toBeNull();
  expect(result).toContain("CHROME_COPY_REPEAT");
  expect(result).toContain("site-1:footer_line");
  expect(result).toContain("site-2:strapline");
});

test("checkChromeRepeat names the long repeat when a short label also matches", () => {
  const site1 = makeSite("site-1", chrome("site-1", {
    menu_label: "Menu",
    footer_line: "Curated notes for every reader."
  }));
  const site2 = makeSite("site-2", chrome("site-2", {
    menu_label: "Menu",
    strapline: "curated notes for every reader"
  }));
  const result = haltCode(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  ));
  expect(result).not.toBeNull();
  expect(result).toContain("CHROME_COPY_REPEAT");
  expect(result).toContain("footer_line");
  expect(result).toContain("strapline");
  expect(result).not.toContain("menu_label");
});

test("checkChromeRepeat halts CHROME_COPY_UNREADABLE naming the site on missing chrome.json", () => {
  const site1 = makeSite("site-1", chrome("site-1"));
  rmSync(join(site1, "04-content", "chrome.json"));
  const site2 = makeSite("site-2", chrome("site-2"));
  const result = haltCode(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  ));
  expect(result).toContain("CHROME_COPY_UNREADABLE");
  expect(result).toContain("site-1");
});

test("checkChromeRepeat halts CHROME_COPY_UNREADABLE on invalid chrome.json", () => {
  const site1 = makeSite("site-1", chrome("site-1", { menu_label: 42 }));
  const site2 = makeSite("site-2", chrome("site-2"));
  const result = haltCode(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  ));
  expect(result).toContain("CHROME_COPY_UNREADABLE");
  expect(result).toContain("site-1");
});
