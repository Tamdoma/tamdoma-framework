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

// short-label-variety: nav_labels:* and not_found.return_link are label fields;
// a label repeat counts at any word count while prose fields keep the
// four-word floor.
test("findChromeCollisions flags a repeated short label on nav fields", () => {
  const collisions = findChromeCollisions([
    site("site-1", { nav_labels: { "/about": "About" } }),
    site("site-2", { nav_labels: { "/services": "About" } })
  ]);
  expect(hasRow(collisions, "site-1", "nav_labels:/about", "site-2", "nav_labels:/services")).toBe(true);
  expect(hasRow(collisions, "site-2", "nav_labels:/services", "site-1", "nav_labels:/about")).toBe(true);
});

// A repeating label value stays refused when the string it repeats lives on a
// prose field, and a prose string long enough to be a repeat stays refused
// when it lands on a label field: the refusal is on the repeated string, not
// on a same-class pair.

// Group size proof (design C-L5): at N sites each label field meaning needs N
// distinct destination-true labels, so all-distinct passes and one repeat
// flags that pair only.
test("findChromeCollisions: ten distinct label sets pass; one repeat flags the pair only", () => {
  const distinct = Array.from({ length: 10 }, (_, i) => {
    const id = "site-" + (i + 1);
    return site(id, {
      nav_labels: { "/about": "About " + id, "/team": "Team " + id },
      not_found: { heading: "Gone " + id, body: "Moved away here.", return_link: "Home " + id }
    });
  });
  expect(findChromeCollisions(distinct)).toEqual([]);

  const repeated = distinct.map((entry) =>
    entry.siteId === "site-7"
      ? site("site-7", {
          nav_labels: { "/about": "About site-3", "/team": "Team site-7" },
          not_found: { heading: "Gone site-7", body: "Moved away here.", return_link: "Home site-7" }
        })
      : entry
  );
  const collisions = findChromeCollisions(repeated);
  expect(hasRow(collisions, "site-7", "nav_labels:/about", "site-3", "nav_labels:/about")).toBe(true);
  expect(hasRow(collisions, "site-3", "nav_labels:/about", "site-7", "nav_labels:/about")).toBe(true);
  expect(collisions).toHaveLength(2);
});
