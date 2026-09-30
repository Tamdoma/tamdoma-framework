#!/usr/bin/env bun
/**
 * verify-emdash-seed.ts — seed-shape checker for EmDash seeds.
 *
 * Exports:
 *   checkSeed(seed, mode, registry)         SeedIssue[]
 *   checkSelectOptions(fields)              SeedIssue[]
 *   readRegistryKeys(registryPath)          Set<string>
 *
 * CLI:
 *   bun verify-emdash-seed.ts <seed.json> --mode setup|fill [--registry <block-registry.ts>]
 *
 * Prints "CODE: detail" per issue to stderr, exits 1 on issues and 0 when
 * clean. --mode is required. Without --registry the registry set is empty, so
 * every seed blockTypes entry fires BLOCK_RENDERER_MISSING.
 *
 * Codes (each fires once per offending item):
 *   SEED_OPTION_NOT_STRING    select/multiSelect field whose options
 *                             (validation.options, or the field-level options
 *                             of a repeater sub-field) hold a non-string entry
 *                             (emdash seed --validate accepts {value,label}
 *                             but writes break on it). Repeater
 *                             validation.subFields are descended with the same
 *                             rule.
 *   SETUP_SEED_HAS_CONTENT    setup-mode seed that still carries a content,
 *                             redirects or menus key.
 *   BLOCK_RENDERER_MISSING    seed blockTypes slug with no matching key in the
 *                             block registry.
 *   SEO_NOT_ENABLED           routable collection without "seo" in supports.
 *   SITE_COLLECTION_ROUTABLE  slug "site" collection that is routable
 *                             (routable !== false) or quick-creatable
 *                             (admin.quickCreate !== false; EmDash defaults on).
 *
 * Registry contract: a .ts file whose default or single named export is an
 * object literal; its top-level property names are the renderer keys. Read
 * with the TypeScript compiler API, never regex (quoted keys, spreads).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";

export interface SeedIssue {
  code: string;
  detail: string;
}

export interface SchemaField {
  slug: string;
  type: string;
  /** Repeater sub-fields carry select options directly on the field. */
  options?: unknown;
  validation?: { options?: unknown; subFields?: SchemaField[] };
}

export interface EmDashSeedCollection {
  slug: string;
  label?: string;
  supports?: string[];
  routable?: boolean;
  hidden?: boolean;
  group?: string;
  admin?: { quickCreate?: boolean };
  fields?: SchemaField[];
}

export interface EmDashSeedBlockType {
  slug: string;
  versions?: { version?: number; fields?: SchemaField[] }[];
}

export interface EmDashSeed {
  version?: string;
  collections?: EmDashSeedCollection[];
  blockTypes?: EmDashSeedBlockType[];
  content?: Record<string, unknown>;
  menus?: unknown;
  redirects?: unknown;
  [key: string]: unknown;
}

export type SeedMode = "setup" | "fill";

const SELECT_TYPES = new Set(["select", "multiSelect"]);
const SETUP_ONLY_KEYS = ["content", "redirects", "menus"];

function checkOptions(slug: string, options: unknown, issues: SeedIssue[]): void {
  if (options === undefined) return;
  if (!Array.isArray(options)) {
    issues.push({
      code: "SEED_OPTION_NOT_STRING",
      detail: "field " + slug + ": options must be an array of strings, got " + typeof options,
    });
    return;
  }
  for (const option of options) {
    if (typeof option !== "string") {
      issues.push({
        code: "SEED_OPTION_NOT_STRING",
        detail: "field " + slug + ": option must be a string, got " + JSON.stringify(option),
      });
    }
  }
}

function checkFieldOptions(fields: readonly SchemaField[], prefix: string, issues: SeedIssue[]): void {
  for (const field of fields) {
    const slug = prefix + field.slug;
    // EmDash stores collection-field options under validation.options but
    // repeater sub-field options directly on the field; check both slots.
    if (SELECT_TYPES.has(field.type)) {
      checkOptions(slug, field.options, issues);
      checkOptions(slug, field.validation?.options, issues);
    }
    const subFields = field.validation?.subFields;
    if (Array.isArray(subFields)) checkFieldOptions(subFields, slug + ".", issues);
  }
}

export function checkSelectOptions(fields: readonly SchemaField[]): SeedIssue[] {
  const issues: SeedIssue[] = [];
  checkFieldOptions(fields, "", issues);
  return issues;
}

