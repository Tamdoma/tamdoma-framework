import { afterEach, expect, test } from "bun:test";
import { checkLiveness, settleAddresses } from "../../../subroutines/validation/liveness";
import { DeployHalt } from "../../../scripts/libraries/halt-codes";
import type { DohQueryInput, DohQueryResult } from "../../../../_shared/libraries/cf-transport";

const originalFetch = globalThis.fetch;

const htmlFetch = (async () =>
  new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } })) as unknown as typeof fetch;

const input = (infrastructure: Record<string, unknown> = {}) => ({
  domain: "site-1.example.test",
  url: "https://site-1.example.test/",
  skipLiveness: false,
  dryRun: false,
  config: { infrastructure: { cf_hosting_pool: [], liveness_check_timeout_seconds: 1, ...infrastructure } },
} as unknown as Parameters<typeof checkLiveness>[0]);

const CLOUDFLARE = "https://cloudflare-dns.com/dns-query";
const GOOGLE = "https://dns.google/resolve";

// Deterministic DoH doubles: a reply map keys `${resolver}|${type}` to one
// outcome; `positive` keeps the first non-empty address list per type.
type DohReply = { addresses: string[] } | "nxdomain" | "no-answer" | { failure: string };
type DohReplies = Record<string, DohReply>;

const dohResult = (replies: DohReplies): DohQueryResult => {
  const positive = new Map<number, string[]>();
  const outcomes: DohQueryResult["outcomes"] = [];
  for (const [key, reply] of Object.entries(replies)) {
    const [resolver, typeText] = key.split("|");
    const type = Number(typeText);
    if (typeof reply === "object" && "addresses" in reply) {
      outcomes.push({ resolver, type, outcome: { kind: "addresses", addresses: reply.addresses } });
      if (reply.addresses.length > 0 && !positive.has(type)) positive.set(type, reply.addresses);
    } else if (reply === "nxdomain") outcomes.push({ resolver, type, outcome: { kind: "nxdomain" } });
    else if (reply === "no-answer") outcomes.push({ resolver, type, outcome: { kind: "no-answer" } });
    else if (typeof reply === "object" && "failure" in reply) outcomes.push({ resolver, type, outcome: { kind: "failure", error: reply.failure } });
  }
  return { positive, outcomes };
};

// `spec` is either a map or a function returning one per query; `uniform`
// expands a single reply to every (resolver, type) pair the query names.
const dohOf = (spec: DohReplies | ((query: DohQueryInput, call: number) => DohReplies)) => {
  const calls: DohQueryInput[] = [];
  const doh = async (query: DohQueryInput): Promise<DohQueryResult> => {
    calls.push(query);
    return dohResult(typeof spec === "function" ? spec(query, calls.length) : spec);
  };
  return { doh, calls };
};

const uniform = (reply: DohReply) => (query: DohQueryInput): DohReplies =>
  Object.fromEntries(query.resolvers.flatMap((resolver) => query.types.map((type) => [`${resolver}|${type}`, reply] as const)));

const settledDoh = (addresses: string[] = ["203.0.113.10"]) => dohOf(uniform({ addresses })).doh;

const noSleep = async () => {};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("liveness requires text/html title", async () => {
  globalThis.fetch = htmlFetch;
  const result = await checkLiveness(input(), { doh: settledDoh(), sleep: noSleep });
  expect(result.livenessCheck.skipped).toBe(false);
  if (!result.livenessCheck.skipped) expect(result.livenessCheck.title).toBe("ok");
  expect(result.addresses).toEqual(["203.0.113.10"]);
});

test("liveness rejects non-html response", async () => {
  globalThis.fetch = (async () =>
    new Response("{}", { status: 200, headers: { "content-type": "application/json" } })) as unknown as typeof fetch;
  await expect(checkLiveness(input(), { doh: settledDoh(), sleep: noSleep })).rejects.toThrow("LIVENESS_HTTP_ERROR");
});

