## Grouping

- **G1.** Move #652 and #673 to orchestrator recovery. A completion hook mistakes a crawl manifest for a batch manifest. A hook-state reader drops an attribution record. Neither defect belongs to the SEO mapper or test runner. Keep separate leaves: manifest identity and path interpretation are different contracts.
- **G2.** Move #681 to the Astro build chart. PageSpeed exposed it, but the producer is the shared CSP writer, `write-policy.ts`, and the consumer is the CSP freshness check. Distinguish content-hashed assets from replaceable files under stable image URLs.
- **G3.** Pair #646/#662 under `verify-nav-closure.js`: the same gate passes without a spec yet calls real grid-linked pages orphans with one. Cross-reference #683 rather than merging it: that mapper reads crawl exports, not built HTML.
- **G4.** Separate #631 and #634 from #632 in scheduling. The first stops an existing network update. The second advances with pending work. Neither is a cosmetic satellite improvement.

## Draft signposts

- **D1.** Order by harm, not chart size: first #675 (could erase 121 redirects) and #634 (false completion), then blocked client paths including #631. Start #633 alongside them if aggregate verification is the merge bottleneck. Docs, image quality and optional ad signals can wait.
- **D2.** Fix the smallest rule that explains the failure. This is an engineering default, not an operator fork. A common symptom alone does not justify shared infrastructure.
- **D3.** Keep a blocker only for a required outcome it can actually test. Move a valid check to the phase with evidence (#647), repair a wrong observation (#657), and remove redundant checks. “Not checked” is not a pass (#646).
- **D4.** Prefer removing duplicate instructions to policing them. Point #638 at the Lens command list. Check machine-consumed names at the boundary when mismatch changes behavior (#637, #666). Do not assert wording.
- **D5.** Use one leaf per independently provable mechanism. Preserve a distinct outcome per seed, including opposing failure cases. Do not make an entire chart a prerequisite for one leaf.
- **D6.** Read-only client evidence is a scope boundary, not an open fork. Build in disposable fixtures. Do not run builds, update commands or captures in client trees, copy secrets, or deploy.

## Additional signposts

- **Q7.** Which installed states must remain usable: current blueprint only, older framework builds, or hand-built sites too? Pick supported recovery for older installs (#677, #684); for hand-built sites support the scoped redirect job (#676), not a claim that the site passed website-blueprint checks.
- **Q8.** May automation adopt or replace existing unowned data, or must ownership be established first? Pick preservation: retain existing redirect order and effective matches (#675), require explicit adoption on ambiguous pack provenance (#684), and preserve recorded peer anchors (#631).

## Dependencies and pitfalls

- **F1.** Set the redirect-only rebuild contract (#676) before treating the full build gate set as a prerequisite. #677 concerns an older *blueprint* build with design inputs. Its report also names missing page-map output and a separate motion failure. Restoring build-origin alone does not prove the walk completes.
- **F2.** #655 masks #660: first match the actual built route, then check its planned token values. For #646/#662/#683, share example expectations, not parser code. A self-link is not evidence of an inbound link from another page, and inbound links alone do not prove reachability from the homepage.
- **F3.** Coordinate #647/#657 edits to `verify-astro-architecture.js`. Coordinate #634 with the already-charted judgment-unit-close work before changing generic batch completion. Prove the satellite producer cannot report success against its own pending manifest.
- **F4.** Keep #680 acceptance distinct from #678 rewind: accepting named residue must not waive unrelated required checks, and retrying an earlier phase must not silently retain stale downstream proof.

## Operator needs

None for charting or fixture-based framework fixes. Separate approval is needed only for live client writes, deployments, adopting an ambiguous existing pack, paid model/image captures, or enabling advertising for a real client under its approved consent policy. No client passkeys, ad accounts or API keys are needed to prove the local contracts.
