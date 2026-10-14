import { expect, test } from "bun:test";
import { existsSync } from "fs";
import { mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import ledgerSchema from "../../../../workspaces/seo/satellite-network/schemas/ledger.schema.json";
import { writeJsonAtomic } from "../../scripts/libraries/atomic-write";

test("concurrent ledger writes keep valid JSON on Windows", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "ledger-"));
  try {
    const ledgerPath = path.join(root, "ledger.json");
    const base = {
      _schema_version: "0.3.0",
      network_id: "test-network-2026-q2",
      config_hash: "hash",
      current_state: "approved",
      created_at: "2026-05-09T00:00:00.000Z",
      updated_at: "2026-05-09T00:00:00.000Z",
      sites: [
        {
          site_id: "site-1",
          site_type: "partner_business",
          current_state: "built",
          artifact_root: "seo/satellite-network/test-network-2026-q2/site-1",
          domain: null,
          drip_state: "pending",
          drip_last_run_ts: null,
          last_updated_at: "2026-05-09T00:00:00.000Z",
        },
      ],
      phase_log: [],
      drip_history: [],
      teardown: null,
      indexing: [],
      operator_intents: [],
    };
    await writeFile(ledgerPath, `${JSON.stringify(base, null, 2)}\n`);
    await Promise.all([0, 1, 2, 3].map(async (index) => {
      await writeJsonAtomic(ledgerPath, { ...base, config_hash: `hash-${index}` }, ledgerSchema);
    }));
    const parsed = JSON.parse(await readFile(ledgerPath, "utf8")) as { config_hash: string };
    expect(parsed.config_hash.startsWith("hash-")).toBe(true);
  } finally {
    await rm(root, { recursive: true, force: true });
    expect(existsSync(root)).toBe(false);
  }
});
