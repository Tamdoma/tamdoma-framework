import { afterAll, expect, mock, test } from "bun:test";
import { copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

// purge-refusal-log criteria 1-2 and the setHeaders half of criterion 3.
// The kit module is copied byte-for-byte into a fresh fixture root before
// every evaluation, so the committed fixture copy is never the input: what
// runs is always the kit source, resolved against the fixture's own pinned
// astro/@astrojs/cloudflare install.
const siteFx: { fixtureDir: string; dispose(): void } = createFixtureRoot(path.join(import.meta.dir, "site"));
const SITE: string = siteFx.fixtureDir;
// dispose removes a full site install, about 55,000 files (see
// cache-response.test.ts).
afterAll((): void => {
  siteFx.dispose();
}, 300_000);

// The recorded P4 refusal from issues/chart/emdash-cache-purge/forks/refusal-log.md
// (2026-11-24, throwaway Worker on the real account): the 26th purge of one
// fetch. Committed input; re-record only through the same probe, never
// hand-patched.
const REFUSAL: { success: boolean; errors: Array<{ code: number; message: string }> } = {
  success: false,
  errors: [{ code: 1134, message: "Unable to purge, rate limit reached. Please wait and consider throttling your request speed" }],
};

interface CacheMock {
  purge: (input: { tags: string[] }) => Promise<unknown>;
}

const holder: { impl: CacheMock } = {
  impl: { purge: async () => ({ success: true, errors: [] }) },
};
const purge: CacheMock["purge"] = (input) => holder.impl.purge(input);
const cache: Partial<CacheMock> = { purge };
mock.module("cloudflare:workers", () => ({ cache }));

interface ProviderFactory {
  (config?: Record<string, unknown>): {
    name: string;
    setHeaders?: (options: Record<string, unknown>, request: Request) => Headers;
    invalidate: (options: { path?: string; tags?: string | string[] }) => Promise<void>;
  };
}

interface ConsoleErrorRecord {
  first: unknown;
  second: unknown;
}

// Evaluates a fresh copy of the kit source: the copy lands in the fixture
// tree so its bare imports resolve against the fixture's pinned install,
// and a unique path defeats module caching across tests.
async function loadFactory(): Promise<ProviderFactory> {
  const staged: string = path.join(SITE, "src", "emdash", "cache-provider.staged." + String(Math.random()).slice(2) + ".ts");
  copyFileSync(path.join(import.meta.dir, "..", "..", "kit", "emdash", "cache-provider.ts"), staged);
  const mod: { default: ProviderFactory } = await import(staged);
  return mod.default;
}

function collectErrors(): { calls: ConsoleErrorRecord[]; restore(): void } {
  const original: typeof console.error = console.error;
  const calls: ConsoleErrorRecord[] = [];
  console.error = ((first: unknown, second?: unknown): void => {
    calls.push({ first, second });
  }) as typeof console.error;
  return { calls, restore: (): void => { console.error = original; } };
}

test("the recorded P4 refusal writes exactly one structured error, resolves, and purges once", async () => {
  const factory: ProviderFactory = await loadFactory();
  const purgeInputs: Array<{ tags: string[] }> = [];
  holder.impl = {
    purge: async (input: { tags: string[] }): Promise<unknown> => {
      purgeInputs.push(input);
      return REFUSAL;
    },
  };
  const errors = collectErrors();
  try {
    const provider = factory(undefined);
    const input: { tags: string[] } = { tags: ["entry:about", "site"] };
    await provider.invalidate(input);
    expect(purgeInputs).toEqual([{ tags: ["entry:about", "site"] }]);
    expect(errors.calls.length).toBe(1);
    const record = errors.calls[0] as ConsoleErrorRecord;
    // One structured console argument: production Workers Logs indexes the
    // fields of a single-object console call as queryable fields; extra
    // arguments serialize into the message text. The design locks message,
    // tags and errors as structured fields, so tags and errors live inside
    // the first and only argument.
    expect(typeof record.first).toBe("object");
    const fields = record.first as { message?: unknown; tags?: unknown; errors?: unknown };
    expect(typeof fields.message).toBe("string");
    expect((fields.message as string).length).toBeGreaterThan(0);
    expect(fields.tags).toEqual(["entry:about", "site"]);
    expect(fields.errors).toEqual(REFUSAL.errors);
    expect(record.second).toBeUndefined();
  } finally {
    errors.restore();
  }
});

test("a successful purge result writes no error", async () => {
  const factory: ProviderFactory = await loadFactory();
  holder.impl = { purge: async () => ({ success: true, errors: [] }) };
  const errors = collectErrors();
  try {
    const provider = factory(undefined);
    await provider.invalidate({ tags: ["entry:about"] });
    expect(errors.calls.length).toBe(0);
  } finally {
    errors.restore();
  }
});

test("a runtime without cache.purge logs the affected tags and resolves", async () => {
  const factory: ProviderFactory = await loadFactory();
  const errors = collectErrors();
  delete cache.purge;
  try {
    await factory(undefined).invalidate({ tags: ["entry:about"] });
    expect(errors.calls).toEqual([
      { first: { message: expect.any(String), tags: ["entry:about"] }, second: undefined },
    ]);
  } finally {
    cache.purge = purge;
    errors.restore();
  }
});

test("an empty tag set calls no purge and writes no error", async () => {
  const factory: ProviderFactory = await loadFactory();
  let purges: number = 0;
  holder.impl = {
    purge: async (): Promise<unknown> => {
      purges += 1;
      return { success: true, errors: [] };
    },
  };
  const errors = collectErrors();
  try {
    const provider = factory(undefined);
    await provider.invalidate({ tags: [] });
    expect(purges).toBe(0);
    expect(errors.calls.length).toBe(0);
  } finally {
    errors.restore();
  }
});

test("a rejecting purge rejects with the same error and writes no refusal record", async () => {
  const factory: ProviderFactory = await loadFactory();
  const thrown: Error = new Error("Unable to purge. Internal error.");
  holder.impl = {
    purge: async (): Promise<unknown> => {
      throw thrown;
    },
  };
  const errors = collectErrors();
  try {
    const provider = factory(undefined);
    let caught: unknown = null;
    try {
      await provider.invalidate({ tags: ["entry:about"] });
    } catch (reason: unknown) {
      caught = reason;
    }
    expect(caught).toBe(thrown);
    expect(errors.calls.length).toBe(0);
  } finally {
    errors.restore();
  }
});

test("setHeaders output equals the stock provider's for the same route", async () => {
  const factory: ProviderFactory = await loadFactory();
  // The stock factory is resolved against the fixture install: the worktree
  // root does not carry @astrojs/cloudflare.
  const stockPath: string = createRequire(path.join(SITE, "package.json")).resolve("@astrojs/cloudflare/cache/provider");
  const stockFactory: ProviderFactory = (await import(stockPath) as { default: ProviderFactory }).default;
  const options: Record<string, unknown> = { maxAge: 300, swr: 86400, tags: ["entry:about"], lastModified: new Date("2026-11-24T18:00:00Z") };
  const request: Request = new Request("https://cache.invalid/about");
  const wrapperHeaders: Headers = (factory(undefined).setHeaders as (o: Record<string, unknown>, r: Request) => Headers)(options, request);
  const stockHeaders: Headers = (stockFactory(undefined).setHeaders as (o: Record<string, unknown>, r: Request) => Headers)(options, request);
  expect([...wrapperHeaders.entries()].sort((a, b) => a[0].localeCompare(b[0]))).toEqual(
    [...stockHeaders.entries()].sort((a, b) => a[0].localeCompare(b[0])),
  );
});

test("a path input purges the astro-path tag", async () => {
  const factory: ProviderFactory = await loadFactory();
  const purgeInputs: Array<{ tags: string[] }> = [];
  holder.impl = {
    purge: async (input: { tags: string[] }): Promise<unknown> => {
      purgeInputs.push(input);
      return { success: true, errors: [] };
    },
  };
  const provider = factory(undefined);
  await provider.invalidate({ path: "/about" });
  expect(purgeInputs).toEqual([{ tags: ["astro-path:/about"] }]);
});
