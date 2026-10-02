import { describe, expect, test } from "bun:test";
import { DeployHalt } from "../../dev-cf-workers-deploy/scripts/libraries/halt-codes";
import { fakeRunner, type FakeRunner } from "./helpers/fake-runner";
import { parseLockRules, parseLifecycleRules, runSetup, type SetupRule } from "../scripts/run-setup";

const BUCKET = "fleet-backups";
const NOW = new Date("2026-10-02T03:00:00Z");
const PROOF_KEY = "sites/_lockproof/20261002T030000Z";

// Shape printed by wrangler 4.143.1 (formatLabelledValues over tableFromBucketLockRulesResponse and tableFromLifecycleRulesResponse).
const LOCK_LIST = `Listing lock rules for bucket '${BUCKET}'...
name:       backups-30d
enabled:    Yes
prefix:     sites/
condition:  after 30 days`;
const LIFECYCLE_LIST = `Listing lifecycle rules for bucket '${BUCKET}'...
name:     expire-31d
enabled:  Yes
prefix:   sites/
action:   Expire objects after 31 days`;
const NO_LOCK = `Listing lock rules for bucket '${BUCKET}'...\nThere are no lock rules for bucket '${BUCKET}'.`;
const NO_LIFECYCLE = `Listing lifecycle rules for bucket '${BUCKET}'...\nThere are no lifecycle rules for bucket '${BUCKET}'.`;

const LOCK_RULE: SetupRule = { name: "backups-30d", prefix: "sites/", days: 30 };
const EXPIRY_RULE: SetupRule = { name: "expire-31d", prefix: "sites/", days: 31 };

type World = { lock: string; lifecycle: string; objectGone: boolean; deleteThrows: boolean };

const startWorld = (overrides: Partial<World> = {}): World => ({
  lock: NO_LOCK,
  lifecycle: NO_LIFECYCLE,
  objectGone: false,
  deleteThrows: false,
  ...overrides,
});

const key = (args: string[]): string => args.slice(0, 4).join(" ");

// A fake bucket where lock add and lifecycle add make the matching list show the rule.
const makeRunner = (world: World, lockAfterAdd: string = LOCK_LIST): FakeRunner =>
  fakeRunner({
    respond: (args) => {
      switch (key(args)) {
        case `r2 bucket create ${BUCKET}`:
          return "Created bucket";
        case `r2 bucket lock add`:
          world.lock = lockAfterAdd;
          return "Added lock rule";
        case `r2 bucket lock list`:
          return world.lock;
        case `r2 bucket lifecycle add`:
          world.lifecycle = LIFECYCLE_LIST;
          return "Added lifecycle rule";
        case `r2 bucket lifecycle list`:
          return world.lifecycle;
        case `r2 object put ${BUCKET}/${PROOF_KEY}`:
          return "Upload complete";
        case `r2 object delete ${BUCKET}/${PROOF_KEY}`:
          if (world.deleteThrows) throw new DeployHalt("EMDASH_RESOURCE_CREATE_FAILED", "delete refused", "setup/lock-proof", { exit_code: 1 });
          return "Delete complete";
        case `r2 object get ${BUCKET}/${PROOF_KEY}`:
          if (world.objectGone) throw new DeployHalt("EMDASH_RESOURCE_CREATE_FAILED", "The specified key does not exist", "setup/lock-proof", { exit_code: 1 });
          return "Download complete";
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

  test("parses the recorded lifecycle list output", () => {
    expect(parseLifecycleRules(LIFECYCLE_LIST)).toEqual([EXPIRY_RULE]);
  });

  test("an empty bucket yields no rules", () => {
    expect(parseLockRules(NO_LOCK)).toEqual([]);
    expect(parseLifecycleRules(NO_LIFECYCLE)).toEqual([]);
  });

  test("a disabled rule is not a rule", () => {
    expect(parseLockRules(LOCK_LIST.replace("Yes", "No"))).toEqual([]);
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
    const runner = makeRunner(startWorld({ lock: LOCK_LIST }));
    const record = await run(runner, [[BUCKET]]);
    expect(callsStarting(runner, "r2 bucket lock add")).toEqual([]);
    expect(record.lock_rule).toEqual(LOCK_RULE);
  });

  test("a lock rule with different days is not equal, so add runs", async () => {
    const runner = makeRunner(startWorld({ lock: LOCK_LIST.replace("30 days", "1 day") }));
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
    const runner = makeRunner(startWorld({ lifecycle: LIFECYCLE_LIST }));
    const record = await run(runner, [[BUCKET]]);
    expect(callsStarting(runner, "r2 bucket lifecycle add")).toEqual([]);
    expect(record.expiry_rule).toEqual(EXPIRY_RULE);
  });
});

describe("criterion 6: failure paths", () => {
  test("a lock list that does not show the rule fails the run before the proof", async () => {
    const runner = makeRunner(startWorld(), NO_LOCK);
    await expect(run(runner, [[BUCKET]])).rejects.toBeInstanceOf(DeployHalt);
    expect(callsStarting(runner, "r2 object")).toEqual([]);
  });

  test("a lifecycle list that does not show the rule fails the run before the proof", async () => {
    const runner = fakeRunner({
      respond: (args) => (args[2] === "lock" && args[3] === "list" ? LOCK_LIST : args[2] === "lifecycle" && args[3] === "list" ? NO_LIFECYCLE : "ok"),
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

  test("tolerates and records a non-zero delete when the get still succeeds", async () => {
    const runner = makeRunner(startWorld({ deleteThrows: true }));
    const record = await run(runner, [[BUCKET]]);
    expect(record.lock_proof).toEqual({ key: PROOF_KEY, delete_refused: true, get_succeeded: true });
  });

  test("fails when the get fails, even though the delete printed success", async () => {
    const runner = makeRunner(startWorld({ objectGone: true }));
    await expect(run(runner, [[BUCKET]])).rejects.toBeInstanceOf(DeployHalt);
  });

  test("a put failure is not tolerated", async () => {
    const runner = fakeRunner({
      respond: (args) => {
        if (args[2] === "lock" && args[3] === "list") return LOCK_LIST;
        if (args[2] === "lifecycle" && args[3] === "list") return LIFECYCLE_LIST;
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
