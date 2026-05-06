import { expect, test } from "bun:test";
import { stat } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

const exists = async (path: string): Promise<boolean> => stat(path).then(() => true).catch(() => false);

test("non anonymizer setup errors bubble without failure artifact", async () => {
  const fixture = await buildDistFixture("programming-error", "seed-programming");
  await Bun.write(fixture.configPath, "{");
  await expect(runPipeline(fixture.handoffPath)).rejects.toThrow();
  expect(await exists(`${fixture.root}/07-build/anonymizer-failure.json`)).toBe(false);
});
