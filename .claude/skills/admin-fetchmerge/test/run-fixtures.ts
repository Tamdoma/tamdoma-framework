#!/usr/bin/env bun

import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import {
  applyResolutionPlan,
  ArtifactParseError,
  commandAdapter,
  LockfileCommandError,
  PROTECTED_ROOT_ARTIFACTS,
  resolveProtectedArtifacts,
  type ApplyAdapters,
  type ArtifactVersions,
  type CommandResult,
  type ProtectedArtifactInputs,
  type ProtectedArtifactResult,
  type ReadyPlan,
  type RetryWarning,
  type StructuredRootPath,
  type TreeState,
} from "../scripts/run-root-artifact-merge";

const FIXTURE_BUDGET_MS = 30_000;
const fixtureStartedAt = performance.now();
let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(`FAIL: ${message}`);
  passed += 1;
};

const present = (text: string): TreeState => ({ kind: "present", text });
const absent = (): TreeState => ({ kind: "absent" });
const json = (value: object): string => `${JSON.stringify(value, null, 2)}\n`;
const config = (value: string): string => `{\n  "compilerOptions": { "target": "${value}" },\n}\n`;
const versions = (base: string, local: string, upstream: string): ArtifactVersions => ({
  base: present(base),
  local: present(local),
  upstream: present(upstream),
});

const baseManifest = {
  name: "framework-name",
  private: true,
  dependencies: { framework: "1.0.0" },
};
const baseConfig = config("ES2020");

const makeInputs = (
  manifest: ArtifactVersions,
  overrides: Partial<Readonly<Record<Exclude<StructuredRootPath, "package.json">, ArtifactVersions>>> = {},
  baseRef: string | null = "base",
): ProtectedArtifactInputs => ({
  base_ref: baseRef,
  local_ref: "local",
  upstream_ref: "upstream",
  artifacts: {
    "package.json": manifest,
    "tsconfig.hooks.json": overrides["tsconfig.hooks.json"] ?? versions(baseConfig, baseConfig, baseConfig),
    "tsconfig.skills.json": overrides["tsconfig.skills.json"] ?? versions(baseConfig, baseConfig, baseConfig),
    "tsconfig.tests.json": overrides["tsconfig.tests.json"] ?? versions(baseConfig, baseConfig, baseConfig),
  },
});

const ready = (inputs: ProtectedArtifactInputs): ReadyPlan => {
  const plan = resolveProtectedArtifacts(inputs);
  assert(plan.kind === "ready", "fixture resolves to a ready plan");
  if (plan.kind !== "ready") throw new Error("fixture unexpectedly halted");
  return plan;
};

const manifestFrom = (plan: ReadyPlan): Record<string, object | string | boolean> => {
  const write = plan.writes.find((entry) => entry.file === "package.json");
  if (write === undefined) throw new Error("package.json write missing");
  return JSON.parse(write.text) as Record<string, object | string | boolean>;
};

const consumerFirst = ready(makeInputs(versions(
  json(baseManifest),
  json({ ...baseManifest, name: "consumer", scripts: { build: "astro build" } }),
  json({ ...baseManifest, dependencies: { framework: "2.0.0" } }),
)));
const consumerFirstManifest = manifestFrom(consumerFirst);
assert(consumerFirstManifest.name === "consumer", "identity rename survives a with-base merge");
assert(
  (consumerFirstManifest.scripts as Record<string, string>).build === "astro build",
  "consumer-only scripts.build survives",
);
assert(
  (consumerFirstManifest.dependencies as Record<string, string>).framework === "2.0.0",
  "unchanged framework leaf advances upstream",
);
const emptyConsumerObject = ready(makeInputs(versions(
  json(baseManifest),
  json({ ...baseManifest, consumerSettings: {} }),
  json(baseManifest),
)));
assert(
  emptyConsumerObject.files.find((entry) => entry.file === "package.json")?.preserved.includes("/consumerSettings") === true,
  "empty consumer-only object is preserved and reported",
);
const emptyUpstreamObject = ready(makeInputs(versions(
  json(baseManifest),
  json(baseManifest),
  json({ ...baseManifest, frameworkSettings: {} }),
)));
assert(
  emptyUpstreamObject.files.find((entry) => entry.file === "package.json")?.action === "merged",
  "empty upstream-only object is merged and reported",
);
const consumerFirstText = consumerFirst.writes.find((entry) => entry.file === "package.json")?.text ?? "";
assert(
  consumerFirstText.indexOf('"dependencies"') < consumerFirstText.indexOf('"scripts"'),
  "manifest serialization keeps upstream key order before appended consumer keys",
);

