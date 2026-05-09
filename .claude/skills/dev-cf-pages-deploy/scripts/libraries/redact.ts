const secrets = new Set<string>();

export const registerSecret = (value: string): void => {
  if (value.length > 0) secrets.add(value);
};

export const redact = (value: string): string => {
  let current = value;
  for (const secret of secrets) current = current.split(secret).join("<redacted>");
  return current;
};

export const redactRecord = <T extends Record<string, unknown>>(value: T): T =>
  JSON.parse(redact(JSON.stringify(value))) as T;
