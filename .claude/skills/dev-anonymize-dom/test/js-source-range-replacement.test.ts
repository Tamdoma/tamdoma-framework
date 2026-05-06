import { expect, test } from "bun:test";
import { replaceClassLiterals } from "../libraries/js-source-replace";

test("source-range replacement preserves untouched js bytes", () => {
  const source = "alpha(\"one two\"); beta(\"three\");";
  const rewritten = replaceClassLiterals(source, [{ start: 7, end: 14, value: "uno dos" }]);
  expect(rewritten).toBe("alpha(\"uno dos\"); beta(\"three\");");
});
