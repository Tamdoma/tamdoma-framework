import { expect, test } from "bun:test";
import { stampJsonLd } from "./helpers/index";
import { setupContentFixture, type ContentFixture } from "./helpers/content-fixture";

// convert-fit-parity criterion 4 (A,B): a valid CMS page whose route has no
// key in the captured static route map emits no application/ld+json, even
// while other routes serve their captured blocks. The page is seeded after
// write-profile captured the map, so /map-miss is a genuine map miss under
// the live EmDash runtime. Under the deleted SITE_GRAPH paste every page —
// including map misses — emitted the first-found graph.

const ABOUT_BLOCK: string = JSON.stringify({ "@type": "AboutPage", name: "About Fixture", "@id": "https://fixture-static.test/about#page" });
const NORTH_BLOCK: string = JSON.stringify({ "@type": "MedicalProcedure", name: "North town" });

test("a CMS page absent from the captured route map emits no JSON-LD", async () => {
  const fixture: ContentFixture = await setupContentFixture({
    preConvert: (projectDir: string): void => {
      stampJsonLd(projectDir, {
        "about.html": [ABOUT_BLOCK],
        "locations/north-town.html": [NORTH_BLOCK],
      });
    },
    seedPatch: (seed: Record<string, unknown>): void => {
      // seedPatch runs on seed/seed.json (collections setup) and
      // .emdash/seed.json (fill); only the fill file carries content.
      const content = seed["content"] as Record<string, Array<Record<string, unknown>>> | undefined;
      const pages = content?.["pages"];
      if (!Array.isArray(pages)) return;
      const about = pages.find((entry) => entry["slug"] === "about") as Record<string, unknown>;
      pages.push({ ...about, id: "map-miss-entry", slug: "map-miss" });
    },
  });
  try {
    const miss = await fetch(fixture.origin + "/map-miss");
    expect(miss.status).toBe(200);
    expect(await miss.text()).not.toContain("application/ld+json");
    // The miss is not a globally-empty map: captured routes still serve
    // their own blocks.
    const about = await fetch(fixture.origin + "/about");
    expect(await about.text()).toContain(ABOUT_BLOCK);
    const north = await fetch(fixture.origin + "/locations/north-town");
    expect(await north.text()).toContain(NORTH_BLOCK);
  } finally {
    await fixture.stop();
  }
}, 300000);
