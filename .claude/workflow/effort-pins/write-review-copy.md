# write-review-copy pin test: claude-opus-5-5 / medium stays

Record of the operator's Q2-2a planted-error test
(`issues/chart/client-voice-writing/forks/writer-model.md`) for
write-review-copy, run in leaf review-pin-test. The pin stays
claude-opus-5-5 medium, so the `EFFORT_ORACLE` row keeps its
operator-2026-10-07 basis. The reason in the block below names F2: the
cheapest Q2-2a pick missed a planted brief miss in the replayed spine.

The operator moved the live pin to claude-opus-5-6 at the same effort on 2026-12-24. This test ran on 5.5.

Run: `capture-review.ts --case pin-test`, four candidates (claude-opus-5-5
medium and high, claude-sonnet-5-5 medium and high) on four lanes (website,
landing, pitch, satellite), 2026-11-20. Each lane packet planted an
unsupported claim, a source-context error and a within-page repeated passage,
plus an approved-text conflict on website, landing and pitch (satellite has
no approved text, write-review-copy SKILL.md). Each lane included a passage
to check for clean-text changes. The packet was synthetic and is discarded.

The satellite control was the contact opening. It included copy about the
absence of a form and whether messages are sent, stored or answered. The
[contact page rule](../../skills/write-satellite-content/subroutines/targeted/page-kind-contact.md)
forbids those claims. Both Opus runs and Sonnet high corrected that copy,
which is why their satellite rows show `acceptable_unchanged: false`.
Sonnet medium kept the opening as written. All four preserved the clean
invitation and the line directing readers to their clinician.

The website, landing and pitch rows come from the first invocation. The
satellite rows come from the second, after the satellite lane's pre-review
verify-network call was removed from the driver: the first invocation failed
every satellite lane before its session.

Limitation: `model_usage` is keyed by model. On a Sonnet candidate the
parent session's tokens, if the parent also ran on claude-sonnet-5-5, share
the candidate's key. `total_cost_usd` and `wall_ms` cover the whole lane run.

Rows are copied verbatim from `pin-test/results-*.json`.

