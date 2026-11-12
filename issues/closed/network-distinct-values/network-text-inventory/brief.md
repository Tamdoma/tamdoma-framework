# Brief: network-text-inventory

## What

One shared collector lists every text a network's sites show, each with the site, the source file and field, a role and an owner kind. One comparison over that list finds exact repeats across sites. Content verify uses it in place of its three separate repeat readers (sentences, headings, chrome).

The collector registers every source family: page bodies, meta descriptions, chrome fields, home display fields, photo alt text, design package text and attributes, and plan-made text such as page titles. Content verify compares every registered source that exists at that moment and that the site's renderer consumes.

Three owner kinds decide what a repeat does. Writer-owned text on a writable site fails. Plan-owned text and renderer-fixed text are comparison input only. Live sites are read-only. Content verify sends today's repair for text its own lane can rewrite (bodies, meta descriptions, chrome, home display). Text owned by the designer or the photo step is compared and named, and is repaired through leaf `network-text-gates`.

## Why

Sites of one network repeated text that no check read: meta descriptions, home display text, designer headings, alt text, table cells, inline code text (#504, #536, chart network-distinct-values, forks/scope.md Findings Q2). Each fix so far added one more field to one of three readers. A string written by the designer on one site and by the page writer on another was compared by none of them. A peer site whose files could not be read was skipped silently, so a clean result could hide a skipped site.

## Done-criteria

1. On a slim network of 10 sites run through content verify, an identical sentence, an identical heading and an identical chrome string on two writable sites each produce a finding on both sites with today's finding codes and today's repair briefs, and the existing exemptions (supplied facts, quotations, bound claims, topic passages, section-root titles, dossier rows) still produce none.
2. On the same run, text the old reader missed produces a finding when two writable sites hold it: a sentence with words in inline code (the same sentence in code on one site and in plain text on the other collide), a paragraph written as raw HTML, a table cell of 4 words or more and a meta description of 4 words or more. A table cell or meta description of fewer than 4 words produces none. List items keep today's rule with no minimum. (A,B)
3. A string that one site holds in one source family and another site holds in a different one produces a finding on each writable side the content lane owns: a body heading against a home display headline flags both, and a body heading against a designer heading flags the body side and names the other site.
4. Plan-made text never produces a finding by itself: ten sites with the page titles "Home", "Contact" and "Thank You" pass. A writer-owned heading on one site that equals a plan-made page title on another site produces a finding on the writer's side only.
5. A site in state `live`, `handed_off` or `tearing_down` with no open update cycle receives no finding and no repair file, and its text still makes a writable site's copy fail. When such a site is open in an update cycle, only the pages the cycle's ideas write receive findings, and only for writer-owned text. Its other pages and its site-level fields receive none. A site in state `archived` or `aborted` is not compared. (A,B)
6. When a required text source of a compared peer cannot be read, content verify fails with one input failure that names the site and the file, writes nothing under the peer, and writes no repair. A cycle that accepts no new output still stands down as today.
7. One authored field that the renderer shows in several places (a home display headline shown as heading and as page title) is one entry in the list and at most one finding.
8. Adding a field, at any depth, to one of the renderer's typed text inputs without declaring it in the collector fails the repo's type check. (A,B)
9. The early result names the sources it compared and never says the network is clean.
10. The copy-review evidence of a site whose content did not change is byte-identical before and after this change, so a copy review that was accepted stays accepted.
