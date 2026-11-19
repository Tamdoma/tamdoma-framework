import { expect, test } from "bun:test";
import { join } from "node:path";
import { startLocalEmDash, type LocalEmDash } from "../../kit/emdash/local-dev";
// @ts-expect-error untyped .mjs shared library, loadable by Node and Bun without a build step
import { createFixtureRoot } from "../../../_shared/libraries/fixture-install/index.mjs";

async function astroPid(projectPath: string): Promise<number | undefined> {
  try {
    const lock: { pid: number } = await Bun.file(join(projectPath, ".astro", "dev.json")).json();
    return lock.pid;
  } catch (error: unknown) {
    if (error instanceof SyntaxError || (error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

test("a same-port restart waits for the replacement Astro server", async () => {
  const fixture: { fixtureDir: string; dispose(): void } = createFixtureRoot(join(import.meta.dir, "site"), {
    installs: ["."],
  });
  try {
    const reservation: Bun.TCPSocketListener<undefined> = Bun.listen({
      hostname: "127.0.0.1",
      port: 0,
      socket: { data() {} },
    });
    const port: number = reservation.port;
    reservation.stop(true);

    const first: LocalEmDash = await startLocalEmDash({ projectPath: fixture.fixtureDir, port, localId: "kit-old" });
    let server: LocalEmDash = first;
    try {
      await (await fetch(first.origin)).arrayBuffer();
      const firstPid: number | undefined = await astroPid(fixture.fixtureDir);
      expect(firstPid).toBeNumber();

      const deadlineMs: number = 120_000;
      const stopBy: number = Date.now() + deadlineMs;
      server = await startLocalEmDash({ projectPath: fixture.fixtureDir, port, localId: "kit-replacement", deadlineMs });
      const pidOnResolve: number | undefined = await astroPid(fixture.fixtureDir);
      // On the broken build, let the in-flight replacement publish its lock so stop() can find it.
      let runningPid: number | undefined = pidOnResolve;
      while ((runningPid === undefined || runningPid === firstPid) && Date.now() < stopBy) {
        await Bun.sleep(100);
        runningPid = await astroPid(fixture.fixtureDir);
      }
      expect(pidOnResolve).toBeNumber();
      expect(pidOnResolve).not.toBe(firstPid);
    } finally {
      await server.stop();
    }
  } finally {
    fixture.dispose();
  }
}, 300_000);
