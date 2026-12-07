
import { appendFileSync } from 'node:fs';
import { normalizePage as normalize, type Normalized } from './section-content-original';
export * from './section-content-original';
export function normalizePage<T extends object>(page: T): Normalized<T> {
  const normalized: Normalized<T> = normalize(page);
  appendFileSync("/var/tmp/akr-1000/6855/2cd4827a/composition-capture-wjtIdl/normalized-pages.log", (page as T & { slug: string }).slug + '\n');
  return normalized;
}
