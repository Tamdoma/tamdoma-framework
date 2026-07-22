import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, normalize } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { load, YAMLException } from "js-yaml";

export const HALT_CODES = [
  "OPERATOR_PERSONA_MALFORMED",
  "OPERATOR_PERSONA_VERSION_DRIFT",
  "DESIGN_SKILL_VERSION_INCOMPATIBLE",
  "DESIGN_SKILL_SPAWN_FAILED",
  "BOOTSTRAP_OUTPUT_INVALID",
  "BOOTSTRAP_OUTPUT_INVALID_YAML",
  "BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION",
  "OPERATOR_DS_PATH_NOT_WRITABLE",
  "FORCE_REBOOTSTRAP_ROLLED_BACK",
  "FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS",
  "CANONICAL_JSON_NON_JSON_VALUE",
  "UPSTREAM_INPUT_CONTRACT_DRIFT",
] as const;

export type HaltCode = typeof HALT_CODES[number];

export class BootstrapHalt extends Error {
  readonly code: HaltCode;
  readonly context: Record<string, string | number | boolean>;

  constructor(code: HaltCode, message: string, context: Record<string, string | number | boolean>) {
    super(message);
    this.name = "BootstrapHalt";
    this.code = code;
    this.context = context;
  }
}

export interface BrandColors {
  primary: string;
  secondary: string;
  accent: string;
  neutral_background: string;
  neutral_text: string;
}

export interface OperatorPersona {
  _persona_version: "1.0.0";
  business_name: string;
  business_type: string;
  brand_colors: BrandColors;
  tone: string;
  accessibility_posture: string;
  palette_modes: ["light", "dark"];
  typography_preference: string;
  density_preference: "compact";
  iconography_style: string;
}

export interface DesignSystemValidation {
  valid: boolean;
  missing: string[];
  invalid: string[];
}

export interface BootstrapResult {
  bootstrapped: boolean;
  output_path: string;
  design_skill_version: string | null;
  persona_seed_canonical: string | null;
  archived_previous_to: string | null;
  rollback_command: { posix: string; powershell: string } | null;
  reason?: "deliverable already exists";
}

export interface BootstrapOptions {
  force?: boolean;
  output_path?: string;
  log_path?: string;
  lock_path?: string;
  _persona_path?: string;
  handoff_path?: string;
  design_skill_path?: string;
  bootstrap_skill_path?: string;
}

export interface LockAcquisition {
  lock_path: string;
  acquired_at: string;
  took_over_stale_lock: boolean;
}

export interface MockUpstreamManifest {
  exit_status: number;
  stderr_lines: string[];
  stdout_lines: string[];
  output_files: Record<string, string>;
}

export interface SpawnDesignSkillResult {
  exit_status: number;
  stderr_tail: string[];
  stdout_tail: string[];
  output_files: string[];
}

export interface DesignSystemHandoff {
  $schema: "handoff-v1";
  skill: "design-create-design-system";
  objective: string;
  inputs: {
    output_path: string;
    business_name: string;
    business_type: string;
    brand_colors: BrandColors;
    logo: "text logo";
    discovery_answers: {
      tone: string;
      accessibility_posture: string;
      density_preference: "compact";
      iconography_style: string;
      theme_mode: "both";
      typography_class: "system-fonts-operator-tooling";
    };
  };
  verified_inputs: ["output_path"];
}

export interface BootstrapLogEntry {
  phase: "bootstrap";
  status: "completed" | "failed" | "skipped-noop";
  timestamp: string;
  _design_skill_version: string | null;
  operator_persona_seed_canonical: string | null;
  operator_persona_path: string;
  _palette_strategy: "single-spawn-theme-mode-both";
  _typography_strategy: "upstream-coordinated";
  force_mode: boolean;
  archived_previous_to: string | null;
  _archived_was_valid: boolean | null;
  handoff_path: string | null;
  halt_reason: string | null;
}

