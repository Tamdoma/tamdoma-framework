# Niche Filter

## Rule

Reject a candidate when any stop word appears in the lowercase URL, title, or H1. Do not inspect body text.

## Defaults

| Niche | Stop words |
|---|---|
| HVAC | hvac, heating, cooling, air conditioning, furnace, ac repair, heat pump |
| plumbing | plumbing, plumber, drain repair, sewer, pipe repair, water heater |
| dental | dentist, dental, orthodontic, braces, root canal, teeth whitening |
| legal | lawyer, attorney, law firm, legal counsel, personal injury, litigation |
| roofing | roofing, roofer, roof repair, shingles, gutters, roof replacement |
| landscaping | landscaping, lawn care, tree service, hardscape, irrigation, mulch |

`niche_stopwords_override` replaces the default list for the invocation. It is not additive. Operators use it when a local authority title contains a word that is safe for the specific network.

## Error Behavior

Filtering is candidate-local. Rejected candidates are excluded from the verified runtime-discovered authority set. The invocation halts only when verified runtime-discovered candidates cannot satisfy `sum(dilutor_count[slug])`.
