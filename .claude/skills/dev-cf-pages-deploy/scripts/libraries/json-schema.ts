import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";

const ajv = new Ajv2020({ allErrors: true, strict: true, strictSchema: false });
addFormats(ajv);

export const validateWithSchema = <T>(schema: object, value: T): boolean => ajv.validate(schema, value) as boolean;

export const assertValidSchema = <T>(schema: object, value: T, label: string): void => {
  if (!validateWithSchema(schema, value)) {
    throw new Error(`${label} schema validation failed: ${ajv.errorsText()}`);
  }
};
