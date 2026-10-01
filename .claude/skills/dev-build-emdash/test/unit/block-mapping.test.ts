import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { mapSectionsToSchema, type BlockMapRow, type LabelCatalog } from "../../scripts/lib/block-mapping";

const EN: LabelCatalog = {
  "body-prose": "Body prose",
  "heading": "Heading",
  "body": "Body",
  "blocks": "Blocks",
  "content": "Content",
  "shape": "Shape",
  "eyebrow": "Eyebrow",
  "subheadline": "Subheadline",
  "ctaText": "CTA text",
  "ctaHref": "CTA link",
  "cta_text": "CTA text",
  "cta_href": "CTA link",
};

const BODY_PROSE: BlockMapRow = {
  role: "body-prose",
  blockType: "body-prose",
  pageFields: null,
  fields: [
    { name: "heading", type: "text", required: false },
    { name: "body", type: "text", required: false, markdown: true },
  ],
};

const HERO: BlockMapRow = {
  role: "hero",
  blockType: null,
  pageFields: ["eyebrow", "heading", "subheadline"],
  fields: [
    { name: "eyebrow", type: "text", required: true },
    { name: "heading", type: "text", required: true },
    { name: "subheadline", type: "text", required: true },
    { name: "ctaText", type: "string", required: false },
    { name: "ctaHref", type: "string", required: false },
  ],
};

test("hyphenated offer plus hyphenated role prefixes the block type", function (): void {
  const plan = mapSectionsToSchema({
    collection: "spring-sale",
    urlPattern: "/spring-sale",
    group: "Offers",
    sections: [{ id: "s1", role: "body-prose" }],
    blockMap: [BODY_PROSE],
    labels: EN,
  });
  expect(plan.collection.slug).toBe("spring_sale");
  expect(plan.collection.urlPattern).toBe("/spring-sale");
  expect(plan.collection.group).toBe("Offers");
  expect(plan.collection.supports).toEqual(["seo"]);
  expect(plan.blockTypes.length).toBe(1);
  const block = plan.blockTypes[0] as { slug: string; label: string };
  expect(block.slug).toBe("spring_sale_body_prose");
  expect(block.label).toBe("Body prose");
  const blocksField = plan.fields[plan.fields.length - 1] as { slug: string; validation?: { allowedTypes?: string[] } };
  expect(blocksField.slug).toBe("blocks");
  expect(blocksField.validation?.allowedTypes).toEqual(["spring_sale_body_prose"]);
});

test("ungrouped pages collection keeps shared block slugs", function (): void {
  const plan = mapSectionsToSchema({
    collection: "pages",
    urlPattern: "/{slug}",
    group: null,
    sections: [{ id: "s1", role: "body-prose" }],
    blockMap: [BODY_PROSE],
    labels: EN,
  });
  expect(plan.collection.slug).toBe("pages");
  expect(plan.blockTypes[0]?.slug).toBe("body_prose");
});

test("hero fields become collection fields with snake slugs", function (): void {
  const plan = mapSectionsToSchema({
    collection: "pages",
    urlPattern: "/{slug}",
    group: null,
    sections: [{ id: "hero", role: "hero" }],
    blockMap: [HERO],
    labels: EN,
  });
  expect(plan.blockTypes).toEqual([]);
  const slugs = plan.fields.map(function (f: { slug: string }): string {
    return f.slug;
  });
  expect(slugs).toContain("eyebrow");
  expect(slugs).toContain("cta_text");
  expect(slugs).toContain("cta_href");
  const cta = plan.fields.filter(function (f: { slug: string }): boolean {
    return f.slug === "cta_text";
  })[0] as { label: string };
  expect(cta.label).toBe("CTA text");
});

test("unknown role throws ROLE_UNMAPPED", function (): void {
  expect(function (): void {
    mapSectionsToSchema({
      collection: "pages",
      urlPattern: "/{slug}",
      group: null,
      sections: [{ id: "s1", role: "nope" }],
      blockMap: [BODY_PROSE],
      labels: EN,
    });
  }).toThrow("ROLE_UNMAPPED");
});

test("duplicate roles produce one block type", function (): void {
  const plan = mapSectionsToSchema({
    collection: "pages",
    urlPattern: "/{slug}",
    group: null,
    sections: [
      { id: "a", role: "body-prose" },
      { id: "b", role: "body-prose" },
    ],
    blockMap: [BODY_PROSE],
    labels: EN,
  });
  expect(plan.blockTypes.length).toBe(1);
});

test("null urlPattern means no seo support", function (): void {
  const plan = mapSectionsToSchema({
    collection: "site",
    urlPattern: null,
    group: null,
    sections: [],
    blockMap: [],
    labels: EN,
  });
  expect(plan.collection.supports).toEqual([]);
});

test("real kit block map row maps without drift", function (): void {
  const kitPath = join(import.meta.dir, "..", "..", "..", "dev-build-astro", "kit", "emdash", "block-map.json");
  const rows = JSON.parse(readFileSync(kitPath, "utf8")) as BlockMapRow[];
  const plan = mapSectionsToSchema({
    collection: "spring-sale",
    urlPattern: "/spring-sale",
    group: "Offers",
    sections: [{ id: "s1", role: "body-prose" }],
    blockMap: rows,
    labels: EN,
  });
  expect(plan.blockTypes[0]?.slug).toBe("spring_sale_body_prose");
  const repeater = plan.blockTypes[0]?.fields.filter(function (f: { slug: string }): boolean {
    return f.slug === "blocks";
  })[0];
  expect(repeater?.type).toBe("repeater");
});
