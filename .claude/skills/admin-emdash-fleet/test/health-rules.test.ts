import { describe, expect, test } from "bun:test";
import { assertValidSchema } from "../../dev-cf-workers-deploy/scripts/libraries/json-schema";
import alertSchema from "../data/alert.schema.json";
import healthRecordSchema from "../data/health-record.schema.json";
import type { CheckResult, CheckStatus, HealthRecord } from "../scripts/libraries/contracts";
import {
  BACKUP_MAX_AGE_MINUTES,
  D1_LIMIT_BYTES,
  D1_WARN_RATIO,
  HEALTH_MAX_AGE_MINUTES,
  OVERDUE_GRACE_MINUTES,
  transitions,
  type TransitionContext,
} from "../scripts/libraries/health-rules";

const CTX: TransitionContext = { alertInbox: "ops@example.test", runId: "20260611T030000Z", now: "2026-06-11T03:00:00Z" };

const check = (id: CheckResult["id"], status: CheckStatus): CheckResult => ({
  id,
  status,
  observed: `observed ${id}`,
  raw_status: status === "unknown" ? "ETIMEDOUT" : 200,
});

const record = (checks: CheckResult[]): HealthRecord => ({
  _schema_version: "1.0.0",
  worker: "site-a",
  run_id: "20260611T030000Z",
  checked_at: "2026-06-11T03:00:00Z",
  checks,
});

describe("exported thresholds", () => {
  test("pins the agreed values", () => {
    expect(HEALTH_MAX_AGE_MINUTES).toBe(120);
    expect(BACKUP_MAX_AGE_MINUTES).toBe(1560);
    expect(D1_WARN_RATIO).toBe(0.8);
    expect(D1_LIMIT_BYTES).toBe(10 * 1024 ** 3);
    expect(OVERDUE_GRACE_MINUTES).toBe(5);
  });
});

describe("transitions", () => {
  test("pass -> fail emits one alert", () => {
    const alerts = transitions(record([check("homepage", "pass")]), record([check("homepage", "fail")]), CTX);
    expect(alerts).toHaveLength(1);
    const alert = alerts[0];
    expect(alert.source).toBe("health");
    expect(alert.worker).toBe("site-a");
    expect(alert.alert_inbox).toBe("ops@example.test");
    expect(alert.id).toBe("20260611T030000Z-site-a-homepage-fail");
    expect(alert.subject).toContain("homepage");
    expect(alert.subject).toContain("site-a");
    expect(alert.subject).toContain("fail");
    assertValidSchema(alertSchema, alert, "alert");
  });

  test("fail -> fail emits none", () => {
    expect(transitions(record([check("homepage", "fail")]), record([check("homepage", "fail")]), CTX)).toHaveLength(0);
  });

  test("fail -> pass emits one recovery alert", () => {
    const alerts = transitions(record([check("sitemap", "fail")]), record([check("sitemap", "pass")]), CTX);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].id).toBe("20260611T030000Z-site-a-sitemap-recovered");
    expect(alerts[0].subject).toContain("recovered");
    expect(alerts[0].subject).toContain("sitemap");
    expect(alerts[0].subject).toContain("site-a");
    assertValidSchema(alertSchema, alerts[0], "alert");
  });

  test("first run with a failing check alerts", () => {
    const alerts = transitions(null, record([check("usage", "fail")]), CTX);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].id).toBe("20260611T030000Z-site-a-usage-fail");
  });

  test("first run with all checks passing emits none", () => {
    expect(transitions(null, record([check("homepage", "pass"), check("usage", "pass")]), CTX)).toHaveLength(0);
  });

  test("unknown -> fail emits one alert", () => {
    expect(transitions(record([check("homepage", "unknown")]), record([check("homepage", "fail")]), CTX)).toHaveLength(1);
  });

  test("unknown -> pass emits none", () => {
    expect(transitions(record([check("homepage", "unknown")]), record([check("homepage", "pass")]), CTX)).toHaveLength(0);
  });

  test("pass -> unknown emits none", () => {
    expect(transitions(record([check("homepage", "pass")]), record([check("homepage", "unknown")]), CTX)).toHaveLength(0);
  });

  test("only changed checks alert when several checks move", () => {
    const previous = record([check("homepage", "pass"), check("sitemap", "fail"), check("usage", "pass")]);
    const current = record([check("homepage", "fail"), check("sitemap", "pass"), check("usage", "fail")]);
    const alerts = transitions(previous, current, CTX);
    expect(alerts.map((a) => a.id)).toEqual([
      "20260611T030000Z-site-a-homepage-fail",
      "20260611T030000Z-site-a-sitemap-recovered",
      "20260611T030000Z-site-a-usage-fail",
    ]);
  });
});

describe("health record schema", () => {
  test("accepts the contract shape and rejects extras", () => {
    assertValidSchema(healthRecordSchema, record([check("homepage", "pass"), check("usage", "unknown")]), "health record");
    expect(() =>
      assertValidSchema(healthRecordSchema, { ...record([check("homepage", "pass")]), extra: true }, "health record"),
    ).toThrow();
  });
});