test("liveness keeps polling through NXDOMAIN until an address appears", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  }) as unknown as typeof fetch;
  const { doh, calls } = dohOf((query, call) => uniform(call < 3 ? "nxdomain" : { addresses: ["203.0.113.10"] })(query));
  const result = await checkLiveness(input(), { doh, sleep: noSleep });
  expect(calls.length).toBe(3);
  expect(fetches).toBe(1);
  expect(result.livenessCheck.skipped).toBe(false);
});

test("settle timeout with both resolvers failing names each resolver's error", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  }) as unknown as typeof fetch;
  const { doh } = dohOf(uniform({ failure: "SERVFAIL" }));
  const error = await checkLiveness(input({ liveness_settle_timeout_sec: 1 }), { doh }).then(
    () => { throw new Error("expected a halt"); },
    (thrown) => thrown as Error,
  );
  expect(error.message).toContain("LIVENESS_SETTLE_TIMEOUT");
  expect(error.message).toContain("cloudflare-dns.com");
  expect(error.message).toContain("dns.google");
  expect(error.message).toContain("SERVFAIL");
  expect(fetches).toBe(0);
});

// A zero settle budget is an already-expired deadline: no query launches and
// the halt names each resolver with its per-type placeholder (review B-F1).
test("settle timeout at zero budget launches nothing and names each resolver", async () => {
  let calls = 0;
  const doh: NonNullable<Parameters<typeof checkLiveness>[1]>["doh"] = async () => {
    calls += 1;
    return { positive: new Map(), outcomes: [] };
  };
  const error = await checkLiveness(input({ liveness_settle_timeout_sec: 0 }), { doh, sleep: noSleep }).then(
    () => { throw new Error("expected a halt"); },
    (thrown) => thrown as Error,
  );
  expect(calls).toBe(0);
  expect(error.message).toContain("LIVENESS_SETTLE_TIMEOUT");
  expect(error.message).toContain("cloudflare-dns.com");
  expect(error.message).toContain("dns.google");
  expect(error.message).toContain("no answer before deadline");
});

test("settle timeout on NXDOMAIN names each resolver and polled until the deadline", async () => {
  const { doh, calls } = dohOf(uniform("nxdomain"));
  const error = await checkLiveness(input({ liveness_settle_timeout_sec: 1 }), { doh }).then(
    () => { throw new Error("expected a halt"); },
    (thrown) => thrown as Error,
  );
  expect(error.message).toContain("LIVENESS_SETTLE_TIMEOUT");
  expect(error.message).toContain("NXDOMAIN");
  expect(calls.length).toBeGreaterThan(0);
});

test("one failing resolver does not stall a poll when the other answers", async () => {
  const { doh, calls } = dohOf(() => ({
    [`${CLOUDFLARE}|1`]: { failure: "The operation timed out." },
    [`${GOOGLE}|1`]: { addresses: ["203.0.113.10"] },
  }));
  globalThis.fetch = htmlFetch;
  const result = await settleAddresses("site-1.example.test", input().config, { doh, sleep: noSleep });
  expect(result).toEqual(["203.0.113.10"]);
  expect(calls.length).toBe(1);
});

test("liveness honors configured attempts across addresses", async () => {
  let fetches = 0;
  globalThis.fetch = (async () => {
    fetches += 1;
    throw new Error("cert provisioning");
  }) as unknown as typeof fetch;
  await expect(checkLiveness(input({ liveness_check_attempts: 2, liveness_check_backoff_seconds: 0 }), {
    doh: settledDoh(),
    sleep: noSleep,
  })).rejects.toThrow("LIVENESS_CHECK_FAILED");
  expect(fetches).toBe(2);
});