export interface BootstrapLog {
  _schema_version: "1.0.0";
  _log_owner: "admin-bootstrap-operator-ds";
  _bootstrap_skill_version: string;
  _design_skill_compatible_versions: string[];
  phase_log: BootstrapLogEntry[];
}

interface ArchiveResult {
  archived_previous_to: string | null;
  _archived_was_valid: boolean | null;
  rollback_command: { posix: string; powershell: string } | null;
}

export const DESIGN_SKILL_COMPATIBLE_VERSIONS = ["3.0.0", "3.0.x"] as const;
export const PERSONA_SCHEMA_VERSION = "1.0.0";
export const BOOTSTRAP_LOCK_MAX_AGE_SECONDS = 600;
export const OPERATOR_OUTPUT_PATH = ".claude/shared/design-systems/_operator";
export const OPERATOR_BOOTSTRAP_LOG_PATH = ".claude/shared/design-systems/_operator-bootstrap-log.json";
export const OPERATOR_BOOTSTRAP_LOCK_PATH = ".claude/shared/design-systems/_operator.bootstrap.lock";
export const OPERATOR_PERSONA_SCHEMA_PATH = ".claude/skills/admin-bootstrap-operator-ds/data/operator-persona.schema.json";
export const MOCK_UPSTREAM_MANIFEST_SCHEMA_PATH = ".claude/skills/admin-bootstrap-operator-ds/test/fixtures/upstream-mock/manifest.schema.json";
export const BOOTSTRAP_LOG_SCHEMA_PATH = ".claude/skills/admin-bootstrap-operator-ds/data/bootstrap-log.schema.json";

export function safeIsoTimestamp(): string {
  return new Date().toISOString().replace(/[:]/g, "-");
}

export function writeAtomic(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  const tempPath = `${path}.tmp.${process.pid}.${randomBytes(4).toString("hex")}`;
  writeFileSync(tempPath, content);
  renameSync(tempPath, path);
}

export function haltWithRename(targetDir: string, lockPaths: string[], code: HaltCode, message: string, context: Record<string, string | number | boolean>): never {
  const failedDir = `${targetDir}.failed.${safeIsoTimestamp()}`;
  if (existsSync(targetDir)) renameSync(targetDir, failedDir);
  for (const lockPath of lockPaths) releaseLock(lockPath);
  throw new BootstrapHalt(code, message, { ...context, failed_dir: failedDir });
}

export function releaseLock(lockPath: string): void {
  if (existsSync(lockPath)) rmSync(lockPath, { force: true });
}

export function acquireLock(lockPath: string, maxAgeSeconds: number, now = new Date()): LockAcquisition {
  mkdirSync(dirname(lockPath), { recursive: true });
  try {
    const fd = openSync(lockPath, "wx");
    writeFileSync(fd, `${JSON.stringify({ pid: process.pid, acquired_at: now.toISOString() }, null, 2)}\n`);
    return { lock_path: lockPath, acquired_at: now.toISOString(), took_over_stale_lock: false };
  } catch (error) {
    const errno = error as NodeJS.ErrnoException;
    if (errno.code !== "EEXIST") throw error;
    const current = readLock(lockPath);
    const ageSeconds = (now.getTime() - Date.parse(current.acquired_at)) / 1000;
    if (ageSeconds <= maxAgeSeconds) {
      throw new BootstrapHalt("BOOTSTRAP_IN_PROGRESS_BY_OTHER_INVOCATION", "Operator design-system bootstrap is already running.", {
        pid: current.pid,
        lock_age_seconds: Math.max(0, Math.round(ageSeconds)),
      });
    }
    console.warn("[admin-bootstrap-operator-ds]", { event: "stale_lock_takeover", lock_path: lockPath, lock_age_seconds: Math.max(0, Math.round(ageSeconds)) });
    rmSync(lockPath, { force: true });
    const acquired = acquireLock(lockPath, maxAgeSeconds, now);
    return { ...acquired, took_over_stale_lock: true };
  }
}

