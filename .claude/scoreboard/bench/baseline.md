# step-bench baseline

pinned claude version: 2.1.334
commit: a68303bd8f0490ffd939022d59285bd0c9e67a18, 84e9e672cbca38af21bb38fa0af17f9c63d1bd7b, 75d2d2765e397fc1b566178ec1385e6bb7172c10, 6c98aab6711029e573154b6846de9a5b4846995e, 449982bcbd7529574b3781b1ee9c8d13174b396c

median and full range over 15 baseline trials (proof and chart rows excluded).

## page-brief (5 trials, model claude-sonnet-5-5 / effort high)

| measure | median | range |
| --- | --- | --- |
| minutes | 1.766 | 1.4920833333333334 .. 2.0090666666666666 |
| cost_usd | 0.695 | 0.610665 .. 0.7391086999999998 |
| tokens.output | 15728 | 13177 .. 18395 |
| tokens.cacheRead | 1387533 | 971355 .. 1435532 |
| tokens.cacheCreation | 145735 | 137493 .. 151528 |
| stops | 0 | 0 .. 0 |

## seo-plan (5 trials, model claude-opus-5-5 / effort high)

| measure | median | range |
| --- | --- | --- |
| minutes | 3.45 | 3.2544166666666667 .. 3.6965166666666667 |
| cost_usd | 1.693 | 1.6148236000000005 .. 1.8816978000000004 |
| tokens.output | 25004 | 23206 .. 25784 |
| tokens.cacheRead | 2098571 | 1800108 .. 2973849 |
| tokens.cacheCreation | 140998 | 136097 .. 149985 |
| stops | 0 | 0 .. 0 |

## parallel-pages (5 trials, model claude-sonnet-5-5 / effort high)

| measure | median | range |
| --- | --- | --- |
| minutes | 1.452 | 1.4136666666666666 .. 1.5378833333333333 |
| cost_usd | 1.087 | 1.0682382 .. 1.1326914999999997 |
| tokens.output | 34250 | 32710 .. 36487 |
| tokens.cacheRead | 570574 | 562180 .. 571050 |
| tokens.cacheCreation | 259336 | 257872 .. 268737 |
| stops | 0 | 0 .. 0 |
| fanout | 2.679 | 2.5038074054690567 .. 2.7571220912174335 |

## stated limits

(c) measures dispatch, context load and side-by-side time, not prep-side splitting or context growth inside one agent

this machine only: the numbers bind this machine and account, never another host.
