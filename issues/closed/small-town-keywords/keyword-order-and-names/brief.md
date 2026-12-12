# Brief: keyword-order-and-names

## What

Two changes to the keyword research scripts. When search terms tie on volume, the 300-term cut keeps the ones DataForSEO ranked most relevant. And `plan-keywords.ts` refuses a name DataForSEO would reject before anything is paid for.

## Why

In a small town nearly every volume is 0, 10 or unknown, so about 4,000 terms tie and the cut keeps them A to Z: "adams plus flea spray" stays and "squirrel removal" goes (#1054). And one heading such as "Testosterone Replacement Therapy (TRT)" makes DataForSEO refuse the whole volume request, after the ideas request was paid (#1055).

## Done-criteria

1. Among terms with equal volume, the cut keeps the ones nearest the top of the answer they came in, counted against that answer's number of seeds, so a site with several answers keeps terms from each. A term in two answers counts at its better place. A term with a higher known volume still comes first.
2. The recorded Buffalo, national and e-commerce keyword runs still replay, with their saved terms, groups and phrases unchanged and no new paid or model recording.
3. `plan-keywords.ts` refuses a text holding any character other than a letter or its accent mark, a digit, a space or `& ' + - . /`, a text over 80 characters, or a text over 10 words. It checks every text the run would send: service names, aliases, matched categories, names with the city added, and region phrases, on all three routes. It exits 1, writes nothing, and one message lists every refused text with its reason and the file and line or file and field it came from, both records for a text built from two.
4. Names such as "Niagen / NAD+", "Men's Health", "Heating & Cooling", "GLP-1" and "St. John" plan normally and reach the plan unchanged.
5. The prep instructions tell the agent this refusal goes to the operator, who renames the record.
