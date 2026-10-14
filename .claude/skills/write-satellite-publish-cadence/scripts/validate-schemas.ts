#!/usr/bin/env bun

import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";
import Ajv2020 from "ajv/dist/2020";
import type { AnySchema } from "ajv";

type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };

const readJson = (path: string): JsonValue => JSON.parse(readFileSync(path, "utf8")) as JsonValue;
const readSchema = (path: string): AnySchema => JSON.parse(readFileSync(path, "utf8")) as AnySchema;
const skillRoot = join(".claude", "skills", "write-satellite-publish-cadence");
const schemaPaths = [
  join(skillRoot, "data", "drip-suggestions.schema.json"),
  join(skillRoot, "data", "approved-authority-pool.schema.json"),
  join(skillRoot, "data", "approved-dilutor-pool.schema.json"),
  join(".claude", "workspaces", "seo", "satellite-network", "schemas", "site-domains.schema.json")
] as const;

const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
const failures: string[] = [];
const validators = new Map<string, ReturnType<typeof ajv.compile>>();

for (const schemaPath of schemaPaths) {
  const schema = readSchema(schemaPath);
  if (!ajv.validateSchema(schema)) {
    failures.push(`invalid schema: ${schemaPath}: ${ajv.errorsText(ajv.errors)}`);
    continue;
  }
  validators.set(schemaPath, ajv.compile(schema));
}

const validateData = (schemaPath: string, dataPath: string): void => {
  const validate = validators.get(schemaPath);
  if (validate === undefined) return;
  const data = readJson(dataPath);
  if (!validate(data)) failures.push(`invalid data: ${dataPath}: ${ajv.errorsText(validate.errors)}`);
};

validateData(join(skillRoot, "data", "drip-suggestions.schema.json"), join(skillRoot, "data", "drip-suggestions.example.json"));

const fixtureArgs = process.argv.slice(2);
if (fixtureArgs.length !== 1) throw new Error(`usage: validate-schemas.ts <fixture-root>; got ${JSON.stringify(fixtureArgs)}`);
const fixtureRoot = fixtureArgs[0];
const fixtureNetwork = join(fixtureRoot, "network");
if (existsSync(fixtureNetwork)) {
  validateData(join(skillRoot, "data", "approved-authority-pool.schema.json"), join(fixtureNetwork, "approved-authority-pool.json"));
  validateData(join(skillRoot, "data", "approved-dilutor-pool.schema.json"), join(fixtureNetwork, "approved-dilutor-pool.json"));
  validateData(join(".claude", "workspaces", "seo", "satellite-network", "schemas", "site-domains.schema.json"), join(fixtureNetwork, "site-domains.json"));
}

const fixtureSeoRoot = join(fixtureRoot, "seo", "satellite-network");
const listDirs = (path: string): string[] => existsSync(path)
  ? readdirSync(path, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => join(path, entry.name))
  : [];
const emittedBundles = listDirs(fixtureSeoRoot).flatMap((networkDir) =>
  listDirs(networkDir).map((siteDir) => join(siteDir, "09-maintenance", "drip-suggestions.json")).filter(existsSync)
);
for (const bundlePath of emittedBundles) {
  validateData(join(skillRoot, "data", "drip-suggestions.schema.json"), bundlePath);
}

if (failures.length > 0) {
  console.error(JSON.stringify({ status: "fail", failures }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ status: "pass", schemas: schemaPaths.length }, null, 2));
