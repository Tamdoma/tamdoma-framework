# Signposts draft (A), door session 2026-11-28T15:24:09Z, door t1xr

Intake: the 2026-11-28 pull, 56 new reports (#883-#940, no #932/#937), split by A into nine chart folders under /home/ivan/Work/infra/tamdoma/framework/issues/chart/ (each INTAKE.md holds its sources verbatim). Locks: seed decision #936 (local-landing-services/forks/seed-936.md) and #938 (technical-seo-loop/forks/seed-938.md).

Operator words this session (verbatim in each INTAKE.md): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

Proposed split (Q2):
1. local-landing-services: #936
2. technical-seo-loop: #926 #928 #929 #930 #931 #938
3. emdash-static-parity: #883 #884 #885 #886 #887 #888 #890 #893 #894 #897 #898 #899 #900 #905 #908 #909 #910 #911
4. emdash-launch-fleet: #891 #892 #895 #896 #901 #902 #903 #904 #906 #907
5. satellite-repair-loop: #914 #915 #916 #917 #918 #919 #924
6. satellite-sourced-names: #921 #922 #923 #925
7. fresh-domain-retry: #913 #920
8. lens-review-wrapper: #935 #939
9. framework-small-fixes: #889 #912 #927 #933 #934 #940

## Questions

1. Carried values (latest signposts: issues/chart/one-mini-blueprint-skill/forks/signposts.md Q1 and report-owner-sweep Q1): one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and new builds only, no migration of live state; a bounded retry matched to a transient outside failure kind is not a limit raise; re-decide an earlier rejection on new evidence; paid launches under the standing 3b answer. (a, rec) same. (b) change named items. Steers every pick.
2. Split and consolidation: (a, rec) the nine charts above; inside a chart, one shared cause gets one leaf that closes all its reports (e.g. #913+#920 one retry, #915+#916 one scoped write, #883/#884/#893/#910 one kit config). (b) fewer, larger charts (all EmDash in one). (c) one chart per report. Steers every chart's tree.
3. Reports that ask for no fix or for a new feature (#896 alert sender "not a failure", #934 headed-window focus in the external blepsis checkout, #923 new operator command, #929/#931 PSI method): (a, rec) a report is charted only when it shows a wrong result or a repeated manual step the framework causes; one that does not is closed with the reason, not built. (b) chart every report as asked. Steers #896 #923 #929 #931 #934.
4. Consumer live state (#897/#898 filled EmDash sites, #921 live network pages, #938's nine Yale descriptions, #929 existing sites with head-loaded GTM): (a, rec) framework fixes reach new builds and walks; repairing a consumer's live state is consumer work, recorded only. (b) each leaf also repairs named live state. Steers Off route.
5. Proof for fixes that touch Cloudflare, Google or a browser (#891 #901 #913 #920 #928 #935 #939): (a, rec) done-criteria run over recorded responses or local wrangler/workerd; any outside contract a leaf relies on (R2 cursor pagination, Access token refresh, CSP behavior) is observed once at charting with the smallest read-only call; no live change. (b) live deploy done-criteria. Steers proofs and needs.
6. Chart order: (a, rec) the list order: operator decisions first (#936 every local site, #938 a claim live on a client site), then EmDash parity and launch (largest cluster, client sites), satellite loops, then the small charts. (b) small charts first. Steers the session's order.

Hard limits proposed: no live changes and no writes outside the framework repo; paid calls only as charting probes under the standing 3b answer; no new chart outside the nine without the operator.
Needs proposed: none (fixtures and read-only probes; any read-only Cloudflare call uses the existing repo .env credentials through a program that reads them itself).