export function checkSeed(
  seed: EmDashSeed,
  mode: SeedMode,
  registry: ReadonlySet<string>,
): SeedIssue[] {
  const issues: SeedIssue[] = [];

  for (const collection of seed.collections ?? []) {
    issues.push(...checkSelectOptions(collection.fields ?? []));
  }
  for (const blockType of seed.blockTypes ?? []) {
    for (const version of blockType.versions ?? []) {
      issues.push(...checkSelectOptions(version.fields ?? []));
    }
  }

  if (mode === "setup") {
    for (const key of SETUP_ONLY_KEYS) {
      if (key in seed) {
        issues.push({
          code: "SETUP_SEED_HAS_CONTENT",
          detail: "setup seed must not carry '" + key + "'; move it to the fill seed",
        });
      }
    }
  }

  for (const blockType of seed.blockTypes ?? []) {
    if (!registry.has(blockType.slug)) {
      issues.push({
        code: "BLOCK_RENDERER_MISSING",
        detail: "block type '" + blockType.slug + "' has no renderer key in the block registry",
      });
    }
  }

  for (const collection of seed.collections ?? []) {
    const routable = collection.routable !== false;
    if (routable && !(collection.supports ?? []).includes("seo")) {
      issues.push({
        code: "SEO_NOT_ENABLED",
        detail: "routable collection '" + collection.slug + "' must list 'seo' in supports",
      });
    }
    if (collection.slug === "site") {
      const quickCreate = collection.admin?.quickCreate !== false;
      if (routable || quickCreate) {
        const causes = [routable ? "routable" : null, quickCreate ? "quickCreate" : null]
          .filter(Boolean)
          .join(" and ");
        issues.push({
          code: "SITE_COLLECTION_ROUTABLE",
          detail: "site collection must not be " + causes,
        });
      }
    }
  }

  return issues;
}

function unwrapExpression(expression: ts.Expression): ts.Expression {
  let current = expression;
  for (;;) {
    if (
      ts.isParenthesizedExpression(current) ||
      ts.isAsExpression(current) ||
      ts.isSatisfiesExpression(current)
    ) {
      current = current.expression;
      continue;
    }
    return current;
  }
}

function hasExportModifier(node: ts.HasModifiers): boolean {
  return (ts.getModifiers(node) ?? []).some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword);
}

function collectPropertyNames(objectLiteral: ts.ObjectLiteralExpression, keys: Set<string>): void {
  for (const property of objectLiteral.properties) {
    if (!ts.isPropertyAssignment(property)) continue; // spreads and methods carry no key
    const name = property.name;
    if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) {
      keys.add(name.text);
    }
  }
}

export function readRegistryKeys(registryPath: string): Set<string> {
  const sourceText = readFileSync(registryPath, "utf8");
  const source = ts.createSourceFile(registryPath, sourceText, ts.ScriptTarget.Latest, true);
  const keys = new Set<string>();
  for (const statement of source.statements) {
    if (ts.isExportAssignment(statement) && !statement.isExportEquals) {
      const expression = unwrapExpression(statement.expression);
      if (ts.isObjectLiteralExpression(expression)) collectPropertyNames(expression, keys);
      continue;
    }
    if (ts.isVariableStatement(statement) && hasExportModifier(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!declaration.initializer) continue;
        const expression = unwrapExpression(declaration.initializer);
        if (ts.isObjectLiteralExpression(expression)) collectPropertyNames(expression, keys);
      }
    }
  }
  return keys;
}

function parseArgs(argv: string[]): { seedPath?: string; mode?: string; registryPath?: string; bad: boolean } {
  const parsed: { seedPath?: string; mode?: string; registryPath?: string; bad: boolean } = { bad: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--mode") parsed.mode = argv[++i];
    else if (arg.startsWith("--mode=")) parsed.mode = arg.slice("--mode=".length);
    else if (arg === "--registry") parsed.registryPath = argv[++i];
    else if (arg.startsWith("--registry=")) parsed.registryPath = arg.slice("--registry=".length);
    else if (arg.startsWith("--")) parsed.bad = true;
    else if (parsed.seedPath === undefined) parsed.seedPath = arg;
    else parsed.bad = true;
  }
  return parsed;
}

function fail(message: string): never {
  console.error("verify-emdash-seed: " + message);
  console.error("usage: bun verify-emdash-seed.ts <seed.json> --mode setup|fill [--registry <block-registry.ts>]");
  process.exit(2);
}

if (import.meta.main) {
  const args = parseArgs(process.argv.slice(2));
  if (args.bad || args.seedPath === undefined) fail("missing <seed.json>");
  if (args.mode === undefined) fail("--mode is required (setup|fill)");
  if (args.mode !== "setup" && args.mode !== "fill") fail("invalid --mode '" + args.mode + "'");

  const seedPath = resolve(args.seedPath);
  let seed: EmDashSeed;
  try {
    seed = JSON.parse(readFileSync(seedPath, "utf8")) as EmDashSeed;
  } catch (error) {
    fail("cannot read seed: " + (error as Error).message);
  }

  let registry: Set<string> = new Set();
  if (args.registryPath !== undefined) {
    try {
      registry = readRegistryKeys(resolve(args.registryPath));
    } catch (error) {
      fail("cannot read registry: " + (error as Error).message);
    }
  }

  const issues = checkSeed(seed, args.mode, registry);
  for (const issue of issues) {
    console.error(issue.code + ": " + issue.detail);
  }
  if (issues.length > 0) {
    console.log("emdash-seed: " + issues.length + " issue(s)");
    process.exit(1);
  }
  console.log("emdash-seed: ok");
}
