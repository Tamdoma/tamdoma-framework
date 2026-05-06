import { writeFile } from "fs/promises";
import failureSchema from "../schemas/anonymizer-failure.schema.json";
import { AnonymizerFailure } from "../libraries/contracts";
import { haltFailureInvalid } from "../libraries/halt";
import { validateWithSchema } from "../libraries/json-schema";

export const emitFailure = async (path: string, failure: AnonymizerFailure): Promise<void> => {
  if (!validateWithSchema(failureSchema, failure)) haltFailureInvalid(path);
  await writeFile(path, `${JSON.stringify(failure, null, 2)}\n`);
};

if (import.meta.main) {
  await emitFailure(process.argv[2], JSON.parse(await Bun.file(process.argv[3]).text()) as AnonymizerFailure);
}
