import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { BlockMapRow } from "../../scripts/lib/block-mapping";
import { CodedError } from "../../scripts/lib/offer-content";
import { addRegistryEntries, assertComponentFiles, offerRegistryEntries } from "../../scripts/lib/offer-registry";

const REGISTRY = `import type { Component } from 'astro';
import CompHero from '../components/comp-hero.astro';
import CompSectionBody from '../components/comp-section-body.astro';

export default {
  body_prose: CompSectionBody,
  spring_sale_body_prose: CompSectionBody,
  hero: CompHero,
} satisfies Record<string, Component>;
`;

const codeOf = (run: () => unknown): string => {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof CodedError) return error.code;
    throw error;
  }
  throw new Error("expected a CodedError, the call succeeded");
};

const row = (role: string, blockType: string | null): BlockMapRow => ({ role, blockType, pageFields: null, fields: [] });
const rows = new Map([
  ["hero", row("hero", null)],
  ["body-prose", row("body-prose", "body_prose")],
  ["client-gallery", row("client-gallery", "client_gallery")],
]);
const sections = [
  { shape: "hero", component: "comp-hero" },
  { shape: "body-prose", component: "comp-section-body" },
  { shape: "client-gallery", component: "comp-section-gallery" },
];

test("entries are <schema slug>_<block type> per non-hero section", () => {
  const entries = offerRegistryEntries({ offerSlug: "autumn-promo", sections, rows, file: "custom/autumn-promo.json" });
  expect([...entries]).toEqual([
    ["autumn_promo_body_prose", "comp-section-body"],
    ["autumn_promo_client_gallery", "comp-section-gallery"],
  ]);
});

test("a section without a component is BLOCK_RENDERER_MISSING", () => {
  expect(codeOf(() => offerRegistryEntries({ offerSlug: "a", sections: [{ shape: "body-prose" }], rows, file: "f" }))).toBe("BLOCK_RENDERER_MISSING");
});

test("new keys and a new import are added, existing keys and imports stay byte for byte", () => {
  const entries = new Map([
    ["autumn_promo_body_prose", "comp-section-body"],
    ["autumn_promo_client_gallery", "comp-section-gallery"],
  ]);
  const out = addRegistryEntries(REGISTRY, entries, new Set(["body_prose", "spring_sale_body_prose", "hero"]));
  expect(out).toBe(
    REGISTRY.replace(
      "import CompSectionBody from '../components/comp-section-body.astro';",
      "import CompSectionBody from '../components/comp-section-body.astro';\nimport CompSectionGallery from '../components/comp-section-gallery.astro';",
    ).replace("} satisfies", "  autumn_promo_body_prose: CompSectionBody,\n  autumn_promo_client_gallery: CompSectionGallery,\n} satisfies"),
  );
});

test("a second run adds nothing", () => {
  const entries = new Map([["autumn_promo_body_prose", "comp-section-body"]]);
  const once = addRegistryEntries(REGISTRY, entries, new Set(["body_prose"]));
  expect(addRegistryEntries(once, entries, new Set(["body_prose", "autumn_promo_body_prose"]))).toBe(once);
  expect(once.split("autumn_promo_body_prose:").length - 1).toBe(1);
});

test("a registry without the closing line is REGISTRY_ANCHOR_MISSING", () => {
  expect(codeOf(() => addRegistryEntries("export default {};\n", new Map([["k", "comp-x"]]), new Set()))).toBe("REGISTRY_ANCHOR_MISSING");
});

test("a missing component file is BLOCK_RENDERER_MISSING", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "offer-registry-"));
  try {
    mkdirSync(path.join(dir, "src", "components"), { recursive: true });
    writeFileSync(path.join(dir, "src", "components", "comp-section-body.astro"), "");
    expect(() => assertComponentFiles(dir, new Map([["k", "comp-section-body"]]))).not.toThrow();
    expect(codeOf(() => assertComponentFiles(dir, new Map([["k", "comp-section-gallery"]])))).toBe("BLOCK_RENDERER_MISSING");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
