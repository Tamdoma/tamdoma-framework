# Streaming scale evidence

Date: 2026-11-05
Kind: judgment Nit N2

Case: sitemap-membership-mapper review B at c75d4e5b99ec22958bbe63d63ea12221ecbaab7a. The design calls for streaming. The mapper reads complete CSVs through parseCsv, retaining the full link graph. The committed g2b export is 2,783,983 bytes and its criterion test passes. No supported bundle causing a memory or runtime failure was established.

Evidence: /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-b-boundary-context-1793891080124-3505249.log, /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-b-real-input-audit-1793891131572-3538319.log and /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/implementation/check-b-current-criteria-1793891231522-3547911.log. Review: /home/ivan/Work/infra/tamdoma/framework/issues/open/seo-sitemap-membership/sitemap-membership-mapper/review-B.md.

Learning: compare a streaming design deviation against real source sizes and operational constraints. A current failure needs a representative supported export and measured impact or a concrete breached limit. A static ban on buffered reads would not supply that judgment. No scale test or issue was added for an unestablished case.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "A Fix is wrong behavior, a broken contract or a maintainability defect" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
