import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "fs";
import { join, resolve } from "path";
import Ajv2020 from "ajv/dist/2020";

// Verifies the satellite-update-replay fixtures: C1 the recorded producer
// proposal the drip replay consumes.

const WORKTREE = resolve(import.meta.dir, "..", "..", "..", "..", "..");
const FIXTURE_DIR = import.meta.dir;
const PROPOSAL = join(FIXTURE_DIR, "proposals", "cycle-1", "drip-proposal.json");
const PROPOSAL_SCHEMA = join(
  WORKTREE,
  ".claude",
  "skills",
  "write-satellite-publish-cadence",
  "data",
  "drip-proposal.schema.json"
);

describe("C1 recorded producer proposal", () => {
  test("drip-proposal.json exists and validates against data/drip-proposal.schema.json", () => {
    expect(existsSync(PROPOSAL)).toBe(true);
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    const validate = ajv.compile(JSON.parse(readFileSync(PROPOSAL_SCHEMA, "utf8")) as object);
    const proposal = JSON.parse(readFileSync(PROPOSAL, "utf8")) as { readonly network_id: string; readonly sites: readonly { site_id: string }[] };
    expect(validate(proposal), ajv.errorsText(validate.errors)).toBe(true);
    expect(proposal.network_id).toBe("fixture-drip-2026-q2");
    expect(proposal.sites.length).toBeGreaterThan(0);
  });
});

