import { expect, test } from "bun:test";
import { parseChromeJson, type ChromeJson } from "../../_shared/libraries/chrome-copy";
import { findChromeCollisions } from "../scripts/dedupe-chrome";

const chrome = (siteId: string, overrides: Record<string, unknown> = {}): ChromeJson =>
  parseChromeJson(
    {
      _schema_version: "1.0.0",
      site_id: siteId,
      nav_labels: { "/about/": "About " + siteId },
      menu_label: "Menu " + siteId,
      not_found: {
        heading: "Page not found " + siteId,
        body: "That page does not exist " + siteId,
        return_link: "Return to the front page " + siteId
      },
      footer_line: "Independent reviews site " + siteId,
      ...overrides
    },
    siteId
  );

const site = (siteId: string, overrides: Record<string, unknown> = {}) =>
  ({ siteId, chrome: chrome(siteId, overrides) });

const hasRow = (
  rows: ReturnType<typeof findChromeCollisions>,
  siteId: string,
  field: string,
  peerSiteId: string,
  peerField: string
): boolean =>
  rows.some(
    (row) =>
      row.siteId === siteId &&
      row.field === field &&
      row.peerSiteId === peerSiteId &&
      row.peerField === peerField
  );

test("findChromeCollisions returns empty when no 4+ word string repeats", () => {
  const collisions = findChromeCollisions([site("site-1"), site("site-2")]);
  expect(collisions).toEqual([]);
});

test("findChromeCollisions reports a cross-field collision from each site's side", () => {
  const collisions = findChromeCollisions([
    site("site-1", { menu_label: "Back to the start" }),
    site("site-2", { footer_line: "Back to the start!" })
  ]);
  expect(collisions).toEqual([
    {
      siteId: "site-1",
      field: "menu_label",
      value: "Back to the start",
      peerSiteId: "site-2",
      peerField: "footer_line"
    },
    {
      siteId: "site-2",
      field: "footer_line",
      value: "Back to the start!",
      peerSiteId: "site-1",
      peerField: "menu_label"
    }
  ]);
});

test("findChromeCollisions ignores repeated strings under four words", () => {
  const collisions = findChromeCollisions([
    site("site-1", { menu_label: "Menu", footer_line: "The page moved." }),
    site("site-2", { menu_label: "menu", footer_line: "The page moved" })
  ]);
  expect(collisions).toEqual([]);
});

test("findChromeCollisions reports every colliding field on a site", () => {
  const collisions = findChromeCollisions([
    site("site-1", {
      menu_label: "Shared tagline for all",
      footer_line: "Shared footer line text"
    }),
    site("site-2", { menu_label: "Shared tagline for all" }),
    site("site-3", { footer_line: "Shared footer line text" })
  ]);
  expect(hasRow(collisions, "site-1", "menu_label", "site-2", "menu_label")).toBe(true);
  expect(hasRow(collisions, "site-1", "footer_line", "site-3", "footer_line")).toBe(true);
  expect(hasRow(collisions, "site-2", "menu_label", "site-1", "menu_label")).toBe(true);
  expect(hasRow(collisions, "site-3", "footer_line", "site-1", "footer_line")).toBe(true);
  expect(collisions).toHaveLength(4);
});

test("findChromeCollisions reports each same-value field a peer also carries", () => {
  const collisions = findChromeCollisions([
    site("site-1", {
      menu_label: "Shared tagline for all",
      footer_line: "Shared tagline for all"
    }),
    site("site-2", { menu_label: "Shared tagline for all" })
  ]);
  expect(hasRow(collisions, "site-1", "menu_label", "site-2", "menu_label")).toBe(true);
  expect(hasRow(collisions, "site-1", "footer_line", "site-2", "menu_label")).toBe(true);
  expect(hasRow(collisions, "site-2", "menu_label", "site-1", "footer_line")).toBe(true);
  expect(collisions).toHaveLength(3);
});

test("findChromeCollisions never reports a site against itself", () => {
  const collisions = findChromeCollisions([
    site("site-1"),
    site("site-2", {
      menu_label: "Unique peer words here",
      footer_line: "Unique peer words here"
    })
  ]);
  expect(collisions).toEqual([]);
});
