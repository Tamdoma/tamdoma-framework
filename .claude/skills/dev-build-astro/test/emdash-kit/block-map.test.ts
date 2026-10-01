import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SECTION_SHAPE_VOCABULARY } from "../../../_shared/schemas/section-shape-contract";
import { buildBlockMap, type BlockMapRow } from "../../scripts/generate-emdash-block-map";

const KIT_DIR = join(import.meta.dir, "..", "..", "kit", "emdash");

const EXPECTED_MAP: BlockMapRow[] = [
  {
    role: "body-prose",
    blockType: "body-prose",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "body", type: "text", required: false, markdown: true },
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
    role: "list-items",
    blockType: "list-items",
    pageFields: null,
    fields: [
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "title", type: "string", required: false },
          { name: "description", type: "text", required: false, markdown: true },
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
    role: "section-intro",
    blockType: "section-intro",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "body", type: "text", required: false, markdown: true },
      {
        name: "blocks",
        type: "repeater",
        required: false,
        items: [
          { name: "content", type: "text", required: false, markdown: true },
          { name: "shape", type: "string", required: false },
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
    role: "process-steps",
    blockType: "process-steps",
    pageFields: null,
    fields: [
      {
        name: "steps",
        type: "repeater",
        required: false,
        items: [
          { name: "step", type: "string", required: false },
          { name: "title", type: "string", required: false },
          { name: "description", type: "text", required: false, markdown: true },
        ],
      },
    ],
  },
  {
    role: "cta",
    blockType: "cta",
    pageFields: null,
    fields: [
      { name: "headline", type: "string", required: false },
      { name: "body", type: "text", required: false, markdown: true },
      { name: "ctaText", type: "string", required: true },
      { name: "ctaHref", type: "string", required: true },
    ],
  },
  {
    role: "related-links",
    blockType: "related-links",
    pageFields: null,
    fields: [{ name: "label", type: "string", required: true }],
  },
  {
    role: "child-listing",
    blockType: "child-listing",
    pageFields: null,
    fields: [
      { name: "title", type: "string", required: true },
      { name: "description", type: "text", required: true, markdown: true },
      { name: "disclaimer", type: "text", required: false },
    ],
  },
  {
    role: "client-gallery",
    blockType: "client-gallery",
    pageFields: null,
    fields: [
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
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "title", type: "string", required: false },
          { name: "description", type: "text", required: false, markdown: true },
        ],
      },
      {
        name: "blocks",
        type: "repeater",
        required: false,
        items: [
          { name: "content", type: "text", required: false, markdown: true },
          { name: "shape", type: "string", required: false },
        ],
      },
      { name: "disclaimer", type: "text", required: false },
    ],
  },
  {
    role: "service-area-grid",
    blockType: "service-area-grid",
    pageFields: null,
    fields: [{ name: "county", type: "string", required: false }],
  },
  {
    role: "hero",
    blockType: null,
    pageFields: ["eyebrow", "heading", "subheadline", "body", "ctaText", "ctaHref"],
    fields: [
      { name: "eyebrow", type: "text", required: true },
      { name: "heading", type: "text", required: true },
      { name: "subheadline", type: "text", required: true },
      { name: "body", type: "text", required: false, markdown: true },
      { name: "ctaText", type: "string", required: false },
      { name: "ctaHref", type: "string", required: false },
    ],
  },
];

const rowFor = (map: BlockMapRow[], role: string): BlockMapRow => {
  const row = map.find((entry) => entry.role === role);
  if (!row) throw new Error(`no row for ${role}`);
  return row;
};

test("golden: generated map equals the full hand-built 13-row map", () => {
  expect(buildBlockMap()).toEqual(EXPECTED_MAP);
});

test("golden: committed block-map.json equals the generated map", () => {
  const committed = JSON.parse(readFileSync(join(KIT_DIR, "block-map.json"), "utf8"));
  expect(committed).toEqual(EXPECTED_MAP);
});

