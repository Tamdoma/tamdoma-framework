# State after navigation

Date: 2026-10-22
Case: phone-chrome-fit, review-A N1, retained during check.repair B.

On old renderer fixtures, captureMenuOpen can tap a brand link where the menu toggle is covered. The new page is closed, yielding true for closed-state measurements. The independent focus_on_toggle measurement remains false, so verify still refuses a false pass. No product defect is established beyond this Nit.

Evidence: issues/open/satellite-visual-design/phone-chrome-fit/review-A.md N1 and implementation/report.md N2, page-measure.mjs captureMenuOpen on reviewed head f1d49d1d12e8bf0cc7cd88d6a2cb876d302d457c.

Learning: inspect whether a state transition happened in the intended page and through the intended control before treating the resulting state as proof. Promote when evidence shows a wrongly accepted site despite the existing focus check. This is a judgment lesson about evidence sufficiency, not a fixed banned-call or schema pattern. No issue filed.