// Criterion 4: one attempt is a bounded round over every resolved address, so
// liveness_check_attempts: 1 reaches a serving address after a failing one.
test("one liveness attempt fails over to a serving address in the same round", async () => {
  const tried: string[] = [];
  const pinned: NonNullable<Parameters<typeof checkLiveness>[1]>["pinned"] = async (url, address) => {
    tried.push(address);
    if (address === "203.0.113.1") throw new Error("connection refused");
    return new Response("<!doctype html><title>ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  };
  const { doh } = dohOf(uniform({ addresses: ["203.0.113.1", "203.0.113.2"] }));
  const result = await checkLiveness(input({ liveness_check_attempts: 1, liveness_check_backoff_seconds: 0 }), {
    doh,
    pinned,
    sleep: noSleep,
  });
  expect(result.livenessCheck.skipped).toBe(false);
  expect(tried).toEqual(["203.0.113.1", "203.0.113.2"]);
});

// B-F1 regression: each settle round is capped by the time left to the
// deadline, and no round launches once it has passed. A 400 ms resolver
// against a 1 s deadline must see a cap under 1000 ms and exactly one
// follow-up launch is impossible because the sleep drains the deadline.
test("a settle round is capped by the deadline and no round launches after it", async () => {
  const caps: number[] = [];
  const doh: NonNullable<Parameters<typeof checkLiveness>[1]>["doh"] = async (query) => {
    caps.push(query.perRequestCapMs);
    await Bun.sleep(400);
    return {
      positive: new Map(),
      outcomes: query.resolvers.flatMap((resolver) =>
        query.types.map((type) => ({ resolver, type, outcome: { kind: "failure" as const, error: "resolver timeout" } }))),
    };
  };
  const error = await checkLiveness(input({ liveness_settle_timeout_sec: 1 }), { doh }).then(
    () => { throw new Error("expected a halt"); },
    (thrown) => thrown as Error,
  );
  expect(error.message).toContain("LIVENESS_SETTLE_TIMEOUT");
  expect(caps).toHaveLength(1);
  expect(caps[0]).toBeLessThanOrEqual(1000);
});

test("a dead address round still halts LIVENESS_CHECK_FAILED instead of hanging", async () => {
  const pinned: NonNullable<Parameters<typeof checkLiveness>[1]>["pinned"] = async () => {
    throw new Error("connection refused");
  };
  const { doh } = dohOf(uniform({ addresses: ["203.0.113.1", "203.0.113.2"] }));
  await expect(checkLiveness(input({ liveness_check_attempts: 1, liveness_check_backoff_seconds: 0 }), {
    doh,
    pinned,
    sleep: noSleep,
  })).rejects.toThrow("LIVENESS_CHECK_FAILED");
});

// Criterion 4: a redirect to another host is resolved through DoH and pinned.
test("a redirect hop is resolved once through DoH and pinned", async () => {
  const pinnedCalls: { url: string; address: string }[] = [];
  const pinned: NonNullable<Parameters<typeof checkLiveness>[1]>["pinned"] = async (url, address) => {
    const host = new URL(String(url)).hostname;
    pinnedCalls.push({ url: String(url), address });
    if (host === "site-1.example.test") {
      return new Response(null, { status: 301, headers: { location: "https://hop.example.test/landing" } });
    }
    return new Response("<!doctype html><title>hop-ok</title>", { status: 200, headers: { "content-type": "text/html" } });
  };
  const perHost: Record<string, DohReply> = {
    "site-1.example.test": { addresses: ["203.0.113.10"] },
    "hop.example.test": { addresses: ["203.0.113.20"] },
  };
  const { doh, calls } = dohOf((query) => uniform(perHost[query.hostname] ?? "nxdomain")(query));
  const result = await checkLiveness(input(), { doh, pinned, sleep: noSleep });
  expect(result.livenessCheck.skipped).toBe(false);
  const hopResolves = calls.filter((call) => call.hostname === "hop.example.test");
  expect(hopResolves.length).toBe(1);
  // The hop query runs under the attempt's own signal (B-F1).
  expect(hopResolves[0]?.signal).toBeDefined();
  const hopPin = pinnedCalls.find((call) => call.url.includes("hop.example.test"));
  expect(hopPin?.address).toBe("203.0.113.20");
});

// Retry criteria seams: a status-serving pinned double recording its calls,
// and a sleep recording each wait in milliseconds. `statuses` is consumed in
// order; an empty queue keeps serving the last status.
const statusPinned = (statuses: number[]) => {
  const queue = [...statuses];
  const calls: string[] = [];
  const pinned: NonNullable<Parameters<typeof checkLiveness>[1]>["pinned"] = async (url, address) => {
    calls.push(`${String(url)} @ ${address}`);
    const status = queue.length > 1 ? (queue.shift() as number) : queue[0] as number;
    return new Response("<!doctype html><title>ok</title>", { status, headers: { "content-type": "text/html" } });
  };
  return { pinned, calls };
};

const recordingSleep = () => {
  const waits: number[] = [];
  const sleep = async (ms: number): Promise<void> => {
    waits.push(ms);
  };
  return { sleep, waits };
};

const haltOf = async (run: Promise<unknown>): Promise<DeployHalt> => {
  const thrown = await run.then(
    () => {
      throw new Error("expected a halt");
    },
    (error) => error,
  );
  expect(thrown).toBeInstanceOf(DeployHalt);
  return thrown as DeployHalt;
};

// Criterion 1: a 500 then 503 then a good 200 rides the backoff budget and
// passes with attempts: 3 and two configured waits — the #913 defect. Two
// settled addresses keep exactly-3-calls proof that a 5xx never fails over.
test("liveness retries a transient 5xx through backoff until success", async () => {
  const { pinned, calls } = statusPinned([500, 503, 200]);
  const { sleep, waits } = recordingSleep();
  const { doh } = dohOf(uniform({ addresses: ["203.0.113.1", "203.0.113.2"] }));
  const callsAtBackoff: number[] = [];
  const result = await checkLiveness(input({ liveness_check_backoff_seconds: 7 }), {
    doh,
    pinned,
    sleep: async (ms) => {
      await sleep(ms);
      callsAtBackoff.push(calls.length);
    },
  });
  expect(result.livenessCheck.skipped).toBe(false);
  if (!result.livenessCheck.skipped) expect(result.livenessCheck.attempts).toBe(3);
  expect(waits).toEqual([7000, 7000]);
  expect(callsAtBackoff).toEqual([1, 2]);
  expect(calls).toHaveLength(3);
});

// Criterion 2: a 500 on every attempt exhausts the budget, then the existing
// halt fires on the last attempt carrying status_code 500.
test("a lasting 500 halts LIVENESS_HTTP_ERROR with status_code after exactly the configured attempts", async () => {
  const { pinned, calls } = statusPinned([500]);
  const { sleep, waits } = recordingSleep();
  const error = await haltOf(
    checkLiveness(input({ liveness_check_attempts: 3, liveness_check_backoff_seconds: 7 }), { doh: settledDoh(), pinned, sleep }),
  );
  expect(error.code).toBe("LIVENESS_HTTP_ERROR");
  expect(error.context.status_code).toBe(500);
  expect(calls).toHaveLength(3);
  expect(waits).toEqual([7000, 7000]);
});

// Criterion 2: a 4xx is permanent — one attempt, no wait, no retry.
test("a 404 halts LIVENESS_HTTP_ERROR on attempt 1 with no backoff", async () => {
  const { pinned, calls } = statusPinned([404]);
  const { sleep, waits } = recordingSleep();
  const error = await haltOf(
    checkLiveness(input({ liveness_check_attempts: 3, liveness_check_backoff_seconds: 7 }), { doh: settledDoh(), pinned, sleep }),
  );
  expect(error.code).toBe("LIVENESS_HTTP_ERROR");
  expect(error.context.status_code).toBe(404);
  expect(calls).toHaveLength(1);
  expect(waits).toEqual([]);
});

// Criterion 2: a 200 with the wrong content type is permanent — one attempt,
// no wait, no retry.
test("a non-html 200 halts LIVENESS_HTTP_ERROR on attempt 1 with no backoff", async () => {
  const calls: string[] = [];
  const pinned: NonNullable<Parameters<typeof checkLiveness>[1]>["pinned"] = async (url, address) => {
    calls.push(`${String(url)} @ ${address}`);
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  };
  const { sleep, waits } = recordingSleep();
  const error = await haltOf(
    checkLiveness(input({ liveness_check_attempts: 3, liveness_check_backoff_seconds: 7 }), { doh: settledDoh(), pinned, sleep }),
  );
  expect(error.code).toBe("LIVENESS_HTTP_ERROR");
  expect(calls).toHaveLength(1);
  expect(waits).toEqual([]);
});
