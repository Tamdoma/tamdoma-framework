import { expect, test } from "bun:test";
import { Ledger, NetworkConfig } from "../../../scripts/libraries/contracts";
import { pickHostingAccount } from "../../../subroutines/prep/pick-hosting-account";

const config = (strategy: "round_robin" | "sticky" = "round_robin"): NetworkConfig => ({
  network_id: "test-network-2026-q2",
  infrastructure: {
    cf_deploy_rotation_strategy: strategy,
    cf_hosting_pool: [
      { cf_hosting_label: "pool-a", account_id: "acc-1", account_id_env: "A", api_token_env: "TA" },
      { cf_hosting_label: "pool-b", account_id: "acc-2", account_id_env: "B", api_token_env: "TB" },
    ],
  },
});

const ledger = (label?: string): Ledger => ({
  current_state: "approved",
  updated_at: "2026-05-09T00:00:00.000Z",
  phase_log: [],
  sites: [
    {
      site_id: "site-1",
      current_state: "built",
      artifact_root: "seo/satellite-network/test-network-2026-q2/site-1",
      domain: null,
      last_updated_at: "2026-05-09T00:00:00.000Z",
      ...(label ? { cf_hosting_label: label } : {}),
    },
    {
      site_id: "site-2",
      current_state: "live",
      artifact_root: "seo/satellite-network/test-network-2026-q2/site-2",
      domain: null,
      last_updated_at: "2026-05-09T00:00:00.000Z",
      cf_hosting_label: "pool-a",
    },
  ],
});

test("round-robin chooses the lowest prior assignment count", () => {
  expect(pickHostingAccount(config(), ledger(), "site-1").cf_hosting_label).toBe("pool-b");
});

test("sticky strategy requires explicit label", () => {
  expect(() => pickHostingAccount(config("sticky"), ledger(), "site-1")).toThrow("STICKY_REQUIRES_LABEL");
});

test("existing sticky assignment wins over rotation", () => {
  expect(pickHostingAccount(config(), ledger("pool-a"), "site-1").cf_hosting_label).toBe("pool-a");
});


test("ten-site round-robin assignment uses at least two accounts", () => {
  const network = config();
  const state: Ledger = {
    current_state: "approved",
    updated_at: "2026-05-09T00:00:00.000Z",
    phase_log: [],
    sites: Array.from({ length: 10 }, (_, index) => ({
      site_id: `site-${index + 1}`,
      current_state: "built",
      artifact_root: `seo/satellite-network/test-network-2026-q2/site-${index + 1}`,
      domain: null,
      last_updated_at: "2026-05-09T00:00:00.000Z",
    })),
  };
  const labels: string[] = [];
  for (const site of state.sites) {
    const picked = pickHostingAccount(network, state, site.site_id);
    site.cf_hosting_label = picked.cf_hosting_label;
    site.cf_account_id = picked.account_id;
    labels.push(picked.cf_hosting_label);
  }
  expect(new Set(labels).size).toBeGreaterThanOrEqual(2);
  expect(labels.filter((label) => label === "pool-a")).toHaveLength(5);
  expect(labels.filter((label) => label === "pool-b")).toHaveLength(5);
});
