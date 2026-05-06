import { readFile } from "fs/promises";
import networkConfigSchema from "../schemas/network-config.schema.json";
import { NetworkConfig } from "./contracts";
import { validateWithSchema } from "./json-schema";

export const parseNetworkConfig = async (configPath: string): Promise<NetworkConfig> => {
  const parsed = JSON.parse(await readFile(configPath, "utf8")) as NetworkConfig;
  if (!validateWithSchema(networkConfigSchema, parsed)) {
    throw new Error("INVALID_NETWORK_CONFIG");
  }
  return parsed;
};
