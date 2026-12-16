# gate-reads-as-build — test census reason

Areas touched: `.claude/skills/design-create-compositions`.

The leaf pins criterion 1 in a kept step in `props-forms.test.ts`: a manifest-listed writer page bound with `#list-1` over list lines is refused at the gate (exit 1, `unresolved-ref`). A later edit to either the gate's reader or the build's section reader that lets the gate pass a ref the build cannot find turns this step red while every existing gate test stays green, because no kept gate test uses a writer manifest with a ref the build lacks. No new test file is added.
