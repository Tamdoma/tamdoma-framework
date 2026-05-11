export function normalizeOrigin(url: string): string {
  const parsed = new URL(url);
  return parsed.origin;
}
