# Issue: checker-false-reports

- [binding-checks](binding-checks/brief.md): "Label: text" prose is not a link target, one scheme rule; ref bindings are not shape-judged before extraction (#448, #455).
- [link-paragraph-coverage](link-paragraph-coverage/brief.md): link-only paragraphs count as covered from their exact label/href records (#449).
- [architecture-gate](architecture-gate/brief.md): check 8 accepts mdInline in `<p>`; check 12 finds map prose classes for every path form, `class:list` and `>` classes (#452, #453).
- [analytics-sink-skip](analytics-sink-skip/brief.md): render coverage skips the analytics public-ID sink and still halts on unmapped page data (#458).
