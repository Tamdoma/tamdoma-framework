#!/usr/bin/env bun
// release-workflow-strip: the shared release-tree builder drops
// issues/ and .github/workflows/release-branch.yml; the workflow's
// publish step delegates to it; installed copies leave through
// installed ownership.
// Criterion 1 (release-strip): a release built from a framework commit
// holding the release workflow, issues/ and one other workflow file
// drops the first two, keeps the third, leaves the checkout unchanged.
// Criterion 2 (workflow-shape): in a framework checkout the publish
// step's `run` line in the live workflow file is exactly the shared
// builder invocation; in an installed consumer the section skips.
// Criterion 2b (builder-check): the shared builder invocation produces
// a correct release in a package-free repo with a bare origin.
// Criterion 3 (installed-copy-removed, hand-deleted-copy): a consumer
// carrying the marker plus an unedited installed copy loses it on the
// next update; a consumer that deleted it by hand updates with no local
// edit reported.

import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { load as yamlLoad } from "js-yaml";

import {
  MARKER,
  assertCommitDelta,
  assertMarker,
  assertOwnedMatchesRelease,
  cleanupPair,
  git,
  ownedFiles,
  runRunner,
  setupPair,
  snapshotInventory,
  WORKTREE_ROOT,
  writeFile,
} from "./fixture-harness";

const NL = String.fromCharCode(10);
const WORKFLOW_REL = ".github/workflows/release-branch.yml";
const KEEP_WORKFLOW_REL = ".github/workflows/ci-checks.yml";
const BUILDER_REL = ".claude/skills/admin-factory-update/scripts/release-build.ts";
const BOT_NAME = "github-actions[bot]";
const BOT_EMAIL = "41898282+github-actions[bot]@users.noreply.github.com";
const NOOP_LINE = "release already matches main without issues/";
const EXPECTED_RUN = "bun " + BUILDER_REL;

type WorkflowStep = { name?: string; uses?: string; run?: string; env?: Record<string, string> };
type WorkflowDoc = { jobs?: { publish?: { steps?: WorkflowStep[] } } };

class SectionSkip extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SectionSkip";
  }
}

const failures: string[] = [];

const section = (name: string, fn: () => void): void => {
  try {
    fn();
    process.stdout.write("PASS " + name + NL);
  } catch (error) {
    if (error instanceof Error && error.name === "SectionSkip") {
      process.stdout.write("SKIP " + name + ": " + error.message.slice(0, 300) + NL);
      return;
    }
    const message: string = error instanceof Error ? error.message : String(error);
    failures.push(name + ": " + message);
    process.stdout.write("FAIL " + name + ": " + message.slice(0, 300) + NL);
  }
};

const assert = (cond: boolean, message: string): void => {
  if (!cond) {
    throw new Error(message);
  }
};

const treePaths = (repoDir: string, ref: string): string[] =>
  git(repoDir, ["ls-tree", "-r", "--name-only", ref]).split(NL).filter((s) => s.length > 0);

// --- Criterion 1: the shared builder strips release-branch.yml ---

const releaseStrip = (): void => {
  const pair = setupPair({
    frameworkBase: {
      [WORKFLOW_REL]: "name: release branch" + NL,
      [KEEP_WORKFLOW_REL]: "name: ci checks" + NL,
    },
  });
  try {
    const releaseSha = pair.releaseSha;
    assert(releaseSha !== null, "pair built no release");
    const paths = treePaths(pair.frameworkDir, releaseSha as string);
    assert(!paths.includes(WORKFLOW_REL), "release still ships " + WORKFLOW_REL);
    assert(paths.includes(KEEP_WORKFLOW_REL), "release dropped unrelated workflow " + KEEP_WORKFLOW_REL);
    assert(!paths.some((p) => p === "issues" || p.startsWith("issues/")), "release still ships issues/");
    const mainPaths = treePaths(pair.frameworkDir, pair.newSha);
    assert(mainPaths.includes(WORKFLOW_REL), "framework commit lost " + WORKFLOW_REL);
    assert(mainPaths.some((p) => p.startsWith("issues/")), "framework commit lost issues/");
    assert(git(pair.frameworkDir, ["rev-parse", "HEAD"]) === pair.newSha, "framework HEAD moved");
    assert(git(pair.frameworkDir, ["status", "--porcelain"]) === "", "framework worktree dirtied by release build");
  } finally {
    cleanupPair(pair);
  }
};

