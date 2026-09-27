import { expect, test } from "bun:test";
import { readFile, writeFile } from "fs/promises";
import { isSemanticCarrierToken } from "../../_shared/schemas/semantic-carrier-contract";
import { validateStaticSemanticCarrier } from "../../test-audit-satellite-network/scripts/contrast-core";
import { hashCssClasses } from "../scripts/hash-css-classes";
import { runPipeline } from "../scripts/run-pipeline";
import { verifyPostAnonymization } from "../scripts/verify-post-anonymization";
import { buildCarrierDistFixture } from "./_fixtures/build-dist-fixture";

test("carrier tokens are reserved from the rename mapping and the class ledger", async () => {
  const fixture = await buildCarrierDistFixture("carrier-reservation", "seed-carrier");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8"));
  const result = await hashCssClasses(fixture.distPath, "seed-carrier", config, false, "carrier-reservation");

  expect(Object.keys(result.mapping).filter(isSemanticCarrierToken)).toEqual([]);
  expect(result.classTokenSnapshot.filter(isSemanticCarrierToken)).toEqual([]);
  expect(result.counts.class_tokens_mapped).toBe(result.classTokenSnapshot.length);
  expect(result.mapping["bg-red"]).toBeDefined();
  expect(result.mapping["card"]).toBeDefined();
  expect(new Set(Object.values(result.mapping)).size).toBe(Object.keys(result.mapping).length);
});

test("carriers survive anonymization in html, css, svg and inline scripts while non-carriers are hashed", async () => {
  const fixture = await buildCarrierDistFixture("carrier-survival", "seed-carrier-survival");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8"));
  const result = await hashCssClasses(fixture.distPath, "seed-carrier-survival", config, false, "carrier-survival");

  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  const css = await readFile(`${fixture.distPath}/_astro/style.abc123.css`, "utf8");

  expect(html).toContain("bg-surface-base");
  expect(html).toContain("text-role-heading");
  // #59: an inadmissible surface carrier repairs onto the closed role set;
  // other semantic carriers outside the closed roles still pass through.
  expect(html).toContain('class="bg-surface-base text-role-custom"');
  expect(html).not.toContain("bg-surface-unknown");
  expect(html).not.toContain("bg-red");
  expect(html).toContain(`class="${result.mapping.icon} bg-surface-elevated"`);
  expect(html).toContain(`setAttribute("class", "bg-surface-base ${result.mapping.card}")`);
  expect(css).toContain(".bg-surface-base");
  expect(css).not.toContain(".bg-red{");
});

test("the verifier exempts reserved carriers and still rejects unhashed primitives", async () => {
  const fixture = await buildCarrierDistFixture("carrier-verify", "seed-carrier-verify");
  await runPipeline(fixture.handoffPath);
  await verifyPostAnonymization(fixture.distPath, {
    artifactRoot: `${fixture.root}/07-build`,
    ledgerPath: fixture.ledgerPath,
  });

  const html = await readFile(`${fixture.distPath}/index.html`, "utf8");
  expect(html).toContain("bg-surface-card");

  await writeFile(`${fixture.distPath}/index.html`, html.replace("<main ", "<main class=\"bg-red\" "));
  await expect(
    verifyPostAnonymization(fixture.distPath, { artifactRoot: `${fixture.root}/07-build`, ledgerPath: fixture.ledgerPath })
  ).rejects.toThrow("VERIFY_FAILED");
});

test("the anonymized carrier-bearing dist reaches a measured static carrier verdict", async () => {
  const fixture = await buildCarrierDistFixture("carrier-audit", "seed-carrier-audit");
  const config = JSON.parse(await readFile(fixture.configPath, "utf8"));
  await hashCssClasses(fixture.distPath, "seed-carrier-audit", config, false, "carrier-audit");

  const anonymized = await readFile(`${fixture.distPath}/audit-page.html`, "utf8");
  expect(validateStaticSemanticCarrier(anonymized)).toEqual([]);

  const unknown = await readFile(`${fixture.distPath}/index.html`, "utf8");
  expect(validateStaticSemanticCarrier(unknown).length).toBeGreaterThan(0);
});
