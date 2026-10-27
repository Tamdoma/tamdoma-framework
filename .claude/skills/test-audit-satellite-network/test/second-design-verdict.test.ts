import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseVarietyFindings, type VarietyFindings } from "../../_shared/libraries/satellite-review-records";
import { parseSitePackage, type SitePackage } from "../../_shared/libraries/site-design";
import { mergeVarietyFindings } from "../scripts/verify-rendered-review";

test("a repeated planted verdict blocks the repaired site without repairing its unused peer", () => {
  const chain: string = join(import.meta.dir, "../../../workspaces/seo/satellite-network/test/fixture-network/homepage-chain");
  const findings: VarietyFindings = parseVarietyFindings(JSON.parse(readFileSync(join(chain, "review/negative/variety-findings.json"), "utf8")));
  const sites: ReadonlyMap<string, SitePackage> = new Map([
    ["site-1", parseSitePackage(readFileSync(join(chain, "site-packages/site-1/manifest.json"), "utf8"))],
    ["site-2", parseSitePackage(readFileSync(join(chain, "site-packages/site-2-repair/manifest.json"), "utf8"))],
  ]);
  const result: ReturnType<typeof mergeVarietyFindings> = mergeVarietyFindings(findings, sites, new Map<string, string[]>());
  expect(result.requests.size).toBe(0);
  expect(result.blocked.map((row) => row.site)).toEqual(["site-2"]);
});
