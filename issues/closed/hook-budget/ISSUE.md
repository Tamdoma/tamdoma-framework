# Issue: hook-budget

- [transcript-positions](transcript-positions/brief.md): denial, slot and close reads cover only bytes appended since admission
- [admission-reads](admission-reads/brief.md): no whole-transcript tail reads, no catalog walk, admission timing warning
- [gate-runs-outside-hooks](gate-runs-outside-hooks/brief.md): no hook executes verification gates; worker-run, attempt-bound results
