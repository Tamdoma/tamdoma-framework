import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SECTION_SHAPE_VOCABULARY } from "../../../_shared/schemas/section-shape-contract";
import { buildBlockMap, type BlockMapRow } from "../../scripts/generate-emdash-block-map";

const KIT_DIR = join(import.meta.dir, "..", "..", "kit", "emdash");

const EXPECTED_MAP: BlockMapRow[] = [
  {
    role: "hero",
    blockType: null,
    pageFields: [
      "heading",
      "content",
      "cta",
      "ctaText",
      "ctaHref",
      "subheadline",
      "body",
      "eyebrow",
      "formTitle",
      "submitLabel",
    ],
    fields: [
      { name: "heading", type: "text", required: true },
      { name: "content", type: "text", required: false, markdown: true },
      {
        name: "cta",
        type: "repeater",
        required: false,
        items: [
          { name: "text", type: "string", required: false },
          { name: "href", type: "string", required: false },
        ],
      },
      { name: "ctaText", type: "string", required: false },
      { name: "ctaHref", type: "string", required: false },
      { name: "subheadline", type: "text", required: false },
      { name: "body", type: "text", required: false, markdown: true },
      { name: "eyebrow", type: "text", required: false },
      { name: "formTitle", type: "string", required: false },
      { name: "submitLabel", type: "string", required: false },
    ],
  },
  {
    role: "cta",
    blockType: "cta",
    pageFields: null,
    fields: [
      { name: "headline", type: "string", required: false },
      { name: "heading", type: "text", required: false },
      { name: "body", type: "text", required: false, markdown: true },
      { name: "content", type: "text", required: false, markdown: true },
      { name: "ctaText", type: "string", required: false },
      { name: "ctaHref", type: "string", required: false },
    ],
  },
  {
    role: "body-prose",
    blockType: "body-prose",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "body", type: "text", required: false, markdown: true },
      { name: "content", type: "text", required: false, markdown: true },
      { name: "intro", type: "text", required: false, markdown: true },
      { name: "eyebrow", type: "text", required: false },
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "heading", type: "text", required: false },
          { name: "content", type: "text", required: false, markdown: true },
        ],
      },
      {
        name: "blocks",
        type: "repeater",
        required: false,
        items: [
          { name: "heading", type: "text", required: false },
          { name: "content", type: "text", required: false, markdown: true },
          { name: "shape", type: "string", required: false },
        ],
      },
    ],
  },
  {
    role: "section-intro",
    blockType: "section-intro",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "body", type: "text", required: false, markdown: true },
    ],
  },
  {
    role: "list-items",
    blockType: "list-items",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "intro", type: "text", required: false, markdown: true },
      { name: "content", type: "text", required: false, markdown: true },
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "title", type: "string", required: false },
          { name: "content", type: "text", required: false, markdown: true },
          { name: "href", type: "string", required: false },
          { name: "label", type: "string", required: false },
          { name: "value", type: "string", required: false },
        ],
      },
    ],
  },
  {
    role: "testimonials",
    blockType: "testimonials",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "intro", type: "text", required: false, markdown: true },
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "content", type: "text", required: false, markdown: true },
          { name: "attribution", type: "string", required: false },
          { name: "author", type: "string", required: false },
          { name: "source", type: "string", required: false },
          { name: "detail", type: "string", required: false },
          { name: "rating", type: "string", required: false },
        ],
      },
    ],
  },
  {
    role: "office-directory",
    blockType: "office-directory",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "intro", type: "text", required: false, markdown: true },
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "name", type: "string", required: false },
          { name: "href", type: "string", required: false },
          { name: "address", type: "string", required: false },
          { name: "phone", type: "string", required: false },
          { name: "phoneHref", type: "string", required: false },
          { name: "hours", type: "string", required: false },
          { name: "rating", type: "string", required: false },
        ],
      },
      { name: "outro", type: "text", required: false, markdown: true },
    ],
  },
  {
    role: "tv-appearances",
    blockType: "tv-appearances",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "intro", type: "text", required: false, markdown: true },
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "heading", type: "text", required: false },
          { name: "href", type: "string", required: false },
          { name: "linkText", type: "string", required: false },
        ],
      },
    ],
  },
  {
    role: "faq",
    blockType: "faq",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "question", type: "string", required: false },
          { name: "answer", type: "text", required: false, markdown: true },
        ],
      },
      { name: "outro", type: "text", required: false, markdown: true },
    ],
  },
  {
    role: "process-steps",
    blockType: "process-steps",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "content", type: "text", required: false, markdown: true },
      {
        name: "steps",
        type: "repeater",
        required: false,
        items: [
          { name: "title", type: "string", required: false },
          { name: "content", type: "text", required: false, markdown: true },
        ],
      },
    ],
  },
  {
    role: "related-links",
    blockType: "related-links",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "intro", type: "text", required: false, markdown: true },
      { name: "title", type: "string", required: true },
      { name: "content", type: "text", required: true, markdown: true },
    ],
  },
  {
    role: "child-listing",
    blockType: "child-listing",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "intro", type: "text", required: false, markdown: true },
      { name: "title", type: "string", required: true },
      { name: "content", type: "text", required: true, markdown: true },
      { name: "outro", type: "text", required: false, markdown: true },
    ],
  },
  {
    role: "client-gallery",
    blockType: "client-gallery",
    pageFields: null,
    fields: [
      { name: "headline", type: "string", required: false },
      { name: "subhead", type: "string", required: false },
      {
        name: "photos",
        type: "repeater",
        required: false,
        items: [
          { name: "heading", type: "text", required: false },
          { name: "caption", type: "text", required: false },
          { name: "src", type: "string", required: false },
          { name: "alt", type: "string", required: false },
          { name: "width", type: "string", required: false },
          { name: "height", type: "string", required: false },
          { name: "candidates", type: "string", required: false },
        ],
      },
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "title", type: "string", required: false },
          { name: "description", type: "text", required: false },
        ],
      },
      {
        name: "images",
        type: "repeater",
        required: false,
        items: [
          { name: "slot", type: "string", required: false },
          { name: "media_path", type: "image", required: false },
          { name: "media_path_alt", type: "string", required: false },
        ],
      },
    ],
  },
  {
    role: "stats",
    blockType: "stats",
    pageFields: null,
    fields: [
      {
        name: "stats",
        type: "repeater",
        required: true,
        items: [
          { name: "value", type: "string", required: true },
          { name: "label", type: "string", required: true },
        ],
      },
    ],
  },
  {
    role: "callout",
    blockType: "callout",
    pageFields: null,
    fields: [
      { name: "quote", type: "string", required: false },
      { name: "attribution", type: "string", required: false },
    ],
  },
  {
    role: "service-area-grid",
    blockType: "service-area-grid",
    pageFields: null,
    fields: [
      { name: "eyebrow", type: "text", required: false },
      { name: "headline", type: "string", required: false },
      { name: "subhead", type: "string", required: false },
      { name: "county", type: "string", required: false },
    ],
  },
];