const identityDeletionBase = { ...baseManifest, description: "framework description" };
const localIdentityDeletion = ready(makeInputs(versions(
  json(identityDeletionBase),
  json(baseManifest),
  json(identityDeletionBase),
)));
assert(!("description" in manifestFrom(localIdentityDeletion)), "local-only identity deletion is preserved");

const upstreamIdentityDeletion = ready(makeInputs(versions(
  json(identityDeletionBase),
  json(identityDeletionBase),
  json(baseManifest),
)));
assert(!("description" in manifestFrom(upstreamIdentityDeletion)), "upstream identity deletion advances when local is unchanged");

const divergentIdentity = resolveProtectedArtifacts(makeInputs(versions(
  json(baseManifest),
  json({ ...baseManifest, name: "consumer-name" }),
  json({ ...baseManifest, name: "new-framework-name" }),
)));
assert(
  divergentIdentity.kind === "halted" && divergentIdentity.collisions.some((entry) => entry.operation === "/name"),
  "divergent with-base identity edits halt with pointer evidence",
);

const repeat = ready(makeInputs(versions(
  json({ ...baseManifest, dependencies: { framework: "2.0.0" } }),
  json({ ...baseManifest, name: "consumer", scripts: { build: "astro build" }, dependencies: { framework: "2.0.0" } }),
  json({ ...baseManifest, dependencies: { framework: "3.0.0" } }),
)));
assert(manifestFrom(repeat).name === "consumer", "identity rename survives a repeat merge");
assert(
  (manifestFrom(repeat).scripts as Record<string, string>).build === "astro build",
  "post-merge consumer-only key remains consumer-owned",
);
assert(
  (manifestFrom(repeat).dependencies as Record<string, string>).framework === "3.0.0",
  "repeat merge advances framework leaf when local equals prior upstream",
);

const localFrameworkEdit = resolveProtectedArtifacts(makeInputs(versions(
  json(baseManifest),
  json({ ...baseManifest, dependencies: { framework: "local" } }),
  json(baseManifest),
)));
assert(localFrameworkEdit.kind === "halted", "local-only framework leaf edit halts");
assert(
  localFrameworkEdit.collisions.some((entry) => entry.operation === "/dependencies/framework"),
  "framework-leaf halt carries JSON pointer evidence",
);

const equalChange = ready(makeInputs(versions(
  json(baseManifest),
  json({ ...baseManifest, dependencies: { framework: "2.0.0" } }),
  json({ ...baseManifest, dependencies: { framework: "2.0.0" } }),
)));
assert(
  (manifestFrom(equalChange).dependencies as Record<string, string>).framework === "2.0.0",
  "same-leaf equal change passes",
);

const divergentChange = resolveProtectedArtifacts(makeInputs(versions(
  json(baseManifest),
  json({ ...baseManifest, dependencies: { framework: "local" } }),
  json({ ...baseManifest, dependencies: { framework: "upstream" } }),
)));
assert(divergentChange.kind === "halted", "same-leaf divergent change halts");

const upstreamDeletion = ready(makeInputs(versions(
  json(baseManifest),
  json(baseManifest),
  json({ name: "framework-name", private: true }),
)));
assert(!("dependencies" in manifestFrom(upstreamDeletion)), "upstream deletion passes when local is unchanged");

const equalObjectDeletion = ready(makeInputs(versions(
  json({ ...baseManifest, settings: { x: 1 } }),
  json(baseManifest),
  json(baseManifest),
)));
assert(!("settings" in manifestFrom(equalObjectDeletion)), "same-object deletion on both sides stays deleted");

const modifiedDeleted = resolveProtectedArtifacts(makeInputs(versions(
  json(baseManifest),
  json({ ...baseManifest, dependencies: { framework: "local" } }),
  json({ name: "framework-name", private: true }),
)));
assert(modifiedDeleted.kind === "halted", "locally modified upstream deletion halts");

const compoundBase = {
  ...baseManifest,
  settings: { nested: { enabled: true }, list: [1, 2], nullable: null },
};
const compound = ready(makeInputs(versions(
  json(compoundBase),
  json(compoundBase),
  json({
    ...compoundBase,
    settings: { nested: { enabled: false }, list: [3], nullable: null },
  }),
)));
const settings = manifestFrom(compound).settings as Record<string, object | null>;
assert(
  (settings.nested as Record<string, boolean>).enabled === false,
  "nested object leaves merge recursively",
);
assert(JSON.stringify(settings.list) === "[3]", "arrays resolve atomically");
assert(settings.nullable === null, "null remains a scalar JSON value");

