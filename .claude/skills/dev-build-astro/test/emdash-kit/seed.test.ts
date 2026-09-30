import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { checkSelectOptions } from "../../scripts/verify-emdash-seed";

const SCRIPT = join(import.meta.dir, "..", "..", "scripts", "verify-emdash-seed.ts");
const NEGATIVE_DIR = join(import.meta.dir, "negative", "seed");
const CODES = readdirSync(NEGATIVE_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== "_valid")
  .map((entry) => entry.name);

interface CliResult {
  status: number | null;
  out: string;
}

function runCli(args: string[]): CliResult {
  const proc = Bun.spawnSync([process.execPath, SCRIPT, ...args], {
    cwd: join(import.meta.dir, "..", "..", "..", ".."),
    stdout: "pipe",
    stderr: "pipe",
    env: { ...process.env },
  });
  return {
    status: proc.exitCode,
    out: proc.stdout.toString() + "\n" + proc.stderr.toString(),
  };
}

describe("checkSelectOptions", () => {
  test("REST field list with a {value,label} option fires SEED_OPTION_NOT_STRING", () => {
    const issues = checkSelectOptions([
      { slug: "kind", type: "select", validation: { options: ["standard", { value: "landing", label: "Landing" }] } },
    ]);
    expect(issues).toHaveLength(1);
    expect(issues[0].code).toBe("SEED_OPTION_NOT_STRING");
    expect(issues[0].detail).toContain("kind");
  });

  test("string options on select and multiSelect pass", () => {
    const issues = checkSelectOptions([
      { slug: "kind", type: "select", validation: { options: ["standard", "landing"] } },
      { slug: "tags", type: "multiSelect", validation: { options: ["a", "b"] } },
      { slug: "title", type: "string" },
    ]);
    expect(issues).toEqual([]);
  });

  test("non-array options on a select field fire SEED_OPTION_NOT_STRING", () => {
    const issues = checkSelectOptions([
      { slug: "kind", type: "select", validation: { options: { standard: "Standard" } } },
    ]);
    expect(issues).toHaveLength(1);
    expect(issues[0].code).toBe("SEED_OPTION_NOT_STRING");
  });

  test("select sub-fields inside repeater validation.subFields get the same option rule", () => {
    const issues = checkSelectOptions([
      {
        slug: "items",
        type: "repeater",
        validation: {
          subFields: [
            { slug: "kind", type: "select", options: ["a", { value: "b", label: "B" }] },
            { slug: "title", type: "string" },
          ],
        },
      },
    ]);
    expect(issues).toHaveLength(1);
    expect(issues[0].code).toBe("SEED_OPTION_NOT_STRING");
    expect(issues[0].detail).toContain("items.kind");

    const clean = checkSelectOptions([
      {
        slug: "items",
        type: "repeater",
        validation: {
          subFields: [
            { slug: "kind", type: "select", options: ["a", "b"] },
            { slug: "body", type: "text" },
          ],
        },
      },
    ]);
    expect(clean).toEqual([]);
  });
});

describe("CLI negative fixtures", () => {
  for (const code of CODES) {
    const fixtureDir = join(NEGATIVE_DIR, code);
    const seedArg = join(fixtureDir, "seed.json");

    test(code + " exits 1 with its code under --mode setup", () => {
      const { status, out } = runCli([seedArg, "--mode", "setup"]);
      expect(status).toBe(1);
      expect(out).toContain(code);
    });

    if (code !== "SETUP_SEED_HAS_CONTENT") {
      test(code + " exits 1 with its code under --mode fill", () => {
        const { status, out } = runCli([seedArg, "--mode", "fill"]);
        expect(status).toBe(1);
        expect(out).toContain(code);
      });
    }
  }

  test("SETUP_SEED_HAS_CONTENT seed is clean under --mode fill", () => {
    const { status } = runCli([join(NEGATIVE_DIR, "SETUP_SEED_HAS_CONTENT", "seed.json"), "--mode", "fill"]);
    expect(status).toBe(0);
  });
});

describe("CLI registry handling", () => {
  test("BLOCK_RENDERER_MISSING still fires for a slug absent from a supplied registry", () => {
    const fixtureDir = join(NEGATIVE_DIR, "BLOCK_RENDERER_MISSING");
    const { status, out } = runCli([
      join(fixtureDir, "seed.json"),
      "--mode",
      "setup",
      "--registry",
      join(fixtureDir, "registry.ts"),
    ]);
    expect(status).toBe(1);
    expect(out).toContain("BLOCK_RENDERER_MISSING");
    expect(out).toContain("cta-banner");
    expect(out).not.toContain("'body-prose'");
  });

  test("a seed with blockTypes and no --registry fires BLOCK_RENDERER_MISSING", () => {
    const { status, out } = runCli([join(NEGATIVE_DIR, "_valid", "seed-setup.json"), "--mode", "setup"]);
    expect(status).toBe(1);
    expect(out).toContain("BLOCK_RENDERER_MISSING");
  });
});

describe("CLI _valid fixture", () => {
  const validDir = join(NEGATIVE_DIR, "_valid");
  const registryArg = ["--registry", join(validDir, "registry.ts")];

  test("seed-setup passes under --mode setup", () => {
    const { status, out } = runCli([join(validDir, "seed-setup.json"), "--mode", "setup", ...registryArg]);
    expect(out).not.toContain("SETUP_SEED_HAS_CONTENT");
    expect(status).toBe(0);
  });

  test("seed-fill passes under --mode fill", () => {
    const { status } = runCli([join(validDir, "seed-fill.json"), "--mode", "fill", ...registryArg]);
    expect(status).toBe(0);
  });

  test("seed-fill fails under --mode setup with SETUP_SEED_HAS_CONTENT", () => {
    const { status, out } = runCli([join(validDir, "seed-fill.json"), "--mode", "setup", ...registryArg]);
    expect(status).toBe(1);
    expect(out).toContain("SETUP_SEED_HAS_CONTENT");
  });
});

test("CLI exits non-zero without --mode", () => {
  const { status, out } = runCli([join(NEGATIVE_DIR, "_valid", "seed-setup.json")]);
  expect(status).not.toBe(0);
  expect(out).toContain("--mode");
});
