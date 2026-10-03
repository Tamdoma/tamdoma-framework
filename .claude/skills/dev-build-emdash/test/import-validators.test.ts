import { expect, test } from "bun:test";
import {
  assertImportPlanExecutable,
  assertImportReceiptVerified,
  parseEmdashHeaders,
} from "../scripts/import";

test("IMPORT_NOT_VERIFIED and IMPORT_BLOCKED validators plus header parsing", () => {
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "verified" }, receiptDigestValid: false })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "failed", receipt: { verification: "verified" }, receiptDigestValid: true })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "mismatch" }, receiptDigestValid: true })).toThrow(
    "IMPORT_NOT_VERIFIED",
  );
  expect(() => assertImportReceiptVerified({ state: "complete", receipt: { verification: "verified" }, receiptDigestValid: true })).not.toThrow();
  expect(() => assertImportPlanExecutable({ blockers: [{ code: "target_not_empty" }] })).toThrow("IMPORT_BLOCKED");
  expect(() => assertImportPlanExecutable({ blockers: [] })).not.toThrow();
  expect(parseEmdashHeaders(undefined)).toEqual({});
  expect(parseEmdashHeaders("CF-Access-Client-Id: abc\nCF-Access-Client-Secret: def\n")).toEqual({
    "CF-Access-Client-Id": "abc",
    "CF-Access-Client-Secret": "def",
  });
});
