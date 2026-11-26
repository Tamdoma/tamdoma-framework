// early-check D2/D7: the thin manual entry over libraries/early-check.ts.
// It takes the standard satellite handoff ({network_config_path,
// ledger_path, network_root, optional site_id}, optional outputs.log_path),
// loads ledger/config and the live-log set from disk, runs the read-only
// check, prints verified names and problem lines, and writes nothing else.
// A site whose <site_id>/08-domain/purchase_log.json exists belongs to the
// purchase command; this check never opens the file, only tests existence.

import { readFile } from "node:fs/promises";
import { resolveRepoPathField } from "../../../hooks/infrastructure/paths";
import { writeLogFacts } from "../../../hooks/infrastructure/log-facts";
import { readJsonFile } from "../../dev-cf-pages-deploy/scripts/libraries/atomic-write";
import {
  assertValidSatelliteConfig,
  type NetworkLedger,
  type SatelliteNetworkConfig,
} from "../../../workspaces/seo/satellite-network/scripts/satellite-ledger";
import { DomainPurchaseHalt } from "../libraries/domain-purchase-core";
import { checkEarlyDomains, earlyCheckProblemLines, liveLogSiteIds, type EarlyCheckDeps, type EarlyCheckResult } from "../libraries/early-check";

const SKILL_NAME = "dev-cf-domain-purchase";

export interface RunCheckDomainsOptions {
  configPath: string;
  ledgerPath: string;
  networkRoot: string;
  siteId?: string;
  deps?: EarlyCheckDeps;
}

export async function runCheckDomains(options: RunCheckDomainsOptions): Promise<EarlyCheckResult> {
  const configParsed = await readJsonFile<unknown>(options.configPath);
  assertValidSatelliteConfig(configParsed, options.configPath);
  const config: SatelliteNetworkConfig = configParsed;
  const ledger = JSON.parse(await readFile(options.ledgerPath, "utf8")) as NetworkLedger;

  return checkEarlyDomains(
    { ledger, config, liveLogSiteIds: liveLogSiteIds(options.networkRoot, ledger, config), siteId: options.siteId },
    options.deps ?? {},
  );
}

interface CheckHandoff {
  $schema?: string;
  id?: string;
  inputs?: {
    network_config_path?: string;
    ledger_path?: string;
    network_root?: string;
    site_id?: string;
  };
  outputs?: { log_path?: string };
}

const parseHandoff = async (handoffPath: string): Promise<{ configPath: string; ledgerPath: string; networkRoot: string; siteId?: string; logPath?: string; handoffId: string }> => {
  const handoff = await readJsonFile<CheckHandoff>(handoffPath);
  if (handoff.$schema !== "handoff-v1") throw new DomainPurchaseHalt("INVALID_HANDOFF", "expected handoff-v1", {});
  if (typeof handoff.id !== "string" || handoff.id === "") throw new DomainPurchaseHalt("INVALID_HANDOFF", "missing id", {});
  const inputs = handoff.inputs ?? {};
  if (!inputs.network_config_path || !inputs.ledger_path || !inputs.network_root) {
    throw new DomainPurchaseHalt("INVALID_HANDOFF", "missing required inputs: network_config_path, ledger_path, network_root", {});
  }
  return {
    configPath: resolveRepoPathField(inputs.network_config_path),
    ledgerPath: resolveRepoPathField(inputs.ledger_path),
    networkRoot: resolveRepoPathField(inputs.network_root),
    siteId: inputs.site_id,
    logPath: handoff.outputs?.log_path === undefined ? undefined : resolveRepoPathField(handoff.outputs.log_path),
    handoffId: handoff.id,
  };
};

if (import.meta.main) {
  const handoffPath = process.argv[2];
  if (handoffPath === undefined) {
    console.error("usage: check-domains.ts <handoff.json>");
    process.exitCode = 1;
  } else {
    let logPath: string | undefined;
    let handoffId: string | undefined;
    try {
      const resolved = await parseHandoff(handoffPath);
      logPath = resolved.logPath;
      handoffId = resolved.handoffId;
      const result = await runCheckDomains({
        configPath: resolved.configPath,
        ledgerPath: resolved.ledgerPath,
        networkRoot: resolved.networkRoot,
        siteId: resolved.siteId,
      });
      for (const row of result.verified) {
        console.log(`${row.name} registration ${row.registration_cost} renewal ${row.renewal_cost} ${row.currency}`);
      }
      for (const line of earlyCheckProblemLines(result.problems, "manual")) {
        console.error(line);
      }
      process.exitCode = result.ok ? 0 : 1;
      if (logPath !== undefined && handoffId !== undefined) {
        await writeLogFacts(logPath, {
          skill: SKILL_NAME,
          outcome: result.ok ? "DONE" : "FAILED",
          coverage: { kind: "complete" },
          units: [],
          inventory: [],
          local_plans: [],
        }, JSON.stringify({
          summary: result.ok ? "early check verified every pending planned name" : "early check reported problems",
          verified: result.verified,
          problems: result.problems,
        }, null, 2), handoffId);
      }
    } catch (error) {
      console.error(error instanceof DomainPurchaseHalt ? `HALT: ${error.message}` : `HALT: ${String(error)}`);
      process.exitCode = 1;
      if (logPath !== undefined && handoffId !== undefined) {
        await writeLogFacts(logPath, {
          skill: SKILL_NAME,
          outcome: "FAILED",
          coverage: { kind: "complete" },
          units: [],
          inventory: [],
          local_plans: [],
        }, JSON.stringify({ summary: error instanceof Error ? error.message : String(error) }, null, 2), handoffId);
      }
    }
  }
}
