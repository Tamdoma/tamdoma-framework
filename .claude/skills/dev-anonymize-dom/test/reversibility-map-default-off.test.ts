import { expect, test } from "bun:test";
import { stat } from "fs/promises";
import { runPipeline } from "../scripts/run-pipeline";
import { buildDistFixture } from "./_fixtures/build-dist-fixture";

const exists = async (path: string): Promise<boolean> => stat(path).then(() => true).catch(() => false);

test("reversibility map is off by default and opt-in carries deploy warning", async () => {
  const off = await buildDistFixture("map-off", "seed-map-off");
  await runPipeline(off.handoffPath);
  expect(await exists(`${off.root}/07-build/class-name-map.json`)).toBe(false);
  const on = await buildDistFixture("map-on", "seed-map-on", { reversibility_map_emit: true });
  await runPipeline(on.handoffPath);
  expect(await Bun.file(`${on.root}/07-build/class-name-map.json`).text()).toContain("DO NOT DEPLOY");
});
