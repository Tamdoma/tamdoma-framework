import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { dump } from "js-yaml";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import alertSchema from "../data/alert.schema.json";
import backupManifestSchema from "../data/backup-manifest.schema.json";
import backupRunRecordSchema from "../data/backup-run-record.schema.json";
import fleetSchema from "../data/emdash-fleet.schema.json";
import heartbeatSchema from "../data/fleet-heartbeat.schema.json";
import type { Alert, BackupManifest, BackupRunRecord, Fleet, FleetHeartbeat } from "../scripts/libraries/contracts";
import { addSite, readFleet, resolveSite, runtimeRefusal, siteContext } from "../scripts/libraries/fleet";
import { FleetHalt, type FleetHaltCode } from "../scripts/libraries/halt";

const ENV_NAMES = ["FLEET_TEST_ACCOUNT_ID", "FLEET_TEST_API_TOKEN", "FLEET_TEST_BACKUP_BUCKET"] as const;
const originalEnv: Record<string, string | undefined> = Object.fromEntries(ENV_NAMES.map((name) => [name, process.env[name]]));

const registry = {
  _schema_version: "1.0.0",
  accounts: [
    {
      label: "fleet-test",
      cf_account_id_env: "FLEET_TEST_ACCOUNT_ID",
      cf_api_token_env: "FLEET_TEST_API_TOKEN",
      github_owner: "Tamdoma",
      github_provider_account_id: "1",
      workers_dev_subdomain: "fleet-test",
      emdash: {
        email_sender_domain_env: "FLEET_TEST_SENDER",
        backup_bucket_env: "FLEET_TEST_BACKUP_BUCKET",
      },
    },
  ],
};

const deployConfig = (runtime: "static" | "emdash") => ({
  _schema_version: "4.0.0",
  account_label: "fleet-test",
  repo: { owner: "tamdoma", name: "fleet-site", id: "1" },
  worker: {
    name: "fleet-site",
    production_branch: "main",
    compatibility_date: "2026-06-11",
    build_command: "bun run build",
    output_dir: "./dist",
    repo_subdirectory: "/",
    artifact_authority: { mode: "canonical_build_closure" },
    workers_dev_url: "https://fleet-site.fleet-test.workers.dev/",
    zone_id: "zone-1",
    custom_domains: ["example.test"],
    canonical_host: "example.test",
    workers_dev_post_go_live: "keep_enabled",
    runtime,
    ...(runtime === "emdash"
      ? {
          emdash: {
            d1_database_name: "fleet-site-db",
            media_bucket_name: "fleet-site-media",
            session_kv_title: "fleet-site-sessions",
            placement: { mode: "smart" },
            site_url: "https://example.test",
            bun_version: "1.3.0",
            alert_inbox: "ops@example.test",
          },
        }
      : {}),
  },
  builds: {},
  go_live: { durability_model: "config_declared" },
});

let tmp: string;

const writeSite = async (runtime: "static" | "emdash"): Promise<{ repo_root: string; workspace: string }> => {
  const repoRoot = path.join(tmp, "repo");
  await mkdir(path.join(repoRoot, ".spec/shared/infrastructure"), { recursive: true });
  await mkdir(path.join(repoRoot, ".spec/workspaces/site-a/infrastructure"), { recursive: true });
  await writeFile(path.join(repoRoot, ".spec/shared/infrastructure/deploy-accounts.yaml"), dump(registry));
  await writeFile(path.join(repoRoot, ".spec/workspaces/site-a/infrastructure/deploy.yaml"), dump(deployConfig(runtime)));
  return { repo_root: repoRoot, workspace: "site-a" };
};

const writeFleetFile = async (value: object): Promise<string> => {
  const fleetPath = path.join(tmp, "emdash-fleet.yaml");
  await writeFile(fleetPath, dump(value));
  return fleetPath;
};

