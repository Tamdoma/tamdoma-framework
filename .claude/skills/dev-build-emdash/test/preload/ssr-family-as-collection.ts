// criterion-8 preload: deliberately breaks route-family classification so an
// SSR family is marked a collection. Spawned into the write-profile child via
// `bun --preload`, mocking scanRouteFamilies after computing the real result
// for the same project directory.
import { mock } from "bun:test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));
const MODULE = path.resolve(HERE, "..", "..", "scripts", "lib", "route-families.ts");

const real = await import(MODULE);
// Snapshot before mocking: the namespace binding resolves to the mock after
// mock.module, so calling real.scanRouteFamilies inside the mock recurses.
const realScan = real.scanRouteFamilies;

mock.module(MODULE, () => ({
  ...real,
  scanRouteFamilies: (projectDir: string, compositionMapsDir: string, offerSlug: string | null) => {
    const scan = realScan(projectDir, compositionMapsDir, offerSlug);
    for (const family of scan.families) {
      if (family.kind === "kept_ssr") {
        family.kind = "collection";
        scan.converterWrites.add(family.route);
        scan.skipDataImports.add(family.route);
        scan.findings = scan.findings.filter((f: { path: string }) => f.path !== family.route);
      }
    }
    return scan;
  },
}));
