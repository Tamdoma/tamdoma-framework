import { afterEach, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  acquireLock,
  applyMockUpstreamFixture,
  archiveExistingOutput,
  assertDesignSkillCompatible,
  assertOutputParentWritable,
  assertPostBootstrapValid,
  BootstrapHalt,
  buildNoopResult,
  composeDesignSystemHandoff,
  haltWithRename,
  loadOperatorPersona,
  parseOperatorPersonaJson,
  parseYaml,
  runBootstrap,
  safeIsoTimestamp,
  validateOperatorDesignSystem,
  writeBootstrapLog,
} from "../libraries/admin-bootstrap-operator-ds-core";

const tempRoots: string[] = [];
const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
  for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

test("safeIsoTimestamp replaces colons only", () => {
  const timestamp = safeIsoTimestamp();
  expect(timestamp).not.toContain(":");
  expect(timestamp).toMatch(/\.\d{3}Z$/);
});

test("operator persona loads and version drift halts distinctly", () => {
  const persona = loadOperatorPersona();
  expect(persona.business_name).toBe("Tamdoma Operator Tooling");
  expect(() => parseOperatorPersonaJson(JSON.stringify({ ...persona, _persona_version: "2.0.0" }))).toThrow("Operator persona version is incompatible.");
  expect(() => parseOperatorPersonaJson(JSON.stringify({ ...persona, unexpected: true }))).toThrow("Operator persona schema validation failed");
});

test("design skill version compatibility accepts 3.0.x and rejects other majors", () => {
  expect(assertDesignSkillCompatible("3.0.0")).toBe("3.0.0");
  expect(assertDesignSkillCompatible("3.0.7")).toBe("3.0.7");
  expect(() => assertDesignSkillCompatible("3.1.0")).toThrow(BootstrapHalt);
});

test("idempotency validation accepts required token structure and builds no-op result", () => {
  const output = makeTempDir();
  writeFileSync(join(output, "design-system.md"), "# Operator DS\n");
  writeFileSync(join(output, "tokens.yaml"), [
    "meta:",
    "  name: operator",
    "primitive:",
    "  colors:",
    "    primary: \"#475569\"",
    "  typography:",
    "    body: system-ui",
    "semantic:",
    "  colors:",
    "    light:",
    "      text: \"#0f172a\"",
    "    dark:",
    "      text: \"#f8fafc\"",
    "accessibility:",
    "  contrast: AA",
    "",
  ].join("\n"));
  expect(validateOperatorDesignSystem(output)).toEqual({ valid: true, missing: [], invalid: [] });
  expect(buildNoopResult(output)).toEqual({
    bootstrapped: false,
    output_path: output,
    design_skill_version: null,
    persona_seed_canonical: null,
    archived_previous_to: null,
    rollback_command: null,
    reason: "deliverable already exists",
  });
});

test("idempotency validation rejects top-level typography in place of primitive typography", () => {
  const output = makeTempDir();
  writeFileSync(join(output, "design-system.md"), "# Operator DS\n");
  writeFileSync(join(output, "tokens.yaml"), [
    "meta:",
    "  name: operator",
    "primitive:",
    "  colors:",
    "    primary: \"#475569\"",
    "typography:",
    "  body: system-ui",
    "semantic:",
    "  colors:",
    "    light: {}",
    "    dark: {}",
    "accessibility: {}",
    "",
  ].join("\n"));
  expect(validateOperatorDesignSystem(output)).toEqual({ valid: false, missing: [], invalid: ["primitive.typography"] });
});

