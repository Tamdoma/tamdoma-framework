import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadMergedBlockMap, mapSectionsToSchema, type BlockMapRow, type LabelCatalog } from "../../scripts/lib/block-mapping";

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
  expect(plan.collection.supports).toEqual(["seo", "revisions", "drafts"]);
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

// ---- loadMergedBlockMap: kit rows plus <composition-maps>/block-map.project.json ----

const KIT_ROWS: BlockMapRow[] = JSON.parse(
  readFileSync(join(import.meta.dir, "..", "..", "..", "dev-build-astro", "kit", "emdash", "block-map.json"), "utf8"),
) as BlockMapRow[];

const PROMO_ROW: BlockMapRow = {
  role: "promo-banner",
  blockType: "promo-banner",
  pageFields: null,
  fields: [{ name: "heading", type: "text", required: true }],
};

async function mapsDir(rows: BlockMapRow[] | null): Promise<string> {
  const { mkdtemp, writeFile } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const dir: string = await mkdtemp(join(tmpdir(), "block-maps-"));
  if (rows !== null) await writeFile(join(dir, "block-map.project.json"), JSON.stringify(rows));
  return dir;
}

async function loaderError(rows: BlockMapRow[] | Record<string, unknown>[]): Promise<{ code: string | null; detail: string }> {
  const dir: string = await mapsDir(rows as BlockMapRow[]);
  try {
    loadMergedBlockMap(dir);
  } catch (error: unknown) {
    const err = error as { code?: string; message?: string };
    const message = typeof err.message === "string" ? err.message : String(error);
    return { code: typeof err.code === "string" ? err.code : null, detail: message };
  }
  return { code: null, detail: "no error" };
}

test("merged block map keeps kit rows and appends project rows", async function (): Promise<void> {
  const dir: string = await mapsDir([PROMO_ROW]);
  const merged: BlockMapRow[] = loadMergedBlockMap(dir);
  expect(merged.length).toBe(KIT_ROWS.length + 1);
  expect(merged.map(function (row: BlockMapRow): string { return row.role; })).toContain("promo-banner");
  expect(merged.slice(0, KIT_ROWS.length)).toEqual(KIT_ROWS);
});

test("missing project rows file returns the kit rows", async function (): Promise<void> {
  const merged: BlockMapRow[] = loadMergedBlockMap(await mapsDir(null));
  expect(merged).toEqual(KIT_ROWS);
});

test("project row reusing a kit role is refused", async function (): Promise<void> {
  const error = await loaderError([{ ...PROMO_ROW, role: "faq" }]);
  expect(error.code).toBe("BLOCK_MAP_INVALID");
  expect(error.detail).toContain("block-map.project.json");
  expect(error.detail).toContain("faq");
  expect(error.detail).toContain("block-map.json");
});

test("project block type colliding with a kit slug is refused", async function (): Promise<void> {
  const error = await loaderError([{ ...PROMO_ROW, blockType: "body-prose" }]);
  expect(error.code).toBe("BLOCK_MAP_INVALID");
  expect(error.detail).toContain("block-map.project.json");
  expect(error.detail).toContain("body-prose");
  expect(error.detail).toContain("body_prose");
});

test("an invalid project blockType slug is refused", async function (): Promise<void> {
  const error = await loaderError([{ ...PROMO_ROW, blockType: "Promo Banner" }]);
  expect(error.code).toBe("BLOCK_MAP_INVALID");
  expect(error.detail).toContain("Promo Banner");
});

test("two project rows colliding after toSchemaSlug are refused", async function (): Promise<void> {
  const error = await loaderError([
    { ...PROMO_ROW, role: "promo-a", blockType: "promo-a" },
    { ...PROMO_ROW, role: "promo-b", blockType: "promo_a" },
  ]);
  expect(error.code).toBe("BLOCK_MAP_INVALID");
  expect(error.detail).toContain("promo-b");
  expect(error.detail).toContain("promo-a");
});

test("duplicate project roles are refused", async function (): Promise<void> {
  const error = await loaderError([PROMO_ROW, { ...PROMO_ROW, blockType: "other-banner" }]);
  expect(error.code).toBe("BLOCK_MAP_INVALID");
  expect(error.detail).toContain("promo-banner");
});

test("a row missing the BlockMapRow shape is refused", async function (): Promise<void> {
  const error = await loaderError([{ role: "promo-banner" } as Record<string, unknown>]);
  expect(error.code).toBe("BLOCK_MAP_INVALID");
  expect(error.detail).toContain("promo-banner");
});

test("a project row with a null blockType is refused", async function (): Promise<void> {
  const error = await loaderError([{ ...PROMO_ROW, blockType: null }]);
  expect(error.code).toBe("BLOCK_MAP_INVALID");
  expect(error.detail).toContain("blockType");
});
