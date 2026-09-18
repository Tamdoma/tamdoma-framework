#!/usr/bin/env bun

import { CANONICAL_HTTPS, DUMMY_ORIGIN, PUSH_BLOCK, cleanupPair, git, haltOf, outcomeOf, runRunner, setupPair } from "./fixture-harness";

let passed = 0;
const assert = (condition: boolean, message: string): void => {
  if (!condition) { throw new Error("FAIL: " + message); }
  passed += 1;
};

const stripGitSuffix = (url: string): string => url.endsWith(".git") ? url.slice(0, url.length - 4) : url;
const isCanon = (url: string): boolean => {
  const bare = stripGitSuffix(url.trim());
  return bare === "https://github.com/Tamdoma/tamdoma-framework" || bare === "git@github.com:Tamdoma/tamdoma-framework";
};
const remotesOf = (dir: string): string[] => git(dir, ["remote"]).split("\n").map((line) => line.trim()).filter((line) => line.length > 0).sort();
const pushUrlOf = (dir: string): string => git(dir, ["remote", "get-url", "--push", "tamdomasource"]);

// 1. origin canonical + no tamdomasource -> renamed.
const p1 = setupPair({});
git(p1.consumerDir, ["remote", "remove", "tamdomasource"]);
git(p1.consumerDir, ["remote", "set-url", "origin", CANONICAL_HTTPS]);
const r1 = runRunner(p1.consumerDir, ["--no-origin"]);
assert(r1.exitCode === 0, "renamed remotes run exits 0, got " + String(r1.exitCode) + ": " + r1.stderr.slice(0, 300));
assert(outcomeOf(r1) === "done", "renamed remotes run completes");
assert(JSON.stringify(remotesOf(p1.consumerDir)) === JSON.stringify(["tamdomasource"]), "origin renamed to tamdomasource");
assert(isCanon(git(p1.consumerDir, ["remote", "get-url", "tamdomasource"])), "renamed tamdomasource keeps canonical fetch URL");
assert(pushUrlOf(p1.consumerDir) === PUSH_BLOCK, "push URL forced on rename path");
cleanupPair(p1);

// 2. origin canonical + tamdomasource present -> origin removed.
const p2 = setupPair({});
git(p2.consumerDir, ["remote", "set-url", "origin", CANONICAL_HTTPS]);
const r2 = runRunner(p2.consumerDir, ["--no-origin"]);
assert(r2.exitCode === 0, "origin-removed run exits 0, got " + String(r2.exitCode) + ": " + r2.stderr.slice(0, 300));
assert(JSON.stringify(remotesOf(p2.consumerDir)) === JSON.stringify(["tamdomasource"]), "canonical origin removed when tamdomasource exists");
assert(isCanon(git(p2.consumerDir, ["remote", "get-url", "tamdomasource"])), "kept tamdomasource stays canonical");
assert(pushUrlOf(p2.consumerDir) === PUSH_BLOCK, "push URL forced on remove path");
cleanupPair(p2);

// 3. tamdomasource missing -> added.
const p3 = setupPair({});
git(p3.consumerDir, ["remote", "remove", "tamdomasource"]);
const r3 = runRunner(p3.consumerDir, []);
assert(r3.exitCode === 0, "tamdomasource-added run exits 0, got " + String(r3.exitCode) + ": " + r3.stderr.slice(0, 300));
assert(remotesOf(p3.consumerDir).indexOf("tamdomasource") >= 0, "missing tamdomasource is added");
assert(isCanon(git(p3.consumerDir, ["remote", "get-url", "tamdomasource"])), "added tamdomasource is canonical");
assert(git(p3.consumerDir, ["remote", "get-url", "origin"]) === DUMMY_ORIGIN, "project origin untouched");
assert(pushUrlOf(p3.consumerDir) === PUSH_BLOCK, "push URL forced on add path");
cleanupPair(p3);

// 4. a wrong push URL is reset to the block on every run.
const p4 = setupPair({});
git(p4.consumerDir, ["remote", "set-url", "--push", "tamdomasource", "https://example.com/wrong.git"]);
const r4 = runRunner(p4.consumerDir, []);
assert(r4.exitCode === 0, "push-reset run exits 0");
assert(pushUrlOf(p4.consumerDir) === PUSH_BLOCK, "wrong push URL reset to no_push");
cleanupPair(p4);

// 5. origin absent + no flag -> halt origin.
const p5 = setupPair({});
git(p5.consumerDir, ["remote", "remove", "origin"]);
const r5 = runRunner(p5.consumerDir, []);
assert(r5.exitCode === 2, "absent origin without flag exits 2");
const h5 = haltOf(r5);
assert(h5.key === "origin", "absent origin halts with key origin");
assert(h5.stage === "remotes", "origin halt is at stage remotes");
assert(git(p5.consumerDir, ["rev-parse", "HEAD"]) === p5.pre, "origin halt commits nothing");
cleanupPair(p5);

// 6. --origin sets the project origin and proceeds.
const p6 = setupPair({});
git(p6.consumerDir, ["remote", "remove", "origin"]);
const r6 = runRunner(p6.consumerDir, ["--origin", "https://example.com/p2.git"]);
assert(r6.exitCode === 0, "--origin run exits 0, got " + String(r6.exitCode) + ": " + r6.stderr.slice(0, 300));
assert(git(p6.consumerDir, ["remote", "get-url", "origin"]) === "https://example.com/p2.git", "--origin sets project origin");
cleanupPair(p6);

// 7. --origin with the canonical URL is rejected.
const p7 = setupPair({});
git(p7.consumerDir, ["remote", "remove", "origin"]);
const r7 = runRunner(p7.consumerDir, ["--origin", CANONICAL_HTTPS]);
assert(r7.exitCode === 2, "canonical --origin exits 2");
const h7 = haltOf(r7);
assert(h7.key === "origin", "canonical --origin halts with key origin");
assert(h7.evidence["rejected_url"] === CANONICAL_HTTPS, "rejection names the URL");
git(p7.consumerDir, ["remote", "add", "origin", DUMMY_ORIGIN]);
const r7b = runRunner(p7.consumerDir, ["--origin", CANONICAL_HTTPS]);
assert(r7b.exitCode === 2, "canonical --origin over existing origin exits 2");
assert(haltOf(r7b).key === "origin", "canonical --origin over existing origin halts origin");
assert(git(p7.consumerDir, ["remote", "get-url", "origin"]) === DUMMY_ORIGIN, "rejected --origin leaves origin unchanged");
cleanupPair(p7);

// 8. --no-origin proceeds without a project origin.
const p8 = setupPair({});
git(p8.consumerDir, ["remote", "remove", "origin"]);
const r8 = runRunner(p8.consumerDir, ["--no-origin"]);
assert(r8.exitCode === 0, "--no-origin run exits 0, got " + String(r8.exitCode) + ": " + r8.stderr.slice(0, 300));
assert(outcomeOf(r8) === "done", "--no-origin run completes");
assert(JSON.stringify(remotesOf(p8.consumerDir)) === JSON.stringify(["tamdomasource"]), "--no-origin adds no origin");
cleanupPair(p8);

console.log("admin-factory-update remotes fixtures: " + String(passed) + " assertions passed");