test("recent lock halts and stale lock is taken over", () => {
  const root = makeTempDir();
  const lockPath = join(root, "operator.lock");
  const now = new Date("2026-05-09T10:00:00.000Z");
  const warnings: unknown[] = [];
  const originalWarn = console.warn;
  console.warn = (...values: unknown[]) => {
    warnings.push(values);
  };
  try {
    writeFileSync(lockPath, `${JSON.stringify({ pid: 123, acquired_at: "2026-05-09T09:59:30.000Z" })}\n`);
    expect(() => acquireLock(lockPath, 600, now)).toThrow("Operator design-system bootstrap is already running.");
    writeFileSync(lockPath, `${JSON.stringify({ pid: 123, acquired_at: "2026-05-09T09:00:00.000Z" })}\n`);
    expect(acquireLock(lockPath, 600, now).took_over_stale_lock).toBe(true);
  } finally {
    console.warn = originalWarn;
  }
  expect(warnings).toHaveLength(1);
});

test("output parent writability halts when parent path is a file", () => {
  const root = makeTempDir();
  const blockedParent = join(root, "blocked-parent");
  writeFileSync(blockedParent, "not a directory");
  expect(() => assertOutputParentWritable(join(blockedParent, "_operator"))).toThrow("Operator design-system output parent is not writable.");
});

test("mock upstream fixture writes declared files under output path", () => {
  const root = makeTempDir();
  const fixturePath = join(root, "manifest.json");
  const output = join(root, "out");
  writeFileSync(fixturePath, JSON.stringify({
    exit_status: 0,
    stderr_lines: [],
    stdout_lines: ["ok"],
    output_files: {
      "design-system.md": "# Operator DS\n",
      "tokens.yaml": "meta: {}\n",
    },
  }, null, 2));
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = fixturePath;
  const result = applyMockUpstreamFixture(output);
  expect(result.exit_status).toBe(0);
  expect(result.output_files.sort()).toEqual(["design-system.md", "tokens.yaml"]);
  expect(readFileSync(join(output, "design-system.md"), "utf8")).toContain("Operator DS");
  expect(existsSync(join(output, "tokens.yaml"))).toBe(true);
});

test("mock upstream fixture requires private env var", () => {
  const output = makeTempDir();
  delete process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM;
  expect(() => applyMockUpstreamFixture(output)).toThrow("BOOTSTRAP_TEST_MOCK_UPSTREAM is required");
});

test("mock upstream fixture validates against schema", () => {
  const root = makeTempDir();
  const fixturePath = join(root, "manifest.json");
  writeFileSync(fixturePath, JSON.stringify({
    exit_status: 0,
    stderr_lines: [],
    stdout_lines: [],
    output_files: {},
    unexpected: true,
  }, null, 2));
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = fixturePath;
  expect(() => applyMockUpstreamFixture(join(root, "out"))).toThrow("Mock upstream manifest schema validation failed");
});

test("compose handoff maps persona to operator-tooling typography", () => {
  const root = makeTempDir();
  const handoffPath = join(root, "handoff.json");
  const persona = loadOperatorPersona();
  const handoff = composeDesignSystemHandoff(persona, handoffPath, join(root, "_operator"));
  expect(handoff.inputs.discovery_answers.typography_class).toBe("system-fonts-operator-tooling");
  expect(handoff.inputs.discovery_answers.theme_mode).toBe("both");
  expect(handoff.verified_inputs).toEqual(["output_path"]);
  expect(JSON.parse(readFileSync(handoffPath, "utf8")).skill).toBe("design-create-design-system");
});

test("post-bootstrap validation rejects missing dark palette", () => {
  const output = makeTempDir();
  writeFileSync(join(output, "design-system.md"), "# Operator DS\n");
  writeFileSync(join(output, "tokens.yaml"), [
    "meta: {}",
    "primitive:",
    "  colors: {}",
    "  typography: {}",
    "semantic:",
    "  colors:",
    "    light: {}",
    "accessibility: {}",
    "",
  ].join("\n"));
  expect(() => assertPostBootstrapValid(output)).toThrow("Operator design-system output failed validation.");
});

