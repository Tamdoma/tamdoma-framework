import { PriorDisavowError, parseFlags, priorDisavowDir, readPriorPlace } from "./lib/prior-disavow.ts";

// resolve-prior-disavow.ts --manifest <manifest_path>
// Prints one JSON line describing the fixed prior place seo/<slug>/disavow/:
//   {"state":"absent"|"none","place":<dir>}
//   {"state":"present","place":<dir>,"prior_file":<path>,"status","source","date"}
// A malformed prior.yaml halts prior-meta-malformed; a txt-only place reports
// present and lets the builder surface prior-meta-malformed.

const main = (): void => {
  const flags = parseFlags(process.argv.slice(2), ["--manifest"]);
  const manifest = flags.get("--manifest");
  if (manifest === undefined) throw new PriorDisavowError("usage", "required: --manifest <path>");
  const place = readPriorPlace(priorDisavowDir(manifest));
  const result: Record<string, unknown> = { state: place.state, place: place.dir };
  if (place.state !== "absent" && place.meta !== null) {
    if (place.state === "present") result.prior_file = place.priorFile;
    result.status = place.meta.status;
    result.source = place.meta.source;
    result.date = place.meta.date;
  }
  process.stdout.write(`${JSON.stringify(result)}\n`);
};

try {
  main();
} catch (error) {
  if (error instanceof PriorDisavowError) {
    process.stderr.write(`HALT: ${error.message}\n`);
    process.exit(1);
  }
  throw error;
}
