import { strict as assert } from "node:assert";
import { readSecret, redact, registerSecret, resolveSecret, SecretHalt } from "../index";

interface CheckFailure {
  name: string;
  message: string;
}

const valueIndex = process.argv.indexOf("--fixture-value");
const fixtureValue = valueIndex === -1 ? "fixture-secret-value" : process.argv[valueIndex + 1];

const originalValue = process.env.SECRET_ENV_FIXTURE;

const failures: CheckFailure[] = [];
const record = (name: string, check: () => void): void => {
  try {
    check();
  } catch (error) {
    failures.push({ name, message: error instanceof Error ? error.message : String(error) });
  }
};

try {
  delete process.env.SECRET_ENV_FIXTURE;

  record("read-missing-secret", () => {
    const missing = readSecret("SECRET_ENV_FIXTURE");
    assert.deepEqual(missing, { ok: false, envVar: "SECRET_ENV_FIXTURE", remediation: ".env" });
  });
  record("resolve-missing-secret", () => {
    assert.throws(
      () => resolveSecret("SECRET_ENV_FIXTURE"),
      (error) => error instanceof SecretHalt
        && error.code === "MISSING_ENV"
        && error.message.includes(".env")
        && error.message.includes("SECRET_ENV_FIXTURE"),
    );
  });

  process.env.SECRET_ENV_FIXTURE = fixtureValue;

  record("read-present-secret", () => {
    const present = readSecret("SECRET_ENV_FIXTURE");
    assert.deepEqual(present, { ok: true, value: "fixture-secret-value" });
  });
  record("resolve-present-secret", () => {
    assert.equal(resolveSecret("SECRET_ENV_FIXTURE"), "fixture-secret-value");
  });
  record("redact-read-secret", () => {
    assert.equal(redact("success fixture-secret-value error"), "success <redacted> error");
  });
  record("redact-registered-secret", () => {
    registerSecret("second-secret");
    assert.equal(redact("fixture-secret-value second-secret"), "<redacted> <redacted>");
  });
} finally {
  if (originalValue === undefined) {
    delete process.env.SECRET_ENV_FIXTURE;
  } else {
    process.env.SECRET_ENV_FIXTURE = originalValue;
  }
}

for (const failure of failures) console.log(`FAIL ${failure.name}: ${failure.message}`);
if (failures.length > 0) {
  throw new Error(`secret-env verifier failures: ${failures.map((failure) => failure.name).join(", ")}`);
}
console.log("secret-env verifier ok");