test("bootstrap writes output and sibling audit log through mock upstream", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  const logPath = join(root, "_operator-bootstrap-log.json");
  const lockPath = join(root, "_operator.bootstrap.lock");
  const handoffPath = join(root, "handoff.json");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 0, validOutputFiles());
  const result = runBootstrap({ output_path: output, log_path: logPath, lock_path: lockPath, handoff_path: handoffPath });
  expect(result.bootstrapped).toBe(true);
  expect(result.design_skill_version).toBe("3.0.0");
  expect(validateOperatorDesignSystem(output).valid).toBe(true);
  const log = JSON.parse(readFileSync(logPath, "utf8")) as { phase_log: Array<{ _typography_strategy: string; handoff_path: string }> };
  expect(log.phase_log).toHaveLength(1);
  expect(log.phase_log[0]._typography_strategy).toBe("upstream-coordinated");
  expect(log.phase_log[0].handoff_path).toBe(handoffPath);
  expect(existsSync(lockPath)).toBe(false);
});

test("generated fixture body text contrast meets WCAG AAA", () => {
  const tokens = parseYaml(validOutputFiles()["tokens.yaml"]) as {
    semantic: { colors: { light: { text: string; background: string }; dark: { text: string; background: string } } };
  };
  expect(contrastRatio(tokens.semantic.colors.light.text, tokens.semantic.colors.light.background)).toBeGreaterThanOrEqual(7);
  expect(contrastRatio(tokens.semantic.colors.dark.text, tokens.semantic.colors.dark.background)).toBeGreaterThanOrEqual(7);
});

test("default no-op returns without touching output or audit log", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  const logPath = join(root, "_operator-bootstrap-log.json");
  mkdirSync(output, { recursive: true });
  writeValidOperatorOutput(output);
  writeFileSync(logPath, JSON.stringify({
    _schema_version: "1.0.0",
    _log_owner: "admin-bootstrap-operator-ds",
    _bootstrap_skill_version: "1.0.0",
    _design_skill_compatible_versions: ["3.0.0", "3.0.x"],
    phase_log: [],
  }, null, 2));
  const outputMtime = statSync(join(output, "tokens.yaml")).mtimeMs;
  const logMtime = statSync(logPath).mtimeMs;
  const parentBefore = readdirSync(root).sort();
  const started = Date.now();
  const result = runBootstrap({ output_path: output, log_path: logPath, lock_path: join(root, "_operator.bootstrap.lock"), handoff_path: join(root, "handoff.json") });
  expect(result).toEqual(buildNoopResult(output));
  expect(Date.now() - started).toBeLessThan(2000);
  expect(statSync(join(output, "tokens.yaml")).mtimeMs).toBe(outputMtime);
  expect(statSync(logPath).mtimeMs).toBe(logMtime);
  expect(readdirSync(root).sort()).toEqual(parentBefore);
});

test("recent lock blocks second invocation and later invocation no-ops", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  const lockPath = join(root, "_operator.bootstrap.lock");
  mkdirSync(output, { recursive: true });
  writeValidOperatorOutput(output);
  writeFileSync(lockPath, `${JSON.stringify({ pid: 123, acquired_at: new Date().toISOString() })}\n`);
  expect(() => runBootstrap({
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: lockPath,
    handoff_path: join(root, "handoff.json"),
  })).toThrow("Operator design-system bootstrap is already running.");
  rmSync(lockPath, { force: true });
  expect(runBootstrap({
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: lockPath,
    handoff_path: join(root, "handoff.json"),
  })).toEqual(buildNoopResult(output));
});

test("force success archives valid previous output and records rollback command", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeValidOperatorOutput(output, "# Previous DS\n");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 0, validOutputFiles("# New DS\n"));
  const result = runBootstrap({
    force: true,
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
  });
  expect(result.bootstrapped).toBe(true);
  expect(result.archived_previous_to).toContain("_operator.archived.");
  expect(result.rollback_command?.powershell).toContain("Move-Item");
  expect(readFileSync(join(output, "design-system.md"), "utf8")).toContain("New DS");
  expect(existsSync(result.archived_previous_to!)).toBe(true);
});