export function canonicalJson(value: unknown): string {
  return serializeCanonical(value);
}

export function sha256CanonicalJson(value: unknown): string {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

export function parseOperatorPersonaJson(content: string, schemaPath = OPERATOR_PERSONA_SCHEMA_PATH): OperatorPersona {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new BootstrapHalt("OPERATOR_PERSONA_MALFORMED", "Operator persona JSON is malformed.", { parser_error: error.message });
    }
    throw error;
  }
  return validateOperatorPersona(parsed, schemaPath);
}

export function loadOperatorPersona(personaPath = ".claude/skills/admin-bootstrap-operator-ds/data/operator-persona.json"): OperatorPersona {
  return parseOperatorPersonaJson(readFileSync(personaPath, "utf8"));
}

export function readDesignSkillVersion(skillPath = ".claude/skills/design-create-design-system/SKILL.md"): string {
  const content = readFileSync(skillPath, "utf8");
  const match = content.match(/^version:\s*"?([^"\r\n]+)"?\s*$/m);
  if (match === null) {
    throw new BootstrapHalt("DESIGN_SKILL_VERSION_INCOMPATIBLE", "design-create-design-system version is missing.", { skill_path: skillPath });
  }
  return match[1];
}

export function assertDesignSkillCompatible(version: string, compatibleVersions: readonly string[] = DESIGN_SKILL_COMPATIBLE_VERSIONS): string {
  if (compatibleVersions.some((compatible) => versionMatches(version, compatible))) return version;
  throw new BootstrapHalt("DESIGN_SKILL_VERSION_INCOMPATIBLE", "design-create-design-system version is outside the compatible range.", { version });
}

export function readSkillVersion(skillPath: string): string {
  const content = readFileSync(skillPath, "utf8");
  const match = content.match(/^version:\s*"?([^"\r\n]+)"?\s*$/m);
  if (match === null) {
    throw new BootstrapHalt("BOOTSTRAP_OUTPUT_INVALID", "Skill version is missing.", { skill_path: skillPath });
  }
  return match[1];
}

export function parseYaml(content: string): unknown {
  try {
    return load(content);
  } catch (error) {
    if (error instanceof YAMLException) {
      throw new BootstrapHalt("BOOTSTRAP_OUTPUT_INVALID_YAML", "Operator tokens.yaml is invalid YAML.", { parser_error: error.message });
    }
    throw error;
  }
}

export function validateOperatorDesignSystem(outputPath = OPERATOR_OUTPUT_PATH): DesignSystemValidation {
  const designSystemPath = join(outputPath, "design-system.md");
  const tokensPath = join(outputPath, "tokens.yaml");
  const missing = [
    ...fileExistsAndNonEmpty(designSystemPath, "design-system.md"),
    ...fileExistsAndNonEmpty(tokensPath, "tokens.yaml"),
  ];
  if (missing.length > 0) return { valid: false, missing, invalid: [] };

  const tokens = parseYaml(readFileSync(tokensPath, "utf8"));
  const requiredPaths = [
    "meta",
    "primitive.colors",
    "primitive.typography",
    "semantic.colors.light",
    "semantic.colors.dark",
    "accessibility",
  ];
  const invalid = requiredPaths.filter((requiredPath) => !hasPath(tokens, requiredPath.split(".")));
  return { valid: invalid.length === 0, missing: [], invalid };
}

export function assertPostBootstrapValid(outputPath = OPERATOR_OUTPUT_PATH): DesignSystemValidation {
  const validation = validateOperatorDesignSystem(outputPath);
  if (!validation.valid) {
    throw new BootstrapHalt("BOOTSTRAP_OUTPUT_INVALID", "Operator design-system output failed validation.", {
      missing: validation.missing.join(","),
      invalid: validation.invalid.join(","),
    });
  }
  return validation;
}

