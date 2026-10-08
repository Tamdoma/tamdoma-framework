// src/data/service/_registry.ts
// MEMBERS is the family's resolved member unit_ids — the template
// composition's pages[] via family-membership.ts check. Folder globs and
// data files never add members.
const MEMBERS = [
  'drain-cleaning',
  'leak-detection',
  'plumbing-repair',
  'sewer-repair',
  'water-heaters',
];

export function listServiceSlugs(): string[] {
  return [...MEMBERS].sort();
}

type JsonModules = Record<string, () => Promise<{ default: unknown }>>;

// loadServiceBySlug is called per emitted page inside getStaticPaths output.
// import.meta.glob stays inside the function: it is an Astro/Vite build-time
// transform, so only the member list boundary (listServiceSlugs) is safely
// importable by plain module consumers like the reader-consistency test.
export async function loadServiceBySlug(slug: string): Promise<unknown> {
  const modules = import.meta.glob('./*.json') as JsonModules;
  const key = `./${slug}.json`;
  const loader = modules[key];
  if (!loader) throw new Error(`Unknown service slug: ${slug}`);
  const mod = await loader();
  return mod.default;
}
