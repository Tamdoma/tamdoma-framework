export function normalizeArtifact<T>(artifact: T): T {
  return JSON.parse(
    JSON.stringify(artifact, (_key, value) => {
      if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
        return "<NORMALIZED>";
      }
      return value;
    }),
  );
}