const rowFor = (map: BlockMapRow[], role: string): BlockMapRow => {
  const row = map.find((entry) => entry.role === role);
  if (!row) throw new Error(`no row for ${role}`);
  return row;
};

test("golden: generated map equals the full hand-built 16-row map", () => {
  expect(buildBlockMap()).toEqual(EXPECTED_MAP);
});

test("golden: committed block-map.json equals the generated map", () => {
  const committed = JSON.parse(readFileSync(join(KIT_DIR, "block-map.json"), "utf8"));
  expect(committed).toEqual(EXPECTED_MAP);
});

test("shape rule: one row per contract role", () => {
  const map = buildBlockMap();
  expect(map.map((row) => row.role)).toEqual(SECTION_SHAPE_VOCABULARY.map((entry) => entry.role));
  expect(map).toHaveLength(16);
});

test("shape rule: hero is page field names with null blockType and defs in fields", () => {
  const hero = rowFor(buildBlockMap(), "hero");
  expect(hero.blockType).toBeNull();
  expect(hero.pageFields).toEqual([
    "heading",
    "content",
    "cta",
    "ctaText",
    "ctaHref",
    "subheadline",
    "body",
    "eyebrow",
    "formTitle",
    "submitLabel",
  ]);
  const pageFields = hero.pageFields ?? [];
  expect(hero.fields.map((field) => field.name)).toEqual(pageFields);
  const required = hero.fields.filter((field) => field.required).map((field) => field.name);
  expect(required).toEqual(["heading"]);
});

test("shape rule: X[] paths group into flat repeater fields, no blocks row anywhere", () => {
  const map = buildBlockMap();
  for (const row of map) {
    for (const field of row.fields) {
      // The body-prose row is the one sanctioned exception: conversion data
      // carries nested content units under the blocks key (the consumer
      // contract comp-section-body renders), proven end-to-end by the
      // crawl-compare chain. Every other row stays free of the name so the
      // reserved EmDash blocks concept never collides with a field slug.
      if (row.role !== "body-prose") expect(field.name).not.toBe("blocks");
      if (field.type === "repeater") {
        expect(field.items).toBeDefined();
        for (const item of field.items ?? []) {
          expect(item.type).not.toBe("repeater");
          if (!(row.role === "body-prose" && field.name === "blocks")) expect(item.name).not.toBe("shape");
          expect((item as { items?: unknown }).items).toBeUndefined();
        }
      }
    }
  }
  // faq keeps heading, items and the outro scalar.
  const faq = rowFor(map, "faq");
  expect(faq.fields.map((field) => field.name)).toEqual(["heading", "items", "outro"]);
  // body-prose prose units group under the items repeater.
  const prose = rowFor(map, "body-prose");
  const proseItems = prose.fields.find((field) => field.name === "items");
  expect(proseItems?.type).toBe("repeater");
  expect(proseItems?.items?.map((item) => item.name)).toEqual(["heading", "content"]);
});

