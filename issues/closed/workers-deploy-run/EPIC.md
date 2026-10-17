# Epic: workers-deploy-run

- [review-deploy-dispatch](review-deploy-dispatch/ISSUE.md): site-client-review can dispatch its review deploy through a declared route, and a route/action mismatch is refused at admission (#183)
- [prep-registry](prep-registry/ISSUE.md): prep checks the deploy account registry and the workers.dev URL before the checkpoint, and registry errors halt typed (#177)
- [bring-up-source](bring-up-source/ISSUE.md): static bring-up pushes and proves its source before any Cloudflare change, and every build after a push is pinned to the pushed commit (#178)
- [zone-optional](zone-optional/ISSUE.md): a workers.dev-only project preps with no zone and no custom domain, and go-live refuses until both exist (#251)
- [prep-outputs](prep-outputs/ISSUE.md): one writer owns `_headers` with the CSP, security headers and workers.dev noindex, and the prep docs match what prep accepts (#176, #254)
