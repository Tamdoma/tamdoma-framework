#!/usr/bin/env bun

import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  analyzeSchemaChanges,
  GitChangeParseError,
  GitCommandError,
  parseNameStatusZ,
  SchemaVersionError,
  type SchemaChangeInput,
} from "../scripts/analyze-schema-versions";
import { runProducerGate } from "../scripts/schema-producer-gate";
import { runVersionCheck } from "../scripts/schema-version-check";

const FIXTURE_BUDGET_MS = 15_000;
const fixtureStartedAt = performance.now();
let passed = 0;

const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(`FAIL: ${message}`);
  passed += 1;
};

const schema = (version: string, body = "field: original"): Buffer =>
  Buffer.from(`version: "${version}"\ntitle: Fixture\ntype: object\nproperties:\n  field:\n    type: string\n    description: ${JSON.stringify(body)}\n`);

const modified = (
  path: string,
  preContent: Buffer,
  postContent: Buffer,
): SchemaChangeInput => ({ status: "modified", path, preContent, postContent });

const expectSchemaVersionError = (input: SchemaChangeInput, detail: string): void => {
  let received: SchemaVersionError | null = null;
  try {
    analyzeSchemaChanges([input]);
  } catch (error) {
    if (error instanceof SchemaVersionError) received = error;
    else throw error;
  }
  assert(received instanceof SchemaVersionError, `${detail} raises SchemaVersionError`);
  assert(received?.path === ".claude/schemas/bad.yaml", `${detail} retains schema path`);
  assert(received?.detail.includes(detail) === true, `${detail} retains parse cause`);
};

const noChange = analyzeSchemaChanges([]);
assert(noChange.evidence.length === 0, "no change yields no evidence");
assert(noChange.confirmation_required === false, "no change needs no confirmation");

const equalVersionEdit = analyzeSchemaChanges([
  modified(".claude/schemas/a.yaml", schema("1.0.0"), schema("1.0.0", "changed")),
]);
assert(equalVersionEdit.confirmation_required === true, "equal-version body edit needs confirmation");
assert(equalVersionEdit.unbumped_paths[0] === ".claude/schemas/a.yaml", "equal-version path is reported");

for (const version of ["1.0.1", "1.1.0", "2.0.0"]) {
  const bumped = analyzeSchemaChanges([
    modified(".claude/schemas/a.yaml", schema("1.0.0"), schema(version, "changed")),
  ]);
  assert(bumped.confirmation_required === false, `${version} bump clears mismatch`);
}

const versionOnly = analyzeSchemaChanges([
  modified(".claude/schemas/a.yaml", schema("1.0.0"), schema("1.0.1")),
]);
assert(versionOnly.confirmation_required === false, "version-only edit is bumped");

const mixed = analyzeSchemaChanges([
  modified(".claude/schemas/z.yaml", schema("1.0.0"), schema("1.0.0", "changed")),
  { status: "added", path: ".claude/schemas/a.yaml", postContent: schema("1.0.0") },
  modified(".claude/schemas/m.yaml", schema("1.0.0"), schema("1.1.0", "changed")),
]);
assert(
  mixed.evidence.map((entry) => entry.kind === "renamed" ? entry.postPath : entry.path).join(",") ===
    ".claude/schemas/a.yaml,.claude/schemas/m.yaml,.claude/schemas/z.yaml",
  "mixed evidence sorts deterministically",
);
assert(mixed.unbumped_paths.join(",") === ".claude/schemas/z.yaml", "mixed set aggregates one mismatch");

const addedDeleted = analyzeSchemaChanges([
  { status: "deleted", path: ".claude/schemas/old.yaml", preContent: schema("1.0.0") },
  { status: "added", path: ".claude/schemas/new.yaml", postContent: schema("1.0.0") },
]);
assert(addedDeleted.evidence.length === 2, "added and deleted files produce evidence");
assert(addedDeleted.confirmation_required === false, "added and deleted files do not enter mismatch set");

const pureRename = analyzeSchemaChanges([{
  status: "renamed",
  prePath: ".claude/schemas/old.yaml",
  postPath: ".claude/schemas/new.yaml",
  preContent: schema("1.0.0"),
  postContent: schema("1.0.0"),
}]);
assert(pureRename.confirmation_required === false, "pure rename is clean");

