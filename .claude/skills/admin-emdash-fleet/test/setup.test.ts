import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { fakeRunner, replay, type FakeRunner } from "./helpers/fake-runner";
import { parseLockRules, parseLifecycleRules, runSetup, type SetupRule } from "../scripts/run-setup";

const RECORDINGS = path.resolve(
  import.meta.dir,
  "..",
  "..",
  "dev-cf-workers-deploy",
  "data",
  "recordings",
  "wrangler-4.143.1",
  "emdash",
);
const recordedStdout = (name: string): string => readFileSync(path.join(RECORDINGS, name, "stdout.txt"), "utf8");

const BUCKET = "fleet-backups";
const NOW = new Date("2026-10-02T03:00:00Z");
const PROOF_KEY = "sites/_lockproof/20261002T030000Z";

// The recorded rule-list outputs (wrangler 4.143.1, label format).
const LOCK_LIST = recordedStdout("p3-r2-lock-list-configured");
const LIFECYCLE_LIST = recordedStdout("p3-r2-lifecycle-list-configured");
const NO_LOCK = recordedStdout("p3-r2-lock-list-empty");
const NO_LIFECYCLE = recordedStdout("p3-r2-lifecycle-list-empty");

const LOCK_RULE: SetupRule = { name: "backups-30d", prefix: "sites/", days: 30 };
const EXPIRY_RULE: SetupRule = { name: "expire-31d", prefix: "sites/", days: 31 };

type ListState = "empty" | "configured";
type World = { lock: ListState; lifecycle: ListState; objectGone: boolean; deleteThrows: boolean };

const startWorld = (overrides: Partial<World> = {}): World => ({
  lock: "empty",
  lifecycle: "empty",
  objectGone: false,
  deleteThrows: false,
  ...overrides,
});

const listCase = (kind: "lock" | "lifecycle", state: ListState): string =>
  `p3-r2-${kind}-list-${state}`;

// A fake account where lock add and lifecycle add make the matching list show
// the rule; every argv is answered from its emdash/ recording.
const makeRunner = (world: World, lockAfterAdd: ListState = "configured"): FakeRunner =>
  fakeRunner({
    respond: (args) => {
      const key = args.slice(0, 4).join(" ");
      switch (key) {
        case `r2 bucket create ${BUCKET}`:
          return replay(args);
        case `r2 bucket lock list`:
          return replay(args, { case: listCase("lock", world.lock) });
        case `r2 bucket lock add`:
          world.lock = lockAfterAdd;
          return replay(args);
        case `r2 bucket lifecycle list`:
          return replay(args, { case: listCase("lifecycle", world.lifecycle) });
        case `r2 bucket lifecycle add`:
          world.lifecycle = "configured";
          return replay(args);
        case `r2 object put ${BUCKET}/${PROOF_KEY}`:
          return replay(args);
        case `r2 object delete ${BUCKET}/${PROOF_KEY}`:
          // Injection: a refused delete stays a thrown DeployHalt, not a recording.
          if (world.deleteThrows) throw new DeployHalt("EMDASH_RESOURCE_CREATE_FAILED", "delete refused", "setup/lock-proof", { exit_code: 1 });
          return replay(args, { case: "p3-r2-object-delete-locked" });
        case `r2 object get ${BUCKET}/${PROOF_KEY}`:
          return replay(args, { case: world.objectGone ? "p3-r2-object-get-absent" : "p3-r2-object-get-locked" });
        default:
          throw new Error(`unexpected wrangler call: ${args.join(" ")}`);
      }
    },
  });

const clientWith = (buckets: string[][]) => {
  let reads = 0;
  return {
    listR2Buckets: async (): Promise<Array<{ name: string }>> => (buckets[Math.min(reads++, buckets.length - 1)] ?? []).map((name) => ({ name })),
  };
};

const run = (runner: FakeRunner, buckets: string[][]) => runSetup(runner, clientWith(buckets), { bucket: BUCKET }, NOW);
const callsStarting = (runner: FakeRunner, prefix: string): string[][] => runner.calls.filter((args) => args.join(" ").startsWith(prefix));