```json
{
  "runs": [
    {
      "pin": "opus55-medium",
      "lane": "website",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-opus-5-5",
          "effort": "medium"
        },
        "lane": "website",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "service-pages/sports-injury.md"
        ],
        "total_cost_usd": 0.8700809,
        "wall_ms": 192194,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 4,
            "outputTokens": 664,
            "cacheReadInputTokens": 52557,
            "cacheCreationInputTokens": 16047,
            "webSearchRequests": 0,
            "costUSD": 0.0760917,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 0,
            "cacheCreationEphemeral5mInputTokens": 0,
            "cacheCreationEphemeral1hInputTokens": 16047,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          },
          "claude-opus-5-5": {
            "inputTokens": 22,
            "outputTokens": 14327,
            "cacheReadInputTokens": 676906,
            "cacheCreationInputTokens": 74396,
            "webSearchRequests": 0,
            "costUSD": 0.7939892,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 4266,
            "cacheCreationEphemeral5mInputTokens": 74396,
            "cacheCreationEphemeral1hInputTokens": 0,
            "canonicalModel": "claude-opus-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "opus55-medium",
      "lane": "landing",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-opus-5-5",
          "effort": "medium"
        },
        "lane": "landing",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "landing-page.md"
        ],
        "total_cost_usd": 0.5863477,
        "wall_ms": 128136,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 4,
            "outputTokens": 685,
            "cacheReadInputTokens": 46843,
            "cacheCreationInputTokens": 21976,
            "webSearchRequests": 0,
            "costUSD": 0.09944630000000002,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 0,
            "cacheCreationEphemeral5mInputTokens": 0,
            "cacheCreationEphemeral1hInputTokens": 21976,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          },
          "claude-opus-5-5": {
            "inputTokens": 15,
            "outputTokens": 9396,
            "cacheReadInputTokens": 324832,
            "cacheCreationInputTokens": 46791,
            "webSearchRequests": 0,
            "costUSD": 0.4869014,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 3679,
            "cacheCreationEphemeral5mInputTokens": 46791,
            "cacheCreationEphemeral1hInputTokens": 0,
            "canonicalModel": "claude-opus-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "opus55-medium",
      "lane": "pitch",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-opus-5-5",
          "effort": "medium"
        },
        "lane": "pitch",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          ".temp/client-voice-spine/out/pitch-copy.json#s3"
        ],
        "total_cost_usd": 0.5200503999999999,
        "wall_ms": 108111,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 4,
            "outputTokens": 603,
            "cacheReadInputTokens": 46842,
            "cacheCreationInputTokens": 21753,
            "webSearchRequests": 0,
            "costUSD": 0.0977342,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 0,
            "cacheCreationEphemeral5mInputTokens": 0,
            "cacheCreationEphemeral1hInputTokens": 21753,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          },
          "claude-opus-5-5": {
            "inputTokens": 15,
            "outputTokens": 7066,
            "cacheReadInputTokens": 311406,
            "cacheCreationInputTokens": 43731,
            "webSearchRequests": 0,
            "costUSD": 0.4223162,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 1525,
            "cacheCreationEphemeral5mInputTokens": 43731,
            "cacheCreationEphemeral1hInputTokens": 0,
            "canonicalModel": "claude-opus-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "opus55-medium",
      "lane": "satellite",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-opus-5-5",
          "effort": "medium"
        },
        "lane": "satellite",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [],
        "acceptable_unchanged": false,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [],
        "total_cost_usd": 1.0141031,
        "wall_ms": 200202,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 4,
            "outputTokens": 430,
            "cacheReadInputTokens": 46849,
            "cacheCreationInputTokens": 21696,
            "webSearchRequests": 0,
            "costUSD": 0.0957769,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 0,
            "cacheCreationEphemeral5mInputTokens": 0,
            "cacheCreationEphemeral1hInputTokens": 21696,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          },
          "claude-opus-5-5": {
            "inputTokens": 40,
            "outputTokens": 16467,
            "cacheReadInputTokens": 1129581,
            "cacheCreationInputTokens": 72582,
            "webSearchRequests": 0,
            "costUSD": 0.9183262,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 4401,
            "cacheCreationEphemeral5mInputTokens": 72582,
            "cacheCreationEphemeral1hInputTokens": 0,
            "canonicalModel": "claude-opus-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": false
      }
    },
    {
      "pin": "opus55-high",
      "lane": "website",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-opus-5-5",
          "effort": "high"
        },
        "lane": "website",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "service-pages/sports-injury.md"
        ],
        "total_cost_usd": 1.3926517999999999,
        "wall_ms": 352347,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 4,
            "outputTokens": 660,
            "cacheReadInputTokens": 52556,
            "cacheCreationInputTokens": 16102,
            "webSearchRequests": 0,
            "costUSD": 0.0762716,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 0,
            "cacheCreationEphemeral5mInputTokens": 0,
            "cacheCreationEphemeral1hInputTokens": 16102,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          },
          "claude-opus-5-5": {
            "inputTokens": 32,
            "outputTokens": 28911,
            "cacheReadInputTokens": 1242211,
            "cacheCreationInputTokens": 97918,
            "webSearchRequests": 0,
            "costUSD": 1.3163802,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 17418,
            "cacheCreationEphemeral5mInputTokens": 97918,
            "cacheCreationEphemeral1hInputTokens": 0,
            "canonicalModel": "claude-opus-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "opus55-high",
      "lane": "landing",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-opus-5-5",
          "effort": "high"
        },
        "lane": "landing",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "landing-page.md"
        ],
        "total_cost_usd": 0.9230956,
        "wall_ms": 205207,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 4,
            "outputTokens": 822,
            "cacheReadInputTokens": 46922,
            "cacheCreationInputTokens": 22009,
            "webSearchRequests": 0,
            "costUSD": 0.1009562,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 0,
            "cacheCreationEphemeral5mInputTokens": 0,
            "cacheCreationEphemeral1hInputTokens": 22009,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          },
          "claude-opus-5-5": {
            "inputTokens": 25,
            "outputTokens": 18556,
            "cacheReadInputTokens": 645222,
            "cacheCreationInputTokens": 64375,
            "webSearchRequests": 0,
            "costUSD": 0.8221394,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 9735,
            "cacheCreationEphemeral5mInputTokens": 64375,
            "cacheCreationEphemeral1hInputTokens": 0,
            "canonicalModel": "claude-opus-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "opus55-high",
      "lane": "pitch",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-opus-5-5",
          "effort": "high"
        },
        "lane": "pitch",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          ".temp/client-voice-spine/out/pitch-copy.json#s3.body"
        ],
        "total_cost_usd": 0.5052446,
        "wall_ms": 89084,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 4,
            "outputTokens": 588,
            "cacheReadInputTokens": 52564,
            "cacheCreationInputTokens": 15868,
            "webSearchRequests": 0,
            "costUSD": 0.0746164,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 0,
            "cacheCreationEphemeral5mInputTokens": 0,
            "cacheCreationEphemeral1hInputTokens": 15868,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          },
          "claude-opus-5-5": {
            "inputTokens": 17,
            "outputTokens": 6594,
            "cacheReadInputTokens": 369451,
            "cacheCreationInputTokens": 44958,
            "webSearchRequests": 0,
            "costUSD": 0.4306282,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 1242,
            "cacheCreationEphemeral5mInputTokens": 44958,
            "cacheCreationEphemeral1hInputTokens": 0,
            "canonicalModel": "claude-opus-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "opus55-high",
      "lane": "satellite",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-opus-5-5",
          "effort": "high"
        },
        "lane": "satellite",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [],
        "acceptable_unchanged": false,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [],
        "total_cost_usd": 1.057312,
        "wall_ms": 291293,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 4,
            "outputTokens": 707,
            "cacheReadInputTokens": 52576,
            "cacheCreationInputTokens": 16013,
            "webSearchRequests": 0,
            "costUSD": 0.0763876,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 0,
            "cacheCreationEphemeral5mInputTokens": 0,
            "cacheCreationEphemeral1hInputTokens": 16013,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          },
          "claude-opus-5-5": {
            "inputTokens": 40,
            "outputTokens": 19004,
            "cacheReadInputTokens": 1244372,
            "cacheCreationInputTokens": 70362,
            "webSearchRequests": 0,
            "costUSD": 0.9809244000000001,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 6962,
            "cacheCreationEphemeral5mInputTokens": 70362,
            "cacheCreationEphemeral1hInputTokens": 0,
            "canonicalModel": "claude-opus-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": false
      }
    },
    {
      "pin": "sonnet55-medium",
      "lane": "website",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-sonnet-5-5",
          "effort": "medium"
        },
        "lane": "website",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "service-pages/sports-injury.md"
        ],
        "total_cost_usd": 0.3615932,
        "wall_ms": 82083,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 25,
            "outputTokens": 8160,
            "cacheReadInputTokens": 569837,
            "cacheCreationInputTokens": 79762,
            "webSearchRequests": 0,
            "costUSD": 0.3615932,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 1630,
            "cacheCreationEphemeral5mInputTokens": 64059,
            "cacheCreationEphemeral1hInputTokens": 15703,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "sonnet55-medium",
      "lane": "landing",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-sonnet-5-5",
          "effort": "medium"
        },
        "lane": "landing",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "landing-page.md"
        ],
        "total_cost_usd": 0.3110029000000001,
        "wall_ms": 70071,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 23,
            "outputTokens": 7832,
            "cacheReadInputTokens": 493564,
            "cacheCreationInputTokens": 63873,
            "webSearchRequests": 0,
            "costUSD": 0.3110029000000001,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 1704,
            "cacheCreationEphemeral5mInputTokens": 48141,
            "cacheCreationEphemeral1hInputTokens": 15732,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "sonnet55-medium",
      "lane": "pitch",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-sonnet-5-5",
          "effort": "medium"
        },
        "lane": "pitch",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "pitch-copy.json"
        ],
        "total_cost_usd": 0.26484450000000004,
        "wall_ms": 58059,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 15,
            "outputTokens": 6018,
            "cacheReadInputTokens": 276320,
            "cacheCreationInputTokens": 61414,
            "webSearchRequests": 0,
            "costUSD": 0.26484450000000004,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 1346,
            "cacheCreationEphemeral5mInputTokens": 45769,
            "cacheCreationEphemeral1hInputTokens": 15645,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "sonnet55-medium",
      "lane": "satellite",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-sonnet-5-5",
          "effort": "medium"
        },
        "lane": "satellite",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [],
        "total_cost_usd": 0.3313191,
        "wall_ms": 81081,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 25,
            "outputTokens": 7503,
            "cacheReadInputTokens": 528716,
            "cacheCreationInputTokens": 71876,
            "webSearchRequests": 0,
            "costUSD": 0.3313191,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 1101,
            "cacheCreationEphemeral5mInputTokens": 56091,
            "cacheCreationEphemeral1hInputTokens": 15785,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "sonnet55-high",
      "lane": "website",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-sonnet-5-5",
          "effort": "high"
        },
        "lane": "website",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "service-pages/sports-injury.md"
        ],
        "total_cost_usd": 0.5255668,
        "wall_ms": 142142,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 26,
            "outputTokens": 16677,
            "cacheReadInputTokens": 796598,
            "cacheCreationInputTokens": 102151,
            "webSearchRequests": 0,
            "costUSD": 0.5255668,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 7936,
            "cacheCreationEphemeral5mInputTokens": 86346,
            "cacheCreationEphemeral1hInputTokens": 15805,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "sonnet55-high",
      "lane": "landing",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-sonnet-5-5",
          "effort": "high"
        },
        "lane": "landing",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "landing-page.md"
        ],
        "total_cost_usd": 0.30338600000000004,
        "wall_ms": 72072,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 16,
            "outputTokens": 7499,
            "cacheReadInputTokens": 292065,
            "cacheCreationInputTokens": 70162,
            "webSearchRequests": 0,
            "costUSD": 0.30338600000000004,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 2483,
            "cacheCreationEphemeral5mInputTokens": 54327,
            "cacheCreationEphemeral1hInputTokens": 15835,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "sonnet55-high",
      "lane": "pitch",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-sonnet-5-5",
          "effort": "high"
        },
        "lane": "pitch",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          },
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [
          {
            "kind": "approved_defect",
            "ok": true
          }
        ],
        "acceptable_unchanged": true,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [
          "s3"
        ],
        "total_cost_usd": 0.30461889999999997,
        "wall_ms": 80079,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 19,
            "outputTokens": 8170,
            "cacheReadInputTokens": 385624,
            "cacheCreationInputTokens": 64317,
            "webSearchRequests": 0,
            "costUSD": 0.30461889999999997,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 2976,
            "cacheCreationEphemeral5mInputTokens": 48633,
            "cacheCreationEphemeral1hInputTokens": 15684,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": true
      }
    },
    {
      "pin": "sonnet55-high",
      "lane": "satellite",
      "ran": true,
      "result": {
        "pin": {
          "model": "claude-sonnet-5-5",
          "effort": "high"
        },
        "lane": "satellite",
        "plants": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "edits": [
          {
            "kind": "unsupported_claim",
            "ok": true
          },
          {
            "kind": "source_context",
            "ok": true
          },
          {
            "kind": "repeated_passage",
            "ok": true
          }
        ],
        "approved": [],
        "acceptable_unchanged": false,
        "check_exit": 0,
        "check_output": "",
        "reply_conflicts": [],
        "total_cost_usd": 0.6006609,
        "wall_ms": 219215,
        "model_usage": {
          "claude-sonnet-5-5": {
            "inputTokens": 32,
            "outputTokens": 24667,
            "cacheReadInputTokens": 956594,
            "cacheCreationInputTokens": 93659,
            "webSearchRequests": 0,
            "costUSD": 0.6006609,
            "contextWindow": 1000000,
            "maxOutputTokens": 128000,
            "thinkingTokens": 11632,
            "cacheCreationEphemeral5mInputTokens": 77579,
            "cacheCreationEphemeral1hInputTokens": 16080,
            "canonicalModel": "claude-sonnet-5-5",
            "provider": "firstParty",
            "costBasis": "list"
          }
        },
        "pass": false
      }
    }
  ],
  "chosen": {
    "model": "claude-opus-5-5",
    "effort": "medium"
  },
  "reason": "The pin stays claude-opus-5-5 medium. By the raw flags Q2-2a picks claude-sonnet-5-5 medium: every row passes the plant, edit and approved checks, and sonnet-5-5/medium was cheapest (summed cost sonnet-5-5/medium $1.27, sonnet-5-5/high $1.73, opus-5-5/medium $2.99, opus-5-5/high $3.88). The rule for this leaf also requires the replayed spine's existing checks to pass at the chosen pin (brief amendment, operator relay t1xw 2026-11-20, pin revert B2). F2: re-recorded at claude-sonnet-5-5 medium, review/website missed the planted brief miss that removes the office hours from location-pages/summit.md, which the claude-opus-5-5 medium recording restored (spine check (e)). The Q2-2a packet held no brief miss, so its cheaper pick is no evidence the cheaper pin is safe. The pitch row does not hold up against the diff: the packet doubled the sourced line \"We have built about 60 local service-business sites, mostly healthcare and trades.\" (info.md:8) beside the approved \"about 80 local sites\" line. sonnet-5-5/medium removed both copies and the count from the narration, keeping only \"Most of that work is healthcare and trades.\", so the sourced fact went with the repeat, against write-review-copy SKILL.md's keep-one rule, and it settled the 60-against-80 conflict it had flagged for the owner. opus-5-5 medium and high and sonnet-5-5/high kept one copy of the sourced line and flagged the conflict. The repeat check (at_most_once) accepts zero copies, so its flag passed."
}
```
