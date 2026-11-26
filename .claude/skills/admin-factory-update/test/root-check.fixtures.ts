#!/usr/bin/env bun
// --check shared-root output (A16, N4): one "shared: <path> <outcome>"
// line per considered path covering block-replaced/-adopted/-removed,
// seed-created/-skipped, package key taken/kept/removed lists and the
// lock-staged:* notes for the keep/incoming/rebuilt rules, which state
// that bun finishes the lock without running it during the preview. A
// shared exit-2 key stop prints "package.json <key>" lines and still
// exits 0; a shared exit-1 stop prints refusal: lines and exits 1 before
// any preview lines. Every --check leaves tree, index and marker
// unchanged with zero commits.

import {
  assertCommitDelta,
  assertMarker,
  assertTreeUnchanged,
  cleanupPair,
  runRunner,
  runRunnerWithGenesis,
  setupPair,
  snapshotInventory,
} from "./fixture-harness";

const NL: string = String.fromCharCode(10);
const CL_BEGIN: string = "<!-- TAMDOMA-FRAMEWORK v2.0.0 -->";
const CL_END: string = "<!-- /TAMDOMA-FRAMEWORK -->";
const GI_BEGIN: string = "# >>> tamdoma-framework >>>";
const GI_END: string = "# <<< tamdoma-framework <<<";
const ADOPT_NOTE: string = "block-adopted; old framework lines kept below the block, old negations can still override";

const giMarked = (inner: string): string => GI_BEGIN + NL + inner + GI_END + NL;
const manifest = (extra: Record<string, unknown>): string =>
  JSON.stringify({ name: "fixture-framework", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, ...extra }, null, 2) + NL;

const assertIdle = (label: string, pair: { consumerDir: string; pre: string; oldReleaseSha: string }, before: Record<string, string>): void => {
  assertTreeUnchanged(pair.consumerDir, before, pair.pre);
  assertMarker(pair.consumerDir, pair.oldReleaseSha);
  assertCommitDelta(pair.consumerDir, pair.pre, 0);
};

