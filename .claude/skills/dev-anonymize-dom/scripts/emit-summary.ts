import { writeFile } from "fs/promises";
import summarySchema from "../schemas/anonymizer-summary.schema.json";
import { AnonymizerSummary } from "../libraries/contracts";
import { haltSummaryInvalid } from "../libraries/halt";
import { validateWithSchema } from "../libraries/json-schema";

export const emitSummary = async (path: string, summary: AnonymizerSummary): Promise<void> => {
  if (!validateWithSchema(summarySchema, summary)) haltSummaryInvalid(path);
  await writeFile(path, `${JSON.stringify(summary, null, 2)}\n`);
};

if (import.meta.main) {
  await emitSummary(process.argv[2], JSON.parse(await Bun.file(process.argv[3]).text()) as AnonymizerSummary);
}
