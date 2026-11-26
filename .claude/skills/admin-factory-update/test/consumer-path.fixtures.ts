#!/usr/bin/env bun
// Consumer-path claims (consumer-path-take): a release adding a path the
// consumer already tracks is no longer a refusal. Differing bytes are a
// local edit: exit 2 stop, --overwrite takes the release bytes, the commit
// body lists the path. Byte-identical bytes are no operation at all, and a
// later release that drops the path still retires it. The seed-decision
// rename shape clears in one --overwrite run. Uncommitted changes at such a
// path stay a dirty refusal. Non-zero exits write their text once, on
// stderr only. Every case runs even after a sibling case fails, and the
// file throws one aggregate error naming each failing case.

import {
  MARKER,
  SEED_LINE,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  diffInventory,
  git,
  publishRelease,
  runRunner,
  setupPair,
  snapshotInventory,
  writeFile,
} from "./fixture-harness";
import type { Pair, RunResult } from "./fixture-harness";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const NL = String.fromCharCode(10);
const R1_CONTENT = "# P" + NL + "Release one content." + NL;
const CONSUMER_CONTENT = "# P" + NL + "Consumer content." + NL;
const P = "custom/p.md";

// A differing consumer-path claim pair: the release adds custom/p.md, the
// consumer tracks it with different bytes, the installed release did not
// ship it.
const differingPair = (): ReturnType<typeof setupPair> =>
  setupPair({
    frameworkUpdate: { [P]: R1_CONTENT },
    consumerExtraFiles: { [P]: CONSUMER_CONTENT },
  });

const expectExactStderr = (label: string, run: RunResult, want: string): void => {
  if (run.stderr !== want) {
    throw new Error(label + ": stderr mismatch, got " + JSON.stringify(run.stderr.slice(0, 500)) + " want " + JSON.stringify(want));
  }
  if (run.stdout !== "") {
    throw new Error(label + ": non-empty stdout: " + JSON.stringify(run.stdout.slice(0, 500)));
  }
};

const trackedWorktreeDiff = (dir: string): string => git(dir, ["diff", "--binary", "--no-ext-diff", "--no-textconv"]);