const editedRename = analyzeSchemaChanges([{
  status: "renamed",
  prePath: ".claude/schemas/old.yaml",
  postPath: ".claude/schemas/new.yaml",
  preContent: schema("1.0.0"),
  postContent: schema("1.0.0", "changed"),
}]);
assert(editedRename.unbumped_paths[0] === ".claude/schemas/new.yaml", "edited rename reports destination path");

expectSchemaVersionError(
  modified(".claude/schemas/bad.yaml", Buffer.from("title: Missing\n"), schema("1.0.0")),
  "missing own top-level version",
);
expectSchemaVersionError(
  modified(".claude/schemas/bad.yaml", Buffer.from("version: 1\n"), schema("1.0.0")),
  "must be a string",
);
expectSchemaVersionError(
  modified(".claude/schemas/bad.yaml", Buffer.from('version: "one"\n'), schema("1.0.0")),
  "must match N.N.N",
);

let parseError: GitChangeParseError | null = null;
try {
  parseNameStatusZ("T\0.claude/schemas/a.yaml\0");
} catch (error) {
  if (error instanceof GitChangeParseError) parseError = error;
  else throw error;
}
assert(parseError?.record === "T", "unsupported status retains offending record");

const windowsPath = analyzeSchemaChanges([
  modified(".claude\\schemas\\a.yaml", schema("1.0.0"), schema("1.0.0", "changed")),
]);
assert(windowsPath.unbumped_paths[0] === ".claude/schemas/a.yaml", "backslash path normalizes");

const git = (cwd: string, args: readonly string[]): string => execFileSync("git", [...args], {
  cwd,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});

const commit = (cwd: string, message: string): string => {
  git(cwd, ["add", "-A"]);
  git(cwd, ["commit", "-m", message]);
  return git(cwd, ["rev-parse", "HEAD"]).trim();
};

