import { afterEach, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { mapSectionsToSchema, type BlockMapRow, type CollectionSchemaPlan } from "../../scripts/lib/block-mapping";
import { loadLabelCatalog } from "../../scripts/lib/labels";
import * as offerContent from "../../scripts/lib/offer-content";
import {
  buildOfferEntry,
  buildPageEntry,
  CodedError,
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

type BuiltData = ReturnType<typeof buildPageEntry>;

function blocksOf(entry: BuiltData): Array<Record<string, unknown>> {
  return entry.data["blocks"] as Array<Record<string, unknown>>;
}

function entryFor(sections: CompositionSection[], dataSections: Record<string, unknown>, slug: string, file: string = FILE): BuiltData {
  const ctx = contextFor(LANDING);
  return buildPageEntry(ctx, planFor(sections), sections, {}, dataSections, slug, file, null, "pages", false);
}

function thrownCode(run: () => unknown): CodedError {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(CodedError);
    return error as CodedError;
  }
  throw new Error("expected a CodedError but nothing was thrown");
}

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

// section-identity criterion 1: two sections of one role sharing one mapping
// seed from their own ids, in composition order, whatever the data key order.
// A binding id beats a consumer field on the same section.
test("identity: two cta sections sharing one mapping seed their own blocks in order, whatever the data key order", () => {
  const sections: CompositionSection[] = [
    { order: 1, component: "comp-cta", shape: "cta", content_mapping: "shared-cta", binding: { consumer_id: "cta-top" } },
    { order: 2, component: "comp-cta", shape: "cta", content_mapping: "shared-cta", binding: { consumer_id: "cta-bottom" } },
  ];
  const datas: Array<Record<string, unknown>> = [
    { "cta-top": { heading: "Top heading" }, "cta-bottom": { heading: "Bottom heading" }, "shared-cta": { heading: "Shared heading" } },
    { "shared-cta": { heading: "Shared heading" }, "cta-bottom": { heading: "Bottom heading" }, "cta-top": { heading: "Top heading" } },
  ];
  for (const dataSections of datas) {
    const blocks = blocksOf(entryFor(sections, dataSections, "about"));
    expect(blocks.map((b) => b["heading"])).toEqual(["Top heading", "Bottom heading"]);
    expect(blocks.map((b) => b["_key"])).toEqual(["cta-top", "cta-bottom"]);
  }
  const both = blocksOf(
    entryFor(
      [{ order: 1, component: "comp-cta", shape: "cta", content_mapping: "shared-cta", consumer: "cta-bottom", binding: { consumer_id: "cta-top" } }],
      datas[0] as Record<string, unknown>,
      "about",
    ),
  );
  expect(both[0]?.["heading"]).toBe("Top heading");
  expect(both[0]?.["_key"]).toBe("cta-top");
});

// section-identity criterion 2: a multi-source list converts with the bound
// id's data; a one-item list converts with that item's data, no binding needed.
test("identity: binding picks one id from a multi-source list and a one-item list needs no binding", () => {
  const multi = blocksOf(
    entryFor(
      [{ order: 1, component: "comp-cta", shape: "cta", content_mapping: ["cta-a", "cta-b"], binding: { consumer_id: "cta-chosen" } }],
      { "cta-chosen": { heading: "Chosen heading" }, "cta-a": { heading: "A heading" } },
      "about",
    ),
  );
  expect(multi[0]?.["heading"]).toBe("Chosen heading");
  expect(multi[0]?.["_key"]).toBe("cta-chosen");
  const oneMapping = blocksOf(
    entryFor([{ order: 1, component: "comp-cta", shape: "cta", content_mapping: ["cta-only"] }], { "cta-only": { heading: "Only heading" } }, "about"),
  );
  expect(oneMapping[0]?.["heading"]).toBe("Only heading");
  expect(oneMapping[0]?.["_key"]).toBe("cta-only");
  const oneSource = blocksOf(
    entryFor([{ order: 1, component: "comp-section-body", shape: "body-prose", content_source: ["story-only"] }], { "story-only": { heading: "Story heading" } }, "about"),
  );
  expect(oneSource[0]?.["heading"]).toBe("Story heading");
  expect(oneSource[0]?.["_key"]).toBe("story-only");
});

// section-identity criterion 3: the hero reads its bound or consumer id, not a
// hero entry sitting in the same page data.
test("identity: a bound hero id beats a hero entry in the same page data", () => {
  const bound = entryFor(
    [{ order: 1, component: "comp-hero", shape: "hero", content_source: "hero", binding: { consumer_id: "hero-minimal" } }],
    { "hero-minimal": { heading: "Bound heading", eyebrow: "Bound eyebrow" }, hero: { heading: "Wrong heading", eyebrow: "Wrong eyebrow" } },
    "about",
  );
  expect(bound.data["heading"]).toBe("Bound heading");
  expect(bound.data["eyebrow"]).toBe("Bound eyebrow");
  expect(bound.data["title"]).toBe("Bound heading");
  const consumed = entryFor(
    [{ order: 1, component: "comp-hero", shape: "hero", consumer: "hero-plain" }],
    { "hero-plain": { heading: "Consumer heading" }, hero: { heading: "Wrong heading" } },
    "about",
  );
  expect(consumed.data["heading"]).toBe("Consumer heading");
  expect(consumed.data["title"]).toBe("Consumer heading");
});

// section-identity criterion 4: a conditional block with no data is left out;
// an unclaimed slice key (`<source>--<slug>`) stops conversion instead; a slice
// claimed by another section leaves the conditional section skipped.
test("identity: a conditional block skips when absent, stops on an unclaimed slice key, and skips when another section claims the slice", () => {
  const skipped = blocksOf(
    entryFor(
      [
        { order: 1, component: "comp-cta", shape: "cta", content_source: "cta-top", conditional: true },
        { order: 2, component: "comp-section-body", shape: "body-prose", content_source: "story" },
      ],
      { story: { heading: "Story heading" } },
      "about",
    ),
  );
  expect(skipped.map((b) => b["heading"])).toEqual(["Story heading"]);
  const sliceError = thrownCode(() =>
    entryFor([{ order: 1, component: "comp-section-body", shape: "body-prose", content_source: "story", conditional: true }], { "story--top-heading": { heading: "Slice heading" } }, "about"),
  );
  expect(sliceError.code).toBe("SECTION_DATA_MISSING");
  expect(sliceError.message).toContain("body-prose");
  expect(sliceError.message).toContain("about");
  const claimed = blocksOf(
    entryFor(
      [
        { order: 1, component: "comp-section-body", shape: "body-prose", content_source: "story", conditional: true },
        { order: 2, component: "comp-section-body", shape: "body-prose", content_source: "story", consumer: "story--top-heading" },
      ],
      { "story--top-heading": { heading: "Slice heading" } },
      "about",
    ),
  );
  expect(claimed.map((b) => b["heading"])).toEqual(["Slice heading"]);
  expect(claimed[0]?.["_key"]).toBe("story--top-heading");
});

// section-identity criterion 5: every other missing or malformed case stops
// conversion, naming the file, page, role and key.
test("identity: missing data, missing identity, a non-object entry and a hero-id block each stop conversion naming file, page, role and key", () => {
  const file = "custom/about.json";
  const missingBlock = thrownCode(() =>
    entryFor([{ order: 1, component: "comp-cta", shape: "cta", binding: { consumer_id: "cta-top" } }], { "cta-bottom": { heading: "Other" } }, "about", file),
  );
  expect(missingBlock.code).toBe("SECTION_DATA_MISSING");
  for (const needle of [file, "about", "cta", "cta-top"]) expect(missingBlock.message).toContain(needle);
  const missingHero = thrownCode(() => entryFor([{ order: 1, component: "comp-hero", shape: "hero", content_source: "hero" }], {}, "about", file));
  expect(missingHero.code).toBe("SECTION_DATA_MISSING");
  expect(missingHero.message).toContain("hero");
  const missingConditionalHero = thrownCode(() =>
    entryFor([{ order: 1, component: "comp-hero", shape: "hero", content_source: "hero", conditional: true }], {}, "about", file),
  );
  expect(missingConditionalHero.code).toBe("SECTION_DATA_MISSING");
  const noIdentity = thrownCode(() => entryFor([{ order: 1, component: "comp-cta", shape: "cta" }], { cta: { heading: "Role heading" } }, "about", file));
  expect(noIdentity.code).toBe("SECTION_ID_MISSING");
  for (const needle of [file, "about", "cta"]) expect(noIdentity.message).toContain(needle);
  for (const bad of ["plain text", 42, ["x"]]) {
    const notObject = thrownCode(() =>
      entryFor([{ order: 1, component: "comp-cta", shape: "cta", binding: { consumer_id: "cta-top" } }], { "cta-top": bad }, "about", file),
    );
    expect(notObject.code).toBe("SECTION_DATA_MISSING");
    expect(notObject.message).toContain("cta-top");
  }
  const heroBlock = thrownCode(() =>
    entryFor([{ order: 1, component: "comp-cta", shape: "cta", binding: { consumer_id: "hero" } }], { hero: { heading: "Hero heading" } }, "about", file),
  );
  expect(heroBlock.code).toBe("SECTION_ID_INVALID");
  expect(heroBlock.message).toContain("hero");
});

// section-identity criterion 6 (function half): the entry-map record pairs
// each live block with its own _key, in the order the blocks come back, and
// refuses a block with no string _key instead of guessing a pair.
test("identity: entry map pairs each live block with its own key in returned order and refuses a block without a string key", () => {
  const live = blocksOf(
    entryFor(
      [
        { order: 1, component: "comp-cta", shape: "cta", binding: { consumer_id: "cta-top" } },
        { order: 2, component: "comp-cta", shape: "cta", binding: { consumer_id: "cta-bottom" } },
      ],
      { "cta-top": { heading: "Top heading" }, "cta-bottom": { heading: "Bottom heading" } },
      "about",
    ),
  );
  const reordered = [live[1], live[0]] as Array<Record<string, unknown>>;
  const entryMapBlocks = offerContent.entryMapBlocks;
  expect(entryMapBlocks(reordered)).toEqual([
    { key: "cta-bottom", section_id: "cta-bottom" },
    { key: "cta-top", section_id: "cta-top" },
  ]);
  expect(entryMapBlocks([])).toEqual([]);
  expect(thrownCode(() => entryMapBlocks([{ heading: "No key" }])).code).toBe("SECTION_KEY_MISSING");
  expect(thrownCode(() => entryMapBlocks([{ _key: 7 }])).code).toBe("SECTION_KEY_MISSING");
});

// section-identity criterion 7 (conversion half): a dataSource section stops
// conversion naming role and projection, even when the page data holds an
// entry under the role's name; a dataSource hero stops the same way.
test("identity: a dataSource section stops conversion naming role and projection even when page data holds the role entry", () => {
  const dataSource = { kind: "canonical", source: "navigation-spec-v1", projection: "related-page-routes" };
  const block = thrownCode(() =>
    entryFor([{ order: 1, component: "comp-related-links", shape: "related-links", dataSource }], { "related-links": { heading: "Local heading" } }, "about"),
  );
  expect(block.code).toBe("DATASOURCE_SECTION_REFUSED");
  expect(block.message).toContain("related-links");
  expect(block.message).toContain("related-page-routes");
  const hero = thrownCode(() => entryFor([{ order: 1, component: "comp-hero", shape: "hero", dataSource }], { hero: { heading: "Hero heading" } }, "about"));
  expect(hero.code).toBe("DATASOURCE_SECTION_REFUSED");
  expect(hero.message).toContain("related-page-routes");
});
