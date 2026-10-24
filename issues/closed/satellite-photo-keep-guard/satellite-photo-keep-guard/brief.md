# Brief: satellite-photo-keep-guard

## What

`photo-gate.ts --reply keep` compares, for every page holding an inline placement (target `<block-index>:before|after`), the current page body hash with the `_content_hashes` entry recorded in the existing `photos.json`. When any such page's body changed, or has no recorded hash, keep halts before writing anything, naming each site and page, and tells the operator to re-place those photos with `--reply done --placements`. Pages without inline placements, and inline-placed pages whose body is unchanged, keep today's behavior. The `keep` descriptions in the `photo-gate.ts` header, `subroutines/phases/photo-gate.md` and `workspaces/seo/satellite-network/runbook.md` say the new rule.

## Why

Tamdoma/tamdoma-framework#369: keep re-reads existing entries unchanged and records hashes from the new bodies. After a content-review rerun removed a leading h1 from 123 bodies, 31 inline photos would have rendered one block lower, next to different text, with no halt. Recording the new hash over a changed body also turns the hash into false evidence.

## Done-criteria

1. With an inline placement on a page whose body changed since its recorded `_content_hashes` entry, `keep` halts naming the site and page and the `--reply done --placements` route, and every site's `photos.json` is left byte-identical.
2. With an inline placement on a page that has no recorded `_content_hashes` entry, `keep` halts the same way.
3. With inline placements on unchanged bodies, and with only non-inline placements (`hero` or a data-section id) on changed bodies, `keep` passes and writes the same `photos.json` it writes on the base.
4. After the halt, `--reply done --placements` with corrected targets succeeds and records the current body hashes.