const noBaseUnion = ready(makeInputs({
  base: absent(),
  local: present(json({ name: "consumer", scripts: { build: "build" } })),
  upstream: present(json({ name: "framework", dependencies: { framework: "1" } })),
}, {
  "tsconfig.hooks.json": { base: absent(), local: present(baseConfig), upstream: present(baseConfig) },
  "tsconfig.skills.json": { base: absent(), local: present(baseConfig), upstream: present(baseConfig) },
  "tsconfig.tests.json": { base: absent(), local: present(baseConfig), upstream: present(baseConfig) },
}, null));
assert(manifestFrom(noBaseUnion).name === "consumer", "no-base identity keeps local");
assert("scripts" in manifestFrom(noBaseUnion), "no-base local one-sided addition survives");
assert("dependencies" in manifestFrom(noBaseUnion), "no-base upstream one-sided addition joins union");

const prototypeKeys = ready(makeInputs(versions(
  json(baseManifest),
  '{\n  "name": "framework-name",\n  "private": true,\n  "dependencies": { "framework": "1.0.0" },\n  "constructor": "consumer",\n  "__proto__": "preserved"\n}\n',
  json(baseManifest),
)));
const prototypeManifest = manifestFrom(prototypeKeys) as {
  readonly constructor: string;
  readonly __proto__: string;
};
assert(prototypeManifest.constructor === "consumer", "consumer-only constructor key is treated as an own property");
assert(prototypeManifest.__proto__ === "preserved", "consumer-only __proto__ key is preserved without prototype mutation");

const noBaseOverlap = resolveProtectedArtifacts(makeInputs({
  base: absent(),
  local: present(json({ name: "consumer", dependencies: { x: "local" } })),
  upstream: present(json({ name: "framework", dependencies: { x: "upstream" } })),
}, {
  "tsconfig.hooks.json": { base: absent(), local: present(baseConfig), upstream: present(baseConfig) },
  "tsconfig.skills.json": { base: absent(), local: present(baseConfig), upstream: present(baseConfig) },
  "tsconfig.tests.json": { base: absent(), local: present(baseConfig), upstream: present(baseConfig) },
}, null));
assert(noBaseOverlap.kind === "halted", "no-base unequal non-identity overlap halts");

let malformedRaised = false;
try {
  resolveProtectedArtifacts(makeInputs(versions(json(baseManifest), "{", json(baseManifest))));
} catch (error) {
  malformedRaised = error instanceof ArtifactParseError;
}
assert(malformedRaised, "malformed package input raises typed parse error");

const identicalTsconfig = ready(makeInputs(versions(json(baseManifest), json(baseManifest), json(baseManifest))));
assert(
  identicalTsconfig.files.find((entry) => entry.file === "tsconfig.hooks.json")?.action === "unchanged",
  "byte-identical tsconfig reports unchanged",
);

const commentOnly = config("ES2020").replace("{\n", "{\n  // consumer comment\n");
const commentPlan = ready(makeInputs(
  versions(json(baseManifest), json(baseManifest), json(baseManifest)),
  { "tsconfig.hooks.json": versions(baseConfig, commentOnly, baseConfig) },
));
assert(
  commentPlan.files.find((entry) => entry.file === "tsconfig.hooks.json")?.action === "local-kept",
  "comment-only local tsconfig edit reports local-kept",
);
assert(
  commentPlan.writes.find((entry) => entry.file === "tsconfig.hooks.json")?.text === commentOnly,
  "comment-only local tsconfig bytes survive",
);

const upstreamConfig = config("ES2022");
const advancedConfig = ready(makeInputs(
  versions(json(baseManifest), json(baseManifest), json(baseManifest)),
  { "tsconfig.skills.json": versions(baseConfig, baseConfig, upstreamConfig) },
));
assert(
  advancedConfig.writes.find((entry) => entry.file === "tsconfig.skills.json")?.text === upstreamConfig,
  "unchanged local tsconfig advances with upstream bytes",
);

const divergentConfig = resolveProtectedArtifacts(makeInputs(
  versions(json(baseManifest), json(baseManifest), json(baseManifest)),
  {
    "tsconfig.tests.json": versions(
      baseConfig,
      config("ES2021"),
      config("ES2022"),
    ),
  },
));
assert(divergentConfig.kind === "halted", "divergent tsconfig bytes halt");
assert(divergentConfig.writes.length === 0, "last-calculated collision suppresses every earlier write");

const completeCollisionSet = resolveProtectedArtifacts(makeInputs(
  versions(
    json(baseManifest),
    json({ ...baseManifest, dependencies: { framework: "local" } }),
    json({ ...baseManifest, dependencies: { framework: "upstream" } }),
  ),
  { "tsconfig.tests.json": versions(baseConfig, config("ES2021"), config("ES2022")) },
));
assert(
  completeCollisionSet.kind === "halted" && completeCollisionSet.collisions.length === 2,
  "resolver calculates the complete cross-file collision set before suppressing writes",
);

