/**
 * design-render-path criterion 7: the rendered-review profile check derives
 * its designed-homepage expectation from the saved design (manifest font
 * roles), keeps profile expectations on inner pages, and leaves historical
 * sites untouched (plan D14).
 */

import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expectedDesignProfile } from "../scripts/verify-rendered-review";
import { fontStack } from "../../dev-render-satellite/templates/styles";

const roots: string[] = [];
afterAll(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

const PROFILE = {
  fonts: {
    heading: { family: "Inter" },
    body: { family: "Lato" },
  },
  spacingRem: { md: 1 },
  radiusRem: 0.5,
};

const writeDesign = (siteRoot: string, fonts: unknown[]): void => {
  const dir = join(siteRoot, "05-design-system", "homepage-design");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "manifest.json"),
    JSON.stringify({
      manifest_version: 1,
      revision: 1,
      direction: "fixture",
      palette: {},
      fonts,
      repairs_used: 0,
      acceptance: null,
    }),
  );
};

const makeSite = (): string => {
  const root = mkdtempSync(join(tmpdir(), "design-review-profile-"));
  roots.push(root);
  return root;
};

const DESIGN_FONTS = [
  {
    family: "Fraunces",
    role: "heading",
    fallback: "serif",
    source: "fontsource",
    version: "1",
    licence: "OFL-1.1",
    licence_path: "fonts/fraunces/LICENSE",
    files: [],
  },
  {
    family: "Display Sans",
    role: "body",
    fallback: "sans-serif",
    source: "fontsource",
    version: "1",
    licence: "OFL-1.1",
    licence_path: "fonts/display-sans/LICENSE",
    files: [],
  },
];

test("a designed homepage takes its expectation from the saved design", () => {
  const siteRoot = makeSite();
  writeDesign(siteRoot, DESIGN_FONTS);
  const expected = expectedDesignProfile(siteRoot, "/", PROFILE as never);
  // The expectation is the stack designStylesheet emits into
  // --design-font-<role>: the manifest family plus its own fallback
  // (review-B F1 — a serif design must not inherit the profile
  // sans-serif fallback).
  expect(expected.heading_family).toBe("'Fraunces', serif");
  expect(expected.body_family).toBe("'Display Sans', sans-serif");
  // the site stylesheet still emits --profile-* on the homepage, and the
  // design declares no spacing/radius axis (plan D14).
  expect(expected.spacing).toBe("1rem");
  expect(expected.radius).toBe("0.5rem");
});

test("inner pages of a designed site keep the drawn profile expectation", () => {
  const siteRoot = makeSite();
  writeDesign(siteRoot, DESIGN_FONTS);
  const expected = expectedDesignProfile(siteRoot, "/contact", PROFILE as never);
  expect(expected.heading_family).toBe(fontStack("Inter"));
  expect(expected.body_family).toBe(fontStack("Lato"));
});

test("a design declaring only a body face falls back to the profile heading", () => {
  const siteRoot = makeSite();
  writeDesign(siteRoot, DESIGN_FONTS.filter((f) => f.role === "body"));
  const expected = expectedDesignProfile(siteRoot, "/", PROFILE as never);
  expect(expected.heading_family).toBe(fontStack("Inter"));
  expect(expected.body_family).toBe("'Display Sans', sans-serif");
});

test("historical sites without a design keep the profile expectation", () => {
  const siteRoot = makeSite();
  const expected = expectedDesignProfile(siteRoot, "/", PROFILE as never);
  expect(expected.heading_family).toBe(fontStack("Inter"));
  expect(expected.body_family).toBe(fontStack("Lato"));
});
