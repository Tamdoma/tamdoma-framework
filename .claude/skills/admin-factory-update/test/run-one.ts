#!/usr/bin/env bun
// Child worker for run-fixtures.ts: imports each fixture module named in
// argv[2:] in sequence, translating every outcome into a machine-readable
// verdict line on stdout (FIXTURE-PASS / FIXTURE-SKIP / FIXTURE-FAIL plus
// the fixture path and error). Exits 0 when every fixture passed, 2 when at
// least one skipped and none failed, 1 otherwise. A fixture calling
// process.exit inside an import throws instead of exiting, matching the old
// single-process runner.

const fixturePaths: string[] = process.argv.slice(2);
if (fixturePaths.length === 0) {
  process.stderr.write("usage: run-one.ts <fixture-path> [fixture-path...]\n");
  process.exit(2);
}

const realExit: typeof process.exit = process.exit;
process.exit = ((code?: number): never => {
  throw new Error("fixture called process.exit(" + String(code) + ")");
}) as typeof process.exit;

let failed = 0;
let skipped = 0;
for (const fixturePath of fixturePaths) {
  try {
    await import(fixturePath);
    process.stdout.write("FIXTURE-PASS " + fixturePath + "\n");
  } catch (error) {
    const message: string = error instanceof Error ? (error.stack ?? error.message) : String(error);
    process.stderr.write(message + "\n");
    if (error instanceof Error && error.name === "FixtureSkip") {
      skipped += 1;
      process.stdout.write("FIXTURE-SKIP " + fixturePath + " " + error.message + "\n");
    } else {
      failed += 1;
      process.stdout.write("FIXTURE-FAIL " + fixturePath + "\n");
    }
  }
}
realExit(failed > 0 ? 1 : skipped > 0 ? 2 : 0);
