import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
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
      {
        name: "items",
        type: "repeater",
        required: true,
        items: [
          { name: "title", type: "string", required: false },
          { name: "content", type: "text", required: false, markdown: true },
          { name: "href", type: "string", required: true },
          { name: "label", type: "string", required: false },
          { name: "id", type: "string", required: false },
          { name: "slug", type: "string", required: false },
          { name: "isFeatured", type: "boolean", required: false },
        ],
      },
    ],
  },
  {
    role: "child-listing",
    blockType: "child-listing",
    pageFields: null,
    fields: [
      { name: "heading", type: "text", required: false },
      { name: "intro", type: "text", required: false, markdown: true },
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "title", type: "string", required: false },
          { name: "content", type: "text", required: false, markdown: true },
          { name: "href", type: "string", required: false },
        ],
      },
      { name: "outro", type: "text", required: false, markdown: true },
      {
        name: "groups",
        type: "repeater",
        required: false,
        items: [
          { name: "title", type: "string", required: false },
          { name: "content", type: "text", required: false, markdown: true },
          { name: "href", type: "string", required: false },
          { name: "heading", type: "text", required: false },
        ],
      },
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
      {
        name: "items",
        type: "repeater",
        required: false,
        items: [
          { name: "title", type: "string", required: false },
          { name: "href", type: "string", required: false },
          { name: "county", type: "string", required: false },
          { name: "links", type: "string", required: false },
        ],
      },
    ],
  },
];

test("golden: generated map equals the full hand-built 16-row map", () => {
  expect(buildBlockMap()).toEqual(EXPECTED_MAP);
});

test("golden: committed block-map.json equals the generated map", () => {
  const committed = JSON.parse(readFileSync(join(KIT_DIR, "block-map.json"), "utf8"));
  expect(committed).toEqual(EXPECTED_MAP);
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
