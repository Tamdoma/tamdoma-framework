// Shared definition of the local_qa answer-attribution surfaces the renderer
// removes and the audit refuses (local-qa-answer-attribution plan D2): the
// answer author's @id fragment and the Answer properties the stored schemas
// still carry. The renderer strips them inside fillSchemaPayload; the audit
// asserts their absence on every built page of a package local_qa site.

export const ANSWER_AUTHOR_FRAGMENT = 'answer-author';

/** Properties removed from every Answer node in package local_qa output. */
export const LOCAL_QA_ANSWER_STRIPPED_PROPS = ['author', 'url'] as const;

/** schema.org @type as a flat name list; mirrors audit-core's schemaTypes. */
export function schemaTypeNames(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  return [];
}

/** The value's URL fragment is answer-author; unparseable ids are not matches. */
export function isLocalQaAnswerAuthorId(id: string): boolean {
  try {
    return new URL(id).hash === '#' + ANSWER_AUTHOR_FRAGMENT;
  } catch {
    return false;
  }
}

/** Host of an absolute URL string, or null when it does not parse. */
export function urlHostOrNull(value: string): string | null {
  try {
    return new URL(value).host;
  } catch {
    return null;
  }
}