// --- Criterion 4 step: the default build drops reserved dev entries ---
// A file under integrations/tests and one under .claude/scoreboard are
// absent from the default release while an ordinary framework file stays.
// This guards the reserved entries surviving the move from RELEASE_DROPS
// literals into the shared reserved list.

const reservedEntryDropped = (): void => {
  const pair = setupPair({
    frameworkBase: {
      "integrations/tests/probe.md": "reserved integrations test probe\n",
      ".claude/scoreboard/probe.md": "reserved scoreboard probe\n",
    },
  });
  try {
    const releaseSha = pair.releaseSha;
    assert(releaseSha !== null, "pair built no release");
    const paths = treePaths(pair.frameworkDir, releaseSha as string);
    assert(!paths.some((p) => p.startsWith("integrations/tests/")), "default release still ships integrations/tests/");
    assert(!paths.some((p) => p.startsWith(".claude/scoreboard/")), "default release still ships .claude/scoreboard/");
    assert(paths.includes(".claude/keep.md"), "default release dropped ordinary framework file .claude/keep.md");
  } finally {
    cleanupPair(pair);
  }
};

// --- Criterion 2: the workflow's publish step names the shared builder ---

const workflowShape = (): void => {
  if (existsSync(path.join(WORKTREE_ROOT, MARKER))) {
    throw new SectionSkip("installed consumer: " + WORKFLOW_REL + " is not part of the installed release");
  }
  const workflowAbs = path.join(WORKTREE_ROOT, WORKFLOW_REL);
  if (!existsSync(workflowAbs)) {
    throw new Error(WORKFLOW_REL + " missing in a framework checkout");
  }
  const doc = yamlLoad(readFileSync(workflowAbs, "utf8")) as WorkflowDoc;
  const steps: WorkflowStep[] = (doc.jobs === undefined ? undefined : doc.jobs.publish === undefined ? undefined : doc.jobs.publish.steps) ?? [];
  const step = steps.find((s) => s.run !== undefined && s.run.includes("Publish") === false && (s.name ?? "").startsWith("Publish"));
  assert(step !== undefined && step.run !== undefined, "publish step with a run command not found in " + WORKFLOW_REL);
  const runCmd: string = (step as WorkflowStep).run as string;
  const runLines = runCmd.split(NL).map((l) => l.trim()).filter((l) => l.length > 0);
  assert(runLines.length === 1 && runLines[0] === EXPECTED_RUN, "publish step run is not exactly `" + EXPECTED_RUN + "`: " + JSON.stringify(runCmd));
  const plumbing = ["read-tree", "write-tree", "commit-tree", "update-index"];
  for (const word of plumbing) {
    assert(!runCmd.includes(word), "publish step still runs git plumbing inline: " + word);
  }
};

// --- Criterion 2b: the shared builder invocation produces a correct release ---

