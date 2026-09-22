import { expect, test } from "bun:test";
import { canonicalJson, BootstrapHalt } from "../libraries/admin-bootstrap-operator-ds-core";

test("canonicalJson matches golden representative outputs", () => {
  const cases: Array<{ input: unknown; output: string }> = [
    { input: { b: 2, a: 1 }, output: "{\"a\":1,\"b\":2}" },
    { input: { nested: { z: "last", a: "first" }, list: [3, 2, 1] }, output: "{\"list\":[3,2,1],\"nested\":{\"a\":\"first\",\"z\":\"last\"}}" },
    { input: [["b", "a"], ["a", "b"]], output: "[[\"b\",\"a\"],[\"a\",\"b\"]]" },
    { input: { escaped: "quote\"slash\\newline\n" }, output: "{\"escaped\":\"quote\\\"slash\\\\newline\\n\"}" },
    { input: { "Å": 1, "A": 2, "a": 3 }, output: "{\"A\":2,\"a\":3,\"Å\":1}" },
    { input: {}, output: "{}" },
    { input: [], output: "[]" },
    { input: null, output: "null" },
    { input: true, output: "true" },
    { input: false, output: "false" },
    { input: 42.5, output: "42.5" },
  ];
  for (const { input, output } of cases) {
    expect(canonicalJson(input)).toBe(output);
  }
});

test("canonicalJson halts on non-json values", () => {
  expect(() => canonicalJson(Number.POSITIVE_INFINITY)).toThrow(BootstrapHalt);
  expect(() => canonicalJson({ invalid: undefined })).toThrow(BootstrapHalt);
});