// A1 (criterion 1): differing bytes stop exit 2 writing nothing, --check
// previews write and local-edit, --overwrite takes the release bytes and
// records the path in the commit body under "Overwrote local edits:".
const caseA1 = (): void => {
  const pair: Pair = differingPair();
  try {
    const before = snapshotInventory(pair.consumerDir);
    const trackedBefore = trackedWorktreeDiff(pair.consumerDir);
    const markerBytes = readFileSync(path.join(pair.consumerDir, MARKER), "utf8");

    const plain = runRunner(pair.consumerDir, []);
    if (plain.exitCode !== 2) {
      throw new Error("plain run: expected exit 2, got " + String(plain.exitCode) + " err=" + plain.stderr.slice(0, 500));
    }
    expectExactStderr("plain run", plain, P + NL + SEED_LINE + NL);
    assertTreeUnchanged(pair.consumerDir, before, pair.pre);
    if (trackedWorktreeDiff(pair.consumerDir) !== trackedBefore) {
      throw new Error("plain run changed tracked worktree files");
    }
    if (readFileSync(path.join(pair.consumerDir, MARKER), "utf8") !== markerBytes) {
      throw new Error("plain run changed the marker bytes");
    }

    const check = runRunner(pair.consumerDir, ["--check"]);
    if (check.exitCode !== 0) {
      throw new Error("--check: expected exit 0, got " + String(check.exitCode) + " err=" + check.stderr.slice(0, 500));
    }
    if (!check.stdout.split(NL).includes("write: " + P) || !check.stdout.split(NL).includes("local-edit: " + P)) {
      throw new Error("--check missing write or local-edit line for " + P + ": " + JSON.stringify(check.stdout.slice(0, 500)));
    }
    assertTreeUnchanged(pair.consumerDir, before, pair.pre);

    const release = pair.releaseSha as string;
    const done = runRunner(pair.consumerDir, ["--overwrite"]);
    if (done.exitCode !== 0) {
      throw new Error("--overwrite: expected exit 0, got " + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
    }
    if (readFileSync(path.join(pair.consumerDir, P), "utf8") !== R1_CONTENT) {
      throw new Error("--overwrite did not write the release bytes to " + P);
    }
    const body = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
    if (!body.includes("Overwrote local edits:")) {
      throw new Error("commit body missing the overwrote heading: " + JSON.stringify(body.slice(0, 400)));
    }
    if (!body.split(NL).includes(P)) {
      throw new Error("commit body does not list " + P + ": " + JSON.stringify(body.slice(0, 400)));
    }
    assertMarker(pair.consumerDir, release);
  } finally {
    cleanupPair(pair);
  }
  process.stdout.write("consumer-path-differs-ok" + NL);
};

// A2 (criterion 2): byte-identical bytes are no operation. --check names
// neither a write nor a local edit, the plain run exits 0, the file bytes
// stay, and the commit body carries no entry for the path.
const caseA2 = (): void => {
  const pair: Pair = setupPair({
    frameworkUpdate: { [P]: R1_CONTENT },
    consumerExtraFiles: { [P]: R1_CONTENT },
  });
  try {
    const check = runRunner(pair.consumerDir, ["--check"]);
    if (check.exitCode !== 0) {
      throw new Error("--check: expected exit 0, got " + String(check.exitCode) + " err=" + check.stderr.slice(0, 500));
    }
    if (check.stdout.split(NL).includes("write: " + P) || check.stdout.split(NL).includes("local-edit: " + P)) {
      throw new Error("--check plans an operation on byte-identical " + P + ": " + JSON.stringify(check.stdout.slice(0, 500)));
    }

    const release = pair.releaseSha as string;
    const plain = runRunner(pair.consumerDir, []);
    if (plain.exitCode !== 0) {
      throw new Error("plain run: expected exit 0, got " + String(plain.exitCode) + " err=" + plain.stderr.slice(0, 500));
    }
    if (readFileSync(path.join(pair.consumerDir, P), "utf8") !== R1_CONTENT) {
      throw new Error("byte-identical path bytes changed");
    }
    const body = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
    if (body.split(NL).includes(P)) {
      throw new Error("commit body carries an entry for byte-identical " + P + ": " + JSON.stringify(body.slice(0, 400)));
    }
    assertMarker(pair.consumerDir, release);
  } finally {
    cleanupPair(pair);
  }
  process.stdout.write("consumer-path-identical-ok" + NL);
};

// B (criterion 2 retirement): the byte-identical claim updates exit 0 on
// the adding release, and the later release that drops the path retires it.
const caseB = (): void => {
  const pair: Pair = setupPair({
    frameworkUpdate: { [P]: R1_CONTENT },
    consumerExtraFiles: { [P]: R1_CONTENT },
  });
  try {
    const r1 = pair.releaseSha as string;
    const first = runRunner(pair.consumerDir, []);
    if (first.exitCode !== 0) {
      throw new Error("update to R1: expected exit 0, got " + String(first.exitCode) + " err=" + first.stderr.slice(0, 500));
    }
    if (readFileSync(path.join(pair.consumerDir, P), "utf8") !== R1_CONTENT) {
      throw new Error("byte-identical path bytes changed under R1");
    }
    assertMarker(pair.consumerDir, r1);

    git(pair.frameworkDir, ["rm", "-q", P]);
    git(pair.frameworkDir, ["commit", "-m", "framework drops custom/p.md"]);
    const r2 = publishRelease(pair.frameworkDir);
    git(pair.consumerDir, ["fetch", "-q", "tamdomasource"]);
    const before2 = snapshotInventory(pair.consumerDir);
    const second = runRunner(pair.consumerDir, [r2]);
    if (second.exitCode !== 0) {
      throw new Error("update to R2: expected exit 0, got " + String(second.exitCode) + " err=" + second.stderr.slice(0, 500));
    }
    if (existsSync(path.join(pair.consumerDir, P))) {
      throw new Error("consumer path not retired by the dropping release");
    }
    const changed = diffInventory(before2, snapshotInventory(pair.consumerDir)).filter((d) => d.slice(d.indexOf(":") + 1) !== MARKER);
    if (changed.length !== 1 || changed[0] !== "removed:" + P) {
      throw new Error("unexpected inventory changes under R2: " + changed.join(", "));
    }
    const body = git(pair.consumerDir, ["log", "-1", "--format=%B"]);
    if (body.split(NL).includes(P)) {
      throw new Error("R2 commit body carries an entry for the untouched path: " + JSON.stringify(body.slice(0, 400)));
    }
    assertMarker(pair.consumerDir, r2);
  } finally {
    cleanupPair(pair);
  }
  process.stdout.write("consumer-path-two-release-ok" + NL);
};

// C (criterion 3, the #932 shape): the consumer renamed shipped skill
// folder X to Y (tracking Y, deleting X) against an installed release that
// shipped only X; the release ships X and a new Y. One --overwrite run
// exits 0 and leaves both X and Y with the release bytes.
const caseSeed = (): void => {
  const x0 = "# X" + NL + "Original shipped skill." + NL;
  const x1 = "# X" + NL + "Fixed shipped skill." + NL;
  const y1 = "# Y" + NL + "New thin skill." + NL;
  const pair: Pair = setupPair({
    frameworkBase: { ".claude/skills/x-skill/SKILL.md": x0 },
    frameworkUpdate: { ".claude/skills/x-skill/SKILL.md": x1, ".claude/skills/y-skill/SKILL.md": y1 },
    consumerExtraFiles: { ".claude/skills/x-skill/SKILL.md": null, ".claude/skills/y-skill/SKILL.md": x0 },
  });
  try {
    if (existsSync(path.join(pair.consumerDir, ".claude/skills/x-skill/SKILL.md"))) {
      throw new Error("fixture setup wrong: consumer still holds X on disk");
    }
    if (readFileSync(path.join(pair.consumerDir, ".claude/skills/y-skill/SKILL.md"), "utf8") !== x0) {
      throw new Error("fixture setup wrong: Y does not hold the renamed X bytes");
    }
    const done = runRunner(pair.consumerDir, ["--overwrite"]);
    if (done.exitCode !== 0) {
      throw new Error("--overwrite: expected exit 0, got " + String(done.exitCode) + " err=" + done.stderr.slice(0, 500));
    }
    if (readFileSync(path.join(pair.consumerDir, ".claude/skills/x-skill/SKILL.md"), "utf8") !== x1) {
      throw new Error("X not restored to the release bytes");
    }
    if (readFileSync(path.join(pair.consumerDir, ".claude/skills/y-skill/SKILL.md"), "utf8") !== y1) {
      throw new Error("Y does not hold the release bytes");
    }
    assertMarker(pair.consumerDir, pair.releaseSha as string);
  } finally {
    cleanupPair(pair);
  }
  process.stdout.write("consumer-path-rename-ok" + NL);
};

// D (criterion 4): an uncommitted change at a criterion-1 path refuses exit
// 1 dirty, with and without --overwrite, and writes nothing.
const caseDirty = (): void => {
  for (const args of [[], ["--overwrite"]] as const) {
    const pair: Pair = differingPair();
    try {
      writeFile(pair.consumerDir, P, "# P" + NL + "Uncommitted edit." + NL);
      const before = snapshotInventory(pair.consumerDir);
      const trackedBefore = trackedWorktreeDiff(pair.consumerDir);
      const result = runRunner(pair.consumerDir, args);
      if (result.exitCode !== 1) {
        throw new Error((args.length === 0 ? "plain" : "--overwrite") + " run: expected exit 1, got " + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
      }
      expectExactStderr("dirty refusal " + args.join(" "), result, "refusal: " + P + " dirty" + NL);
      assertTreeUnchanged(pair.consumerDir, before, pair.pre);
      if (trackedWorktreeDiff(pair.consumerDir) !== trackedBefore) {
        throw new Error("dirty refusal changed tracked worktree files");
      }
    } finally {
      cleanupPair(pair);
    }
  }
  process.stdout.write("consumer-path-dirty-ok" + NL);
};

// E (criterion 5): an exit-1 refusal and an exit-2 stop each write their
// lines exactly once on stderr and nothing on stdout. The stream shapes are
// the exact-stderr assertions of A1 and D; this case pins them on shapes
// those cases do not use.
const caseStreams = (): void => {
  {
    const pair: Pair = setupPair({
      frameworkUpdate: { "docs/added.md": "# Added" + NL + "New upstream file." + NL },
    });
    try {
      writeFile(pair.consumerDir, "docs/added.md", "consumer bytes" + NL);
      const result = runRunner(pair.consumerDir, []);
      if (result.exitCode !== 1) {
        throw new Error("clash run: expected exit 1, got " + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
      }
      expectExactStderr("clash refusal", result, "refusal: docs/added.md file-dir-clash" + NL);
    } finally {
      cleanupPair(pair);
    }
  }
  {
    const pair: Pair = setupPair({
      frameworkUpdate: { "docs/keep.md": "# Docs" + NL + "Changed upstream." + NL },
      consumerExtraFiles: { "docs/keep.md": "# Docs" + NL + "Consumer edit." + NL },
    });
    try {
      const result = runRunner(pair.consumerDir, []);
      if (result.exitCode !== 2) {
        throw new Error("stop run: expected exit 2, got " + String(result.exitCode) + " err=" + result.stderr.slice(0, 500));
      }
      expectExactStderr("edit stop", result, "docs/keep.md" + NL + SEED_LINE + NL);
    } finally {
      cleanupPair(pair);
    }
  }
  process.stdout.write("consumer-path-streams-ok" + NL);
};

const cases: Array<[string, () => void]> = [
  ["criterion-1-differing-bytes", caseA1],
  ["criterion-2-identical-bytes", caseA2],
  ["criterion-2-retirement", caseB],
  ["criterion-3-rename-shape", caseSeed],
  ["criterion-4-dirty", caseDirty],
  ["criterion-5-streams", caseStreams],
];

const failures: string[] = [];
for (const [name, run] of cases) {
  try {
    run();
  } catch (error) {
    failures.push(name + ": " + (error instanceof Error ? error.message : String(error)));
    process.stderr.write("case " + name + " failed" + NL);
  }
}
if (failures.length > 0) {
  throw new Error(failures.length + " consumer-path case(s) failed:" + NL + failures.join(NL));
}
