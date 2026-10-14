import {
  PriorDisavowError,
  parseFlags,
  priorDisavowDir,
  recordPriorUpload,
} from "./lib/prior-disavow.ts";

// record-prior-upload.ts --manifest <manifest_path>
// On operator-confirmed upload, copies the run's disavow-cumulative.txt to the
// fixed place seo/<slug>/disavow/prior.txt and stamps prior.yaml
// {status: uploaded, source: "backlink-pulls/<run_id>", date: <today>}.
// A missing cumulative file halts missing-cumulative and writes nothing.

const main = (): void => {
  const flags = parseFlags(process.argv.slice(2), ["--manifest"]);
  const manifest = flags.get("--manifest");
  if (manifest === undefined) throw new PriorDisavowError("usage", "required: --manifest <path>");
  const dir = priorDisavowDir(manifest);
  const meta = recordPriorUpload(manifest);
  process.stdout.write(`${JSON.stringify({ status: "ok", place: dir, ...meta })}\n`);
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