const writeSchema = (root: string, relativePath: string, content: Buffer): void => {
  const path = join(root, relativePath);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

const fixtureRoot = mkdtempSync(join(tmpdir(), "schema-version-gate-"));
try {
  const repository = join(fixtureRoot, "repository");
  mkdirSync(repository);
  git(repository, ["init", "-b", "main"]);
  git(repository, ["config", "user.name", "Fixture"]);
  git(repository, ["config", "user.email", "fixture@example.invalid"]);
  const oldPath = ".claude/schemas/old.schema.yaml";
  const newPath = ".claude/schemas/new.schema.yaml";
  writeSchema(repository, oldPath, schema("1.0.0"));
  const mainRef = commit(repository, "baseline");
  git(repository, ["checkout", "-b", "feature"]);

  const resetFeature = (): void => {
    git(repository, ["reset", "--hard", "main"]);
    git(repository, ["clean", "-fd"]);
  };

  writeSchema(repository, oldPath, schema("1.0.0", "committed change"));
  commit(repository, "committed edit");
  assert(runProducerGate(repository).evidence[0]?.kind === "modified", "committed edit classifies as modified");
  assert(runProducerGate(repository).confirmation_required === true, "committed equal-version edit fails gate");

  resetFeature();
  writeSchema(repository, oldPath, schema("1.0.0", "staged change"));
  git(repository, ["add", oldPath]);
  assert(runProducerGate(repository).confirmation_required === true, "staged equal-version edit fails gate");

  resetFeature();
  writeSchema(repository, oldPath, schema("1.0.0", "staged content hidden by worktree"));
  git(repository, ["add", oldPath]);
  writeSchema(repository, oldPath, schema("1.0.0"));
  assert(
    git(repository, ["diff", "--cached", "--name-status", "--", oldPath]).startsWith("M"),
    "divergent fixture has a shippable staged schema edit",
  );
  const divergentSnapshots = runProducerGate(repository);
  assert(divergentSnapshots.snapshots.index.confirmation_required === true, "index snapshot detects hidden staged edit");
  assert(divergentSnapshots.snapshots.worktree.confirmation_required === false, "worktree snapshot remains baseline-clean");
  assert(divergentSnapshots.confirmation_required === true, "aggregate producer result rejects hidden staged edit");
  const producerScript = resolve(import.meta.dir, "../scripts/schema-producer-gate.ts");
  const divergentGate = Bun.spawnSync([process.execPath, producerScript], { cwd: repository });
  assert(divergentGate.exitCode !== 0, "producer CLI rejects hidden staged edit");
  assert(new TextDecoder().decode(divergentGate.stderr).includes(oldPath), "producer repair names hidden staged path");

  resetFeature();
  writeSchema(repository, oldPath, schema("1.0.0", "unstaged change"));
  assert(runProducerGate(repository).confirmation_required === true, "unstaged equal-version edit fails gate");

  resetFeature();
  writeSchema(repository, newPath, schema("1.0.0"));
  const untracked = runProducerGate(repository);
  assert(untracked.evidence[0]?.kind === "added", "untracked schema classifies as added");
  assert(untracked.confirmation_required === false, "untracked schema is validated but not mismatched");

  resetFeature();
  rmSync(join(repository, oldPath));
  writeSchema(repository, newPath, schema("1.0.0", "renamed and changed"));
  const transientRename = runProducerGate(repository);
  assert(
    transientRename.evidence.map((entry) => entry.kind).join(",") === "added,deleted",
    "uncommitted rename-with-edit pins read-only added/deleted degradation",
  );
  assert(transientRename.confirmation_required === false, "transient untracked rename window is documented clean pass");
  const renamedRef = commit(repository, "rename and edit");
  const committedRename = runProducerGate(repository);
  assert(committedRename.evidence[0]?.kind === "renamed", "committed rename-with-edit classifies as renamed");
  assert(committedRename.unbumped_paths[0] === newPath, "committed rename-with-edit fails gate");

  const consumer = runVersionCheck(repository, mainRef, renamedRef);
  assert(consumer.confirmation_required === true, "consumer detects equal-version rename edit");

  const consumerScript = resolve(import.meta.dir, "../scripts/schema-version-check.ts");
  const badRefs = Bun.spawnSync([process.execPath, consumerScript, "missing-pre", "missing-post"], { cwd: repository });
  const badRefsText = new TextDecoder().decode(badRefs.stderr);
  assert(badRefs.exitCode !== 0, "bad consumer refs exit nonzero");
  assert(badRefsText.includes("missing-pre") && badRefsText.includes("missing-post"), "bad-ref diagnostic names both refs");
  assert(badRefsText.includes("stderr"), "bad-ref diagnostic carries git stderr");

  const bareCall = Bun.spawnSync([process.execPath, consumerScript], { cwd: repository });
  assert(bareCall.exitCode !== 0, "bare consumer call exits nonzero");
  assert(
    new TextDecoder().decode(bareCall.stderr).includes("usage: run-version-check.ts <pre_merge_sha> <post_merge_sha>"),
    "bare consumer call prints exact usage",
  );

  resetFeature();
  writeSchema(repository, oldPath, Buffer.from("title: malformed version fixture\n"));
  const malformedRef = commit(repository, "malformed schema");
  const malformed = Bun.spawnSync([process.execPath, consumerScript, mainRef, malformedRef], { cwd: repository });
  assert(malformed.exitCode !== 0, "consumer malformed version exits nonzero");
  assert(new TextDecoder().decode(malformed.stderr).includes(oldPath), "consumer malformed diagnostic names schema path");

  git(repository, ["branch", "-D", "main"]);
  let missingMain: GitCommandError | null = null;
  try {
    runProducerGate(repository);
  } catch (error) {
    if (error instanceof GitCommandError) missingMain = error;
    else throw error;
  }
  assert(missingMain?.context.includes("resolvable local main") === true, "missing main is a contextual hard error");

  assert(readFileSync(join(repository, oldPath), "utf8").includes("malformed"), "fixture repository stayed isolated");
} finally {
  rmSync(fixtureRoot, { recursive: true, force: true });
}

const fixtureElapsedMs = performance.now() - fixtureStartedAt;
assert(fixtureElapsedMs <= FIXTURE_BUDGET_MS, `fixture runner stays within ${FIXTURE_BUDGET_MS}ms budget`);
console.log(`admin-schema-sync version-gate fixtures: ${passed} assertions passed`);
