# Sub-brief 1: csp/effective-policy check module + CLI (plan U1, D1-D8)

## 1. Goal

Create the leaf's core surface: a shared CSP effective-policy evaluator plus its CLI boundary, with unit/CLI tests proving done-criteria 1-3 mechanics and the review-grant rule (plan D6). Later units consume these exact interfaces.

## 2. Acceptance criteria

1. `effectivePolicy(policies, requestKind)` returns the governing directive and allowed source list per CSP3 fallback chains (restrictive specific directive overrides an allowing fallback: `default-src *` + `script-src 'self'` blocks an external script).
2. Every enforced policy is checked: one blocking occurrence (header, second header policy in a comma list, or meta CSP) yields a finding; the finding names route, request_url, request_kind, directive, policy_source.
3. A policy text containing a review origin (`REVIEW_SCRIPT_ORIGIN`, `REVIEW_STYLESHEET_ORIGIN`, `REVIEW_API_ORIGIN` from `integrations/lens/review-csp-contract.ts`, i.e. lens.tamdoma.ai and the two workers.dev URLs) produces a finding naming the origin and the directive that grants it.
4. CLI `check-effective-policy.ts`:
   - `--built --dist-root <dir> --base-url <url>`: collects requests + meta CSPs from built HTML/CSS, header policies from `dist_root/_headers`; exit 0 clean, exit 1 with findings JSON on stdout/stderr.
   - `--served --capture <file>`: replays a capture file (schema below).
   - usage/parse errors exit 2 with a named message; a missing/non-directory `--dist-root` is a named error (no fallback).
5. New behavior proof: each test below fails before the module exists / on a deliberate break, passes after (state the deliberate break you used).

## 3. Read-first