const haltCodeOf = (run: () => unknown): FleetHaltCode => {
  try {
    run();
  } catch (error) {
    if (error instanceof FleetHalt) return error.code;
    throw error;
  }
  throw new Error("expected FleetHalt");
};

beforeEach(async () => {
  tmp = await mkdtemp(path.join(tmpdir(), "fleet-test-"));
  process.env.FLEET_TEST_ACCOUNT_ID = "acct-1";
  process.env.FLEET_TEST_API_TOKEN = "token-1";
  process.env.FLEET_TEST_BACKUP_BUCKET = "backups-bucket";
});

afterEach(async () => {
  for (const name of ENV_NAMES) {
    const original = originalEnv[name];
    if (original === undefined) delete process.env[name];
    else process.env[name] = original;
  }
  await rm(tmp, { recursive: true, force: true });
});

describe("criterion 1: readFleet", () => {
  test("returns a typed Fleet for a valid file", async () => {
    const fleet: Fleet = { _schema_version: "1.0.0", sites: [{ repo_root: "/srv/client-a", workspace: "site-a" }] };
    expect(readFleet(await writeFleetFile(fleet))).toEqual(fleet);
  });

  test("throws on an unknown top-level key", async () => {
    const fleetPath = await writeFleetFile({ _schema_version: "1.0.0", sites: [], extra: true });
    expect(() => readFleet(fleetPath)).toThrow();
  });

  test("throws on an unknown site key", async () => {
    const fleetPath = await writeFleetFile({ _schema_version: "1.0.0", sites: [{ repo_root: "/srv/a", workspace: "w", extra: 1 }] });
    expect(() => readFleet(fleetPath)).toThrow();
  });

  test("throws on a site missing workspace", async () => {
    const fleetPath = await writeFleetFile({ _schema_version: "1.0.0", sites: [{ repo_root: "/srv/a" }] });
    expect(() => readFleet(fleetPath)).toThrow();
  });

  test("addSite is idempotent", () => {
    const fleet: Fleet = { _schema_version: "1.0.0", sites: [{ repo_root: "/srv/a", workspace: "w" }] };
    expect(addSite(fleet, { repo_root: "/srv/a", workspace: "w" })).toBe(fleet);
    expect(addSite(fleet, { repo_root: "/srv/a", workspace: "x" }).sites).toHaveLength(2);
  });
});

describe("criterion 2: siteContext", () => {
  test("resolves config, account, bucket and worker name", async () => {
    const site = await writeSite("emdash");
    const context = siteContext(site);
    expect(context.site).toEqual(site);
    expect(context.config.worker.name).toBe("fleet-site");
    expect(context.account.resolved_account_id).toBe("acct-1");
    expect(context.bucket).toBe("backups-bucket");
    expect(context.workerName).toBe("fleet-site");
  });

  test("halts RUNTIME_NOT_EMDASH for a static worker", async () => {
    const site = await writeSite("static");
    expect(haltCodeOf(() => siteContext(site))).toBe("RUNTIME_NOT_EMDASH");
  });

  test("resolveSite keeps a static worker's identity, account and bucket and runtimeRefusal names the refusal", async () => {
    const context = resolveSite(await writeSite("static"));
    expect(context.workerName).toBe("fleet-site");
    expect(context.account.label).toBe("fleet-test");
    expect(context.bucket).toBe("backups-bucket");
    expect(runtimeRefusal(context)).toMatchObject({ code: "RUNTIME_NOT_EMDASH", context: { worker: "fleet-site", runtime: "static" } });
    expect(runtimeRefusal(resolveSite(await writeSite("emdash")))).toBeNull();
  });

  test("halts BACKUP_BUCKET_ENV_EMPTY when the env is unset", async () => {
    const site = await writeSite("emdash");
    delete process.env.FLEET_TEST_BACKUP_BUCKET;
    expect(haltCodeOf(() => siteContext(site))).toBe("BACKUP_BUCKET_ENV_EMPTY");
  });

  test("halts BACKUP_BUCKET_ENV_EMPTY when the env is empty", async () => {
    const site = await writeSite("emdash");
    process.env.FLEET_TEST_BACKUP_BUCKET = "";
    expect(haltCodeOf(() => siteContext(site))).toBe("BACKUP_BUCKET_ENV_EMPTY");
  });
});

