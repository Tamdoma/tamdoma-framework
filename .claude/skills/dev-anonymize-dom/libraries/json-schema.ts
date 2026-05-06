import Ajv2020 from "ajv/dist/2020";

const ajv = new Ajv2020({ allErrors: true, strict: true, strictSchema: false });

export const validateWithSchema = <T>(schema: object, value: T): boolean => ajv.validate(schema, value) as boolean;
