import { afterEach, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { mapSectionsToSchema, type BlockMapRow, type CollectionSchemaPlan } from "../../scripts/lib/block-mapping";
import { loadLabelCatalog } from "../../scripts/lib/labels";
import {
  buildOfferEntry,
  buildPageEntry,
  offerMediaPlan,
  planOfferCollection,
  type Boundary,
  type CompositionSection,
  type ContentContext,
} from "../../scripts/lib/offer-content";
import { copyFixture } from "../helpers/index";

const HERE = import.meta.dir;
const LANDING = path.join(HERE, "..", "landing");
const KIT_EMDASH = path.join(HERE, "..", "..", "..", "dev-build-astro", "kit", "emdash");
const SLUG = "spring-sale";
const FILE = "custom/spring-sale.json";

const blockMap = JSON.parse(readFileSync(path.join(KIT_EMDASH, "block-map.json"), "utf8")) as BlockMapRow[];
const boundary = JSON.parse(
  readFileSync(path.join(HERE, "..", "..", "..", "_shared", "constants", "metadata-boundary.json"), "utf8"),
) as Boundary;
const labels = loadLabelCatalog("en");

const scratch: string[] = [];
afterEach(async () => {
  while (scratch.length > 0) await rm(path.dirname(scratch.pop() as string), { recursive: true, force: true });
});

function contextFor(projectDir: string): ContentContext {
  return {
    projectDir,
    rows: new Map(blockMap.map((row) => [row.role, row])),
    boundary,
    media: new Map(),
    seo: new Map(),
  };
}

const landingSections = (JSON.parse(
  readFileSync(path.join(LANDING, "composition-maps", "custom", "spring-sale.json"), "utf8"),
) as { sections: CompositionSection[] }).sections;

const planFor = (sections: CompositionSection[]) =>
  planOfferCollection({
    offerSlug: SLUG,
    sections: sections.map((s, i) => ({ id: FILE + ":" + String(i), role: s.shape as string })),
    blockMap,
    labels,
  });

const childListingPlan = (grouped: boolean): CollectionSchemaPlan =>
  grouped
    ? planOfferCollection({ offerSlug: SLUG, sections: [{ id: FILE + ":0", role: "child-listing" }], blockMap, labels })
    : mapSectionsToSchema({
        collection: "pages",
        urlPattern: "/{slug}",
        group: null,
        sections: [{ id: FILE + ":0", role: "child-listing" }],
        blockMap,
        labels,
      });

const childListingBlock = (plan: CollectionSchemaPlan, sectionData: Record<string, unknown>): Record<string, unknown> => {
  const ctx = contextFor(LANDING);
  const entry = buildPageEntry(
    ctx,
    plan,
    [{ order: 1, component: "comp-child-listing", shape: "child-listing", content_source: "services" }],
    {},
    { services: sectionData },
    "services",
    FILE,
    null,
    plan.collection.slug,
    false,
  );
  const blocks = entry.data["blocks"] as Array<Record<string, unknown>>;
  expect(blocks.length).toBe(1);
  return blocks[0] as Record<string, unknown>;
};


test("entry: landing offer has the hero fields and one block", () => {
  const ctx = contextFor(LANDING);
  const entry = buildOfferEntry({ ctx, plan: planFor(landingSections), offerSlug: SLUG, sections: landingSections, file: FILE });
  expect(entry.id).toBe("spring_sale:spring-sale");
  expect(entry.slug).toBe(SLUG);
  expect(entry.data["title"]).toBe("Spring Sale");
  expect(entry.data["eyebrow"]).toBe("Offer");
  expect(entry.data["heading"]).toBe("Spring Sale");
  expect(entry.data["subheadline"]).toBe("Limited spring offer.");
  expect(entry.data["cta_text"]).toBe("Claim");
  expect(entry.data["cta_href"]).toBe("/spring-sale");
  const blocks = entry.data["blocks"] as Array<Record<string, unknown>>;
  expect(blocks.length).toBe(1);
  expect(blocks[0]?.["_type"]).toBe("spring_sale_body_prose");
  expect(blocks[0]?.["heading"]).toBe("Offer details");
  expect(ctx.seo.get("spring_sale/spring-sale")).toEqual({
    title: "Spring Sale | Fixture Site",
    description: "Spring sale offer page.",
  });
});

test("media plan lists the offer hero image with its alt", async () => {
  // The landing fixture's hero row has no image field and its data names no
  // image, so a gallery section points at the fixture's public/offers hero.jpg.
  const projectDir = await copyFixture("landing", os.tmpdir());
  scratch.push(projectDir);
  const sections: CompositionSection[] = [
    ...landingSections,
    { order: 3, component: "comp-gallery", shape: "client-gallery", content_source: "gallery" },
  ];
  const dataPath = path.join(projectDir, "src", "offers", SLUG, "data", "pages", SLUG + ".json");
  const doc = JSON.parse(readFileSync(dataPath, "utf8")) as { sections: Record<string, unknown> };
  doc.sections["gallery"] = {
    images: [{ slot: "hero", media_path: "/offers/spring-sale/hero.jpg", media_path_alt: "Spring hero" }],
  };
  await writeFile(dataPath, JSON.stringify(doc, null, 2));
  const ctx = contextFor(projectDir);
  buildOfferEntry({ ctx, plan: planFor(sections), offerSlug: SLUG, sections, file: FILE });
  const images = offerMediaPlan(ctx);
  expect(images.map((i) => i.source)).toEqual(["public/offers/spring-sale/hero.jpg"]);
  expect(images[0]?.alt).toBe("Spring hero");
  expect(images[0]?.sha1.length).toBe(40);
  expect(images[0]?.usages.length).toBe(1);
});

test("pack: flat child-listing items keep title, href and content only where present, bare and prefixed", () => {
  const sectionData = {
    heading: "Services",
    items: [
      { title: "Featured", content: "Featured copy.", href: "/featured" },
      { title: "Pill", href: "/pill" },
    ],
  };
  const bare = childListingBlock(childListingPlan(false), sectionData);
  expect(bare["_type"]).toBe("child_listing");
  expect(bare["heading"]).toBe("Services");
  expect(bare["items"]).toEqual(sectionData.items);
  expect(bare["title"]).toBeUndefined();
  expect(bare["content"]).toBeUndefined();
  const prefixed = childListingBlock(childListingPlan(true), sectionData);
  expect(prefixed["_type"]).toBe("spring_sale_child_listing");
  expect(prefixed["items"]).toEqual(sectionData.items);
});

test("pack: groups write the heading on each group's first row only, beside flat items", () => {
  const block = childListingBlock(childListingPlan(true), {
    heading: "Services",
    items: [{ title: "Flat", href: "/flat" }],
    groups: [
      {
        heading: "More services",
        items: [
          { title: "Ants", content: "Ants copy.", href: "/ants" },
          { title: "Bees", href: "/bees" },
        ],
      },
      {
        heading: "More services",
        items: [
          { title: "Cats", href: "/cats" },
          { title: "Dogs", content: "Dogs copy.", href: "/dogs" },
        ],
      },
    ],
  });
  expect(block["_type"]).toBe("spring_sale_child_listing");
  expect(block["items"]).toEqual([{ title: "Flat", href: "/flat" }]);
  expect(block["groups"]).toEqual([
    { heading: "More services", title: "Ants", content: "Ants copy.", href: "/ants" },
    { title: "Bees", href: "/bees" },
    { heading: "More services", title: "Cats", href: "/cats" },
    { title: "Dogs", content: "Dogs copy.", href: "/dogs" },
  ]);
});
