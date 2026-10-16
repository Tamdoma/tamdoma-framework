// criterion-8 preload: deliberately breaks route-family classification so an
// SSR family is marked a collection. Spawned into the write-profile child via
// `bun --preload`, mocking scanRouteFamilies after computing the real result
// for the same project directory.
import { mock } from "bun:test";
import path from "node:path";

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const MODULE = path.resolve(HERE, "..", "..", "scripts", "lib", "route-families.ts");

const real = await import(MODULE);

mock.module(MODULE, () => ({
  ...real,
  scanRouteFamilies: (projectDir: string, compositionMapsDir: string, offerSlug: string | null) => {
    const scan = real.scanRouteFamilies(projectDir, compositionMapsDir, offerSlug);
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