test("shape rule: client-gallery photo asset leaves stay scalar strings, no _alt sibling", () => {
  const gallery = rowFor(buildBlockMap(), "client-gallery");
  const photos = gallery.fields.find((field) => field.name === "photos");
  expect(photos?.type).toBe("repeater");
  const names = photos?.items?.map((item) => item.name) ?? [];
  expect(names).toEqual(["heading", "caption", "src", "alt", "width", "height", "candidates"]);
  expect(photos?.items?.every((item) => item.type !== "image")).toBe(true);
  expect(names.some((name) => name.endsWith("_alt"))).toBe(false);
});

test("shape rule: repeater item text is Markdown", () => {
  const map = buildBlockMap();
  for (const [role, repeater, name] of [
    ["faq", "items", "answer"],
    ["process-steps", "steps", "content"],
    ["list-items", "items", "content"],
    ["body-prose", "items", "content"],
    ["testimonials", "items", "content"],
  ] as const) {
    const field = rowFor(map, role).fields.find((entry) => entry.name === repeater);
    const item = field?.items?.find((entry) => entry.name === name);
    if (!item) throw new Error(`${role}.${repeater} missing ${name}`);
    expect(item.type).toBe("text");
    expect(item.markdown).toBe(true);
  }
  // Scalar markdown leaves still flag too.
  const content = rowFor(map, "body-prose").fields.find((entry) => entry.name === "content");
  expect(content?.markdown).toBe(true);
});

test("shape rule: listing roles stay text-only — no repeaters, leaf drops applied", () => {
  const map = buildBlockMap();
  for (const role of ["related-links", "child-listing", "service-area-grid"]) {
    const row = rowFor(map, role);
    expect(row.fields.every((field) => field.type !== "repeater"), `${role} emits no repeater`)
      .toBe(true);
    expect(row.fields.every((field) => field.name !== "items" && field.name !== "groups"),
      `${role} emits no collection fields`).toBe(true);
  }
  const related = rowFor(map, "related-links").fields.map((field) => field.name);
  expect(related).not.toContain("href");
  const child = rowFor(map, "child-listing").fields.map((field) => field.name);
  expect(child).not.toContain("href");
  const grid = rowFor(map, "service-area-grid").fields.map((field) => field.name);
  expect(grid).not.toContain("links");
  // Listing text fields keep markdown and the items-required rule.
  for (const role of ["related-links", "child-listing"]) {
    const title = rowFor(map, role).fields.find((field) => field.name === "title");
    const content = rowFor(map, role).fields.find((field) => field.name === "content");
    expect(title?.required, `${role} title required`).toBe(true);
    expect(content?.required, `${role} content required`).toBe(true);
    expect(content?.markdown, `${role} content markdown`).toBe(true);
  }
});

test("shape rule: stats repeater marks every leaf required", () => {
  const repeater = rowFor(buildBlockMap(), "stats").fields.find((field) => field.type === "repeater");
  expect(repeater?.required, "stats repeater required").toBe(true);
  for (const item of repeater?.items ?? []) {
    expect(item.required, `stats item ${item.name} required`).toBe(true);
  }
});

test("labels: en and hr catalogs cover every blockType, field and sub-field slug", () => {
  const map = buildBlockMap();
  const slugs = new Set<string>();
  for (const row of map) {
    if (row.blockType !== null) slugs.add(row.blockType);
    for (const field of row.fields) {
      slugs.add(field.name);
      for (const item of field.items ?? []) slugs.add(item.name);
    }
  }
  const collectionKeys = new Set(["pages", "locations", "site", "kind", "page", "location", "site_name", "header", "footer", "logo", "kind-standard", "kind-landing"]);
  const catalogs: Record<string, string>[] = [];
  for (const lang of ["en", "hr"]) {
    const labels = JSON.parse(
      readFileSync(join(KIT_DIR, "labels", `${lang}.json`), "utf8"),
    ) as Record<string, string>;
    catalogs.push(labels);
    for (const [key, value] of Object.entries(labels)) {
      expect(typeof value).toBe("string");
      expect(slugs.has(key) || collectionKeys.has(key)).toBe(true);
    }
    for (const slug of slugs) {
      expect(labels[slug], `${lang}.json missing ${slug}`).toBeDefined();
    }
    for (const key of collectionKeys) {
      expect(labels[key], `${lang}.json missing ${key}`).toBeDefined();
    }
  }
  expect(Object.keys(catalogs[0] as Record<string, string>).sort()).toEqual(Object.keys(catalogs[1] as Record<string, string>).sort());
});