describe("rule list parsing", () => {
  test("parses the recorded lock list output", () => {
    expect(parseLockRules(LOCK_LIST)).toEqual([LOCK_RULE]);
  });

  test("parses the recorded lifecycle list output, skipping the default multipart abort rule", () => {
    expect(parseLifecycleRules(LIFECYCLE_LIST)).toEqual([EXPIRY_RULE]);
  });

  test("an empty bucket yields no rules", () => {
    expect(parseLockRules(NO_LOCK)).toEqual([]);
    expect(parseLifecycleRules(NO_LIFECYCLE)).toEqual([]);
  });

  test("a disabled rule is not a rule", () => {
    expect(parseLockRules(LOCK_LIST.replace("enabled:    Yes", "enabled:    No"))).toEqual([]);
  });

  test("parses several rules and the singular day form", () => {
    const two = `${LOCK_LIST}\n\nname:       other\nenabled:    Yes\nprefix:     (all prefixes)\ncondition:  after 1 day`;
    expect(parseLockRules(two)).toEqual([LOCK_RULE, { name: "other", prefix: "(all prefixes)", days: 1 }]);
  });
});

describe("criterion 2: bucket creation", () => {
  test("creates the bucket when the list lacks it and reads the list again", async () => {
    const runner = makeRunner(startWorld());
    const record = await run(runner, [[], [BUCKET]]);
    expect(callsStarting(runner, "r2 bucket create")).toEqual([["r2", "bucket", "create", BUCKET]]);
    expect(record.bucket_created).toBe(true);
  });

  test("makes no create call when the bucket exists", async () => {
    const runner = makeRunner(startWorld());
    const record = await run(runner, [[BUCKET]]);
    expect(callsStarting(runner, "r2 bucket create")).toEqual([]);
    expect(record.bucket_created).toBe(false);
  });

  test("fails when the bucket is still missing after create", async () => {
    const runner = makeRunner(startWorld());
    await expect(run(runner, [[], []])).rejects.toBeInstanceOf(DeployHalt);
    expect(callsStarting(runner, "r2 bucket lock")).toEqual([]);
  });
});

describe("criterion 3: lock rule", () => {
  test("adds the 30 day rule on sites/ then lists it and records the parsed rule", async () => {
    const runner = makeRunner(startWorld());
    const record = await run(runner, [[BUCKET]]);
    expect(callsStarting(runner, "r2 bucket lock add")).toEqual([
      ["r2", "bucket", "lock", "add", BUCKET, "backups-30d", "sites/", "--retention-days", "30"],
    ]);
    expect(runner.calls.findIndex((args) => args[3] === "list" && args[2] === "lock")).toBeLessThan(
      runner.calls.findIndex((args) => args[2] === "lock" && args[3] === "add"),
    );
    expect(runner.calls.filter((args) => args[2] === "lock" && args[3] === "list").length).toBe(2);
    expect(record.lock_rule).toEqual(LOCK_RULE);
  });

  test("skips lock add when the list already shows an equal rule", async () => {
    const runner = makeRunner(startWorld({ lock: "configured" }));
    const record = await run(runner, [[BUCKET]]);
    expect(callsStarting(runner, "r2 bucket lock add")).toEqual([]);
    expect(record.lock_rule).toEqual(LOCK_RULE);
  });

  test("a lock rule with different days is not equal, so add runs", async () => {
    let added = false;
    const runner = fakeRunner({
      respond: (args) => {
        const key = args.slice(0, 4).join(" ");
        if (key === `r2 bucket lock list`) {
          // Before the add the configured list shows the wrong retention
          // (injected mutation); after it, the recorded list applies.
          return replay(args, { case: "p3-r2-lock-list-configured", mutate: (r) => (added ? r : { ...r, stdout: r.stdout.replace("after 30 days", "after 1 day") }) });
        }
        if (key === `r2 bucket lock add`) {
          added = true;
          return replay(args);
        }
        if (key === `r2 bucket lifecycle list`) return replay(args, { case: "p3-r2-lifecycle-list-configured" });
        if (key === `r2 object delete ${BUCKET}/${PROOF_KEY}`) return replay(args, { case: "p3-r2-object-delete-locked" });
        if (key === `r2 object get ${BUCKET}/${PROOF_KEY}`) return replay(args, { case: "p3-r2-object-get-locked" });
        return replay(args);
      },
    });
    await run(runner, [[BUCKET]]);
    expect(callsStarting(runner, "r2 bucket lock add").length).toBe(1);
  });
});

