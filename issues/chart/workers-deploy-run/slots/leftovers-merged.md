# Leftovers merged (A, 2026-10-16)

Sources: [B](leftovers-B.md), [C](leftovers-C.md), A's fact pass (Haiku explore, spot-checked).

Settled, no round (A,B,C):
- #176: doc alignment under the locked repo-clone meaning. Input descriptions `subroutines/prep/emit-deploy-config.md:86-89` and `resolve-deploy-target.md:80-84` say repo-root relative first; `kit/quickref.md:44-45` gains the `repo_subdirectory: website` / `output_dir: website/dist` example (B,C); the blueprint seed placeholder `local-business-website.md:1056` names the base (C); the halt at `deploy-core.ts:345` names the expected form (C).
- #177: implementation under systemic-structure 4a. Prep reads the registry at the derived path (`deploy-core.ts:1360-1361`), checks the `workers_dev_url` host against `<worker>.<workers_dev_subdomain>.workers.dev` (`:1064`), halts `INVALID_CONFIG` on mismatch without rewriting the URL or the registry (C); registry schema failures become typed `INVALID_CONFIG` (`:694-705` pattern) (B,C); a successful run clears a stale `workers-deploy-error.json` (B,C).

Q1 #251 old placeholder zone ids. Facts: `zone_id` is read only by go-live (`deploy-core.ts:3077-3193`, `cf-rest.ts:545,561`) (A,B,C). Go-live's first zone use is a read, `client.dnsRecords` at `:3084`, before any DNS change (A). The framework never writes `UNSET_*`; it came from one consumer's local patch; the seed placeholder is `zone_id: <zone id>` (`local-business-website.md:1059`) (A). Cloudflare documents the zone id only as a string up to 32 characters, so a format pattern is not a documented contract (C).
- O1 (B,C): prep maps `""` and `UNSET_*` to `null` and records that it did; go-live halts on `null` and on a leftover placeholder (C).
- O2 (A): no placeholder list. Schema `["string","null"]` with `minLength: 1`; `null` means no zone yet; seed and quickref say `null`. Go-live halts `INVALID_CONFIG` on `null` before any zone call. A leftover fake string fails at go-live's first DNS read, which changes nothing. Reason: a coercion list encodes one consumer's invented sentinel into the framework and is a fallback that has to be maintained; the live read is the real proof of a zone.
- A recommends O2.

Q2 #254 deploy.yaml comments. O1 (A,B,C): the file is machine-written; document that comments are not kept and point notes to workspace docs. O2: document-aware patching at all ~11 persist sites (B,C: rewrite of the persistence model). O3: keep only a leading comment block (C: teaches a false promise). A recommends O1.

Q3 #254 project's own Worker `main`. Static prep renders an assets-only config and never reads the old file (`deploy-core.ts:626-638`) (B,C).
- O1 (A,B): nothing more in this chart. The reported Worker only set headers, which `_headers` now carries. Supporting or guarding other Worker logic is a separate contract; offer a separate issue.
- O3 (C): halt `INVALID_CONFIG` when the old `wrangler.jsonc` has a `main` or bindings that are not framework-owned (review wrapper, form-uploads upload entry).
- A recommends O1: the exemption list would couple this chart to form-uploads' in-flight upload entry (deploy-shape 1a puts the upload handler in the site Worker), and no reported case needs it.

Noted, out of scope: the blueprint seed shows `_schema_version: "3.0.0"` (`local-business-website.md:1046`) while the schema requires `4.0.0`; prep reads only owned regions of the seed (`deploy-core.ts:288-300`) and writes `4.0.0`, so nothing fails (A).
