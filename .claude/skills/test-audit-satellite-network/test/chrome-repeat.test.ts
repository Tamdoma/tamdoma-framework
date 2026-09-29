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
  const left = [{ field: "menu_label", value: "Alpha Menu" }];
  const right = [{ field: "footer_line", value: "alpha menu" }];
  expect(compareChromeStrings(left, right)).toEqual({
    leftField: "menu_label",
    rightField: "footer_line",
    value: "Alpha Menu"
  });
  expect(compareChromeStrings(left, [{ field: "footer_line", value: "different" }])).toBeNull();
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
  const site1 = makeSite("site-1", chrome("site-1", { menu_label: "Same Menu" }));
  const site2 = makeSite("site-2", chrome("site-2", { footer_line: "same  menu!" }));
  const result = haltCode(() => checkChromeRepeat(
    [payloadPath(site1), payloadPath(site2)],
    [payload("site-1"), payload("site-2")]
  ));
  expect(result).not.toBeNull();
  expect(result).toContain("CHROME_COPY_REPEAT");
  expect(result).toContain("site-1:menu_label");
  expect(result).toContain("site-2:footer_line");
  expect(result).toContain("Same Menu");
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
