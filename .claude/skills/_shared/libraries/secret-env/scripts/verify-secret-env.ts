import { strict as assert } from "node:assert";
import { readSecret, redact, registerSecret, resolveSecret, SecretHalt } from "../index";

const originalValue = process.env.SECRET_ENV_FIXTURE;

delete process.env.SECRET_ENV_FIXTURE;
const missing = readSecret("SECRET_ENV_FIXTURE");
assert.deepEqual(missing, { ok: false, envVar: "SECRET_ENV_FIXTURE", remediation: ".env" });
assert.throws(
  () => resolveSecret("SECRET_ENV_FIXTURE"),
  (error) => error instanceof SecretHalt
    && error.code === "MISSING_ENV"
    && error.message.includes(".env")
    && error.message.includes("SECRET_ENV_FIXTURE"),
);

process.env.SECRET_ENV_FIXTURE = "fixture-secret-value";
const present = readSecret("SECRET_ENV_FIXTURE");
assert.deepEqual(present, { ok: true, value: "fixture-secret-value" });
assert.equal(resolveSecret("SECRET_ENV_FIXTURE"), "fixture-secret-value");
assert.equal(redact("success fixture-secret-value error"), "success <redacted> error");
registerSecret("second-secret");
assert.equal(redact("fixture-secret-value second-secret"), "<redacted> <redacted>");

if (originalValue === undefined) {
  delete process.env.SECRET_ENV_FIXTURE;
} else {
  process.env.SECRET_ENV_FIXTURE = originalValue;
}

console.log("secret-env verifier ok");