test("force success archives invalid previous output and writes valid replacement", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "design-system.md"), "# Invalid DS\n");
  writeFileSync(join(output, "tokens.yaml"), "meta: {}\n");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 0, validOutputFiles("# Replacement DS\n"));
  const result = runBootstrap({
    force: true,
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
  });
  expect(result.bootstrapped).toBe(true);
  expect(result.archived_previous_to).toContain("_operator.invalid-archived.");
  expect(readFileSync(join(output, "design-system.md"), "utf8")).toContain("Replacement DS");
});

test("force success archives malformed YAML prior output and writes valid replacement", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "design-system.md"), "# Invalid DS\n");
  writeFileSync(join(output, "tokens.yaml"), "meta: [\n");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 0, validOutputFiles("# Replacement DS\n"));
  const result = runBootstrap({
    force: true,
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
  });
  expect(result.bootstrapped).toBe(true);
  expect(result.archived_previous_to).toContain("_operator.invalid-archived.");
  expect(readFileSync(join(output, "design-system.md"), "utf8")).toContain("Replacement DS");
});

test("force failure restores a valid prior output", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeValidOperatorOutput(output, "# Previous DS\n");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 1, validOutputFiles("# Failed DS\n"));
  expect(() => runBootstrap({
    force: true,
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
  })).toThrow("design-create-design-system spawn failed.");
  expect(readFileSync(join(output, "design-system.md"), "utf8")).toContain("Previous DS");
});

test("force failure keeps invalid archive separate when no valid prior output exists", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "design-system.md"), "# Invalid DS\n");
  writeFileSync(join(output, "tokens.yaml"), "meta: {}\n");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 1, validOutputFiles("# Failed DS\n"));
  expect(() => runBootstrap({
    force: true,
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
  })).toThrow("design-create-design-system spawn failed.");
  expect(existsSync(output)).toBe(false);
  expect(existsSync(root)).toBe(true);
});

test("force failure with malformed YAML prior output keeps invalid archive separate", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "design-system.md"), "# Invalid DS\n");
  writeFileSync(join(output, "tokens.yaml"), "meta: [\n");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 1, validOutputFiles("# Failed DS\n"));
  let halt: BootstrapHalt | null = null;
  try {
    runBootstrap({
      force: true,
      output_path: output,
      log_path: join(root, "_operator-bootstrap-log.json"),
      lock_path: join(root, "_operator.bootstrap.lock"),
      handoff_path: join(root, "handoff.json"),
    });
  } catch (error) {
    halt = error as BootstrapHalt;
  }
  expect(halt?.code).toBe("FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS");
  expect(halt?.context.invalid_archive_path).toContain("_operator.invalid-archived.");
  expect(halt?.context.failed_dir).toContain("_operator.failed.");
  expect(existsSync(output)).toBe(false);
});

test("default upstream failure quarantines partial output", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 1, validOutputFiles("# Failed DS\n"));
  expect(() => runBootstrap({
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
  })).toThrow("design-create-design-system spawn failed.");
  expect(existsSync(output)).toBe(false);
});

test("post-bootstrap validation failure quarantines generated output", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 0, {
    "design-system.md": "# Invalid DS\n",
    "tokens.yaml": "meta: {}\n",
  });
  expect(() => runBootstrap({
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
  })).toThrow("Operator design-system output failed validation.");
  expect(existsSync(output)).toBe(false);
});

test("default invalid existing YAML halts before output mutation", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "design-system.md"), "# Invalid DS\n");
  writeFileSync(join(output, "tokens.yaml"), "meta: [\n");
  expect(() => runBootstrap({
    output_path: output,
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
  })).toThrow("Operator tokens.yaml is invalid YAML.");
  expect(existsSync(output)).toBe(true);
});

test("runBootstrap halts on incompatible upstream design skill version", () => {
  const root = makeTempDir();
  const designSkillPath = join(root, "SKILL.md");
  writeFileSync(designSkillPath, [
    "---",
    "name: design-create-design-system",
    "version: \"4.0.0\"",
    "---",
    "",
  ].join("\n"));
  expect(() => runBootstrap({
    output_path: join(root, "_operator"),
    log_path: join(root, "_operator-bootstrap-log.json"),
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
    design_skill_path: designSkillPath,
  })).toThrow(BootstrapHalt);
});

