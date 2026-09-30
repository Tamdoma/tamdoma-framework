# 2026-09-30 emdash-kit: static array resolver assigns bindings to the wrong scope

## Case

The repair for an ID-array query checker added in-file identifier resolution. Its binding map used only file/function scopes. Parameters were recorded by asking for the enclosing scope of the function node, which began at its parent. Const/let declarations inside blocks were also stored at file/function scope.

## Evidence

At repair head `cb52861740f3da93e9778365ec84107678137de9`, the actual `verify-emdash-queries.ts` CLI rejects this route with `ID_ARRAY_FILTER` and exit 1:

```ts
const ids = ['a', 'b'];
const result = await getEmDashCollection('locations', {
  limit: 200,
  where: { id: ids },
});
Astro.cache.set(result.cacheHint);
```

Adding `function unrelated(ids: string): string { return ids; }` before the query changes the result to exit 0. Adding `{ const ids = 'scalar'; }` instead also changes it to exit 0. Neither declaration changes the array used by the query. Both overwrite the outer binding in the checker's map. The committed 106 unit tests still pass.

## Learning

A name resolver must model the scope that owns each binding, rather than infer ownership from a declaration's parent uniformly. Parameters belong to their own function. Const/let declarations belong to their lexical block. Prefer the installed compiler's symbol resolver when implementing these semantics manually adds fragility. Check that an unrelated same-name declaration cannot change an outer reference's verdict, and that a legitimate inner shadow resolves locally.
