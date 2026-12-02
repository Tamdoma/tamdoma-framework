import { expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync, readlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { startLocalEmDash, LOCAL_EMDASH_START_DEADLINE_MS, type LocalEmDash } from "../../kit/emdash/local-dev";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

// Astro 7.3.3's `astro dev --background` launcher kills a server that has not
// written its lock within 30 s. These cases use the EmDash fixture with a
// config that waits 31 s before exporting, under an agent env var (Astro
// re-enters its background path for agents when ASTRO_DEV_BACKGROUND is unset).

const SITE_SOURCE: string = path.join(import.meta.dir, "site");
const CONFIG_WAIT_MS: number = 31_000;

function slowFixture(): { fixtureDir: string; dispose(): void } {
  // process.on('exit') never runs under `bun test`, so the create, the config
  // edit and the return sit inside one try: a throw anywhere in the edit
  // window disposes the fresh root inline before the error propagates to the
  // test's own finally. The catch brace opens at column 0 because the
  // throw-injection probe anchors on the function's closing brace.
  let root: { fixtureDir: string; dispose(): void };
  try {
    root = createFixtureRoot(SITE_SOURCE, { installs: ["."] }) as {
      fixtureDir: string;
      dispose(): void;
    };
    const configPath: string = path.join(root.fixtureDir, "astro.config.mjs");
    const original: string = readFileSync(configPath, "utf8");
    writeFileSync(
      configPath,
      original.replace(
        "export default defineConfig(",
        `await new Promise((resolve) => setTimeout(resolve, ${CONFIG_WAIT_MS}));\nexport default defineConfig(`,
      ),
    );
    return root;
} catch (error) {
    root?.dispose();
    throw error;
  }
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      if (address === null || typeof address === "string") {
        probe.close(() => reject(new Error("listen(0) returned no port")));
        return;
      }
      const port: number = address.port;
      probe.close(() => resolve(port));
    });
  });
}

// Live processes whose working directory is inside dir. A process that exits
// between the listing and the readlink, or a zombie, has no readable cwd.
function processesIn(dir: string): number[] {
  const pids: number[] = readdirSync("/proc").filter((name: string) => /^\d+$/.test(name)).map(Number);
  return pids.filter((pid: number) => {
    let cwd: string;
    try {
      cwd = readlinkSync(`/proc/${pid}/cwd`);
    } catch (error: unknown) {
      const code: string | undefined = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT" || code === "EACCES" || code === "ESRCH") return false;
      throw error;
    }
    return cwd === dir || cwd.startsWith(dir + path.sep);
  });
}

async function withAgentEnv<T>(run: () => Promise<T>): Promise<T> {
  const previous: string | undefined = process.env.CLAUDECODE;
  process.env.CLAUDECODE = "1";
  try {
    return await run();
  } finally {
    if (previous === undefined) delete process.env.CLAUDECODE;
    else process.env.CLAUDECODE = previous;
  }
}

// criterion 1: a start slower than Astro's 30 s background cap resolves once
// the origin listens, and stop() leaves no server Astro's status can see.
test("startLocalEmDash resolves a start slower than 30 s and stop leaves no server", async () => {
  const root = slowFixture();
  try {
    await withAgentEnv(async () => {
      const port: number = await freePort();
      const server: LocalEmDash = await startLocalEmDash({
        projectPath: root.fixtureDir,
        port,
        localId: "kit-slow-1",
      });
      try {
        expect(server.origin).toBe(`http://127.0.0.1:${port}`);
        const response: Response = await fetch(server.origin + "/");
        expect(typeof response.status).toBe("number");
      } finally {
        await server.stop();
      }
      const status = Bun.spawnSync(["bunx", "astro", "dev", "status"], { cwd: root.fixtureDir });
      const output: string = status.stdout.toString() + status.stderr.toString();
      expect(output).toContain("No dev server is running");
    });
  } finally {
    root.dispose();
  }
}, 300000);

// criterion 2: a child that neither listens nor exits before the deadline is
// stopped (no process is left running in the project), the start rejects naming the deadline, command, project path,
// origin and dev log, and the local wrangler config is removed. Absence is
// proven by the /proc scan of the project dir: the child's detached process
// group is SIGKILLed inside stopChild, so nothing survives to bind the port.
test("startLocalEmDash rejects at its deadline and leaves no child on the port", async () => {
  const root = slowFixture();
  try {
    await withAgentEnv(async () => {
      const port: number = await freePort();
      const deadlineMs: number = 5_000;
      const startedAt: number = Date.now();
      let error: unknown = null;
      try {
        await startLocalEmDash({ projectPath: root.fixtureDir, port, localId: "kit-deadline-1", deadlineMs });
      } catch (thrown: unknown) {
        error = thrown;
      }
      const rejectedAfterMs: number = Date.now() - startedAt;
      expect(error).toBeInstanceOf(Error);
      const message: string = (error as Error).message;
      expect(message).toContain("deadline");
      expect(message).toContain(String(deadlineMs));
      expect(message).toContain("bunx astro dev");
      expect(message).toContain(root.fixtureDir);
      expect(message).toContain(`http://127.0.0.1:${port}`);
      expect(message).toContain(path.join(".astro", "dev.log"));
      expect(rejectedAfterMs).toBeLessThan(CONFIG_WAIT_MS);
      expect(existsSync(path.join(root.fixtureDir, ".emdash", "wrangler.local.jsonc"))).toBe(false);
      expect(processesIn(root.fixtureDir)).toEqual([]);
    });
  } finally {
    root.dispose();
  }
}, 300000);

// criterion 3: the injected 5 s deadline below replaces the shipped default;
// this check fails if the real default value ever changes.
test("local dev start deadline default stays 240000 ms", () => {
  expect(LOCAL_EMDASH_START_DEADLINE_MS).toBe(240_000);
});
