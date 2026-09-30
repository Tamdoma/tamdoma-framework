import { expect, mock, test } from "bun:test";
import { readFile } from "fs/promises";

const calls: string[] = [];
const VALUES: Record<string, unknown> = {
  title: "Fixture Site",
  tagline: "A test site",
};

mock.module("emdash", () => ({
  getSiteSetting: async (key: string) => {
    calls.push(key);
    return VALUES[key];
  },
}));

const { EMDASH_SETTINGS_TAG, loadSiteSettings } = await import("../../kit/emdash/site-settings");

test("EMDASH_SETTINGS_TAG is the literal emdash:settings", () => {
  expect(EMDASH_SETTINGS_TAG).toBe("emdash:settings");
});

test("loadSiteSettings calls getSiteSetting once per key and tags the hint", async () => {
  calls.length = 0;
  const result = await loadSiteSettings(["title", "tagline"]);
  expect(calls).toEqual(["title", "tagline"]);
  expect(result.values).toEqual({ title: "Fixture Site", tagline: "A test site" });
  expect(result.cacheHint).toEqual({ tags: ["emdash:settings"] });
});

test("the module never calls the batch settings readers", async () => {
  const source = await readFile(
    new URL("../../kit/emdash/site-settings.ts", import.meta.url),
    "utf8",
  );
  expect(source).not.toMatch(/getSiteSettings\(/);
  expect(source).not.toMatch(/getSiteSettingsWithCacheHint\(/);
});