describe("criterion 3: FleetHalt", () => {
  test("carries code, message and structured context", () => {
    const halt = new FleetHalt("FLEET_LINGER_OFF", "linger is off", { user: "ivan", enabled: false });
    expect(halt).toBeInstanceOf(Error);
    expect(halt.code).toBe("FLEET_LINGER_OFF");
    expect(halt.message).toBe("linger is off");
    expect(halt.context).toEqual({ user: "ivan", enabled: false });
  });
});

describe("criterion 4: schemas", () => {
  const manifest: BackupManifest = {
    _schema_version: "1.0.0",
    worker: "fleet-site",
    run_id: "20261002T030000Z",
    created_at: "2026-10-02T03:00:00Z",
    d1_database_id: "d1-id",
    time_travel_bookmark: "bookmark",
    deployed_commit: "ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f",
    deployed_commit_source: "build",
    build_id: "build-1",
    active_worker_version: "version-1",
    emdash_version: "1.0.0",
    emdash_cloudflare_version: "1.0.0",
    lockfile_sha256: "a".repeat(64),
    export_key: "sites/fleet-site/20261002T030000Z/export.sql",
    export_sha256: "b".repeat(64),
    media_prefix: "sites/fleet-site/20261002T030000Z/media/",
    media: [{ storage_key: "a.png", sha1: "c".repeat(40) }],
  };
  const runRecord: BackupRunRecord = {
    _schema_version: "1.0.0",
    run_id: "20261002T030000Z",
    worker: "fleet-site",
    status: "failed",
    started_at: "2026-10-02T03:00:00Z",
    finished_at: "2026-10-02T03:01:00Z",
    manifest_key: null,
    alert_inbox: "ops@example.test",
    error: { code: "MEDIA_HASH_MISMATCH", message: "hash differs" },
  };
  const alert: Alert = {
    _schema_version: "1.0.0",
    id: "alert-1",
    created_at: "2026-10-02T03:01:00Z",
    source: "backup",
    worker: "fleet-site",
    alert_inbox: "ops@example.test",
    subject: "Backup failed",
    body: "MEDIA_HASH_MISMATCH",
  };
  const heartbeat: FleetHeartbeat = {
    run_id: "20261002T030000Z",
    kind: "backup",
    started_at: "2026-10-02T03:00:00Z",
    finished_at: "2026-10-02T03:02:00Z",
    sites: [{ worker: "fleet-site", status: "ok", alert_inbox: "ops@example.test" }],
  };
  const fleet: Fleet = { _schema_version: "1.0.0", sites: [{ repo_root: "/srv/a", workspace: "w" }] };

  const cases: Array<[string, object, object]> = [
    ["emdash-fleet", fleetSchema, fleet],
    ["backup-manifest", backupManifestSchema, manifest],
    ["backup-run-record", backupRunRecordSchema, runRecord],
    ["alert", alertSchema, alert],
    ["fleet-heartbeat", heartbeatSchema, heartbeat],
  ];

  test.each(cases)("%s accepts a valid example and rejects an unknown key", (name, schema, example) => {
    expect(() => assertValidSchema(schema, example, name)).not.toThrow();
    expect(() => assertValidSchema(schema, { ...example, unknown_key: 1 }, name)).toThrow();
  });

  test("run record accepts an ok record with a manifest key and no error", () => {
    const ok: BackupRunRecord = { ...runRecord, status: "ok", manifest_key: "sites/fleet-site/20261002T030000Z/manifest.json", error: null };
    expect(() => assertValidSchema(backupRunRecordSchema, ok, "run-record")).not.toThrow();
  });
});