export function assertOutputParentWritable(outputPath = OPERATOR_OUTPUT_PATH): void {
  const outputParent = dirname(outputPath);
  try {
    mkdirSync(outputParent, { recursive: true });
    const probePath = join(outputParent, `.operator-ds-write-test.${process.pid}.${randomBytes(4).toString("hex")}`);
    writeFileSync(probePath, "");
    rmSync(probePath, { force: true });
  } catch (error) {
    const errno = error as NodeJS.ErrnoException;
    throw new BootstrapHalt("OPERATOR_DS_PATH_NOT_WRITABLE", "Operator design-system output parent is not writable.", {
      output_parent: outputParent,
      error_code: errno.code ?? "UNKNOWN",
    });
  }
}

export function composeDesignSystemHandoff(persona: OperatorPersona, handoffPath: string, outputPath = OPERATOR_OUTPUT_PATH, skillPath = ".claude/skills/design-create-design-system/SKILL.md"): DesignSystemHandoff {
  assertDesignSystemInputContract(skillPath);
  const handoff: DesignSystemHandoff = {
    $schema: "handoff-v1",
    skill: "design-create-design-system",
    objective: "Create the shared Tamdoma operator-tooling design system.",
    inputs: {
      output_path: outputPath,
      business_name: persona.business_name,
      business_type: persona.business_type,
      brand_colors: persona.brand_colors,
      logo: "text logo",
      discovery_answers: {
        tone: persona.tone,
        accessibility_posture: persona.accessibility_posture,
        density_preference: persona.density_preference,
        iconography_style: persona.iconography_style,
        theme_mode: "both",
        typography_class: "system-fonts-operator-tooling",
      },
    },
    verified_inputs: ["output_path"],
  };
  writeAtomic(handoffPath, `${JSON.stringify(handoff, null, 2)}\n`);
  return handoff;
}

/**
 * Private test protocol: when BOOTSTRAP_TEST_MOCK_UPSTREAM is set, the connector
 * loads that JSON fixture instead of spawning design-create-design-system. The
 * fixture shape is defined by test/fixtures/upstream-mock/manifest.schema.json.
 */
export function loadMockFixture(): MockUpstreamManifest {
  const manifestPath = process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM;
  if (!manifestPath) {
    throw new BootstrapHalt("DESIGN_SKILL_SPAWN_FAILED", "BOOTSTRAP_TEST_MOCK_UPSTREAM is required for mock upstream loading.", { fixture_error: "missing_env" });
  }
  const parsed = JSON.parse(readFileSync(manifestPath, "utf8")) as unknown;
  return validateMockManifest(parsed, MOCK_UPSTREAM_MANIFEST_SCHEMA_PATH);
}

export function applyMockUpstreamFixture(outputPath: string): SpawnDesignSkillResult {
  const manifest = loadMockFixture();
  mkdirSync(outputPath, { recursive: true });
  for (const [filename, content] of Object.entries(manifest.output_files)) {
    assertSafeFixtureFilename(filename);
    writeAtomic(join(outputPath, filename), content);
  }
  return {
    exit_status: manifest.exit_status,
    stderr_tail: tail(manifest.stderr_lines, 100),
    stdout_tail: tail(manifest.stdout_lines, 100),
    output_files: Object.keys(manifest.output_files),
  };
}

/**
 * Test harness entrypoint. The production skill runtime follows
 * subroutines/connectors/spawn-design-skill.md and invokes Agent directly.
 */
export function spawnDesignSkill(handoffPath: string, outputPath: string): SpawnDesignSkillResult {
  if (!process.env.BOOTSTRAP_TEST_MOCK_UPSTREAM) {
    throw new BootstrapHalt("DESIGN_SKILL_SPAWN_FAILED", "Agent subagent transport is only available in the skill runtime.", { handoff_path: handoffPath });
  }
  const result = applyMockUpstreamFixture(outputPath);
  if (result.exit_status !== 0 || containsError(result.stderr_tail) || containsError(result.stdout_tail)) {
    throw new BootstrapHalt("DESIGN_SKILL_SPAWN_FAILED", "design-create-design-system spawn failed.", {
      exit_status: result.exit_status,
      last_error_line: lastLine([...result.stderr_tail, ...result.stdout_tail]),
      handoff_path: handoffPath,
    });
  }
  return result;
}

