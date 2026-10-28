# Review A: sync-units-node-path

- Base: `3dacef9c6` — reviewed head: `190c3d148` (commits `5d3aabf` tests-first, `190c3d148` product).
- Diff: `batch-lane.ts` sync rewrite + `yaml@2.9.1` direct dep (`package.json`, `bun.lock`) + 2 new fixture cases. Working tree clean.

## Judgment vs plan/decisions/criteria

- D1 (parse-once, refuse `doc.errors` before write): implemented; `pe` manifest exits 1, bytes identical — proven red-first at planning then green.
- D2 (root `units` items only, `unit_id` anywhere): direct `Pair` walk; member/nested `unit_id`s unreachable by construction — the locked mechanism. `tpl-pre`/`tpl-post`/`plain` all bind; `nested.status` untouched and uncounted.
- D3 (value-token ranges, end→start): verified live — anchors, tags, quotes, folded scalars, trailing comments all outside the patched token; flow style `units: [{...}]` works (old walker missed it entirely — strict improvement).
- D4 (`updated` absent → not added; bare `updated:` (null scalar) still patched — old behavior kept); D5 counts bound rows only; D6 dep added; D7 CLI contract unchanged.
- C1/C2/C3a/C3b all proven by named commands, all green on reviewed head (sync-tests, sync-scripts, sync-rewrite logs cited in report); red-first record stands.
- Byte-preservation (C2): `keep`-filter compare + comment asserts + indent-0/2 fidelity cases — covers the criterion's named scope.
- `checks` receipt: `akrogon verify` green on `190c3d148`.
- Docs: `parallel.md`/`sync-manifest.md`/`AREA.md` describe the unchanged contract — no documented behavior changed.

## Findings

- **N1 (Nit)**: a unit map carrying duplicate `status:` keys gets only the last patched (the line walker rewrote both). YAML readers take the last value and the file stays valid; no realistic source produces duplicate keys — a handcrafted input only. Evidence to promote: a real manifest writer emitting duplicate `status:` keys.
- **N2 (Nit)**: multi-document YAML (`---` separated) — `parseDocument` reads the first document; a second document's `updated:` stays stale (old line-regex would have patched it). Manifests are single-doc; no realistic source today.
- **N3 (Nit)**: `status:` on a non-scalar (map/seq) or `unit_id` aliased/absent → unit skipped rather than force-patched to `pending` as the walker did. Skipping malformed input is safer; a real producer emitting non-scalar status would promote it.

## Verdict

`ready` — all done-criteria proven on the reviewed head, no Fix.
