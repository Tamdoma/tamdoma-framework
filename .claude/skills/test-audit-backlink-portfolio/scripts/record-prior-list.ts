import { PriorDisavowError, parseFlags, priorDisavowDir, writePriorList } from "./lib/prior-disavow.ts";

// record-prior-list.ts --manifest <manifest_path>
//   --status uploaded|draft-not-submitted|none [--file <path>]
//   --source <s> --date <iso>
// Records the operator's once-asked answer at the fixed place
// seo/<slug>/disavow/: non-none statuses copy --file to prior.txt; none writes
// prior.yaml only and removes a stale prior.txt. A non-none status without a
// readable --file writes nothing.

const main = (): void => {
  const flags = parseFlags(process.argv.slice(2), ["--manifest", "--status", "--file", "--source", "--date"]);
  const manifest = flags.get("--manifest");
  const status = flags.get("--status");
  const source = flags.get("--source");
  const date = flags.get("--date");
  if (manifest === undefined || status === undefined || source === undefined || date === undefined) {
    throw new PriorDisavowError(
      "usage",
      "required: --manifest <path> --status <status> --source <s> --date <iso>",
    );
  }
  const dir = priorDisavowDir(manifest);
  const meta = writePriorList(dir, { status, source, date, file: flags.get("--file") });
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
