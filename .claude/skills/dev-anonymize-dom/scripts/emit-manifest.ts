import { writeFile } from "fs/promises";
import reportSchema from "../schemas/anonymizer-report.schema.json";
import { AnonymizerReport } from "../libraries/contracts";
import { haltManifestInvalid } from "../libraries/halt";
import { validateWithSchema } from "../libraries/json-schema";

export const emitManifest = async (path: string, report: AnonymizerReport): Promise<void> => {
  if (!validateWithSchema(reportSchema, report)) haltManifestInvalid(path);
  await writeFile(path, `${JSON.stringify(report, null, 2)}\n`);
};

if (import.meta.main) {
  await emitManifest(process.argv[2], JSON.parse(await Bun.file(process.argv[3]).text()) as AnonymizerReport);
}