test("private persona path is honored and recorded in phase log", () => {
  const root = makeTempDir();
  const persona = loadOperatorPersona();
  const personaPath = join(root, "persona.json");
  const logPath = join(root, "_operator-bootstrap-log.json");
  writeFileSync(personaPath, JSON.stringify({ ...persona, business_name: "Private Persona" }, null, 2));
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 0, validOutputFiles());
  runBootstrap({
    output_path: join(root, "_operator"),
    log_path: logPath,
    lock_path: join(root, "_operator.bootstrap.lock"),
    handoff_path: join(root, "handoff.json"),
    _persona_path: personaPath,
  });
  const log = JSON.parse(readFileSync(logPath, "utf8")) as { phase_log: Array<{ operator_persona_path: string }> };
  expect(log.phase_log[0].operator_persona_path).toBe(personaPath);
});

test("haltWithRename quarantines output and releases lock", () => {
  const root = makeTempDir();
  const target = join(root, "_operator");
  const lock = join(root, "_operator.bootstrap.lock");
  mkdirSync(target, { recursive: true });
  writeFileSync(lock, "locked");
  writeFileSync(join(target, "tokens.yaml"), "meta: {}\n");
  expect(() => haltWithRename(target, [lock], "BOOTSTRAP_OUTPUT_INVALID", "invalid output", {})).toThrow(BootstrapHalt);
  expect(existsSync(lock)).toBe(false);
  expect(existsSync(target)).toBe(false);
  expect(existsSync(root)).toBe(true);
});

test("archiveExistingOutput classifies invalid prior output", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "design-system.md"), "# Invalid DS\n");
  writeFileSync(join(output, "tokens.yaml"), "meta: {}\n");
  const archive = archiveExistingOutput(output, "2026-05-10T08-05-37.455Z");
  expect(archive._archived_was_valid).toBe(false);
  expect(archive.archived_previous_to).toContain("_operator.invalid-archived.");
});

test("archiveExistingOutput classifies malformed YAML prior output as invalid", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, "design-system.md"), "# Invalid DS\n");
  writeFileSync(join(output, "tokens.yaml"), "meta: [\n");
  const archive = archiveExistingOutput(output, "2026-05-10T08-05-37.455Z");
  expect(archive._archived_was_valid).toBe(false);
  expect(archive.archived_previous_to).toContain("_operator.invalid-archived.");
  expect(existsSync(output)).toBe(false);
});

test("leaf 13 invocation sequence consumes bootstrap result and reads provenance from audit log", () => {
  const root = makeTempDir();
  const output = join(root, "_operator");
  const logPath = join(root, "_operator-bootstrap-log.json");
  const lockPath = join(root, "_operator.bootstrap.lock");
  process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM = writeMockFixture(root, 0, validOutputFiles("# Leaf 13 DS\n"));
  const first = runBootstrap({
    output_path: output,
    log_path: logPath,
    lock_path: lockPath,
    handoff_path: join(root, "handoff-first.json"),
  });
  const second = runBootstrap({
    output_path: output,
    log_path: logPath,
    lock_path: lockPath,
    handoff_path: join(root, "handoff-second.json"),
  });
  expect(Object.keys(first).sort()).toEqual(["archived_previous_to", "bootstrapped", "design_skill_version", "output_path", "persona_seed_canonical", "rollback_command"].sort());
  expect(second).toEqual({
    bootstrapped: false,
    output_path: output,
    design_skill_version: null,
    persona_seed_canonical: null,
    archived_previous_to: null,
    rollback_command: null,
    reason: "deliverable already exists",
  });
  const log = JSON.parse(readFileSync(logPath, "utf8")) as { phase_log: Array<{ _design_skill_version: string | null; operator_persona_seed_canonical: string | null }> };
  expect(log.phase_log).toHaveLength(1);
  expect(log.phase_log[0]._design_skill_version).toBe("3.0.0");
  expect(log.phase_log[0].operator_persona_seed_canonical).toBe(first.persona_seed_canonical);
});