- `plan.md` (leaf folder) decisions D1-D8 — binding.
- `.claude/skills/_shared/libraries/csp/directive-model.ts` — import `CspDirective`, `RequestKind`, `requestKindToDirective`; do NOT widen `CspDirective`/`CSP_DIRECTIVES` (contribution vocabulary ≠ evaluatable vocabulary).
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — CLI conventions (flag parsing, `console.error` + exit codes, `import.meta.main` guard).
- `integrations/lens/review-csp-contract.ts` — reuse `parsePolicy`, `parsePolicyList`, `parsePolicyOccurrences`, `ReviewCspPolicyOccurrence`, review origin constants. Its URL source matcher is private and request-kind-specific; write the check's own URL matcher in `effective-policy.ts` following its semantics (scheme-source, host-source incl `*`/`*.sub`, port rules).
- `.claude/hooks/tests/csp-spine.test.ts` header + `.claude/hooks/tests/csp-compiler.test.ts` for test style (`bun:test`, `import.meta.dir`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (all new):
- `.claude/skills/_shared/libraries/csp/effective-policy.ts`
- `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts`
- `.claude/hooks/tests/csp-effective-policy.test.ts`

Exports of `effective-policy.ts`:

```ts
export type EvaluationKind =
  | 'script' | 'inline-script' | 'stylesheet' | 'inline-style'
  | 'image' | 'font' | 'fetch' | 'media' | 'iframe' | 'object' | 'form';

export interface CollectedRequest { route: string; url: string; kind: EvaluationKind }
export interface PolicyFinding {
  route: string;
  request_url: string;
  request_kind: string;
  directive: string;
  policy_source: 'header' | 'meta';
  verdict: 'blocked' | 'review_grant';
  detail: string;
}

export function directiveChain(kind: EvaluationKind): string[];           // CSP3 chains
export function effectivePolicy(
  policies: readonly ReviewCspPolicyOccurrence[],
  kind: EvaluationKind,
): { governingDirective: string | null; allowedSources: string[] }[];     // one entry per occurrence
export function collectRequests(distRoot: string, baseUrl: string): {
  route: string; requests: CollectedRequest[]; metaPolicies: ReviewCspPolicyOccurrence[];
}[];
export function readHeaderPolicies(distRoot: string): Map<string, ReviewCspPolicyOccurrence[]>; // route -> header occurrences from _headers
export function checkPoliciesForRequests(
  routes: { route: string; requests: CollectedRequest[]; policies: ReviewCspPolicyOccurrence[] }[],
  baseUrl: string,
): PolicyFinding[];                                                        // allowance + review-grant scan
export function reviewGrantFindings(policies: ReviewCspPolicyOccurrence[], route: string): PolicyFinding[];
```

Semantics that matter:

- Chains: script→`script-src-elem,script-src,default-src`; inline-script→`script-src-attr,script-src,default-src` (also covers event-handler attributes) — note `<script>` blocks map to the element chain; stylesheet→`style-src-elem,style-src,default-src`; inline-style→`style-src-attr,style-src,default-src`; image→`img-src,default-src`; font→`font-src,default-src`; fetch→`connect-src,default-src`; media→`media-src,default-src`; iframe→`frame-src,default-src`; object→`object-src,default-src`; form→`form-action` (no fallback). First directive present in a policy governs.
- Source matching per CSP3 basics: `'self'` = request origin == page origin (baseUrl); `'none'`-only source list blocks everything in that directive; `'unsafe-inline'` permits only inline kinds; scheme `https:` matches any https URL; host-source with `*`/`*.example.com`; port per the contract's rules; a host-source path, when present, must be a prefix of the request path (approximation — document it). `data:`/`blob:`/`#` URLs are never emitted as requests.
- Collector (node-html-parser, already a dependency): `script[src]`, `link[rel=stylesheet]`, `link[rel*=icon]`→image, `link[rel=manifest]`→fetch, `link[rel=preload|modulepreload]` mapped by `as` attr, `img[src]`, `[srcset]` (img, source), `video|audio|source|track[src]`→media, `iframe|frame|embed[src]`→iframe, `object[data]`→object, `form[action]`→form, inline `style=` attrs and `<style>` blocks→inline-style, inline `<script>` without src→inline-script. CSS files under dist: `url()` inside `@font-face`→font, otherwise→image; `@import`→stylesheet. `<base href>` resolves page URLs. Requests resolve against `new URL(baseUrl).origin + route`; emit every resolved `http(s)` URL including same-origin ones (evaluator honors `'self'`). Do NOT emit preconnect/dns-prefetch links (not CSP-enforced).
- `_headers` parsing: blocks of `path` line + indented `Header: value` lines; `/*` matches all routes, `/x/*` prefix, exact otherwise. Comma-separated CSP header values → `parsePolicyList` occurrences. Meta policies: `meta[http-equiv=content-security-policy]` `content` attr per page → occurrences (ignore `frame-ancestors`/`sandbox` directives found inside meta policies).
- Multiple enforced policies = intersection: a request blocked by ANY occurrence is a finding naming that occurrence.

Capture schema (`--served`):

```json
{ "provenance": { "source": "...", "date": "...", "command": "...", "revision_hint": "..." },
  "routes": [ { "path": "/", "status": 200,
                "headers": { "content-security-policy": "..." },
                "body": "<optional html string>",
                "expected_csp": "<optional string>" } ] }
```

Served mode: per route, if `expected_csp` present → assert served `content-security-policy` equals it after whitespace normalization (finding `verdict: 'blocked'`, `detail` naming both policies on mismatch). If `body` present → extract meta CSPs + collect requests and evaluate; without body, requests come from `--dist-root` when the flag is passed (route path → page route; skip request evaluation when neither exists). Review-grant scan always applies to served policies.

## 5. Do-not

- Do not edit `directive-model.ts`, `compile.ts`, `review-csp-contract.ts` or any file outside the three owned paths — the vocabulary contract is shared; changing it is a mismatch to return, not a fix.
- Do not add `merge_checks` or whole-suite requirements anywhere.
- Do not treat review origins as requests: the scan is over policy text (D6).
- Do not emit requests for `preconnect`/`dns-prefetch`/`a[href]`/`link[rel=canonical]` — not CSP-enforced; emitting them fabricates findings.
- Do not catch malformed policy text silently: `ReviewCspSyntaxError` propagates as a named failure.
- Exceptions only via a revised brief from A. If any of these blocks correctness, return a mismatch with evidence instead of widening scope.

## 6. Ordered steps (advisory: ~3 files, under 60 turns)

1. Write `csp-effective-policy.test.ts` first covering: restrictive-override (AC1), meta/two-policy blocking (AC2), review-origin finding naming origin+directive (AC3), CLI `--built` pass on a synthetic dist in `mkdtemp` (`index.html` with external script + `_headers` granting it) and fail when the grant is removed (AC4), `--served` replay blocking a request the built check allowed.
2. Implement `effective-policy.ts` (chains, matcher, collector, `_headers` parsing, findings).
3. Implement `check-effective-policy.ts` CLI.
4. `bun install` in your worktree, run the test file, then the changed-test command below.

## 7. Commands

```
export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/csp-effective-policy.test.ts
```

## 8. Done-when, evidence and report

All ACs green, your test file green, the changed-test command green, one commit in your worktree containing only the owned paths, and a deliberate-break note (which assertion you saw red before/after).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
