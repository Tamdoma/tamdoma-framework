import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { assertLogoContrast, contrastRatio, primarySvgFill } from "../scripts/lib/contrast";

const HERE = import.meta.dir;
const NEG = path.join(HERE, "negative", "logo-contrast-low");

test("black on white is 21", function (): void {
  expect(contrastRatio("#000000", "#ffffff")).toBe(21);
  expect(contrastRatio("#ffffff", "#000000")).toBe(21);
  expect(contrastRatio("rgb(0, 0, 0)", "rgb(255, 255, 255)")).toBe(21);
});

test("mid gray on white pins 4.48", function (): void {
  expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
});

test("oklch anchors match hex anchors", function (): void {
  expect(contrastRatio("#000000", "oklch(1 0 0)")).toBe(21);
  expect(contrastRatio("oklch(0 0 0)", "#ffffff")).toBe(21);
  // Live admin header serializes as oklch; Chrome canvas reads it back as
  // rgb(251,251,251), so the ratio must match #fbfbfb within rounding.
  expect(contrastRatio("#111111", "oklch(0.9875 0 0)")).toBeCloseTo(
    contrastRatio("#111111", "#fbfbfb"),
    2,
  );
});

test("identical colors are exactly 1", function (): void {
  expect(contrastRatio("#123456", "#123456")).toBe(1);
});

test("throw boundary: below min throws, at min passes", function (): void {
  expect(() => assertLogoContrast("#123456", "#123456", 1.01)).toThrow("LOGO_CONTRAST_LOW");
  expect(() => assertLogoContrast("#123456", "#123456", 1)).not.toThrow();
  expect(() => assertLogoContrast("#bbbbbb", "#ffffff", 3)).toThrow("LOGO_CONTRAST_LOW");
  expect(() => assertLogoContrast("#000000", "#ffffff", 3)).not.toThrow();
});

test("bad colors and fill-less svg throw coded errors", function (): void {
  expect(() => contrastRatio("not-a-color", "#ffffff")).toThrow("CONTRAST_BAD_COLOR");
  expect(() => primarySvgFill("<svg></svg>")).toThrow("SVG_FILL_MISSING");
});

test("primarySvgFill takes the first fill, normalized", function (): void {
  const svg = readFileSync(path.join(HERE, "fixture", "public", "images", "brand", "logo.svg"), "utf8");
  expect(primarySvgFill(svg)).toBe("#111111");
});

test("low-contrast-logo fixture fails LOGO_CONTRAST_LOW", function (): void {
  const colors = JSON.parse(readFileSync(path.join(NEG, "colors.json"), "utf8")) as {
    logoColor: string;
    headerBg: string;
    min: number;
  };
  // The e2e hardcodes the same minimum; the two cannot drift apart.
  expect(colors.min).toBe(3);
  // The overlay logo file and the pinned colors cannot drift apart.
  const svg = readFileSync(path.join(NEG, "files", "public", "images", "brand", "logo.svg"), "utf8");
  expect(primarySvgFill(svg)).toBe(colors.logoColor);
  expect(() => assertLogoContrast(colors.logoColor, colors.headerBg, colors.min)).toThrow(
    "LOGO_CONTRAST_LOW",
  );
  // The shipped logo passes the same check against the same header.
  const shipped = readFileSync(path.join(HERE, "fixture", "public", "images", "brand", "logo.svg"), "utf8");
  expect(() => assertLogoContrast(primarySvgFill(shipped), colors.headerBg, colors.min)).not.toThrow();
});
