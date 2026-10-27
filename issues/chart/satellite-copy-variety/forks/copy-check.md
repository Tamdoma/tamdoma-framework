# Cross-site copy check

## Question

Q1. How does the network catch repeated headings, openings and client-mention framings across sites (#400)?

Options: 1a deterministic floor plus model judgment: extend exact sentence comparison to every authored kind, block internal-label leaks mechanically, collect cross-site evidence (headings, openings, client-mention passages, section sequences), and one network copy review session judges repeated framing and token synonyms against one rule stated to writers; findings route to writer repair of the affected site, one repair per page then operator block; 1b fixed thresholds only (a heading on two sites fails, a 4-plus-word phrase on three sites fails); 1c model judgment only.

### Carries

- Operator: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer." (INTAKE.md)
- Lock from satellite-generated-design: "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."
- Lock: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."
- Visual parts owned by issues/open/satellite-generated-design.

## Findings

- `verify-network.ts:1153,1216` compares normalized sentences over About bodies and disclaimers only; `chrome-repeat.ts:29` exempts strings under four words; `audit-core.ts:991-1001,1922` whole-page containment hides short repeats. (A,B)
- Research: primary docs, W3C Headings and Labels https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html (read by B 2026-10-26) allows consistent headings, so a shared heading alone is weak evidence. Changed: 1b demoted.
- Proof limit: no paid runs (operator lock). Hand-written verdicts prove routing; the reviewer's detection stays unproven until the live run. (A,B)

## Taken

A's pick under autopilot, 2026-10-26: 1a. Reason: the floor gives cheap regression protection, judgment catches synonyms and framings thresholds miss; whole-page containment stays for its existing purpose. Rejected: 1b (false fails on conventional headings and topic terms, misses synonyms), 1c (no cheap regression floor). Cost: one review session per network. Dissent: none after rebuttal (B moved to 1a, A moved from 1b).

Final-shape check 2026-10-26 (slots/picks-final-check-B.md), adopted: the mechanical floor blocks repeated authored prose only. Verified quotations, required factual passages and conventional interface labels, identified from their evidence or role (not from containing a topic term or provider name), are exempt. One exemption definition is read by the writer guidance and the check. Repeated framing outside the floor stays with the network review. Proof: an allowed factual repeat passes and a repeated authored sentence fails, through real consumers with hand-written inputs. (A,B)