// Case A: replace, adopt, seed-create, keys taken/kept, staged keep.
// Scripts-only framework change keeps merged deps equal to HEAD's and
// the incoming lock equal to the installed lock -> rule 1
// lock-staged:kept.
{
  const pair = setupPair({
    frameworkBase: {
      "CLAUDE.md": "# Guide" + NL + NL + CL_BEGIN + NL + "framework old" + NL + CL_END + NL,
      ".gitignore": ".spec/" + NL + "node_modules/" + NL,
      "package.json": manifest({ scripts: { build: "echo old", test: "echo t" } }),
      "bun.lock": "lock-A" + NL,
    },
    frameworkUpdate: {
      "CLAUDE.md": "# Guide" + NL + NL + CL_BEGIN + NL + "framework new" + NL + CL_END + NL,
      ".gitignore": giMarked(".spec/" + NL + "node_modules/" + NL + ".env.local" + NL),
      ".mcp.json": JSON.stringify({ mcpServers: { alpha: { command: "alpha" } } }, null, 2) + NL,
      "package.json": manifest({ scripts: { build: "echo new", test: "echo t", lint: "echo l" } }),
    },
    consumerExtraFiles: {
      ".gitignore": ".spec/" + NL + "node_modules/" + NL + ".env.secret" + NL,
    },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const check = runRunner(dir, ["--check"]);
  if (check.exitCode !== 0) {
    throw new Error("case A --check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 800));
  }
  const want: string =
    "shared: CLAUDE.md block-replaced" + NL +
    "shared: .gitignore " + ADOPT_NOTE + NL +
    "shared: .mcp.json seed-created" + NL +
    "shared: package.json keys taken=scripts.build,scripts.lint kept=scripts.test removed=" + NL +
    "shared: bun.lock lock-staged:kept" + NL;
  if (check.stdout !== want) {
    throw new Error("case A output mismatch:" + NL + "want: " + JSON.stringify(want) + NL + "got:  " + JSON.stringify(check.stdout));
  }
  assertIdle("case A", pair, before);
  cleanupPair(pair);
  process.stdout.write("check-block-replaced-adopted-ok" + NL);
}

// Case B: block-removed (release drops CLAUDE.md), seed-skipped (release
// drops .mcp.json but HEAD has it), lock-incoming (script change with a
// shipped lock that differs from the installed lock).
{
  const oldBlock: string = CL_BEGIN + NL + "framework old" + NL + CL_END;
  const pair = setupPair({
    frameworkBase: {
      "CLAUDE.md": oldBlock + NL,
      ".mcp.json": JSON.stringify({ mcpServers: { alpha: { command: "alpha" } } }, null, 2) + NL,
      "package.json": manifest({ scripts: { build: "echo old" } }),
      "bun.lock": "lock-A" + NL,
    },
    frameworkUpdate: {
      "CLAUDE.md": null,
      ".mcp.json": null,
      "package.json": manifest({ scripts: { build: "echo new" } }),
      "bun.lock": "lock-B" + NL,
    },
    consumerExtraFiles: {
      "CLAUDE.md": "consumer top" + NL + oldBlock + NL + "consumer tail" + NL,
    },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const check = runRunner(dir, ["--check"]);
  if (check.exitCode !== 0) {
    throw new Error("case B --check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 800));
  }
  const want: string =
    "shared: CLAUDE.md block-removed" + NL +
    "shared: .gitignore unchanged" + NL +
    "shared: .mcp.json seed-skipped" + NL +
    "shared: package.json keys taken=scripts.build kept= removed=" + NL +
    "shared: bun.lock lock-staged:incoming" + NL;
  if (check.stdout !== want) {
    throw new Error("case B output mismatch:" + NL + "want: " + JSON.stringify(want) + NL + "got:  " + JSON.stringify(check.stdout));
  }
  assertIdle("case B", pair, before);
  cleanupPair(pair);
  process.stdout.write("check-block-removed-seed-skipped-ok" + NL);
}

// Case C: a both-sides-changed script is an exit-2 stop that previews as
// "package.json scripts.build" next to the shared lines, still exit 0
// (N4). The consumer's extra dep makes merged deps differ from incoming,
// so the lock previews lock-rebuilt with a dead registry proving no
// staging ran.
{
  const pair = setupPair({
    frameworkBase: {
      "package.json": manifest({ scripts: { build: "echo old" } }),
      "bun.lock": "lock-A" + NL,
    },
    frameworkUpdate: {
      "package.json": manifest({ scripts: { build: "echo new" }, dependencies: { newdep: "2.0.0" } }),
      "bun.lock": "lock-B" + NL,
    },
    consumerExtraFiles: {
      "package.json": JSON.stringify(
        { name: "consumer-app", private: true, type: "commonjs", engines: { bun: ">=1.3.4" }, scripts: { build: "echo consumer" }, dependencies: { sharp: "3.0.0" } },
        null,
        2,
      ) + NL,
      ".npmrc": "registry=http://127.0.0.1:1/" + NL,
    },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const check = runRunnerWithGenesis(dir, ["--check"], pair.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("case C --check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 800));
  }
  const want: string =
    "shared: .gitignore unchanged" + NL +
    "shared: package.json keys taken=dep.newdep kept= removed=" + NL +
    "shared: bun.lock lock-staged:rebuilt" + NL +
    "package.json scripts.build" + NL;
  if (check.stdout !== want) {
    throw new Error("case C output mismatch:" + NL + "want: " + JSON.stringify(want) + NL + "got:  " + JSON.stringify(check.stdout));
  }
  assertIdle("case C", pair, before);
  cleanupPair(pair);
  process.stdout.write("check-exit2-lock-rebuilt-ok" + NL);
}

// Case D: a consumer-edited CLAUDE.md block is an exit-1 stop. --check
// prints refusal: lines and exits 1 before any shared preview lines.
{
  const pair = setupPair({
    frameworkBase: {
      "CLAUDE.md": CL_BEGIN + NL + "framework old" + NL + CL_END + NL,
    },
    frameworkUpdate: {
      "CLAUDE.md": CL_BEGIN + NL + "framework new" + NL + CL_END + NL,
    },
    consumerExtraFiles: {
      "CLAUDE.md": CL_BEGIN + NL + "consumer edited" + NL + CL_END + NL,
    },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const check = runRunner(dir, ["--check"]);
  if (check.exitCode !== 1) {
    throw new Error("case D --check: expected exit 1, got " + String(check.exitCode) + " out=" + check.stdout.slice(0, 800));
  }
  const firstLine: string = check.stderr.split(NL)[0] ?? "";
  if (!firstLine.startsWith("refusal: CLAUDE.md ") || !check.stderr.includes("move project text outside the TAMDOMA-FRAMEWORK markers")) {
    throw new Error("case D missing CLAUDE.md refusal line: " + JSON.stringify(check.stderr.slice(0, 800)));
  }
  if (check.stdout !== "") {
    throw new Error("case D printed stdout after an exit-1 stop: " + JSON.stringify(check.stdout.slice(0, 800)));
  }
  if (check.stderr.includes("shared:") || check.stderr.includes("write:") || check.stderr.includes("local-edit:")) {
    throw new Error("case D printed preview lines after an exit-1 stop: " + JSON.stringify(check.stderr.slice(0, 800)));
  }
  assertIdle("case D", pair, before);
  cleanupPair(pair);
  process.stdout.write("check-exit1-refusal-ok" + NL);
}

// Case E (criterion 5): a keep-rule lock previews lock-staged:kept and
// runs no staged bun build. The stale fake consumer lock plus a dead
// registry would make any staged build exit nonzero, so exit 0 proves
// the preview did not run bun.
{
  const pair = setupPair({
    frameworkBase: {
      "package.json": manifest({ scripts: { build: "echo old" } }),
      "bun.lock": "lock-A" + NL,
    },
    frameworkUpdate: {
      "package.json": manifest({ scripts: { build: "echo new" } }),
    },
    consumerExtraFiles: {
      "package.json": manifest({ name: "consumer-app", scripts: { build: "echo old" }, dependencies: { sharp: "9.9.9" } }),
      "bun.lock": "stale consumer lock" + NL,
      ".npmrc": "registry=http://127.0.0.1:1/" + NL,
    },
  });
  const dir: string = pair.consumerDir;
  const before = snapshotInventory(dir);
  const check = runRunnerWithGenesis(dir, ["--check"], pair.oldReleaseSha);
  if (check.exitCode !== 0) {
    throw new Error("case E --check failed: exit=" + String(check.exitCode) + " out=" + check.stdout.slice(0, 800));
  }
  const want: string =
    "shared: .gitignore unchanged" + NL +
    "shared: package.json keys taken=scripts.build kept= removed=" + NL +
    "shared: bun.lock lock-staged:kept" + NL;
  if (check.stdout !== want) {
    throw new Error("case E output mismatch:" + NL + "want: " + JSON.stringify(want) + NL + "got:  " + JSON.stringify(check.stdout));
  }
  assertIdle("case E", pair, before);
  cleanupPair(pair);
  process.stdout.write("check-keep-staged-note-ok" + NL);
}