export function archiveExistingOutput(outputPath = OPERATOR_OUTPUT_PATH, timestamp = safeIsoTimestamp()): ArchiveResult {
  if (!existsSync(outputPath)) {
    return { archived_previous_to: null, _archived_was_valid: null, rollback_command: null };
  }
  const validation = validateExistingOutputForArchive(outputPath);
  const archivePath = `${outputPath}.${validation.valid ? "archived" : "invalid-archived"}.${timestamp}`;
  renameSync(outputPath, archivePath);
  return {
    archived_previous_to: archivePath,
    _archived_was_valid: validation.valid,
    rollback_command: buildRollbackCommand(archivePath, outputPath),
  };
}

export function writeBootstrapLog(entry: BootstrapLogEntry, logPath = OPERATOR_BOOTSTRAP_LOG_PATH, bootstrapSkillPath = ".claude/skills/admin-bootstrap-operator-ds/SKILL.md"): BootstrapLog {
  const current = readBootstrapLog(logPath, bootstrapSkillPath);
  const next: BootstrapLog = { ...current, phase_log: [...current.phase_log, entry] };
  assertSchemaValid(readJson(BOOTSTRAP_LOG_SCHEMA_PATH), next, "Bootstrap log", "BOOTSTRAP_OUTPUT_INVALID");
  writeAtomic(logPath, `${JSON.stringify(next, null, 2)}\n`);
  return next;
}

export function buildCompletedLogEntry(input: {
  timestamp: string;
  designSkillVersion: string;
  persona: OperatorPersona;
  personaPath: string;
  forceMode: boolean;
  archive: ArchiveResult;
  handoffPath: string;
}): BootstrapLogEntry {
  return {
    phase: "bootstrap",
    status: "completed",
    timestamp: input.timestamp,
    _design_skill_version: input.designSkillVersion,
    operator_persona_seed_canonical: sha256CanonicalJson(input.persona),
    operator_persona_path: input.personaPath,
    _palette_strategy: "single-spawn-theme-mode-both",
    _typography_strategy: "upstream-coordinated",
    force_mode: input.forceMode,
    archived_previous_to: input.archive.archived_previous_to,
    _archived_was_valid: input.archive._archived_was_valid,
    handoff_path: input.handoffPath,
    halt_reason: null,
  };
}

/**
 * Test harness entrypoint. The production skill runtime follows
 * subroutines/phases/bootstrap.md; this function exists for focused tests.
 */
