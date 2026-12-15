import { afterEach, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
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

function pagesEntryFor(
  sections: CompositionSection[],
  dataSections: Record<string, unknown>,
  slug: string,
  file: string = FILE,
  pageRoute: string | null = null,
  projectDir: string = LANDING,
  offerSlug: string | null = null,
): BuiltData {
  const ctx = contextFor(projectDir);
  const plan = mapSectionsToSchema({
    collection: "pages",
    urlPattern: "/{slug}",
    group: null,
    sections: sections.map((s, i) => ({ id: file + ":" + String(i), role: s.shape as string })),
    blockMap,
    labels,
  });
  return buildPageEntry(ctx, plan, sections, {}, dataSections, slug, file, null, "pages", false, pageRoute, offerSlug);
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

// section-identity criterion 7 (conversion half), as replaced by
// section-lists: a dataSource hero still stops conversion naming role and
// projection. The related-links block half is deleted here because
// section-lists supports related-links with related-page-routes; the
// lists criterion 4 and 6 steps below are its survivors.
test("identity: a dataSource hero stops conversion naming role and projection even when page data holds the hero entry", () => {
  const dataSource = { kind: "canonical", source: "navigation-spec-v1", projection: "related-page-routes" };
  const hero = thrownCode(() => entryFor([{ order: 1, component: "comp-hero", shape: "hero", dataSource }], { hero: { heading: "Hero heading" } }, "about"));
  expect(hero.code).toBe("DATASOURCE_SECTION_REFUSED");
  expect(hero.message).toContain("hero");
  expect(hero.message).toContain("related-page-routes");
});

// section-lists criterion 2: a static related-links section keeps its rows
// as an items repeater, in order, on the pages plan and the offer plan; a
// row without content stays without it.
test("lists: a static related-links section keeps its writer rows as items on pages and offer plans", () => {
  const sections: CompositionSection[] = [
    { order: 1, component: "comp-related-links", shape: "related-links", content_source: "rel" },
  ];
  const rows = [
    { title: "Alpha title", content: "Alpha copy.", href: "/alpha" },
    { title: "Beta title", href: "/beta" },
  ];
  const data = { rel: { heading: "Rel heading", intro: "Rel intro", items: rows } };
  const pagesBlock = blocksOf(pagesEntryFor(sections, data, "about"))[0] as Record<string, unknown>;
  expect(pagesBlock["_type"]).toBe("related_links");
  expect(pagesBlock["heading"]).toBe("Rel heading");
  expect(pagesBlock["intro"]).toBe("Rel intro");
  expect(pagesBlock["items"]).toEqual(rows);
  const offerBlock = blocksOf(entryFor(sections, data, "about"))[0] as Record<string, unknown>;
  expect(offerBlock["_type"]).toBe("spring_sale_related_links");
  expect(offerBlock["items"]).toEqual(rows);
});

// section-lists criterion 3: a static service-area-grid section keeps its
// title and href rows as an items repeater, equal to the static rows.
test("lists: a static service-area-grid section keeps its title and href rows as items", () => {
  const sections: CompositionSection[] = [
    { order: 1, component: "comp-service-area-grid", shape: "service-area-grid", content_source: "areas" },
  ];
  const rows = [
    { title: "North town", href: "/areas/north", county: "North County", links: "North towns" },
    { county: "South County", links: "South towns" },
  ];
  const data = {
    areas: { eyebrow: "Areas eyebrow", headline: "Areas headline", subhead: "Areas subhead", items: rows },
  };
  const block = blocksOf(pagesEntryFor(sections, data, "about"))[0] as Record<string, unknown>;
  expect(block["_type"]).toBe("service_area_grid");
  expect(block["eyebrow"]).toBe("Areas eyebrow");
  expect(block["headline"]).toBe("Areas headline");
  expect(block["subhead"]).toBe("Areas subhead");
  expect(block["items"]).toEqual(rows);
});

const relatedSource = { kind: "canonical", source: "navigation-spec-v1", projection: "related-page-routes", variant: "services-plumbing" };

async function writeDataset(projectDir: string, rel: string, value: unknown): Promise<string> {
  const target = path.join(projectDir, rel);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, JSON.stringify(value, null, 2));
  return target;
}

// section-lists criterion 4: a related-links dataSource section converts
// with the dataset of its own route, not its slug, framing from the
// composition kept, on two pages of one nested template route and for an
// offer from its own data folder.
test("lists: a related-links dataSource section takes the rows of its own route dataset, framing kept, for pages, a second page, a bound id and an offer", async () => {
  const projectDir = await copyFixture("landing", os.tmpdir());
  scratch.push(projectDir);
  const plumbingRows = [
    { id: "services-roofing", slug: "roofing", label: "Roofing", href: "/services/roofing", isFeatured: true },
    { id: "services-painting", slug: "painting", label: "Painting", href: "/services/painting", isFeatured: false },
    { id: "services-tiling", slug: "tiling", label: "Tiling", href: "/services/tiling" },
  ];
  // Stored rows carry schema slugs, so isFeatured is stored as is_featured.
  const storedPlumbingRows = [
    { id: "services-roofing", slug: "roofing", label: "Roofing", href: "/services/roofing", is_featured: true },
    { id: "services-painting", slug: "painting", label: "Painting", href: "/services/painting", is_featured: false },
    { id: "services-tiling", slug: "tiling", label: "Tiling", href: "/services/tiling" },
  ];
  await writeDataset(projectDir, "src/data/shared/related-page-routes--services-plumbing.json", plumbingRows);
  await writeDataset(projectDir, "src/data/shared/related-page-routes--plumbing.json", [
    { id: "decoy-row", slug: "decoy", label: "Decoy", href: "/decoy" },
  ]);
  const framing = { heading: "Plumbing framing", intro: "Plumbing intro", undeclaredProp: "drop me" };
  const section: CompositionSection = {
    order: 1,
    component: "comp-related-links",
    shape: "related-links",
    props: framing,
    dataSource: relatedSource,
  };
  const block = blocksOf(pagesEntryFor([section], {}, "plumbing", FILE, "/services/plumbing", projectDir))[0] as Record<string, unknown>;
  expect(block["_key"]).toBe("related-page-routes--services-plumbing");
  expect(block["heading"]).toBe("Plumbing framing");
  expect(block["intro"]).toBe("Plumbing intro");
  expect(block["undeclaredProp"]).toBeUndefined();
  expect(block["items"]).toEqual(storedPlumbingRows);
  const roofingRows = [{ id: "services-plumbing", slug: "plumbing", label: "Plumbing", href: "/services/plumbing", isFeatured: false }];
  await writeDataset(projectDir, "src/data/shared/related-page-routes--services-roofing.json", roofingRows);
  const second = blocksOf(pagesEntryFor([section], {}, "roofing", FILE, "/services/roofing", projectDir))[0] as Record<string, unknown>;
  expect(second["items"]).toEqual([{ id: "services-plumbing", slug: "plumbing", label: "Plumbing", href: "/services/plumbing", is_featured: false }]);
  const bound: CompositionSection = { ...section, binding: { consumer_id: "rel-canonical" } };
  const boundBlock = blocksOf(pagesEntryFor([bound], {}, "plumbing", FILE, "/services/plumbing", projectDir))[0] as Record<string, unknown>;
  expect(boundBlock["_key"]).toBe("rel-canonical");
  expect(boundBlock["items"]).toEqual(storedPlumbingRows);
  const heroBlock = thrownCode(() =>
    pagesEntryFor([{ ...section, binding: { consumer_id: "hero" } }], {}, "plumbing", FILE, "/services/plumbing", projectDir),
  );
  expect(heroBlock.code).toBe("SECTION_ID_INVALID");
  const offerRows = [{ id: "offer-deal", slug: "deal", label: "Deal", href: "/spring-sale/deal", isFeatured: false }];
  await writeDataset(projectDir, "src/offers/spring-sale/data/related-page-routes--spring-sale.json", offerRows);
  const offerSections: CompositionSection[] = [
    ...landingSections,
    { order: 3, component: "comp-related-links", shape: "related-links", props: { heading: "Offer framing" }, dataSource: { ...relatedSource, variant: SLUG } },
  ];
  const offerEntry = buildOfferEntry({
    ctx: contextFor(projectDir),
    plan: planFor(offerSections),
    offerSlug: SLUG,
    sections: offerSections,
    file: FILE,
  });
  const offerBlock = blocksOf(offerEntry).find((b) => b["_type"] === "spring_sale_related_links") as Record<string, unknown>;
  expect(offerBlock).toBeDefined();
  expect(offerBlock["_key"]).toBe("related-page-routes--spring-sale");
  expect(offerBlock["heading"]).toBe("Offer framing");
  expect(offerBlock["items"]).toEqual([{ id: "offer-deal", slug: "deal", label: "Deal", href: "/spring-sale/deal", is_featured: false }]);
});

// section-lists criterion 5: a missing or malformed related-page-routes
// dataset stops conversion naming page, projection and file.
test("lists: a missing or malformed related-page-routes dataset stops naming page, projection and file", async () => {
  const projectDir = await copyFixture("landing", os.tmpdir());
  scratch.push(projectDir);
  const rel = "src/data/shared/related-page-routes--services-plumbing.json";
  const section: CompositionSection = { order: 1, component: "comp-related-links", shape: "related-links", dataSource: relatedSource };
  const call = (pageRoute: string | null = "/services/plumbing") => () =>
    pagesEntryFor([section], {}, "plumbing", FILE, pageRoute, projectDir);
  const cases: Array<{ name: string; value: unknown }> = [
    { name: "not an array", value: { id: "x" } },
    { name: "empty array", value: [] },
    { name: "row without id", value: [{ slug: "roofing", label: "Roofing", href: "/services/roofing" }] },
    { name: "row with numeric slug", value: [{ id: "services-roofing", slug: 42, label: "Roofing", href: "/services/roofing" }] },
    { name: "row without label", value: [{ id: "services-roofing", slug: "roofing", href: "/services/roofing" }] },
    { name: "row with null href", value: [{ id: "services-roofing", slug: "roofing", label: "Roofing", href: null }] },
    { name: "row with non-boolean isFeatured", value: [{ id: "services-roofing", slug: "roofing", label: "Roofing", href: "/services/roofing", isFeatured: "yes" }] },
    { name: "non-object row", value: ["plain text"] },
  ];
  for (const entry of cases) {
    await writeDataset(projectDir, rel, entry.value);
    const error = thrownCode(call());
    expect(error.code, entry.name).toBe("RELATED_PAGE_ROUTES_INVALID");
    for (const needle of ["plumbing", "related-page-routes", "related-page-routes--services-plumbing.json"]) {
      expect(error.message, entry.name + " names " + needle).toContain(needle);
    }
  }
  await rm(path.join(projectDir, rel), { force: true });
  const missing = thrownCode(call());
  expect(missing.code).toBe("RELATED_PAGE_ROUTES_INVALID");
  for (const needle of ["plumbing", "related-page-routes", "related-page-routes--services-plumbing.json"]) expect(missing.message).toContain(needle);
  const noRoute = thrownCode(call(null));
  expect(noRoute.code).toBe("RELATED_PAGE_ROUTES_INVALID");
  expect(noRoute.message).toContain("plumbing");
  expect(noRoute.message).toContain("related-page-routes");
});

// section-lists criterion 6 (conversion half): every pair other than
// related-links with related-page-routes still stops by name, including
// related-page-routes on another role and county-grouped-cities on the grid.
test("lists: unsupported role and projection pairs still stop conversion naming role and projection", () => {
  const cases: Array<{ section: CompositionSection; role: string; projection: string }> = [
    { section: { order: 1, component: "comp-section-body", shape: "body-prose", dataSource: relatedSource }, role: "body-prose", projection: "related-page-routes" },
    { section: { order: 1, component: "comp-service-area-grid", shape: "service-area-grid", dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "county-grouped-cities" } }, role: "service-area-grid", projection: "county-grouped-cities" },
    { section: { order: 1, component: "comp-related-links", shape: "related-links", dataSource: { kind: "canonical", source: "navigation-spec-v1", projection: "service-family-routes" } }, role: "related-links", projection: "service-family-routes" },
  ];
  for (const entry of cases) {
    const error = thrownCode(() => entryFor([entry.section], { [entry.role]: { heading: "Local heading" } }, "about"));
    expect(error.code, entry.role + " " + entry.projection).toBe("DATASOURCE_SECTION_REFUSED");
    expect(error.message).toContain(entry.role);
    expect(error.message).toContain(entry.projection);
  }
});

