# checkers-pass-correct-pages test growth reason

Area: .claude/hooks

One step in the kept `proper-noun-source` cases of `check-writing-pages.test.ts` pins a titled name ending a list-item sentence (`Dr. Maya Stone. She`). Later change that could pass green: a paragraph-splitter edit returns list items as one whole sentence again while every other kept case stays green. Wrong result then: correct client pages fail the proper-noun gate with `person: Dr. Maya Stone. She` and a repair round changes nothing (#1058). Nearest kept tests do not reach this boundary: the existing proper-noun cases use prose paragraphs or a credential ending the match, so neither catches the joined-sentence candidate.