const haltedEvidence = resolveProtectedArtifacts(makeInputs(
  versions(
    json(baseManifest),
    json({
      ...baseManifest,
      consumerFlag: "preserve-me",
      dependencies: { framework: "local" },
    }),
    json({ ...baseManifest, dependencies: { framework: "upstream" } }),
  ),
  {
    "tsconfig.hooks.json": versions(baseConfig, baseConfig, config("ES2022")),
    "tsconfig.tests.json": versions(baseConfig, commentOnly, baseConfig),
  },
));
assert(haltedEvidence.kind === "halted", "combined cross-file evidence fixture halts");
assert(haltedEvidence.files.length === 5, "halted result reports all protected root files");
assert(
  haltedEvidence.files.find((entry) => entry.file === "package.json")?.preserved.includes("/consumerFlag") === true,
  "halted manifest result retains its calculated consumer-owned pointer",
);
assert(
  haltedEvidence.files.find((entry) => entry.file === "package.json")?.action === "halted",
  "colliding manifest retains its halted action",
);
assert(
  haltedEvidence.files.find((entry) => entry.file === "tsconfig.hooks.json")?.action === "merged" &&
    haltedEvidence.files.find((entry) => entry.file === "tsconfig.skills.json")?.action === "unchanged" &&
    haltedEvidence.files.find((entry) => entry.file === "tsconfig.tests.json")?.action === "local-kept",
  "halted result retains every non-colliding structured-file outcome",
);
assert(
  haltedEvidence.files.find((entry) => entry.file === "bun.lock")?.action === "halted",
  "halted result reports the unexecuted lockfile without claiming regeneration",
);
assert(
  haltedEvidence.collisions.length === 1 &&
    haltedEvidence.collisions[0].operation === "/dependencies/framework",
  "halted result retains the complete collision set",
);
assert(haltedEvidence.writes.length === 0, "halted evidence fixture suppresses every write");

const missingManifest = resolveProtectedArtifacts(makeInputs({
  base: present(json(baseManifest)),
  local: absent(),
  upstream: present(json(baseManifest)),
}));
assert(
  missingManifest.kind === "halted" &&
    missingManifest.collisions.some((entry) =>
      entry.file === "package.json" && entry.operation === "whole-file deletion or rename"
    ),
  "package.json whole-file deletion or rename halts with typed file-level evidence",
);
assert(missingManifest.writes.length === 0, "missing package.json suppresses every write");

const wholeFileDeletion = resolveProtectedArtifacts(makeInputs(
  versions(json(baseManifest), json(baseManifest), json(baseManifest)),
  {
    "tsconfig.skills.json": {
      base: present(baseConfig),
      local: present(baseConfig),
      upstream: absent(),
    },
  },
));
assert(
  wholeFileDeletion.kind === "halted" &&
    wholeFileDeletion.collisions.some((entry) => entry.operation === "whole-file deletion or rename"),
  "whole-file deletion or rename of a structured protected artifact halts",
);

let malformedJsoncRaised = false;
try {
  resolveProtectedArtifacts(makeInputs(
    versions(json(baseManifest), json(baseManifest), json(baseManifest)),
    { "tsconfig.tests.json": versions(baseConfig, "{ invalid", baseConfig) },
  ));
} catch (error) {
  malformedJsoncRaised = error instanceof ArtifactParseError;
}
assert(malformedJsoncRaised, "malformed JSONC raises typed parse error");
assert(ready(makeInputs(versions(json(baseManifest), json(baseManifest), json(baseManifest)))).kind === "ready", "trailing-comma JSONC parses");

const applyPlan = ready(makeInputs(versions(json(baseManifest), json(baseManifest), json(baseManifest))));
const requested: string[][] = [];
const writes: string[] = [];
const warnings: object[] = [];
const successAdapters: ApplyAdapters = {
  write: (file) => writes.push(file),
  run: (command, args) => {
    requested.push([command, ...args]);
    return { status: 0, stdout: "", stderr: "", launch_error: null };
  },
  warn: (warning) => warnings.push(warning),
};
const applied = applyResolutionPlan(applyPlan, successAdapters);
assert(writes.length === 4, "apply writes all structured artifacts");
assert(requested.length === 1, "apply requests exactly one lockfile command");
assert(
  JSON.stringify(requested[0]) === JSON.stringify(["bun", "install", "--lockfile-only", "--ignore-scripts"]),
  "apply requests exact Bun lockfile argv",
);
assert(requested.every((argv) => argv.includes("--ignore-scripts")), "lockfile commands suppress lifecycle scripts");
assert(applied.files.filter((entry) => entry.action === "regenerated").length === 1, "regenerated reports only after command success");
assert(warnings.length === 0, "successful commands emit no retry warning");

