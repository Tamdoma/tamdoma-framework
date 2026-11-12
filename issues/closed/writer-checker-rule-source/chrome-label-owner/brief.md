# Brief: chrome-label-owner

## What

The length limit for a menu label has one owner: `MAX_LABEL_LENGTH` in `.claude/skills/_shared/libraries/chrome-copy.ts`, the value the chrome check `requireLabel` enforces. The context builder prints that value for the two writers of chrome copy: the content prep session, which writes `chrome.json`, and a batch repair that holds a chrome unit. Instruction documents refer to the printed limit and state no number.

The rule "a label is 1 to 3 words" is deleted: from `shared/chrome-copy-instruction.md`, from `targeted/repair-chrome.md`, and from the chrome repair brief, which loses `label_constraints`. No script ever checked it. "The label still describes its page" stays as advice.

The chrome instruction text reaches the chrome repair writer for real. Today the repair document points at `shared/chrome-copy-instruction.md` and the context builder does not include that file.

No model session runs in this leaf.

## Why

The number 22 is written in the checker, twice in the chrome instruction, twice in the repair document and once in the repair brief. The word rule is written in three of those places and enforced nowhere: the chrome parser accepts `a b c d`. A writer that follows the text does more than the checker asks, and a later reader could turn the word rule into a refusal by accident. The repair writer is sent to a file it never receives. One owner for the value and one delivered text end both.

## Done-criteria

1. The context built for content prep and the context built for a batch repair with a chrome unit each show the label limit once, with the value of the owner's export, and hold the chrome label rules once. A change of the owner's value changes both contexts and the checker's verdict together.
2. No instruction document, repair document or brief states the label limit as a number, and none states a word count for labels. The chrome repair brief verify writes has no `label_constraints`.
3. The chrome check accepts a label of four short words inside the limit, refuses a label one character over the limit as `chrome_copy_invalid`, and refuses a blank label.
4. A batch repair with no chrome unit and every skill and route that writes no chrome copy get the same context as before this leaf, byte for byte. The printed limit is part of what the batch size fit measures.
5. The rule that prose fields may not repeat across sites from four words on is untouched in text and in check.
