import { mkdir, readFile, rename, writeFile } from "fs/promises";
import path from "path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { dump } from "js-yaml";

const ajv = new Ajv2020({ allErrors: true, strict: true, strictSchema: false });
addFormats(ajv);

const assertValidSchema = <T>(schema: object, value: T, label: string): void => {
  if (!ajv.validate(schema, value)) {
    throw new Error(`${label} schema validation failed: ${ajv.errorsText()}`);
  }
};

export const writeAtomic = async (filePath: string, contents: string | Buffer | Uint8Array): Promise<void> => {
  await mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(tempPath, contents);
  const waits = [100, 500, 2000];
  for (let attempt = 0; attempt <= waits.length; attempt += 1) {
    try {
      await rename(tempPath, filePath);
      return;
    } catch (error) {
      if (attempt === waits.length) throw error;
      await Bun.sleep(waits[attempt]);
    }
  }
};

export const writeJsonAtomic = async <T>(filePath: string, value: T, schema: object): Promise<void> => {
  assertValidSchema(schema, value, filePath);
  await writeAtomic(filePath, `${JSON.stringify(value, null, 2)}\n`);
};

export const writeYamlAtomic = async <T>(filePath: string, value: T, schema: object): Promise<void> => {
  assertValidSchema(schema, value, filePath);
  await writeAtomic(filePath, dump(value, { lineWidth: 120, noRefs: true }));
};

export const readJsonFile = async <T>(filePath: string): Promise<T> =>
  JSON.parse(await readFile(filePath, "utf8")) as T;