describe("criterion 4: expiry rule", () => {
  test("adds the 31 day rule with --force then lists it", async () => {
    const runner = makeRunner(startWorld());
    const record = await run(runner, [[BUCKET]]);
    expect(callsStarting(runner, "r2 bucket lifecycle add")).toEqual([
      ["r2", "bucket", "lifecycle", "add", BUCKET, "expire-31d", "sites/", "--expire-days", "31", "--force"],
    ]);
    expect(record.expiry_rule).toEqual(EXPIRY_RULE);
  });

  test("skips lifecycle add when the list already shows an equal rule", async () => {
    const runner = makeRunner(startWorld({ lifecycle: "configured" }));
    const record = await run(runner, [[BUCKET]]);
    expect(callsStarting(runner, "r2 bucket lifecycle add")).toEqual([]);
    expect(record.expiry_rule).toEqual(EXPIRY_RULE);
  });
});

describe("criterion 6: failure paths", () => {
  test("a lock list that does not show the rule fails the run before the proof", async () => {
    const runner = makeRunner(startWorld(), "empty");
    await expect(run(runner, [[BUCKET]])).rejects.toBeInstanceOf(DeployHalt);
    expect(callsStarting(runner, "r2 object")).toEqual([]);
  });

  test("a lifecycle list that does not show the rule fails the run before the proof", async () => {
    const runner = fakeRunner({
      respond: (args) => {
        const key = args.slice(0, 4).join(" ");
        if (key === `r2 bucket lock list`) return replay(args, { case: "p3-r2-lock-list-configured" });
        if (key === `r2 bucket lifecycle list`) return replay(args, { case: "p3-r2-lifecycle-list-empty" });
        return replay(args);
      },
    });
    await expect(run(runner, [[BUCKET]])).rejects.toBeInstanceOf(DeployHalt);
    expect(callsStarting(runner, "r2 object")).toEqual([]);
  });
});

describe("criterion 5: lock proof", () => {
  test("puts, deletes, then gets the proof key and passes when the get succeeds", async () => {
    const runner = makeRunner(startWorld());
    const record = await run(runner, [[BUCKET]]);
    const objectCalls = callsStarting(runner, "r2 object");
    expect(objectCalls.map((args) => args[2])).toEqual(["put", "delete", "get"]);
    expect(objectCalls.map((args) => args[3])).toEqual([`${BUCKET}/${PROOF_KEY}`, `${BUCKET}/${PROOF_KEY}`, `${BUCKET}/${PROOF_KEY}`]);
    expect(objectCalls.every((args) => args.includes("--remote"))).toBe(true);
    expect(record.lock_proof).toEqual({ key: PROOF_KEY, delete_refused: false, get_succeeded: true });
  });

  test("under the recorded locked delete (exit 0) the get read-back still decides", async () => {
    const runner = makeRunner(startWorld());
    const record = await run(runner, [[BUCKET]]);
    // The recorded locked delete exits 0 yet the object survives; the proof
    // reports survival from the get, not from the delete exit code.
    expect(record.lock_proof).toEqual({ key: PROOF_KEY, delete_refused: false, get_succeeded: true });
  });

  test("tolerates and records a non-zero delete when the get still succeeds", async () => {
    const runner = makeRunner(startWorld({ deleteThrows: true }));
    const record = await run(runner, [[BUCKET]]);
    expect(record.lock_proof).toEqual({ key: PROOF_KEY, delete_refused: true, get_succeeded: true });
  });

  test("fails when the recorded absent get answers the key does not exist", async () => {
    const runner = makeRunner(startWorld({ objectGone: true }));
    await expect(run(runner, [[BUCKET]])).rejects.toBeInstanceOf(DeployHalt);
  });

  test("a put failure is not tolerated", async () => {
    const runner = fakeRunner({
      respond: (args) => {
        const key = args.slice(0, 4).join(" ");
        if (key === `r2 bucket lock list`) return replay(args, { case: "p3-r2-lock-list-configured" });
        if (key === `r2 bucket lifecycle list`) return replay(args, { case: "p3-r2-lifecycle-list-configured" });
        throw new DeployHalt("EMDASH_RESOURCE_CREATE_FAILED", "put failed", "setup/lock-proof", { exit_code: 1 });
      },
    });
    await expect(run(runner, [[BUCKET]])).rejects.toBeInstanceOf(DeployHalt);
    expect(callsStarting(runner, "r2 object delete")).toEqual([]);
  });
});

describe("criterion 7: record", () => {
  test("holds the rules and proof and no bucket name or env value", async () => {
    const runner = makeRunner(startWorld());
    const record = await run(runner, [[BUCKET]]);
    expect(record.ts).toBe("20261002T030000Z");
    expect(JSON.stringify(record)).not.toContain(BUCKET);
  });
});