const retryResults: CommandResult[] = [
  { status: 7, stdout: "first-out", stderr: "first-err", launch_error: null },
  { status: 0, stdout: "retry-out", stderr: "", launch_error: null },
];
let retryCalls = 0;
const retryWarnings: object[] = [];
applyResolutionPlan(applyPlan, {
  write: () => undefined,
  run: () => retryResults[retryCalls++],
  warn: (warning) => retryWarnings.push(warning),
});
assert(retryCalls === 2, "failed lockfile command retries exactly once before continuing");
assert(retryWarnings.length === 1, "retry sequence emits one structured warning");

let terminalError: LockfileCommandError | null = null;
let terminalCalls = 0;
let terminalWarnings = 0;
const terminalResults: CommandResult[] = [
  { status: 4, stdout: "one", stderr: "first", launch_error: null },
  { status: 9, stdout: "two", stderr: "last", launch_error: null },
];
try {
  applyResolutionPlan(applyPlan, {
    write: () => undefined,
    run: () => {
      const result = terminalResults[terminalCalls];
      terminalCalls += 1;
      return result;
    },
    warn: () => {
      terminalWarnings += 1;
    },
  });
} catch (error) {
  if (error instanceof LockfileCommandError) terminalError = error;
}
assert(terminalCalls === 2, "terminal command failure stops after exactly one retry");
assert(terminalWarnings === 1, "terminal retry-fail sequence emits exactly one warning");
assert(terminalError?.status === 9, "terminal error carries last status");
assert(terminalError?.stdout === "two" && terminalError.stderr === "last", "terminal error carries last subprocess output");
assert(terminalError?.result.files.length === 5, "terminal error carries all five per-file outcomes");
assert(
  terminalError?.result.files.find(({ file }) => file === "bun.lock")?.action === "halted",
  "terminal error reports the failed lockfile truthfully",
);

const missingExecutable = `missing-root-artifact-command-${process.pid}`;
let launchCalls = 0;
const launchWarnings: RetryWarning[] = [];
let launchError: LockfileCommandError | null = null;
try {
  applyResolutionPlan(applyPlan, {
    write: () => undefined,
    run: () => {
      launchCalls += 1;
      return commandAdapter(missingExecutable, []);
    },
    warn: (warning) => launchWarnings.push(warning),
  });
} catch (error) {
  if (error instanceof LockfileCommandError) launchError = error;
}
const expectedBunArgv = ["bun", "install", "--lockfile-only", "--ignore-scripts"];
assert(launchCalls === 2, "executable launch failure retries exactly once");
assert(launchWarnings.length === 1, "executable launch failure emits one structured warning");
assert(
  launchWarnings[0]?.command === "bun" &&
    JSON.stringify(launchWarnings[0].args) === JSON.stringify(expectedBunArgv.slice(1)),
  "launch-failure warning carries exact lockfile command argv",
);
assert(
  launchWarnings[0]?.status === null && launchWarnings[0].stdout === "" && launchWarnings[0].stderr === "",
  "launch-failure warning normalizes status and subprocess output",
);
assert(
  launchWarnings[0]?.launch_error?.includes(missingExecutable) === true,
  "launch-failure warning retains the executable-start cause",
);
assert(launchError instanceof LockfileCommandError, "executable launch failure raises typed terminal error");
assert(
  JSON.stringify(launchError?.argv) === JSON.stringify(expectedBunArgv),
  "launch-failure terminal error carries exact argv",
);
assert(
  launchError?.status === null && launchError.stdout === "" && launchError.stderr === "",
  "launch-failure terminal error retains normalized status and output",
);
assert(
  launchError?.launch_error === launchWarnings[0]?.launch_error,
  "launch-failure terminal error retains the last launch cause",
);

