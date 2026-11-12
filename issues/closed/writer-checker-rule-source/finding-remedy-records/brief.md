# Brief: finding-remedy-records

## What

Every finding code that content verify or page assembly can report has one record in code: the repair kind it routes to and the remedy, which is what the repair writer does about it. The repair brief verify writes for a unit carries the remedy of each finding on that unit and no other. The per-code lists leave the five repair documents (`repair-links.md`, `repair-paragraphs.md`, `repair-review.md`, `repair-display.md`, `repair-chrome.md`). The procedure text stays shared text and is not split into records. The part the three page repair documents repeat (draft conversion, swap mode, hashing, assembly) moves to one file that the context builder includes once for a batch that holds any page repair, so a batch with two repair kinds no longer gets it twice. The chrome and display shape text stays in its own document. (A,B)

A code declared in code with no record does not build. A code decoded from an assembly error string with no record stops with an error that names the code. There is no catch-all remedy.

The leaf then runs one paid recorder invocation on the fixture unit `site-1/chrome`, under the grant in `readiness.yaml`: the recorder blanks a menu label, real verify reports it, one real chrome repair writer repairs it from the new brief, and real verify accepts the result. This is the only real repair by a model in this issue. No real page repair by a model is tested: page remedies are proven by free cases. After the run the leaf re-renders site 1's recorded build and reruns the fixture consumers.

From `weave-recorder-session-limit` this leaf consumes the recorder's `--max-sessions` argument and the renewed grant literal. The paid run cannot start without them.

A paid run that fails, or stops at its session limit, is not run again. The leaf stops and the operator decides.

## Why

A repair writer today gets a list of findings as `<code>: <detail>` and must find each code in a repair document of up to 8.8 KB that lists every code of its kind. Two codes verify can report (`claim_bindings_missing`, `generation_missing`) are named in no document, so their repair writer has no instruction. The code-to-kind table and the documents are two holders of one fact and drift apart whenever a code is added. With the remedy attached to the finding, a new code cannot exist without its instruction, and the writer reads only what applies to its unit.

## Done-criteria

1. Every finding code verify or assembly can report resolves to exactly one record with a repair kind and a remedy. A declared code without a record fails the type check. A decoded code without a record stops the run with an error naming that code, and no generic remedy is used.
2. The repair brief written for a unit carries the remedy of every finding on that unit, each once, and none for a code the unit does not have. This holds for a page unit built from a saved prep brief, a page unit built without one, a dilutor-choice unit, a chrome unit and a display unit.
3. A page-unit repair brief carrying remedies passes the page brief validator, on the copied and on the synthesized branch.
4. The context a repair writer is given, built by the real context builder for each of the five repair kinds and for a batch that mixes two page repair kinds, holds the shared procedure text once and no per-code remedy list. The five repair documents hold no per-code list either. Every skill and route with no repair unit gets the same context as before this leaf, byte for byte. (A,B)
5. Every code routes to the same repair kind as before this leaf and none is dropped, compared against the table on the leaf's base. The order of kinds and the display unit's forced kind are unchanged.
6. The two codes named in no document before, `claim_bindings_missing` and `generation_missing`, each have a remedy that reaches the repair brief.
7. One real recorder run on the unit `site-1/chrome`, under the leaf's grant and at the leaf's commit, completes: real verify reports the planted blank label, a real chrome repair writer repairs it from the brief verify wrote, and real verify accepts the result. The model-facing inputs that changed are the chrome repair brief, which now carries the finding's remedy, and the chrome repair document, which lost its per-code list. The sessions run one after another because each one's input is the output of the one before, inside the recorder's single scratch consumer. The recorder keeps no copy of the brief it dispatched, so the report shows criteria 2 and 4 on the same planted input at the same commit, next to the run's `recording-meta.json`.
8. After the run, site 1's recorded build is re-rendered at its recorded renderer version and frozen time, only the renderer expectations that moved are re-recorded, and the fixture's consumers pass at the leaf's final commit: the fixture network run, the renderer expectations, the renderer suite, the content suite, the recorder's tests and the recording replay. No recording is edited by hand.