const builderCheck = (): void => {
  // Disposable framework repo + bare origin, no installed packages.
  const builderAbs = path.join(WORKTREE_ROOT, BUILDER_REL);
  assert(existsSync(builderAbs), "shared builder missing at " + BUILDER_REL);
  const root = mkdtempSync(path.join(tmpdir(), "release-step-"));
  try {
    const repo = path.join(root, "repo");
    const origin = path.join(root, "origin.git");
    mkdirSync(repo, { recursive: true });
    git(repo, ["init", "-b", "main"]);
    git(repo, ["config", "user.email", "fixtures@example.com"]);
    git(repo, ["config", "user.name", "Fixture Runner"]);
    git(repo, ["config", "commit.gpgsign", "false"]);
    writeFile(repo, "package.json", JSON.stringify({ name: "fixture-framework", private: true }) + NL);
    writeFile(repo, "issues/note.md", "# Framework note" + NL);
    writeFile(repo, WORKFLOW_REL, "name: release branch" + NL);
    writeFile(repo, KEEP_WORKFLOW_REL, "name: ci checks" + NL);
    mkdirSync(path.dirname(path.join(repo, BUILDER_REL)), { recursive: true });
    copyFileSync(builderAbs, path.join(repo, BUILDER_REL));
    const exclusionsRel = ".claude/workflow/scripts/lib/consumer-exclusions.ts";
    mkdirSync(path.dirname(path.join(repo, exclusionsRel)), { recursive: true });
    copyFileSync(path.join(WORKTREE_ROOT, exclusionsRel), path.join(repo, exclusionsRel));
    const reservedRel = ".claude/skills/admin-factory-update/scripts/reserved-dev-paths.ts";
    copyFileSync(path.join(WORKTREE_ROOT, reservedRel), path.join(repo, reservedRel));
    git(repo, ["add", "-A"]);
    git(repo, ["commit", "-qm", "framework main"]);
    const mainSha = git(repo, ["rev-parse", "HEAD"]);
    git(root, ["init", "-q", "--bare", origin]);
    git(repo, ["remote", "add", "origin", origin]);
    git(repo, ["push", "-q", "origin", "main"]);
    assert(!existsSync(path.join(repo, "node_modules")), "disposable repo unexpectedly has node_modules");

    const runStep = (): string => {
      try {
        return execFileSync("sh", ["-c", EXPECTED_RUN], {
          cwd: repo,
          env: { ...process.env, GITHUB_SHA: mainSha },
          encoding: "utf8",
          stdio: ["ignore", "pipe", "pipe"],
        });
      } catch (error) {
        const failure = error as { status?: number | null; stderr?: string | Buffer | null };
        throw new Error("publish step failed (status " + String(failure.status) + "): " + String(failure.stderr).slice(0, 1000));
      }
    };

    runStep();
    const lsRemote = git(repo, ["ls-remote", "origin", "refs/heads/release"]);
    const releaseSha = lsRemote.split(/\s/)[0] as string;
    assert(/^[0-9a-f]{40}$/.test(releaseSha), "publish step pushed no refs/heads/release: " + JSON.stringify(lsRemote));
    const releasePaths = treePaths(repo, releaseSha);
    assert(!releasePaths.includes(WORKFLOW_REL), "release still ships " + WORKFLOW_REL);
    assert(!releasePaths.some((p) => p.startsWith("issues/")), "release still ships issues/");
    assert(releasePaths.includes(KEEP_WORKFLOW_REL), "release dropped unrelated workflow " + KEEP_WORKFLOW_REL);
    // release-only-history criterion 1: a first release has no parent.
    const parents = git(repo, ["rev-list", "--parents", "-n", "1", releaseSha]).split(" ");
    assert(parents.length === 1, "first release parents not []: " + parents.join(" "));
    const author = git(repo, ["show", "-s", "--format=%an <%ae>", releaseSha]);
    assert(author === BOT_NAME + " <" + BOT_EMAIL + ">", "release author not the bot identity: " + author);
    const committer = git(repo, ["show", "-s", "--format=%cn <%ce>", releaseSha]);
    assert(committer === BOT_NAME + " <" + BOT_EMAIL + ">", "release committer not the bot identity: " + committer);

    const second = runStep();
    assert(second.includes(NOOP_LINE), "second publish did not print the no-op line: " + JSON.stringify(second));
    const again = git(repo, ["ls-remote", "origin", "refs/heads/release"]).split(/\s/)[0];
    assert(again === releaseSha, "no-op publish moved refs/heads/release");
    assert(git(repo, ["status", "--porcelain"]) === "", "publish step dirtied the disposable repo");
    assert(git(repo, ["rev-parse", "HEAD"]) === mainSha, "publish step moved HEAD");

    // release-only-history criterion 1: a release built on a changed main
    // has exactly one parent, the previous release, and names the main
    // SHA in its message.
    writeFile(repo, "docs/new.md", "# New\n");
    git(repo, ["add", "-A"]);
    git(repo, ["commit", "-qm", "framework main advance"]);
    const mainSha2 = git(repo, ["rev-parse", "HEAD"]);
    try {
      execFileSync("sh", ["-c", EXPECTED_RUN], {
        cwd: repo,
        env: { ...process.env, GITHUB_SHA: mainSha2 },
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (error) {
      const failure = error as { status?: number | null; stderr?: string | Buffer | null };
      throw new Error("second publish step failed (status " + String(failure.status) + "): " + String(failure.stderr).slice(0, 1000));
    }
    const releaseSha2 = git(repo, ["ls-remote", "origin", "refs/heads/release"]).split(/\s/)[0] as string;
    assert(/^[0-9a-f]{40}$/.test(releaseSha2) && releaseSha2 !== releaseSha, "second publish did not move refs/heads/release: " + releaseSha2);
    const parents2 = git(repo, ["rev-list", "--parents", "-n", "1", releaseSha2]).split(" ");
    assert(parents2.length === 2 && parents2[1] === releaseSha, "second release parents not [previous release]: " + parents2.join(" "));
    const message2 = git(repo, ["show", "-s", "--format=%B", releaseSha2]);
    assert(message2.includes(mainSha2), "second release message does not name the main SHA: " + JSON.stringify(message2.slice(0, 200)));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

// --- Criterion 3: installed copies leave through installed ownership ---

const installedCopyRemoved = (): void => {
  const pair = setupPair({
    oldReleaseDrops: ["issues"],
    frameworkBase: {
      [WORKFLOW_REL]: "name: release branch" + NL,
      [KEEP_WORKFLOW_REL]: "name: ci checks" + NL,
    },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
  });
  try {
    const release = pair.releaseSha;
    assert(release !== null, "pair built no new release");
    const fileAbs = path.join(pair.consumerDir, WORKFLOW_REL);
    assert(existsSync(fileAbs), "consumer lacks the unedited installed copy " + WORKFLOW_REL);
    const installedPaths = treePaths(pair.consumerDir, pair.oldReleaseSha);
    assert(installedPaths.includes(WORKFLOW_REL), "legacy release lacks " + WORKFLOW_REL + "; fixture cannot prove installed-ownership removal");
    const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release as string);
    const result = runRunner(pair.consumerDir, []);
    assert(result.exitCode === 0, "update run failed or stopped on a local edit: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 400));
    assert(!existsSync(fileAbs), "installed copy " + WORKFLOW_REL + " still present after update");
    assert(!treePaths(pair.consumerDir, "HEAD").includes(WORKFLOW_REL), WORKFLOW_REL + " still committed in consumer HEAD");
    assertOwnedMatchesRelease(pair.consumerDir, release as string, owned);
    assertMarker(pair.consumerDir, release as string);
    assertCommitDelta(pair.consumerDir, pair.pre, 1);
  } finally {
    cleanupPair(pair);
  }
};

const handDeletedCopy = (): void => {
  const pair = setupPair({
    oldReleaseDrops: ["issues"],
    frameworkBase: {
      [WORKFLOW_REL]: "name: release branch" + NL,
      [KEEP_WORKFLOW_REL]: "name: ci checks" + NL,
    },
    frameworkUpdate: { "docs/keep.md": "# Docs\n\nChanged upstream.\n" },
    consumerExtraFiles: { [WORKFLOW_REL]: null },
  });
  try {
    const release = pair.releaseSha;
    assert(release !== null, "pair built no new release");
    const fileAbs = path.join(pair.consumerDir, WORKFLOW_REL);
    assert(!existsSync(fileAbs), "fixture wrong: consumer still has " + WORKFLOW_REL);
    assert(!treePaths(pair.consumerDir, "HEAD").includes(WORKFLOW_REL), "fixture wrong: hand-deletion not committed");
    const owned = ownedFiles(pair.consumerDir, pair.oldReleaseSha, release as string);
    const result = runRunner(pair.consumerDir, []);
    assert(result.exitCode === 0, "hand-deleted consumer reported a local edit: exit=" + String(result.exitCode) + " out=" + result.stdout.slice(0, 400));
    assert(!existsSync(fileAbs), WORKFLOW_REL + " reappeared after update");
    assertMarker(pair.consumerDir, release as string);
    assertCommitDelta(pair.consumerDir, pair.pre, 1);
    assertOwnedMatchesRelease(pair.consumerDir, release as string, owned);
  } finally {
    cleanupPair(pair);
  }
};

section("release-strip", releaseStrip);
section("reserved-entry-dropped", reservedEntryDropped);
section("workflow-shape", workflowShape);
section("builder-check", builderCheck);
section("installed-copy-removed", installedCopyRemoved);
section("hand-deleted-copy", handDeletedCopy);

if (failures.length > 0) {
  process.stdout.write("FAILED (" + String(failures.length) + "):" + NL);
  for (const f of failures) process.stdout.write("- " + f + NL);
  throw new Error(String(failures.length) + " section(s) failed");
}
process.stdout.write("release-strip-ok" + NL);