// section-lists criterion 7: a link in a section's static data that is not
// in the mapped fields stops conversion, counting repeats, for blocks and
// the hero; the error names page, section id and the lost link.
test("lists: a static link outside the mapped fields stops conversion naming page, section id and link", () => {
  const county = thrownCode(() =>
    entryFor(
      [{ order: 1, component: "comp-service-area-grid", shape: "service-area-grid", content_source: "areas" }],
      { areas: { headline: "Areas", items: [{ county: "North County", links: "North towns", cities: [{ title: "Town", href: "/town" }] }] } },
      "about",
    ),
  );
  expect(county.code).toBe("SECTION_LINK_LOST");
  for (const needle of ["about", "areas", "/town"]) expect(county.message).toContain(needle);
  const repeated = thrownCode(() =>
    entryFor(
      [{ order: 1, component: "comp-related-links", shape: "related-links", content_source: "rel" }],
      { rel: { heading: "Rel", items: [{ title: "A", href: "/town" }], towns: [{ title: "T", href: "/town" }] } },
      "about",
    ),
  );
  expect(repeated.code).toBe("SECTION_LINK_LOST");
  for (const needle of ["about", "rel", "/town"]) expect(repeated.message).toContain(needle);
  const gridCta = thrownCode(() =>
    entryFor(
      [{ order: 1, component: "comp-service-area-grid", shape: "service-area-grid", content_source: "areas" }],
      { areas: { headline: "Areas", ctaHref: "/grid-cta", items: [{ county: "North County", href: "/county" }] } },
      "about",
    ),
  );
  expect(gridCta.code).toBe("SECTION_LINK_LOST");
  for (const needle of ["about", "areas", "/grid-cta"]) expect(gridCta.message).toContain(needle);
  const hero = thrownCode(() =>
    entryFor(
      [{ order: 1, component: "comp-hero", shape: "hero", content_source: "hero" }],
      { hero: { heading: "Hero heading", ctaHref: "/hero-cta", mysteryHref: "/lost-hero" } },
      "about",
    ),
  );
  expect(hero.code).toBe("SECTION_LINK_LOST");
  for (const needle of ["about", "hero", "/lost-hero"]) expect(hero.message).toContain(needle);
});