test("shape rule: one row per contract role", () => {
  const map = buildBlockMap();
  expect(map.map((row) => row.role)).toEqual(SECTION_SHAPE_VOCABULARY.map((entry) => entry.role));
  expect(map).toHaveLength(13);
});

test("shape rule: hero is page field names with null blockType and defs in fields", () => {
  const hero = rowFor(buildBlockMap(), "hero");
  expect(hero.blockType).toBeNull();
  expect(hero.pageFields).toEqual(["eyebrow", "heading", "subheadline", "body", "ctaText", "ctaHref"]);
  const pageFields = hero.pageFields ?? [];
  expect(hero.fields.map((field) => field.name)).toEqual(pageFields);
  const required = hero.fields.filter((field) => field.required).map((field) => field.name);
  expect(required).toEqual(["eyebrow", "heading", "subheadline"]);
});

test("shape rule: X[] paths group into flat repeater fields, shape-only groups omitted", () => {
  const map = buildBlockMap();
  for (const row of map) {
    for (const field of row.fields) {
      if (field.type === "repeater") {
        expect(field.items).toBeDefined();
        for (const item of field.items ?? []) {
          expect(item.type).not.toBe("repeater");
          expect((item as { items?: unknown }).items).toBeUndefined();
        }
      }
    }
  }
  // faq's blocks[] group is shape-only -> omitted; body-prose keeps shape.
  const faq = rowFor(map, "faq");
  expect(faq.fields.map((field) => field.name)).toEqual(["heading", "items"]);
  const prose = rowFor(map, "body-prose");
  const proseBlocks = prose.fields.find((field) => field.name === "blocks");
  expect(proseBlocks?.items?.map((item) => item.name)).toEqual(["heading", "content", "shape"]);
  const hero = rowFor(map, "hero");
  expect(hero.fields.some((field) => field.type === "repeater")).toBe(false);
});

test("shape rule: image fields gain an _alt string sibling, inside repeaters too", () => {
  const gallery = rowFor(buildBlockMap(), "client-gallery");
  const images = gallery.fields.find((field) => field.name === "images");
  expect(images?.type).toBe("repeater");
  const names = images?.items?.map((item) => item.name) ?? [];
  const imageIndex = names.indexOf("media_path");
  expect(images?.items?.[imageIndex].type).toBe("image");
  expect(names[imageIndex + 1]).toBe("media_path_alt");
  expect(images?.items?.[imageIndex + 1].type).toBe("string");
});

test("shape rule: repeater item text is Markdown", () => {
  const map = buildBlockMap();
  for (const [role, repeater, name] of [
    ["faq", "items", "answer"],
    ["process-steps", "steps", "description"],
    ["list-items", "items", "description"],
    ["body-prose", "blocks", "content"],
    ["client-gallery", "items", "description"],
  ] as const) {
    const field = rowFor(map, role).fields.find((entry) => entry.name === repeater);
    const item = field?.items?.find((entry) => entry.name === name);
    if (!item) throw new Error(`${role}.${repeater} missing ${name}`);
    expect(item.type).toBe("text");
    expect(item.markdown).toBe(true);
  }
  // Scalar markdown leaves still flag too.
  const body = rowFor(map, "body-prose").fields.find((entry) => entry.name === "body");
  expect(body?.markdown).toBe(true);
});

test("shape rule: listing roles keep text-only rows with href/links leaves dropped", () => {
  const map = buildBlockMap();
  for (const role of ["related-links", "child-listing", "service-area-grid"]) {
    const row = rowFor(map, role);
    for (const field of row.fields) {
      expect(["text", "string"]).toContain(field.type);
      expect(field.name.endsWith("href")).toBe(false);
      expect(field.name.endsWith("links")).toBe(false);
    }
  }
  expect(rowFor(map, "related-links").fields.map((field) => field.name)).toEqual(["label"]);
  expect(rowFor(map, "service-area-grid").fields.map((field) => field.name)).toEqual(["county"]);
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
  const collectionKeys = new Set(["pages", "locations", "site", "kind", "page", "location", "site_name", "header", "footer", "logo"]);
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