const architecture = readFileSync(resolve(import.meta.dir, "../../../docs/architecture.md"), "utf8");
const ownershipSection = architecture.match(/### Protected Root Artifacts\s+([\s\S]*?)(?=\n### |\n## |$)/);
if (ownershipSection === null) throw new Error("Protected Root Artifacts section missing");
const documented = [...ownershipSection[1].matchAll(/^- `([^`]+)`/gm)].map((match) => match[1]);
assert(
  JSON.stringify(documented) === JSON.stringify(PROTECTED_ROOT_ARTIFACTS.map((entry) => entry.path)),
  "architecture protected-path list matches exported constant",
);

const git = (cwd: string, args: readonly string[]): string => execFileSync("git", [...args], {
  cwd,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});
const writeProtectedSource = (root: string, dependency: string): void => {
  writeFileSync(join(root, "package.json"), json({
    name: "framework",
    private: true,
    frameworkVersion: dependency,
    dependencies: { fixture: "file:./fixture-package" },
  }));
  mkdirSync(join(root, "fixture-package"), { recursive: true });
  writeFileSync(join(root, "fixture-package", "package.json"), json({
    name: "fixture",
    version: "1.0.0",
  }));
  writeFileSync(join(root, "tsconfig.hooks.json"), baseConfig);
  writeFileSync(join(root, "tsconfig.skills.json"), baseConfig);
  writeFileSync(join(root, "tsconfig.tests.json"), baseConfig);
};
const commit = (root: string, message: string): string => {
  git(root, ["add", "."]);
  git(root, ["commit", "-m", message]);
  return git(root, ["rev-parse", "HEAD"]).trim();
};
const initRepo = (root: string): void => {
  git(root, ["init", "-b", "main"]);
  git(root, ["config", "user.name", "Fixture"]);
  git(root, ["config", "user.email", "fixture@example.invalid"]);
};

const fixtureRoot = mkdtempSync(join(tmpdir(), "fetchmerge-root-artifacts-"));
try {
  const source = join(fixtureRoot, "source");
  const consumer = join(fixtureRoot, "consumer");
  mkdirSync(source);
  mkdirSync(consumer);
  initRepo(source);
  writeProtectedSource(source, "1.0.0");
  execFileSync("bun", ["install", "--lockfile-only", "--ignore-scripts"], { cwd: source });
  const sourceInitial = commit(source, "framework initial");

  initRepo(consumer);
  writeFileSync(join(consumer, "package.json"), json({
    name: "consumer",
    private: true,
    scripts: { build: "astro build" },
  }));
  writeFileSync(join(consumer, "tsconfig.hooks.json"), baseConfig);
  writeFileSync(join(consumer, "tsconfig.skills.json"), baseConfig);
  writeFileSync(join(consumer, "tsconfig.tests.json"), baseConfig);
  commit(consumer, "consumer initial");
  git(consumer, ["remote", "add", "tamdomasource", source]);
  git(consumer, ["fetch", "tamdomasource"]);

  const connector = resolve(import.meta.dir, "../scripts/run-root-artifact-merge.ts");
  const preFirst = git(consumer, ["rev-parse", "HEAD"]).trim();
  const missingGit = Bun.spawnSync([process.execPath, connector, preFirst, sourceInitial], {
    cwd: consumer,
    env: { ...process.env, PATH: join(fixtureRoot, "missing-git") },
  });
  const missingGitEvidence = JSON.parse(new TextDecoder().decode(missingGit.stderr)) as {
    context: {
      status: number | null;
      argv: string[];
      stdout: string;
      stderr: string;
      launch_error: string | null;
    };
  };
  assert(missingGit.exitCode !== 0, "missing Git executable exits non-zero");
  assert(missingGitEvidence.context.status === null, "missing Git executable normalizes status to null");
  assert(
    missingGitEvidence.context.stdout === "" && missingGitEvidence.context.stderr === "",
    "missing Git executable normalizes subprocess output",
  );
  assert(
    JSON.stringify(missingGitEvidence.context.argv) === JSON.stringify(["merge-base", preFirst, sourceInitial]),
    "missing Git executable retains exact merge-base argv",
  );
  assert(
    missingGitEvidence.context.launch_error?.includes("git") === true,
    "missing Git executable retains the executable-start cause",
  );
  const fatalMergeBase = Bun.spawnSync(["bun", connector, preFirst, "missing-upstream-ref"], { cwd: consumer });
  const fatalEvidence = JSON.parse(new TextDecoder().decode(fatalMergeBase.stderr)) as {
    context: { status: number; argv: string[]; stdout: string; stderr: string };
  };
  assert(fatalMergeBase.exitCode !== 0, "fatal merge-base failure exits non-zero");
  assert(fatalEvidence.context.status === 128, "merge-base status 128 is not misclassified as no-base");
  assert(
    JSON.stringify(fatalEvidence.context.argv) === JSON.stringify(["merge-base", preFirst, "missing-upstream-ref"]),
    "fatal Git evidence carries exact argv",
  );
  assert(
    fatalEvidence.context.stdout === "" && fatalEvidence.context.stderr.length > 0,
    "fatal Git evidence carries stdout and stderr context",
  );
  git(consumer, ["merge", "tamdomasource/main", "--allow-unrelated-histories", "-X", "theirs", "--no-commit", "--no-ff"]);
  const gitExecutable = execFileSync(process.platform === "win32" ? "where.exe" : "which", ["git"], {
    encoding: "utf8",
  }).trim().split(/\r?\n/)[0];
  const gitOnlyBin = join(fixtureRoot, "git-only-bin");
  mkdirSync(gitOnlyBin);
  symlinkSync(gitExecutable, join(gitOnlyBin, "git"));
  const terminalApply = Bun.spawnSync([process.execPath, connector, preFirst, sourceInitial], {
    cwd: consumer,
    env: { ...process.env, PATH: gitOnlyBin },
  });
  const terminalApplyText = new TextDecoder().decode(terminalApply.stderr);
  const terminalApplyLines = terminalApplyText.split(/\r?\n/);
  const terminalApplyWarning = JSON.parse(terminalApplyLines[0]) as RetryWarning;
  const terminalApplyEvidence = JSON.parse(terminalApplyLines.slice(1).join("\n")) as {
    context: {
      argv: string[];
      status: number | null;
      stdout: string;
      stderr: string;
      launch_error: string | null;
    };
    result: ProtectedArtifactResult;
  };
  assert(terminalApply.exitCode !== 0, "terminal apply failure exits non-zero");
  assert(
    terminalApplyWarning.event === "root_artifact_command_retry" &&
      terminalApplyText.match(/root_artifact_command_retry/g)?.length === 1,
    "terminal apply failure emits one structured warning before one retry",
  );
  assert(
    JSON.stringify(terminalApplyEvidence.context.argv) ===
      JSON.stringify([terminalApplyWarning.command, ...terminalApplyWarning.args]),
    "terminal apply failure carries the retried command's last-error context",
  );
  assert(
    terminalApplyEvidence.context.status === null &&
      terminalApplyEvidence.context.stdout === "" &&
      terminalApplyEvidence.context.stderr === "" &&
      terminalApplyEvidence.context.launch_error?.includes("bun") === true,
    "terminal apply failure normalizes and retains the last launch error",
  );
  assert(terminalApplyEvidence.result.files.length === 5, "terminal apply failure reports all five files");
  assert(
    terminalApplyEvidence.result.files.find(({ file }) => file === "package.json")?.preserved.includes("/scripts") === true,
    "terminal apply failure preserves calculated manifest pointers",
  );
  assert(
    terminalApplyEvidence.result.files.every(({ action }) => action !== "regenerated"),
    "terminal apply failure makes no false regeneration claim",
  );
  writeFileSync(join(consumer, "package.json"), json({ poison: "working-tree input must be ignored" }));
  const firstResult = JSON.parse(execFileSync("bun", [connector, preFirst, sourceInitial], {
    cwd: consumer,
    encoding: "utf8",
  })) as ProtectedArtifactResult;
  assert(firstResult.base_ref === null, "unrelated first merge reports a null base_ref");
  const firstPackage = JSON.parse(readFileSync(join(consumer, "package.json"), "utf8")) as Record<string, object | string>;
  assert((firstPackage.scripts as Record<string, string>).build === "astro build", "refs-only resolution ignores poisoned working-tree package");
  assert(existsSync(join(consumer, "bun.lock")), "absent Bun lockfile is regenerated");
  git(consumer, ["add", ...PROTECTED_ROOT_ARTIFACTS.map((entry) => entry.path)]);
  assert(git(consumer, ["diff", "--name-only", "--diff-filter=U"]).trim() === "", "first merge has no unmerged protected paths");
  git(consumer, ["commit", "--no-edit"]);

  writeProtectedSource(source, "2.0.0");
  const sourceSecond = commit(source, "framework update");
  git(consumer, ["fetch", "tamdomasource"]);
  const preSecond = git(consumer, ["rev-parse", "HEAD"]).trim();
  git(consumer, ["merge", "tamdomasource/main", "--allow-unrelated-histories", "-X", "theirs", "--no-commit", "--no-ff"]);
  const secondResult = JSON.parse(execFileSync("bun", [connector, preSecond, sourceSecond], {
    cwd: consumer,
    encoding: "utf8",
  })) as ProtectedArtifactResult;
  assert(secondResult.base_ref === sourceInitial, "repeat merge reports the real merge base");
  const secondPackage = JSON.parse(readFileSync(join(consumer, "package.json"), "utf8")) as {
    readonly frameworkVersion: string;
  };
  assert(secondPackage.frameworkVersion === "2.0.0", "repeat repository update advances the upstream framework leaf");
  git(consumer, ["add", ...PROTECTED_ROOT_ARTIFACTS.map((entry) => entry.path)]);
  git(consumer, ["commit", "--no-edit"]);

  const committedPaths = git(consumer, ["diff", "--name-only", "HEAD^", "HEAD"]).trim().split("\n").filter(Boolean);
  const protectedPaths = new Set<string>(PROTECTED_ROOT_ARTIFACTS.map((entry) => entry.path));
  assert(committedPaths.length > 0, "clean merge commit changes at least one file");
  assert(
    committedPaths.every((path) => protectedPaths.has(path)),
    "clean merge commit diff stays within the protected root artifacts",
  );

  const stableBefore = PROTECTED_ROOT_ARTIFACTS.map(({ path }) => readFileSync(join(consumer, path)));
  const stableLocal = git(consumer, ["rev-parse", "HEAD"]).trim();
  const stableResult = JSON.parse(execFileSync("bun", [connector, stableLocal, sourceSecond], {
    cwd: consumer,
    encoding: "utf8",
  })) as ProtectedArtifactResult;
  assert(stableResult.base_ref === sourceSecond, "identical rerun keeps the asserted merge base");
  const stableAfter = PROTECTED_ROOT_ARTIFACTS.map(({ path }) => readFileSync(join(consumer, path)));
  assert(stableBefore.every((bytes, index) => bytes.equals(stableAfter[index])), "second identical run is byte-stable for all protected files");

  const stubBin = join(fixtureRoot, "stub-bin");
  mkdirSync(stubBin);
  const stubBun = join(stubBin, "bun");
  writeFileSync(stubBun, "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  symlinkSync(gitExecutable, join(stubBin, "git"));
  const headBeforeFailingBun = git(consumer, ["rev-parse", "HEAD"]).trim();
  const failingBun = Bun.spawnSync([process.execPath, connector, stableLocal, sourceSecond], {
    cwd: consumer,
    env: { ...process.env, PATH: `${stubBin}:${dirname(gitExecutable)}:${process.env.PATH}` },
  });
  const failingBunText = new TextDecoder().decode(failingBun.stderr);
  const failingBunLines = failingBunText.split(/\r?\n/);
  const failingBunWarning = JSON.parse(failingBunLines[0]) as RetryWarning;
  const failingBunEvidence = JSON.parse(failingBunLines.slice(1).join("\n")) as {
    error: string;
    result: ProtectedArtifactResult;
  };
  assert(failingBun.exitCode !== 0, "failing Bun lockfile command exits the connector non-zero");
  assert(
    failingBunWarning.event === "root_artifact_command_retry",
    "failing Bun lockfile command emits one structured retry warning",
  );
  assert(
    failingBunEvidence.error === "LockfileCommandError",
    "failing Bun lockfile command reports LockfileCommandError evidence",
  );
  assert(
    failingBunEvidence.result.files.find(({ file }) => file === "bun.lock")?.action === "halted",
    "failing Bun lockfile command reports bun.lock halted",
  );
  assert(
    git(consumer, ["rev-parse", "HEAD"]).trim() === headBeforeFailingBun,
    "failing Bun lockfile command leaves HEAD unchanged",
  );

  const localPackage = JSON.parse(readFileSync(join(consumer, "package.json"), "utf8")) as Record<string, object | string | boolean>;
  writeFileSync(join(consumer, "package.json"), json({
    ...localPackage,
    frameworkVersion: "consumer-divergence",
  }));
  commit(consumer, "consumer divergent framework leaf");
  writeProtectedSource(source, "3.0.0");
  const sourceThird = commit(source, "framework divergent update");
  git(consumer, ["fetch", "tamdomasource"]);
  const preHalt = git(consumer, ["rev-parse", "HEAD"]).trim();
  const preHaltTree = git(consumer, ["rev-parse", "HEAD^{tree}"]).trim();
  git(consumer, ["merge", "tamdomasource/main", "--allow-unrelated-histories", "-X", "theirs", "--no-commit", "--no-ff"]);
  const halt = Bun.spawnSync(["bun", connector, preHalt, sourceThird], { cwd: consumer });
  assert(halt.exitCode !== 0, "divergent update connector exits non-zero");
  assert(readFileSync(join(consumer, ".git", "MERGE_HEAD"), "utf8").trim() === sourceThird, "halt leaves an abortable paused merge");
  git(consumer, ["merge", "--abort"]);
  assert(git(consumer, ["rev-parse", "HEAD^{tree}"]).trim() === preHaltTree, "git merge --abort restores the pre-merge tree");
} finally {
  rmSync(fixtureRoot, { recursive: true, force: true });
}

const fixtureElapsedMs = performance.now() - fixtureStartedAt;
assert(
  fixtureElapsedMs <= FIXTURE_BUDGET_MS,
  `fixture runner stays within its ${FIXTURE_BUDGET_MS}ms budget`,
);
console.log(`admin-fetchmerge root-artifact fixtures: ${passed} assertions passed`);
