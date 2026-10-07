# Brief: csp-effective-policy-check

## What
A function check computes the effective policy per request kind, with directive fallback chains and every enforced header and meta policy. It confirms that the policy allows every external request the built site makes and that no review-only grant ships. It runs on the built site and on the served site of the same build identity. It replaces the security-audit.md:149-161 oracle, and the go-live proof is extended to the served policy.

It consumes from csp-contribution-compiler the compiled policy and the built headers of a published build identity.

## Why
#175: the audit compares policy text against a union of hints, so a missing origin or a shipped review origin is missed. Nothing checks what the server actually sends.

## Done-criteria
1. On a built fixture site, the check passes when every external request the pages make is allowed by the effective policy for its request kind.
2. A production header with a Lens origin fails, naming the origin and directive.
3. A restrictive specific directive that overrides an allowing fallback fails for the blocked request. With two enforced policies (header plus meta, or two headers), a request blocked by either fails.
4. In review mode the Lens widget still loads through the serve-time overlay, and the production policy is unchanged.
5. security-audit.md uses this check in place of its oracle, and the SEO audit and go-live check read the policy of the published build identity.
6. A throwaway Worker deployed from the deploy config that dev-cf-workers-deploy emit-deploy-config wrote for the built fixture site serves, on page responses and on a Worker-generated response, a CSP equal to the compiled policy with no review origin. The door proof did not cover this: it deployed a hand-written Worker, and its /dyn response carried a Worker-set `default-src 'none'`, not the compiled policy. (A,B)
7. The live run saves the raw served headers (status line and headers per route) with source, date and command. CSP spine stage 8 replays that capture through the effective-policy check in `bun run hooks:selftest`. (B)
8. Cleanup deletes the Worker and reads back absence three ways: `wrangler deployments list --name <worker>` returns not found, the account Worker list no longer shows the name, and the public URL returns 404 on recheck. The door proof did not read the account Worker list. (B)
9. CSP spine stage 7 (effective-policy check on built output) runs in `bun run hooks:selftest`. (B)
