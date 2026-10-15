# Issue: test-scratch

- [browser-socket-runtime](browser-socket-runtime/brief.md): page-measure browsers keep every file in the run root behind a short `XDG_RUNTIME_DIR` link, and the fixed `/tmp` browser paths move onto that helper.
- [scratch-lifetime](scratch-lifetime/brief.md): the known test scratch-leak sites remove their scratch on every exit path.
