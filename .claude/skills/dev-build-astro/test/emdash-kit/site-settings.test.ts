import { expect, mock, test } from "bun:test";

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

const { loadSiteSettings } = await import("../../kit/emdash/site-settings");

test("loadSiteSettings calls getSiteSetting once per key and tags the hint", async () => {
  calls.length = 0;
  const result = await loadSiteSettings(["title", "tagline"]);
  expect(calls).toEqual(["title", "tagline"]);
  expect(result.values).toEqual({ title: "Fixture Site", tagline: "A test site" });
  expect(result.cacheHint).toEqual({ tags: ["emdash:settings"] });
});
