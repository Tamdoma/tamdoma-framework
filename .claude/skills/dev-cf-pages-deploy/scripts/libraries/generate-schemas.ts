import { readFile, writeFile } from "fs/promises";
import path from "path";
import { HALT_CODES } from "./halt-codes";

export const generatedHaltEnum = (): string[] => [...HALT_CODES];

const deployErrorSchemaPath = path.resolve(".claude/skills/dev-cf-pages-deploy/data/deploy-error.schema.json");

export const regenerateSchemas = async (): Promise<void> => {
  const schema = JSON.parse(await readFile(deployErrorSchemaPath, "utf8")) as {
    properties: { error_code: { enum: string[] } };
  };
  schema.properties.error_code.enum = generatedHaltEnum();
  await writeFile(deployErrorSchemaPath, `${JSON.stringify(schema, null, 2)}\n`);
};

if (import.meta.main) await regenerateSchemas();
