# indirection: merged (A: indirection-A.md, B: indirection-B.md), 2026-10-04
- D11's reason (connector pin-once) is gone after framework-link 5a (A,B). Every variable-built node call in the framework is browser-core and is rewritten (A).
### 1 · Unresolved shell calls
- **1a (recommended) (A,B)** Keep them unclassified and document the limit. Literal bare `blepsis` is the only approved form. Visible direct script runs of blepsis or browser-core are blocked under node and bun (B).
- **1b (A,B)** Block unresolvable node/bun script tokens. Blocks unrelated consumer tools and still cannot see script files.
- Implementation notes (B): do not reuse `extractCommandWord` as the allowance, because it strips directories and lowercases (`browser-policy.ts:561-571`), so `/other/blepsis` would pass. Keep per-segment block precedence (`:657-672`). Data like `echo 'node …/blepsis.mjs'` and heredocs is not execution. `env node …/blepsis.mjs` gets no allowance.
