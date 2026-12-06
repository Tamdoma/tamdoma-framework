import { expect, test } from "bun:test";
import { extractHtmlLang, humanizeLabel, loadLabelCatalog, loadLabelsForHtml, normalizeLang, resolveLabel } from "../../scripts/lib/labels";

test("croatian lookup returns croatian labels", function (): void {
  const catalog = loadLabelCatalog("hr");
  expect(catalog["body-prose"]).toBe("Glavni tekst");
  expect(catalog["heading"]).toBe("Naslov");
});

test("missing language falls back to english", function (): void {
  const catalog = loadLabelCatalog("de");
  expect(catalog["body-prose"]).toBe("Body prose");
  expect(catalog["heading"]).toBe("Heading");
});

test("html lang selects the catalog with en fallback", function (): void {
  const hr = loadLabelsForHtml('<html lang="hr"><head></head><body></body></html>');
  expect(hr["body-prose"]).toBe("Glavni tekst");
  const missing = loadLabelsForHtml("<html><head></head><body></body></html>");
  expect(missing["body-prose"]).toBe("Body prose");
});

test("extractHtmlLang reads the lang attribute", function (): void {
  expect(extractHtmlLang('<html lang="hr">')).toBe("hr");
  expect(extractHtmlLang("<html>")).toBeNull();
  expect(extractHtmlLang('<HTML LANG="en-US">')).toBe("en-US");
});

test("normalizeLang strips region and defaults to en", function (): void {
  expect(normalizeLang("hr-HR")).toBe("hr");
  expect(normalizeLang(null)).toBe("en");
  expect(normalizeLang("")).toBe("en");
  expect(normalizeLang("EN_us")).toBe("en");
});

test("resolveLabel prefers catalog then humanized fallback", function (): void {
  expect(resolveLabel({ a: "A label" }, "a")).toBe("A label");
  expect(resolveLabel({}, "spring-sale")).toBe("Spring Sale");
  expect(resolveLabel({}, "ctaText", "Custom")).toBe("Custom");
});

test("humanizeLabel handles hyphens underscores and camel", function (): void {
  expect(humanizeLabel("spring-sale")).toBe("Spring Sale");
  expect(humanizeLabel("media_path")).toBe("Media Path");
  expect(humanizeLabel("pages")).toBe("Pages");
});
