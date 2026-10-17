#!/usr/bin/env bun
/**
 * Live proof for criteria 7 and 8 (backup-real-layouts). Not a bun test; run
 * once per pass by seat A under the leaf grant:
 *
 *   bun --env-file=<framework>/.env .claude/skills/admin-emdash-fleet/test/live-probe.ts <report-path>
 *
 * Creates at most 3 throwaway D1 databases named probe-<yyyymmdd>-fleet-* on
 * tamdoma-primary, proves the leaf's export path on a real search-enabled
 * EmDash database, proves the old whole-export format still restores through
 * the shared path, then proves a real EmDash runtime rebuilds and syncs
 * search on the produced dump. Every database is deleted and read back absent.
 * UTC times, names, IDs and outcomes go to <report-path>.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createFleetRunner } from "../scripts/libraries/fleet-runner";
import { exportD1ByName } from "../scripts/libraries/d1-export";
import type { ResolvedCloudflareAccount } from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { createFixtureRoot } from "../../_shared/libraries/fixture-install/index.mjs";
import { renderLocalWranglerConfig, startLocalEmDash } from "../../dev-build-astro/kit/emdash/local-dev";

const KIT_SITE = path.join(import.meta.dir, "../../dev-build-astro/test/emdash-kit/site");
const EXPORT_TOOL = path.join(import.meta.dir, "../scripts/export-tool.py");
const REPORT = process.argv[2] ?? "implementation/report.md";
const NOW = new Date();
const DATE = NOW.toISOString().slice(0, 10).replace(/-/g, "");
const PREFIX = `probe-${DATE}-fleet`;
const SEARCH_WORD = `probeterm${Math.random().toString(36).slice(2, 10)}`;
const EDIT_WORD = `probeedit${Math.random().toString(36).slice(2, 10)}`;
const ENTRY_ID = "01LIVEPROBEENTRY0000000001";
const LOCAL_ID = "emdash-live-src";
const LOCAL_RESTORE_ID = "emdash-live-restore";

const lines: string[] = [];
const note = (line: string): void => {
  lines.push(`${new Date().toISOString()} ${line}`);
  console.log(line);
};

const localWrangler = (cwd: string, args: string[]): string => {
  const bin = path.join(cwd, "node_modules", ".bin", "wrangler");
  const proc = Bun.spawnSync([bin, ...args], { cwd, stdout: "pipe", stderr: "pipe" });
  const stdout = proc.stdout.toString();
  const stderr = proc.stderr.toString();
  if (proc.exitCode !== 0) throw new Error(`wrangler ${args.join(" ")} exited ${proc.exitCode}: ${stderr}\n${stdout}`);
  return stdout;
};

const exportTool = async (args: string[]): Promise<string> => {
  const proc = Bun.spawn({ cmd: ["python3", EXPORT_TOOL, ...args], stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  if (exitCode !== 0) throw new Error(`export-tool ${args[0]} failed: ${stderr}`);
  return stdout;
};

// The local sqlite_master read: same reply shape as the remote --json execute.
const localDiscover = (cwd: string, id: string): Array<{ type: string; name: string; tbl_name: string; sql: string | null }> => {
  const stdout = localWrangler(cwd, ["d1", "execute", id, "--local", "--config", "wrangler.cli.jsonc", "--json", "--command", "SELECT type, name, tbl_name, sql FROM sqlite_master ORDER BY type, name"]);
  return (JSON.parse(stdout) as Array<{ results: Array<{ type: string; name: string; tbl_name: string; sql: string | null }> }>)[0].results;
};

const FTS_NAME = /^_emdash_fts_/;
const SYSTEM_TABLE = /^(?:sqlite_|_cf_)/;

const fetchSearch = async (origin: string, word: string): Promise<Array<{ collection: string; id: string }>> => {
  const response = await fetch(`${origin}/_emdash/api/search?q=${encodeURIComponent(word)}`, { signal: AbortSignal.timeout(15000) });
  if (response.status !== 200) throw new Error(`search ${word} answered HTTP ${response.status}`);
  const body = (await response.json()) as { data?: { items?: Array<{ collection: string; id: string }> } };
  return body.data?.items ?? [];
};

const waitReady = async (origin: string): Promise<void> => {
  for (let i = 0; i < 60; i++) {
    const ready = await fetch(origin, { signal: AbortSignal.timeout(5000) }).then(
      (r) => r.status > 0,
      () => false,
    );
    if (ready) return;
    await Bun.sleep(2000);
  }
  throw new Error(`${origin} never answered`);
};

const main = async (): Promise<void> => {
  const account: ResolvedCloudflareAccount = {
    label: "tamdoma-primary",
    cf_account_id_env: "TAMDOMA_CF_ACCOUNT_ID",
    cf_api_token_env: "TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN",
    github_owner: "Tamdoma",
    github_provider_account_id: "",
    workers_dev_subdomain: "",
    resolved_account_id: process.env.TAMDOMA_CF_ACCOUNT_ID ?? "",
    resolved_api_token: process.env.TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN ?? "",
    resolved_build_token_uuid: null,
  };
  if (account.resolved_account_id === "" || account.resolved_api_token === "") {
    throw new Error("TAMDOMA_CF_ACCOUNT_ID and TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN must be set (run with bun --env-file)");
  }

  if (!existsSync(EXPORT_TOOL)) throw new Error(`export-tool missing at ${EXPORT_TOOL}`);
  const scratch = mkdtempSync(path.join(tmpdir(), "live-probe-"));
  const created: Array<{ name: string; id: string }> = [];
  let cleanupFailure: string | null = null;
  let fixture: { fixtureDir: string; dispose: () => void } | null = null;
  let local: { origin: string; stop: () => Promise<void> } | null = null;

  try {
    // --- Local source prep: kit site with search on, one published entry.
    fixture = createFixtureRoot(KIT_SITE);
    const seedPath = path.join(fixture.fixtureDir, "seed", "seed.json");
    const seed = JSON.parse(readFileSync(seedPath, "utf8")) as {
      collections: Array<{ slug: string; supports?: string[]; fields: Array<{ slug: string; searchable?: boolean }> }>;
    };
    const blog = seed.collections.find((collection) => collection.slug === "blog") ?? (() => { throw new Error("kit seed has no blog collection"); })();
    blog.supports = [...new Set([...(blog.supports ?? []), "search"])];
    for (const slug of ["title", "excerpt"]) {
      const field = blog.fields.find((f) => f.slug === slug) ?? (() => { throw new Error(`kit seed blog field ${slug} missing`); })();
      field.searchable = true;
    }
    writeFileSync(seedPath, `${JSON.stringify(seed, null, 2)}\n`);
    // Site-root CLI config: local d1 export/execute reads .wrangler/state next
    // to the config, the same state the dev server writes (probe finding 2).
    writeFileSync(
      path.join(fixture.fixtureDir, "wrangler.cli.jsonc"),
      `${JSON.stringify(renderLocalWranglerConfig({ localId: LOCAL_ID, port: 46301 }), null, 2)}\n`,
    );
    writeFileSync(
      path.join(fixture.fixtureDir, "wrangler.restore-cli.jsonc"),
      `${JSON.stringify(renderLocalWranglerConfig({ localId: LOCAL_RESTORE_ID, port: 46302 }), null, 2)}\n`,
    );

    local = await startLocalEmDash({ projectPath: fixture.fixtureDir, port: 46301, localId: LOCAL_ID });
    await waitReady(local.origin);
    const insert = path.join(scratch, "insert.sql");
    writeFileSync(
      insert,
      `INSERT INTO "ec_blog" ("id","slug","status","title","excerpt") VALUES('${ENTRY_ID}','live-probe','published','${SEARCH_WORD} live probe post','body with _emdash_fts_ literal');\n`,
    );
    localWrangler(fixture.fixtureDir, ["d1", "execute", LOCAL_ID, "--local", "--config", "wrangler.cli.jsonc", "--file", insert]);
    let items = await fetchSearch(local.origin, SEARCH_WORD);
    if (!items.some((item) => item.id === ENTRY_ID)) throw new Error("local search did not find the inserted entry");
    await local.stop();
    local = null;
    note(`local: kit site search on, entry found by ${SEARCH_WORD}`);

    // Miniflare refuses a whole export on a database holding virtual tables, so
    // the seed comes from the same path the backup itself uses: a by-name
    // export of the non-FTS tables plus the FTS DDL read from sqlite_master.
    const rows = localDiscover(fixture.fixtureDir, LOCAL_ID);
    const seedTables = rows.filter((row) => row.type === "table" && !FTS_NAME.test(row.name) && !SYSTEM_TABLE.test(row.name)).map((row) => row.name);
    const seedDump = path.join(scratch, "seed.sql");
    localWrangler(fixture.fixtureDir, [
      "d1", "export", LOCAL_ID, "--local", "--config", "wrangler.cli.jsonc",
      ...seedTables.flatMap((table) => ["--table", table]),
      "--output", seedDump,
    ]);
    // Only the statements EmDash itself runs: the fts5 virtual table (D1
    // creates the shadow tables and reserves their names) and the sync
    // triggers. Shadow-table DDL cannot be executed remotely.
    const ftsDdl = rows
      .filter((row) => FTS_NAME.test(row.name) && row.sql !== null && (row.sql?.startsWith("CREATE VIRTUAL TABLE") || row.type === "trigger"))
      .map((row) => `${row.sql?.trimEnd()};`)
      .join("\n");
    const ftsPath = path.join(scratch, "fts.sql");
    writeFileSync(ftsPath, `${ftsDdl}\n`);
    if (!ftsDdl.includes("CREATE VIRTUAL TABLE")) throw new Error("no FTS5 DDL in the local sqlite_master read");
    const baseReordered = path.join(scratch, "seed-reordered.sql");
    await exportTool(["reorder", seedDump, baseReordered]);

    const runner = createFleetRunner(account, false, fixture.fixtureDir);
    const d1Create = async (name: string): Promise<void> => {
      const createdOut = await runner.text(["d1", "create", name], "live-probe/create", "EMDASH_RESOURCE_CREATE_FAILED");
      created.push({ name, id: createdOut.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)?.[0] ?? "id-unknown" });
    };

    // --- Source D1: base tables, then old-format bytes, then FTS objects.
    await d1Create(`${PREFIX}-src`);
    await runner.text(["d1", "execute", `${PREFIX}-src`, "--remote", "--file", baseReordered, "--yes"], "live-probe/seed", "EMDASH_RESOURCE_CREATE_FAILED");
    const olderFormat = path.join(scratch, "older-format.sql");
    await runner.exportToFile(["d1", "export", `${PREFIX}-src`, "--remote", "--output", olderFormat], olderFormat);
    if (!readFileSync(olderFormat, "utf8").includes("CREATE TABLE")) throw new Error("old-format whole export missing");
    await runner.text(["d1", "execute", `${PREFIX}-src`, "--remote", "--file", ftsPath, "--yes"], "live-probe/fts", "EMDASH_RESOURCE_CREATE_FAILED");
    note(`remote: ${PREFIX}-src seeded with base tables, old-format whole export taken, FTS objects added`);

    const backupDump = path.join(scratch, "backup.sql");
    await exportD1ByName(runner, `${PREFIX}-src`, backupDump);
    const backupText = readFileSync(backupDump, "utf8");
    if (/CREATE\s+(VIRTUAL\s+)?TABLE\s+["'`]?_emdash_fts_/i.test(backupText) || /INSERT\s+INTO\s+["'`]?_emdash_fts_/i.test(backupText)) {
      throw new Error("by-name dump holds an _emdash_fts_ statement");
    }
    if (!backupText.includes("_emdash_fts_ literal")) throw new Error("literal _emdash_fts_ content row missing");
    note(`criterion 7: exportD1ByName produced ${backupText.split("\n").length} lines, no FTS statements`);

    // --- Restore + compare through the shared path.
    await d1Create(`${PREFIX}-restore`);
    const reordered = path.join(scratch, "reordered.sql");
    await exportTool(["reorder", backupDump, reordered]);
    await exportTool(["check", reordered]);
    await runner.text(["d1", "execute", `${PREFIX}-restore`, "--remote", "--file", reordered, "--yes"], "live-probe/load", "EMDASH_RESOURCE_CREATE_FAILED");
    const reexport = path.join(scratch, "reexport.sql");
    await exportD1ByName(runner, `${PREFIX}-restore`, reexport);
    note(`criterion 7: restore compare ${await exportTool(["sorted-equal", backupDump, reexport])}`.trim());

    // --- Old whole export restores through the same path.
    await d1Create(`${PREFIX}-restore-old`);
    const oldReordered = path.join(scratch, "old-reordered.sql");
    await exportTool(["reorder", olderFormat, oldReordered]);
    await exportTool(["check", oldReordered]);
    await runner.text(["d1", "execute", `${PREFIX}-restore-old`, "--remote", "--file", oldReordered, "--yes"], "live-probe/load-old", "EMDASH_RESOURCE_CREATE_FAILED");
    const oldReexport = path.join(scratch, "old-reexport.sql");
    await exportD1ByName(runner, `${PREFIX}-restore-old`, oldReexport);
    note(`criterion 9 live: old-format compare ${await exportTool(["sorted-equal", olderFormat, oldReexport])}`.trim());

    // --- Criterion 8: real EmDash runtime on the produced dump.
    const restoreLoad = path.join(scratch, "restore-load.sql");
    await exportTool(["reorder", backupDump, restoreLoad]);
    localWrangler(fixture.fixtureDir, ["d1", "execute", LOCAL_RESTORE_ID, "--local", "--config", "wrangler.restore-cli.jsonc", "--file", restoreLoad]);
    local = await startLocalEmDash({ projectPath: fixture.fixtureDir, port: 46302, localId: LOCAL_RESTORE_ID });
    await waitReady(local.origin);
    items = await fetchSearch(local.origin, SEARCH_WORD);
    if (!items.some((item) => item.id === ENTRY_ID)) throw new Error("restored site did not find the entry (criterion 8)");
    await local.stop();
    local = null;
    const edit = path.join(scratch, "edit.sql");
    writeFileSync(edit, `UPDATE "ec_blog" SET "title" = '${EDIT_WORD} live probe post' WHERE "id" = '${ENTRY_ID}';\n`);
    localWrangler(fixture.fixtureDir, ["d1", "execute", LOCAL_RESTORE_ID, "--local", "--config", "wrangler.restore-cli.jsonc", "--file", edit]);
    local = await startLocalEmDash({ projectPath: fixture.fixtureDir, port: 46302, localId: LOCAL_RESTORE_ID });
    await waitReady(local.origin);
    const after = await fetchSearch(local.origin, EDIT_WORD);
    const before = await fetchSearch(local.origin, SEARCH_WORD);
    if (!after.some((item) => item.id === ENTRY_ID)) throw new Error("edited entry not found by new word (criterion 8)");
    if (before.some((item) => item.id === ENTRY_ID)) throw new Error("edited entry still found by old word (criterion 8)");
    await local.stop();
    local = null;
    note(`criterion 8: restored site rebuilt search, found entry by ${SEARCH_WORD}, then by ${EDIT_WORD}, old word absent`);
  } finally {
    // Cleanup is a proof obligation: every created database must be deleted and
    // proven absent by an authenticated read-back. A failure here fails the
    // run; a thrown primary error still takes precedence.
    const cleanupErrors: string[] = [];
    if (local !== null) await local.stop().catch((error: Error) => note(`stop failed: ${error.message}`));
    if (fixture !== null) {
      const runner = createFleetRunner(account, false, fixture.fixtureDir);
      for (const db of created) {
        await runner.text(["d1", "delete", db.name, "-y"], "live-probe/delete", "EMDASH_RESOURCE_CREATE_FAILED").catch((error: Error) => cleanupErrors.push(`delete ${db.name} (${db.id}) failed: ${error.message}`));
      }
      const listed = await runner
        .json<Array<{ name: string; uuid?: string }>>(["d1", "list", "--json"], "live-probe/list", "EMDASH_RESOURCE_CREATE_FAILED")
        .then(
          (dbs) => dbs,
          (error: Error) => {
            cleanupErrors.push(`authenticated d1 list read-back failed: ${error.message}`);
            return null;
          },
        );
      const leftovers = listed === null ? [] : listed.filter((db) => db.name.startsWith(PREFIX)).map((db) => `${db.name} (${db.uuid ?? "id-unknown"})`);
      if (leftovers.length > 0) cleanupErrors.push(`read-back leftovers still present: ${leftovers.join(", ")}`);
      note(`cleanup: created ${created.map((db) => `${db.name} (${db.id})`).join(", ") || "none"}; read-back leftovers: ${leftovers.join(", ") || "none"}; errors: ${cleanupErrors.join(" | ") || "none"}`);
      fixture.dispose();
    }
    rmSync(scratch, { recursive: true, force: true });
    mkdirSync(path.dirname(REPORT), { recursive: true });
    writeFileSync(REPORT, `# Live proof run (backup-real-layouts)\n\n${lines.map((l) => `- ${l}`).join("\n")}\n`);
    cleanupFailure = cleanupErrors.length > 0 ? `cleanup unproven: ${cleanupErrors.join(" | ")}` : null;
  }
  // Thrown after the finally: a primary error still propagates over it.
  if (cleanupFailure !== null) throw new Error(cleanupFailure);
};

await main();
