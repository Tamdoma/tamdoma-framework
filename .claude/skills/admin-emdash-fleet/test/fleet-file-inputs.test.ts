import { describe, expect, test } from "bun:test";
import { createHandoffValidationContext, validateHandoffSchema } from "../../../hooks/validation/validate-handoff-schema";

// Criterion 3: the fleet file lives on the host outside any client repo, so
// the backup, health, schedule-install and register subroutines declare their
// host-absolute fleet file input as type string. validateHandoffSchema must
// admit handoffs carrying an absolute out-of-repo path; on main the type path
// declarations refuse them through validatePathSecurity.

const FLEET_PATH = "/srv/agency/emdash-fleet.yaml";

const isoDate = (): string => new Date().toISOString().slice(0, 10);

const handoff = (id: string, route: string, inputs: Record<string, unknown>): Record<string, unknown> => ({
  $schema: "handoff-v1",
  id,
  skill: "admin-emdash-fleet",
  mode: "direct",
  route,
  objective: `run the fleet ${route} route`,
  inputs,
  outputs: { log_path: `.spec/administration/logs/admin-emdash-fleet/${isoDate()}-${id}.md` },
});

const validate = (value: Record<string, unknown>): { valid: boolean; errors: string[] } =>
  validateHandoffSchema(value, "admin-emdash-fleet", createHandoffValidationContext());

describe("criterion 3: host-absolute fleet file inputs pass handoff schema validation", () => {
  for (const route of ["backup", "health", "schedule-install"] as const) {
    test(`${route}: an absolute out-of-repo fleet_path validates`, () => {
      const result = validate(handoff(`probe-${route}`, route, { fleet_path: FLEET_PATH }));
      expect(result.errors).toEqual([]);
      expect(result.valid).toBe(true);
    });
  }

  test("register: an absolute out-of-repo EMDASH_FLEET_FILE validates", () => {
    const result = validate(handoff("probe-register", "register", { workspace: "site-a", EMDASH_FLEET_FILE: FLEET_PATH }));
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });
});
