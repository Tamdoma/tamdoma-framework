#!/usr/bin/env bun

import { existsSync, readFileSync } from "fs";
import { join } from "path";
import Ajv2020 from "ajv/dist/2020";
import type { AnySchema } from "ajv";

type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };

const readJson = (path: string): JsonValue => JSON.parse(readFileSync(path, "utf8")) as JsonValue;
const readSchema = (path: string): AnySchema => JSON.parse(readFileSync(path, "utf8")) as AnySchema;
const skillRoot = join(".claude", "skills", "write-satellite-publish-cadence");
const suggestionsSchemaPath = join(skillRoot, "data", "drip-suggestions.schema.json");
const proposalSchemaPath = join(skillRoot, "data", "drip-proposal.schema.json");
const schemaPaths = [suggestionsSchemaPath, proposalSchemaPath] as const;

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

validateData(suggestionsSchemaPath, join(skillRoot, "data", "drip-suggestions.example.json"));

const fixtureArgs = process.argv.slice(2);
if (fixtureArgs.length !== 1) throw new Error(`usage: validate-schemas.ts <fixture-root>; got ${JSON.stringify(fixtureArgs)}`);
const fixtureRoot = fixtureArgs[0];
const fixtureNetwork = join(fixtureRoot, ".spec", "workspaces", "seo", "satellite-network", "fixture-drip-2026-q2");
const fixtureProposalPath = join(fixtureNetwork, "drip-proposal.json");
if (existsSync(fixtureProposalPath)) {
  validateData(proposalSchemaPath, fixtureProposalPath);
}

if (failures.length > 0) {
  console.error(JSON.stringify({ status: "fail", failures }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ status: "pass", schemas: schemaPaths.length }, null, 2));
