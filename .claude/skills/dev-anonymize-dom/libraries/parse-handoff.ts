import { readFile } from "fs/promises";
import handoffSchema from "../schemas/handoff.schema.json";
import { Handoff } from "./contracts";
import { validateWithSchema } from "./json-schema";

export const parseHandoff = async (handoffPath: string): Promise<Handoff> => {
  const parsed = JSON.parse(await readFile(handoffPath, "utf8")) as Handoff;
  if (!validateWithSchema(handoffSchema, parsed)) {
    throw new Error("INVALID_HANDOFF");
  }
  return parsed;
};