export function runBootstrap(options: BootstrapOptions = {}): BootstrapResult {
  const forceMode = options.force === true;
  const outputPath = options.output_path ?? OPERATOR_OUTPUT_PATH;
  const logPath = options.log_path ?? OPERATOR_BOOTSTRAP_LOG_PATH;
  const lockPath = options.lock_path ?? OPERATOR_BOOTSTRAP_LOCK_PATH;
  const personaPath = options._persona_path ?? ".claude/skills/admin-bootstrap-operator-ds/data/operator-persona.json";
  const handoffPath = options.handoff_path ?? `.spec/orchestrator/handoffs/admin-bootstrap-operator-ds.${safeIsoTimestamp()}.json`;
  const designSkillPath = options.design_skill_path ?? ".claude/skills/design-create-design-system/SKILL.md";
  const bootstrapSkillPath = options.bootstrap_skill_path ?? ".claude/skills/admin-bootstrap-operator-ds/SKILL.md";
  let lockHeld = false;
  let archive: ArchiveResult = { archived_previous_to: null, _archived_was_valid: null, rollback_command: null };
  let outputMutationStarted = false;

  const designSkillVersion = assertDesignSkillCompatible(readDesignSkillVersion(designSkillPath));
  acquireLock(lockPath, BOOTSTRAP_LOCK_MAX_AGE_SECONDS);
  lockHeld = true;
  try {
    if (!forceMode && validateOperatorDesignSystem(outputPath).valid) {
      releaseLock(lockPath);
      lockHeld = false;
      return buildNoopResult(outputPath);
    }
    assertOutputParentWritable(outputPath);
    if (forceMode) archive = archiveExistingOutput(outputPath);
    const persona = loadOperatorPersona(personaPath);
    composeDesignSystemHandoff(persona, handoffPath, outputPath, designSkillPath);
    outputMutationStarted = true;
    spawnDesignSkill(handoffPath, outputPath);
    assertPostBootstrapValid(outputPath);
    writeBootstrapLog(buildCompletedLogEntry({
      timestamp: safeIsoTimestamp(),
      designSkillVersion,
      persona,
      personaPath,
      forceMode,
      archive,
      handoffPath,
    }), logPath, bootstrapSkillPath);
    releaseLock(lockPath);
    lockHeld = false;
    return {
      bootstrapped: true,
      output_path: outputPath,
      design_skill_version: designSkillVersion,
      persona_seed_canonical: sha256CanonicalJson(persona),
      archived_previous_to: archive.archived_previous_to,
      rollback_command: archive.rollback_command,
    };
  } catch (error) {
    if (lockHeld && error instanceof BootstrapHalt && (outputMutationStarted || archive._archived_was_valid !== null)) {
      handleBootstrapFailure(error, outputPath, lockPath, archive);
    }
    throw error;
  } finally {
    if (lockHeld) releaseLock(lockPath);
  }
}

export function buildNoopResult(outputPath = OPERATOR_OUTPUT_PATH): BootstrapResult {
  return {
    bootstrapped: false,
    output_path: outputPath,
    design_skill_version: null,
    persona_seed_canonical: null,
    archived_previous_to: null,
    rollback_command: null,
    reason: "deliverable already exists",
  };
}

function serializeCanonical(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return `[${value.map((item) => serializeCanonical(item)).join(",")}]`;
  const valueType = typeof value;
  if (valueType === "string") return JSON.stringify(value);
  if (valueType === "number") {
    if (!Number.isFinite(value)) {
      throw new BootstrapHalt("CANONICAL_JSON_NON_JSON_VALUE", "value_type=number", { value_type: "number" });
    }
    return JSON.stringify(value);
  }
  if (valueType === "boolean") return value ? "true" : "false";
  if (valueType === "bigint" || valueType === "symbol" || valueType === "undefined" || valueType === "function") {
    throw new BootstrapHalt("CANONICAL_JSON_NON_JSON_VALUE", `value_type=${valueType}`, { value_type: valueType });
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([left], [right]) => compareStringsByCodeUnit(left, right));
  return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${serializeCanonical(entryValue)}`).join(",")}}`;
}

