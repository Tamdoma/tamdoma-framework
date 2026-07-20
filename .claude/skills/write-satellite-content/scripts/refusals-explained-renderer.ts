import * as fs from "node:fs";
import { renderRefusals, type Refusal } from "./content-weaver-contract";

type RefusalsArtifact = {
  refusals: Refusal[];
};

export function renderRefusalsArtifact(artifact: RefusalsArtifact): string {
  return renderRefusals(artifact.refusals);
}

if (require.main === module) {
  const inputPath = process.argv[2];
  const outputPath = process.argv[3];
  if (inputPath === undefined || outputPath === undefined) {
    throw new Error("MISSING_INPUT: refusals_json_path, output_path");
  }
  const artifact = JSON.parse(fs.readFileSync(inputPath, "utf8")) as RefusalsArtifact;
  fs.writeFileSync(outputPath, renderRefusalsArtifact(artifact));
}
