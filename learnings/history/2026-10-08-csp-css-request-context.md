# CSS request collection context

Case: csp-effective-policy-check, B N1, 2026-10-08.

Evidence: the initial review in issues/open/csp-authority/csp-effective-policy-check/review-B.md records two handcrafted built-mode CLI probes returning exit 0 with no findings. A style element containing an external background URL is missed despite img-src none. An external background URL in a linked local stylesheet is evaluated without the referring page's restrictive meta policy. Neither probe was traced to a real produced page with those dependencies and policies, so N1 remains deferred.

Learning: collecting CSS requests requires both inline CSS coverage and the referring document's policy context. A stylesheet response's policy does not establish which requests its consuming page permits. Promote the applicable concern to a Fix only with a real build trace showing the missed browser request and policy. Do not claim static HTML/CSS collection proves these cases without that evidence.
