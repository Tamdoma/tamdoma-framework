# Issue: skill-injection

- [injector-and-routes](injector-and-routes/brief.md): One script, `.
- [skill-frontmatter-sweep](skill-frontmatter-sweep/brief.md): Every skill's frontmatter matches the resolved defaults: `disable-model-invocation` removed everywhere, `model: claude-opus-4-8` and `effort: medium` wherever the default was opus-5, `lane: script` on the 8 non-forked admin skills and on one-script verify and quality skills, `allowed-tools` per the resolved rule, and a `context_loading` table on the 48 skills that only carry a flat `libraries.