function compareStringsByCodeUnit(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function readLock(lockPath: string): { pid: number; acquired_at: string } {
  const parsed = JSON.parse(readFileSync(lockPath, "utf8")) as unknown;
  if (!isRecord(parsed) || typeof parsed.pid !== "number" || typeof parsed.acquired_at !== "string" || Number.isNaN(Date.parse(parsed.acquired_at))) {
    throw new BootstrapHalt("BOOTSTRAP_OUTPUT_INVALID", "Bootstrap lock file is malformed.", { lock_path: lockPath });
  }
  return { pid: parsed.pid, acquired_at: parsed.acquired_at };
}

function validateOperatorPersona(value: unknown, schemaPath: string): OperatorPersona {
  if (!isRecord(value)) {
    throw new BootstrapHalt("OPERATOR_PERSONA_MALFORMED", "Operator persona must be an object.", { value_type: typeof value });
  }
  const version = typeof value._persona_version === "string" ? value._persona_version : "";
  if (version !== PERSONA_SCHEMA_VERSION) {
    throw new BootstrapHalt("OPERATOR_PERSONA_VERSION_DRIFT", "Operator persona version is incompatible.", { persona_version: version });
  }
  assertSchemaValid(readJson(schemaPath), value, "Operator persona", "OPERATOR_PERSONA_MALFORMED");
  return value as OperatorPersona;
}

function versionMatches(version: string, compatible: string): boolean {
  if (!compatible.endsWith(".x")) return version === compatible;
  return version.startsWith(compatible.slice(0, -1));
}

function fileExistsAndNonEmpty(path: string, label: string): string[] {
  if (!existsSync(path)) return [label];
  return readFileSync(path, "utf8").trim().length === 0 ? [label] : [];
}

function hasPath(value: unknown, segments: string[]): boolean {
  let current = value;
  for (const segment of segments) {
    if (!isRecord(current) || !(segment in current)) return false;
    current = current[segment];
  }
  return current !== null && current !== undefined;
}

function validateMockManifest(value: unknown, schemaPath: string): MockUpstreamManifest {
  assertSchemaValid(readJson(schemaPath), value, "Mock upstream manifest", "DESIGN_SKILL_SPAWN_FAILED");
  return value as MockUpstreamManifest;
}

function assertDesignSystemInputContract(skillPath: string): void {
  const frontmatter = parseSkillFrontmatter(skillPath);
  const inputs = getRecord(frontmatter, "inputs");
  const required = getInputKeys(inputs, "required");
  const optional = getInputKeys(inputs, "optional");
  const expectedRequired = ["output_path", "business_name", "business_type", "brand_colors", "logo"];
  const requiredMatches = required.length === expectedRequired.length && expectedRequired.every((key) => required.includes(key));
  if (!requiredMatches || !optional.includes("discovery_answers")) {
    throw new BootstrapHalt("UPSTREAM_INPUT_CONTRACT_DRIFT", "design-create-design-system input contract drifted.", {
      required_keys: required.join(","),
      optional_keys: optional.join(","),
    });
  }
}

function parseSkillFrontmatter(skillPath: string): Record<string, unknown> {
  const content = readFileSync(skillPath, "utf8");
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (match === null) {
    throw new BootstrapHalt("UPSTREAM_INPUT_CONTRACT_DRIFT", "Skill frontmatter is missing.", { skill_path: skillPath });
  }
  const parsed = load(match[1]);
  if (!isRecord(parsed)) {
    throw new BootstrapHalt("UPSTREAM_INPUT_CONTRACT_DRIFT", "Skill frontmatter is not an object.", { skill_path: skillPath });
  }
  return parsed;
}

function getRecord(value: Record<string, unknown>, key: string): Record<string, unknown> {
  const next = value[key];
  if (!isRecord(next)) {
    throw new BootstrapHalt("UPSTREAM_INPUT_CONTRACT_DRIFT", "Expected frontmatter object key is missing.", { key });
  }
  return next;
}

function getInputKeys(inputs: Record<string, unknown>, key: string): string[] {
  const entries = inputs[key];
  if (!Array.isArray(entries)) {
    throw new BootstrapHalt("UPSTREAM_INPUT_CONTRACT_DRIFT", "Input manifest entry list is missing.", { key });
  }
  return entries.map((entry) => {
    if (!isRecord(entry) || typeof entry.key !== "string") {
      throw new BootstrapHalt("UPSTREAM_INPUT_CONTRACT_DRIFT", "Input manifest entry is malformed.", { key });
    }
    return entry.key;
  });
}

function readBootstrapLog(logPath: string, bootstrapSkillPath: string): BootstrapLog {
  if (!existsSync(logPath)) {
    return {
      _schema_version: "1.0.0",
      _log_owner: "admin-bootstrap-operator-ds",
      _bootstrap_skill_version: readSkillVersion(bootstrapSkillPath),
      _design_skill_compatible_versions: [...DESIGN_SKILL_COMPATIBLE_VERSIONS],
      phase_log: [],
    };
  }
  const parsed = JSON.parse(readFileSync(logPath, "utf8")) as unknown;
  assertSchemaValid(readJson(BOOTSTRAP_LOG_SCHEMA_PATH), parsed, "Bootstrap log", "BOOTSTRAP_OUTPUT_INVALID");
  return parsed as BootstrapLog;
}

function validateExistingOutputForArchive(outputPath: string): DesignSystemValidation {
  try {
    return validateOperatorDesignSystem(outputPath);
  } catch (error) {
    if (error instanceof BootstrapHalt && error.code === "BOOTSTRAP_OUTPUT_INVALID_YAML") {
      return { valid: false, missing: [], invalid: ["tokens.yaml:invalid-yaml"] };
    }
    throw error;
  }
}

function buildRollbackCommand(archivePath: string, outputPath: string): { posix: string; powershell: string } {
  return {
    posix: `rm -rf '${outputPath}' && mv '${archivePath}' '${outputPath}'`,
    powershell: `Remove-Item -Recurse -Force '${outputPath}'; Move-Item '${archivePath}' '${outputPath}'`,
  };
}

function handleBootstrapFailure(error: BootstrapHalt, outputPath: string, lockPath: string, archive: ArchiveResult): never {
  const failedDir = `${outputPath}.failed.${safeIsoTimestamp()}`;
  if (existsSync(outputPath)) renameSync(outputPath, failedDir);
  if (archive._archived_was_valid === true && archive.archived_previous_to !== null) {
    renameSync(archive.archived_previous_to, outputPath);
    releaseLock(lockPath);
    throw new BootstrapHalt("FORCE_REBOOTSTRAP_ROLLED_BACK", error.message, {
      original_code: error.code,
      restored_from: archive.archived_previous_to,
      failed_dir: failedDir,
    });
  }
  releaseLock(lockPath);
  if (archive._archived_was_valid === false && archive.archived_previous_to !== null) {
    throw new BootstrapHalt("FORCE_REBOOTSTRAP_FAILED_NO_VALID_PREVIOUS", error.message, {
      original_code: error.code,
      invalid_archive_path: archive.archived_previous_to,
      failed_dir: failedDir,
    });
  }
  throw new BootstrapHalt(error.code, error.message, { ...error.context, failed_dir: failedDir });
}

function containsError(lines: string[]): boolean {
  return lines.some((line) => /\b(error|failed|exception)\b/i.test(line));
}

function lastLine(lines: string[]): string {
  return lines.length === 0 ? "" : lines[lines.length - 1];
}

function assertSafeFixtureFilename(filename: string): void {
  const normalized = normalize(filename);
  if (isAbsolute(filename) || normalized.startsWith("..") || normalized.includes("..\\")) {
    throw new BootstrapHalt("DESIGN_SKILL_SPAWN_FAILED", "Mock upstream fixture filename escapes output path.", { filename });
  }
}

function tail(values: string[], max: number): string[] {
  return values.slice(Math.max(0, values.length - max));
}

function readJson(path: string): object {
  return JSON.parse(readFileSync(path, "utf8")) as object;
}

function assertSchemaValid(schema: object, value: unknown, label: string, code: HaltCode): void {
  const schemaValidator = new Ajv2020({ allErrors: true, strict: true, strictSchema: false });
  addFormats(schemaValidator);
  const validate = schemaValidator.compile(schema);
  if (!validate(value)) {
    throw new BootstrapHalt(code, `${label} schema validation failed: ${schemaValidator.errorsText(validate.errors)}`, { schema_error: schemaValidator.errorsText(validate.errors) });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
