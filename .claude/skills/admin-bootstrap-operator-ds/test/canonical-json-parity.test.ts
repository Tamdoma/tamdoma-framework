import { expect, test } from "bun:test";
import { canonicalJson, BootstrapHalt } from "../libraries/admin-bootstrap-operator-ds-core";

test("canonicalJson matches design-pick-from-pool representative outputs", async () => {
  const peer = await import("../../design-pick-from-pool/scripts/canonical-json.mjs") as { canonicalJson(value: unknown): string };
  const cases: unknown[] = [
    { b: 2, a: 1 },
    { nested: { z: "last", a: "first" }, list: [3, 2, 1] },
    [["b", "a"], ["a", "b"]],
    { escaped: "quote\"slash\\newline\n" },
    { "Å": 1, "A": 2, "a": 3 },
    {},
    [],
    null,
    true,
    false,
    42.5,
  ];
  for (const value of cases) {
    expect(canonicalJson(value)).toBe(peer.canonicalJson(value));
  }
});

test("canonicalJson halts on non-json values", () => {
  expect(() => canonicalJson(Number.POSITIVE_INFINITY)).toThrow(BootstrapHalt);
  expect(() => canonicalJson({ invalid: undefined })).toThrow(BootstrapHalt);
});