test("test harness bootstrap helpers are marked and unused by production surfaces", () => {
  const corePath = ".claude/skills/admin-bootstrap-operator-ds/libraries/admin-bootstrap-operator-ds-core.ts";
  const core = readFileSync(corePath, "utf8");
  expect(core).toContain("Test harness entrypoint");
  expect(core).toContain("subroutines/phases/bootstrap.md");
  expect(core).toContain("subroutines/connectors/spawn-design-skill.md");
  for (const path of skillFiles(".claude/skills/admin-bootstrap-operator-ds")) {
    if (path === corePath || path.includes("/test/")) continue;
    const content = readFileSync(path, "utf8");
    expect(content).not.toMatch(/\b(?:runBootstrap|spawnDesignSkill)\b/);
  }
});

test("writeBootstrapLog appends phase_log entries", () => {
  const root = makeTempDir();
  const logPath = join(root, "_operator-bootstrap-log.json");
  const persona = loadOperatorPersona();
  writeBootstrapLog({
    phase: "bootstrap",
    status: "completed",
    timestamp: "2026-05-10T08-05-37.455Z",
    _design_skill_version: "3.0.0",
    operator_persona_seed_canonical: "seed",
    operator_persona_path: ".claude/skills/admin-bootstrap-operator-ds/data/operator-persona.json",
    _palette_strategy: "single-spawn-theme-mode-both",
    _typography_strategy: "upstream-coordinated",
    force_mode: false,
    archived_previous_to: null,
    _archived_was_valid: null,
    handoff_path: join(root, "handoff.json"),
    halt_reason: null,
  }, logPath);
  const log = JSON.parse(readFileSync(logPath, "utf8")) as { phase_log: Array<{ operator_persona_seed_canonical: string }> };
  expect(log.phase_log[0].operator_persona_seed_canonical).toBe("seed");
  expect(persona.business_name).toBe("Tamdoma Operator Tooling");
});

function makeTempDir(): string {
  const root = mkdtempSync(join(tmpdir(), "admin-bootstrap-operator-ds-"));
  tempRoots.push(root);
  return root;
}

function skillFiles(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name).replaceAll("\\", "/");
    return entry.isDirectory() ? skillFiles(path) : [path];
  });
}

function writeMockFixture(root: string, exitStatus: number, outputFiles: Record<string, string>): string {
  const fixturePath = join(root, `manifest-${exitStatus}.json`);
  writeFileSync(fixturePath, JSON.stringify({
    exit_status: exitStatus,
    stderr_lines: exitStatus === 0 ? [] : ["failed upstream"],
    stdout_lines: exitStatus === 0 ? ["ok"] : [],
    output_files: outputFiles,
  }, null, 2));
  return fixturePath;
}

function validOutputFiles(designSystem = "# Operator DS\n"): Record<string, string> {
  return {
    "design-system.md": designSystem,
    "tokens.yaml": [
      "meta:",
      "  name: operator",
      "primitive:",
      "  colors:",
      "    primary: \"#475569\"",
      "  typography:",
      "    font_family:",
      "      body: system-ui",
      "semantic:",
      "  colors:",
      "    light:",
      "      text: \"#0f172a\"",
      "      background: \"#f8fafc\"",
      "    dark:",
      "      text: \"#f8fafc\"",
      "      background: \"#0f172a\"",
      "accessibility:",
      "  contrast: AA",
      "",
    ].join("\n"),
  };
}

function writeValidOperatorOutput(output: string, designSystem = "# Operator DS\n"): void {
  writeFileSync(join(output, "design-system.md"), designSystem);
  writeFileSync(join(output, "tokens.yaml"), validOutputFiles()["tokens.yaml"]);
}

function contrastRatio(first: string, second: string): number {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second));
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

function relativeLuminance(hex: string): number {
  const rgb = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
