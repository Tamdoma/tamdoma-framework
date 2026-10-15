# Slot B brief: satellite-favicon, round 1 (independent notes)

Chart: issues/chart/satellite-favicon/ (read CHART.md, INTAKE.md, forks/favicon-identity.md).
Repo: /home/ivan/Work/infra/tamdoma/framework at origin/main.

Question (operator will answer, you research only):
- Q1. Does "same favicon" mean byte-identical files, or the same underlying mark even when recolored?
- Q2. When a new site joins a network, do existing deployed sites keep their marks?

Carries: see forks/favicon-identity.md "Carries" (systemic-structure 2a, 3a, 4a; satellite-deploy-truth, satellite-current).

Do:
1. Inspect the live surface: dev-render-satellite render-page.ts favicon link, design-bootstrap-image-slots (both svg_only and manifest branches), test-audit-satellite-network audit-core.ts pairwise metrics, and how logos are made distinct today.
2. Inspect the reference fix if reachable: commit 901adf18 in Tamdoma/robert-b-payne (gh api). Record what it does and what it would break here.
3. Find any outside source on favicon or branding footprints across site networks (practitioner or primary docs). Record the failure to find one if none.
4. For Q1 and Q2 give 2-3 options each, what each could break later, and your recommendation with evidence (path:line).
5. List any other material question an implementer would have to guess.

Write your notes only to issues/chart/satellite-favicon/slots/round1-B.md. Do not read the other slot's file. Do not edit anything else.
