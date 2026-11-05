// client-voice-spine capture provenance (check.fix, review B F2):
// satellite-write/recording/ and review/satellite/ hold one real capture
// each, plus committed post-capture adaptations made by the
// editorial-direction leaf — part-label heading renames, hash rebinds and
// the brief direction/voice fields the tightened schema requires. The
// session-end bytes sit under each root's original/ directory; the declared
// transforms below are the whole difference. Applying a file's declared
// transform to its original/ bytes reproduces the committed file
// byte-for-byte, so a green replay once more means the committed file is
// exactly the capture output plus the declared adaptation — nothing else.
// diff.txt is proven directly: the committed file equals
// `git diff --no-index --src-prefix=1/ --dst-prefix=2/ --abbrev=9 before/ after/`
// run on the live trees, path prefixes normalized.

import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const repoRoot: string = path.resolve(import.meta.dir, '../../..');
const FIXTURES: string = path.join(repoRoot, '.claude/hooks/tests/fixtures/client-voice-spine');
const WRITE_ROOT: string = path.join(FIXTURES, 'satellite-write/recording');
const REVIEW_ROOT: string = path.join(FIXTURES, 'review/satellite');
const SEED_DIR: string = path.join(FIXTURES, 'satellite-write/seed/artifact/site-1');
const BRIEF_FIELDS: readonly string[] = ['direction', 'temperament', 'tone_of_voice', 'voice_seed', 'writing_instructions'];
const VOICE_KEYS: readonly string[] = ['sentence_length_band', 'formality', 'clause_depth_target'];

type Replace = [string, string];
type Transform = { kind: 'text_replaces'; replaces: Replace[] } | { kind: 'json_add'; keys: string[] };

const TRANSFORMS: Record<string, Transform> = {
  "review/satellite/after/site-1/04-content/bodies/about.body.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Why this site exists",
        "## Why this site began"
      ],
      [
        "## What it covers",
        "## What you can read here"
      ],
      [
        "## How it researches",
        "## How the site researches"
      ],
      [
        "## What it stands for",
        "## What this site stands for"
      ],
      [
        "## The community connection",
        "## Written from Summit"
      ]
    ]
  },
  "review/satellite/after/site-1/04-content/bodies/home.body.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Who writes it",
        "## Who writes this site"
      ],
      [
        "## Where to start",
        "## A good place to begin"
      ]
    ]
  },
  "review/satellite/after/site-1/04-content/briefs/about.json": {
    "kind": "json_add",
    "keys": [
      "direction",
      "temperament",
      "tone_of_voice",
      "voice_seed",
      "writing_instructions"
    ]
  },
  "review/satellite/after/site-1/04-content/briefs/contact.json": {
    "kind": "json_add",
    "keys": [
      "direction",
      "temperament",
      "tone_of_voice",
      "voice_seed",
      "writing_instructions"
    ]
  },
  "review/satellite/after/site-1/04-content/briefs/home.json": {
    "kind": "json_add",
    "keys": [
      "direction",
      "temperament",
      "tone_of_voice",
      "voice_seed",
      "writing_instructions"
    ]
  },
  "review/satellite/after/site-1/04-content/briefs/walking-back-after-a-knee-injury.json": {
    "kind": "json_add",
    "keys": [
      "direction",
      "temperament",
      "tone_of_voice",
      "voice_seed",
      "writing_instructions"
    ]
  },
  "review/satellite/after/site-1/04-content/evidence/about.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "      \"rationale\": \"The link sits in the community connection paragraph as further reading and matches the linked page title on exercise and physical activity.\"",
        "      \"rationale\": \"The link sits in the Summit paragraph as further reading and matches the linked page title on exercise and physical activity.\""
      ],
      [
        "  \"anchor_judgments_body_sha256\": \"26d737ce9ecef338f132514b4b7dbc261b55cdd2903e9b0875083ff366f90dfc\",",
        "  \"anchor_judgments_body_sha256\": \"3150b287400689ee89eb129fcea1dabf0cbd21cd669a4ad447d46301be196eb7\","
      ],
      [
        "    \"body_sha256\": \"26d737ce9ecef338f132514b4b7dbc261b55cdd2903e9b0875083ff366f90dfc\"",
        "    \"body_sha256\": \"3150b287400689ee89eb129fcea1dabf0cbd21cd669a4ad447d46301be196eb7\""
      ]
    ]
  },
  "review/satellite/after/site-1/04-content/evidence/home.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "      \"rationale\": \"The branded anchor names the practice in the who-writes-it paragraph, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\",",
        "      \"rationale\": \"The branded anchor names the practice in the paragraph about who writes the site, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\","
      ],
      [
        "  \"anchor_judgments_body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\",",
        "  \"anchor_judgments_body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\","
      ],
      [
        "    \"body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\"",
        "    \"body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\""
      ]
    ]
  },
  "review/satellite/after/site-1/04-content/pages/about.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Why this site exists",
        "## Why this site began"
      ],
      [
        "## What it covers",
        "## What you can read here"
      ],
      [
        "## How it researches",
        "## How the site researches"
      ],
      [
        "## What it stands for",
        "## What this site stands for"
      ],
      [
        "## The community connection",
        "## Written from Summit"
      ]
    ]
  },
  "review/satellite/after/site-1/04-content/pages/home.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Who writes it",
        "## Who writes this site"
      ],
      [
        "## Where to start",
        "## A good place to begin"
      ]
    ]
  },
  "review/satellite/after/site-1/04-content/weave-manifest.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "        \"body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\"",
        "        \"body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\""
      ],
      [
        "      \"anchor_judgments_body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\",",
        "      \"anchor_judgments_body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\","
      ],
      [
        "          \"rationale\": \"The branded anchor names the practice in the who-writes-it paragraph, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\",",
        "          \"rationale\": \"The branded anchor names the practice in the paragraph about who writes the site, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\","
      ],
      [
        "        \"body_sha256\": \"26d737ce9ecef338f132514b4b7dbc261b55cdd2903e9b0875083ff366f90dfc\"",
        "        \"body_sha256\": \"3150b287400689ee89eb129fcea1dabf0cbd21cd669a4ad447d46301be196eb7\""
      ],
      [
        "      \"anchor_judgments_body_sha256\": \"26d737ce9ecef338f132514b4b7dbc261b55cdd2903e9b0875083ff366f90dfc\",",
        "      \"anchor_judgments_body_sha256\": \"3150b287400689ee89eb129fcea1dabf0cbd21cd669a4ad447d46301be196eb7\","
      ],
      [
        "          \"rationale\": \"The link sits in the community connection paragraph as further reading and matches the linked page title on exercise and physical activity.\"",
        "          \"rationale\": \"The link sits in the Summit paragraph as further reading and matches the linked page title on exercise and physical activity.\""
      ]
    ]
  },
  "review/satellite/before/site-1/04-content/bodies/about.body.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Why this site exists",
        "## Why this site began"
      ],
      [
        "## What it covers",
        "## What you can read here"
      ],
      [
        "## What it stands for",
        "## What this site stands for"
      ],
      [
        "## The community connection",
        "## Written from Summit"
      ]
    ]
  },
  "review/satellite/before/site-1/04-content/bodies/home.body.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Who writes it",
        "## Who writes this site"
      ],
      [
        "## Where to start",
        "## A good place to begin"
      ]
    ]
  },
  "review/satellite/before/site-1/04-content/briefs/about.json": {
    "kind": "json_add",
    "keys": [
      "direction",
      "temperament",
      "tone_of_voice",
      "voice_seed",
      "writing_instructions"
    ]
  },
  "review/satellite/before/site-1/04-content/briefs/contact.json": {
    "kind": "json_add",
    "keys": [
      "direction",
      "temperament",
      "tone_of_voice",
      "voice_seed",
      "writing_instructions"
    ]
  },
  "review/satellite/before/site-1/04-content/briefs/home.json": {
    "kind": "json_add",
    "keys": [
      "direction",
      "temperament",
      "tone_of_voice",
      "voice_seed",
      "writing_instructions"
    ]
  },
  "review/satellite/before/site-1/04-content/briefs/walking-back-after-a-knee-injury.json": {
    "kind": "json_add",
    "keys": [
      "direction",
      "temperament",
      "tone_of_voice",
      "voice_seed",
      "writing_instructions"
    ]
  },
  "review/satellite/before/site-1/04-content/evidence/about.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "      \"rationale\": \"The link sits in the community connection paragraph as further reading and matches the linked page title on exercise and physical activity.\"",
        "      \"rationale\": \"The link sits in the Summit paragraph as further reading and matches the linked page title on exercise and physical activity.\""
      ],
      [
        "  \"anchor_judgments_body_sha256\": \"6a16735f1a016e35d8273da2611e6bf1ddeda9305fd7942b9e907a9bdcb62bf8\",",
        "  \"anchor_judgments_body_sha256\": \"cadee3d794823190f423bbe33a90a4f80080c133add1a599f3856606bff43301\","
      ],
      [
        "    \"body_sha256\": \"6a16735f1a016e35d8273da2611e6bf1ddeda9305fd7942b9e907a9bdcb62bf8\"",
        "    \"body_sha256\": \"cadee3d794823190f423bbe33a90a4f80080c133add1a599f3856606bff43301\""
      ]
    ]
  },
  "review/satellite/before/site-1/04-content/evidence/home.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "      \"rationale\": \"The branded anchor names the practice in the who-writes-it paragraph, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\",",
        "      \"rationale\": \"The branded anchor names the practice in the paragraph about who writes the site, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\","
      ],
      [
        "  \"anchor_judgments_body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\",",
        "  \"anchor_judgments_body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\","
      ],
      [
        "    \"body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\"",
        "    \"body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\""
      ]
    ]
  },
  "review/satellite/before/site-1/04-content/pages/about.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Why this site exists",
        "## Why this site began"
      ],
      [
        "## What it covers",
        "## What you can read here"
      ],
      [
        "## What it stands for",
        "## What this site stands for"
      ],
      [
        "## The community connection",
        "## Written from Summit"
      ]
    ]
  },
  "review/satellite/before/site-1/04-content/pages/home.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Who writes it",
        "## Who writes this site"
      ],
      [
        "## Where to start",
        "## A good place to begin"
      ]
    ]
  },
  "review/satellite/before/site-1/04-content/weave-manifest.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "        \"body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\"",
        "        \"body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\""
      ],
      [
        "      \"anchor_judgments_body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\",",
        "      \"anchor_judgments_body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\","
      ],
      [
        "          \"rationale\": \"The branded anchor names the practice in the who-writes-it paragraph, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\",",
        "          \"rationale\": \"The branded anchor names the practice in the paragraph about who writes the site, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\","
      ],
      [
        "        \"body_sha256\": \"6a16735f1a016e35d8273da2611e6bf1ddeda9305fd7942b9e907a9bdcb62bf8\"",
        "        \"body_sha256\": \"cadee3d794823190f423bbe33a90a4f80080c133add1a599f3856606bff43301\""
      ],
      [
        "      \"anchor_judgments_body_sha256\": \"6a16735f1a016e35d8273da2611e6bf1ddeda9305fd7942b9e907a9bdcb62bf8\",",
        "      \"anchor_judgments_body_sha256\": \"cadee3d794823190f423bbe33a90a4f80080c133add1a599f3856606bff43301\","
      ],
      [
        "          \"rationale\": \"The link sits in the community connection paragraph as further reading and matches the linked page title on exercise and physical activity.\"",
        "          \"rationale\": \"The link sits in the Summit paragraph as further reading and matches the linked page title on exercise and physical activity.\""
      ]
    ]
  },
  "review/satellite/diff.txt": {
    "kind": "text_replaces",
    "replaces": [
      [
        "index c86ad78..3c38077 100644",
        "index c86ad7879..3c38077c5 100644"
      ],
      [
        "index 57d1270..4218b71 100644",
        "index 13c873c2a..cf2677c91 100644"
      ],
      [
        "+## How it researches",
        "+## How the site researches"
      ],
      [
        " ## What it stands for",
        " ## What this site stands for"
      ],
      [
        "index 66d69d3..672d861 100644",
        "index 66d69d36a..672d861c5 100644"
      ],
      [
        "index 06712b9..196e375 100644",
        "index 7f76d2bfd..c8fbd92bf 100644"
      ],
      [
        "       \"rationale\": \"The link sits in the community connection paragraph as further reading and matches the linked page title on exercise and physical activity.\"",
        "       \"rationale\": \"The link sits in the Summit paragraph as further reading and matches the linked page title on exercise and physical activity.\""
      ],
      [
        "-  \"anchor_judgments_body_sha256\": \"6a16735f1a016e35d8273da2611e6bf1ddeda9305fd7942b9e907a9bdcb62bf8\",\n+  \"anchor_judgments_body_sha256\": \"26d737ce9ecef338f132514b4b7dbc261b55cdd2903e9b0875083ff366f90dfc\",",
        "-  \"anchor_judgments_body_sha256\": \"cadee3d794823190f423bbe33a90a4f80080c133add1a599f3856606bff43301\",\n+  \"anchor_judgments_body_sha256\": \"3150b287400689ee89eb129fcea1dabf0cbd21cd669a4ad447d46301be196eb7\","
      ],
      [
        "-    \"body_sha256\": \"6a16735f1a016e35d8273da2611e6bf1ddeda9305fd7942b9e907a9bdcb62bf8\"",
        "-    \"body_sha256\": \"cadee3d794823190f423bbe33a90a4f80080c133add1a599f3856606bff43301\""
      ],
      [
        "+    \"body_sha256\": \"26d737ce9ecef338f132514b4b7dbc261b55cdd2903e9b0875083ff366f90dfc\"",
        "+    \"body_sha256\": \"3150b287400689ee89eb129fcea1dabf0cbd21cd669a4ad447d46301be196eb7\""
      ],
      [
        "index cf733d9..a1fb668 100644",
        "index cf733d920..a1fb668f5 100644"
      ],
      [
        "index 7e54339..0ceac6c 100644",
        "index e2569c21d..ae6c6e80f 100644"
      ],
      [
        "+## How it researches",
        "+## How the site researches"
      ],
      [
        " ## What it stands for",
        " ## What this site stands for"
      ],
      [
        "index 30c8aab..c7aab6b 100644",
        "index 30c8aab1b..c7aab6bf9 100644"
      ],
      [
        "index be5757a..d8f0329 100644",
        "index be5757ae1..d8f03290f 100644"
      ],
      [
        "index 945ebbf..b6d11ec 100644",
        "index 5a8a64798..5028e1c68 100644"
      ],
      [
        "-        \"body_sha256\": \"6a16735f1a016e35d8273da2611e6bf1ddeda9305fd7942b9e907a9bdcb62bf8\"",
        "-        \"body_sha256\": \"cadee3d794823190f423bbe33a90a4f80080c133add1a599f3856606bff43301\""
      ],
      [
        "+        \"body_sha256\": \"26d737ce9ecef338f132514b4b7dbc261b55cdd2903e9b0875083ff366f90dfc\"",
        "+        \"body_sha256\": \"3150b287400689ee89eb129fcea1dabf0cbd21cd669a4ad447d46301be196eb7\""
      ],
      [
        "-      \"anchor_judgments_body_sha256\": \"6a16735f1a016e35d8273da2611e6bf1ddeda9305fd7942b9e907a9bdcb62bf8\",\n+      \"anchor_judgments_body_sha256\": \"26d737ce9ecef338f132514b4b7dbc261b55cdd2903e9b0875083ff366f90dfc\",",
        "-      \"anchor_judgments_body_sha256\": \"cadee3d794823190f423bbe33a90a4f80080c133add1a599f3856606bff43301\",\n+      \"anchor_judgments_body_sha256\": \"3150b287400689ee89eb129fcea1dabf0cbd21cd669a4ad447d46301be196eb7\","
      ],
      [
        "           \"rationale\": \"The link sits in the community connection paragraph as further reading and matches the linked page title on exercise and physical activity.\"",
        "           \"rationale\": \"The link sits in the Summit paragraph as further reading and matches the linked page title on exercise and physical activity.\""
      ]
    ]
  },
  "review/satellite/log.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "| site-1/04-content/bodies/about.body.md | brief | (section absent between \"What it covers\" and \"What it stands for\") | ## How it researches / The site walks the routes it writes about, reads town and county parks pages, and quotes clinicians only from their published material. | .claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md (required_sections `how it researches`); briefs/about.json editorial_identity.research_method | Required section missing; restored as its own section from research_method. |",
        "| site-1/04-content/bodies/about.body.md | brief | (section absent between \"What you can read here\" and \"What this site stands for\") | ## How the site researches / The site walks the routes it writes about, reads town and county parks pages, and quotes clinicians only from their published material. | .claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md (required_sections `how it researches`); briefs/about.json editorial_identity.research_method | Required section missing; restored as its own section from research_method. |"
      ]
    ]
  },
  "satellite-write/recording/bodies/about.body.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Why this site exists",
        "## Why this site began"
      ],
      [
        "## What it covers",
        "## What you can read here"
      ],
      [
        "## How it researches",
        "## Where the writing comes from"
      ],
      [
        "## What it stands for",
        "## What this site stands for"
      ],
      [
        "## The community connection",
        "## Written from Summit"
      ]
    ]
  },
  "satellite-write/recording/bodies/home.body.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Who writes it",
        "## Who writes this site"
      ],
      [
        "## Where to start",
        "## A good place to begin"
      ]
    ]
  },
  "satellite-write/recording/briefs/about.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "  \"proper_noun_allowlist\": [\n    \"Hollow Brook Physical Therapy\",\n",
        "  \"proper_noun_allowlist\": [\n    \"Hollow Brook Physical Therapy\",\n    \"National Institute\",\n"
      ],
      [
        "    \"Summit\"\n",
        "    \"Summit\",\n    \"NJ\"\n"
      ],
      [
        "    \"voice\": \"A neighbour who walks every morning and reads too much about knees. Curious, specific about places, honest about what it does not know.\"\n  },\n",
        "    \"voice\": \"A neighbour who walks every morning and reads too much about knees. Curious, specific about places, honest about what it does not know.\"\n  },\n  \"direction\": {\n    \"reader_purpose\": \"A reader in Summit or a nearby town who wants to keep walking and keep moving well gets a local answer here: which routes hold up, what recovery after an injury actually looks like, and which questions to take to a clinician.\",\n    \"required_facts\": [\n      \"the routes and towns named on the page\",\n      \"the source material behind any claim about recovery or injury\"\n    ],\n    \"section_intents\": [\n      \"say plainly why this site writes what it writes\",\n      \"show how its walking and reading actually happen\",\n      \"close on what a reader can expect next\"\n    ]\n  },\n  \"tone_of_voice\": \"Curious, specific about places and honest about what it does not know.\",\n  \"temperament\": \"warm\",\n  \"writing_instructions\": \"Write as a neighbour who walks every morning and reads too much about knees. Name real places only when the brief supplies them. Say plainly when something is unknown.\",\n  \"voice_seed\": {\n    \"sentence_length_band\": {\n      \"min\": 8,\n      \"max\": 28,\n      \"target_mean\": 16,\n      \"target_variance\": 5\n    },\n    \"formality\": 2,\n    \"clause_depth_target\": 2\n  },\n"
      ]
    ]
  },
  "satellite-write/recording/briefs/contact.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "    \"Summit\"\n",
        "    \"Summit\",\n    \"NJ\"\n"
      ],
      [
        "    \"voice\": \"A neighbour who walks every morning and reads too much about knees. Curious, specific about places, honest about what it does not know.\"\n  },\n",
        "    \"voice\": \"A neighbour who walks every morning and reads too much about knees. Curious, specific about places, honest about what it does not know.\"\n  },\n  \"direction\": {\n    \"reader_purpose\": \"A reader in Summit or a nearby town who wants to keep walking and keep moving well gets a local answer here: which routes hold up, what recovery after an injury actually looks like, and which questions to take to a clinician.\",\n    \"required_facts\": [\n      \"the routes and towns named on the page\",\n      \"the source material behind any claim about recovery or injury\"\n    ],\n    \"section_intents\": [\n      \"invite the note in the site's own voice\",\n      \"say when the business details on file apply\"\n    ]\n  },\n  \"tone_of_voice\": \"Curious, specific about places and honest about what it does not know.\",\n  \"temperament\": \"warm\",\n  \"writing_instructions\": \"Write as a neighbour who walks every morning and reads too much about knees. Name real places only when the brief supplies them. Say plainly when something is unknown.\",\n  \"voice_seed\": {\n    \"sentence_length_band\": {\n      \"min\": 8,\n      \"max\": 28,\n      \"target_mean\": 16,\n      \"target_variance\": 5\n    },\n    \"formality\": 2,\n    \"clause_depth_target\": 2\n  },\n  \"contact_form_fact\": \"The page renders a contact form whose messages are not delivered.\",\n"
      ]
    ]
  },
  "satellite-write/recording/briefs/home.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "    \"Summit\"\n",
        "    \"Summit\",\n    \"NJ\"\n"
      ],
      [
        "    \"research_method\": \"Walks the routes it writes about, reads town and county parks pages, and quotes clinicians only from their published material.\",\n    \"voice\": \"A neighbour who walks every morning and reads too much about knees. Curious, specific about places, honest about what it does not know.\"\n",
        "    \"research_method\": \"Walks the routes it writes about, reads town and county parks pages, and quotes clinicians only from their published material.\",\n    \"voice\": \"A neighbour who walks every morning and reads too much about knees. Curious, specific about places, honest about what it does not know.\"\n  },\n  \"direction\": {\n    \"reader_purpose\": \"A reader in Summit or a nearby town who wants to keep walking and keep moving well gets a local answer here: which routes hold up, what recovery after an injury actually looks like, and which questions to take to a clinician.\",\n    \"required_facts\": [\n      \"the routes and towns named on the page\",\n      \"the source material behind any claim about recovery or injury\"\n    ],\n    \"section_intents\": [\n      \"open on one morning walk that shows what this site is for\",\n      \"name the coverage a reader gets without selling it\",\n      \"close on where a returning reader should start\"\n    ]\n  },\n  \"tone_of_voice\": \"Curious, specific about places and honest about what it does not know.\",\n  \"temperament\": \"warm\",\n  \"writing_instructions\": \"Write as a neighbour who walks every morning and reads too much about knees. Name real places only when the brief supplies them. Say plainly when something is unknown.\",\n  \"voice_seed\": {\n    \"sentence_length_band\": {\n      \"min\": 8,\n      \"max\": 28,\n      \"target_mean\": 16,\n      \"target_variance\": 5\n    },\n    \"formality\": 2,\n    \"clause_depth_target\": 2\n"
      ]
    ]
  },
  "satellite-write/recording/briefs/walking-back-after-a-knee-injury.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "    \"Summit\"\n",
        "    \"Summit\",\n    \"NJ\"\n"
      ],
      [
        "    \"voice\": \"A neighbour who walks every morning and reads too much about knees. Curious, specific about places, honest about what it does not know.\"\n  },\n",
        "    \"voice\": \"A neighbour who walks every morning and reads too much about knees. Curious, specific about places, honest about what it does not know.\"\n  },\n  \"direction\": {\n    \"reader_purpose\": \"A reader in Summit or a nearby town who wants to keep walking and keep moving well gets a local answer here: which routes hold up, what recovery after an injury actually looks like, and which questions to take to a clinician.\",\n    \"required_facts\": [\n      \"the routes and towns named on the page\",\n      \"the source material behind any claim about recovery or injury\"\n    ],\n    \"section_intents\": [\n      \"open on the question a walker in this situation actually has\",\n      \"walk through what the research found, in the order a reader needs it\",\n      \"close on the thing the reader can do this week\"\n    ]\n  },\n  \"tone_of_voice\": \"Curious, specific about places and honest about what it does not know.\",\n  \"temperament\": \"warm\",\n  \"writing_instructions\": \"Write as a neighbour who walks every morning and reads too much about knees. Name real places only when the brief supplies them. Say plainly when something is unknown.\",\n  \"voice_seed\": {\n    \"sentence_length_band\": {\n      \"min\": 8,\n      \"max\": 28,\n      \"target_mean\": 16,\n      \"target_variance\": 5\n    },\n    \"formality\": 2,\n    \"clause_depth_target\": 2\n  },\n"
      ]
    ]
  },
  "satellite-write/recording/evidence/about.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "      \"rationale\": \"The link sits in the community connection paragraph as further reading and matches the linked page title on exercise and physical activity.\"",
        "      \"rationale\": \"The link sits in the Summit paragraph as further reading and matches the linked page title on exercise and physical activity.\""
      ],
      [
        "  \"anchor_judgments_body_sha256\": \"705852f2550120924166c0262f22916619f1c34a46f14e28c9b933ede4b48072\",",
        "  \"anchor_judgments_body_sha256\": \"778cf215a15c161beb7439ea960f5c1746433a3e6b727721c50e30ff50d7210f\","
      ],
      [
        "    \"body_sha256\": \"705852f2550120924166c0262f22916619f1c34a46f14e28c9b933ede4b48072\"",
        "    \"body_sha256\": \"778cf215a15c161beb7439ea960f5c1746433a3e6b727721c50e30ff50d7210f\""
      ]
    ]
  },
  "satellite-write/recording/evidence/home.json": {
    "kind": "text_replaces",
    "replaces": [
      [
        "      \"rationale\": \"The branded anchor names the practice in the who-writes-it paragraph, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\",",
        "      \"rationale\": \"The branded anchor names the practice in the paragraph about who writes the site, in a sentence about clinicians a reader could look into, with an explicit note that the site has not reviewed it.\","
      ],
      [
        "  \"anchor_judgments_body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\",",
        "  \"anchor_judgments_body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\","
      ],
      [
        "    \"body_sha256\": \"7e40cd24923efd86341162922adacaef6c51c538a68a9f4567b5e4d622aea89c\"",
        "    \"body_sha256\": \"ede7430cd16f0ea240eb2e37d850ea6a4ba6d359f086cd7e9c09f86a4953a9de\""
      ]
    ]
  },
  "satellite-write/recording/pages/about.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Why this site exists",
        "## Why this site began"
      ],
      [
        "## What it covers",
        "## What you can read here"
      ],
      [
        "## How it researches",
        "## Where the writing comes from"
      ],
      [
        "## What it stands for",
        "## What this site stands for"
      ],
      [
        "## The community connection",
        "## Written from Summit"
      ]
    ]
  },
  "satellite-write/recording/pages/home.md": {
    "kind": "text_replaces",
    "replaces": [
      [
        "## Who writes it",
        "## Who writes this site"
      ],
      [
        "## Where to start",
        "## A good place to begin"
      ]
    ]
  }
};

function originalPath(current: string): string {
  if (current.startsWith('satellite-write/recording/')) {
    return path.join(FIXTURES, 'satellite-write/recording/original', current.slice('satellite-write/recording/'.length));
  }
  if (current.startsWith('review/satellite/')) {
    return path.join(FIXTURES, 'review/satellite/original', current.slice('review/satellite/'.length));
  }
  throw new Error('transform path outside a recording root: ' + current);
}

function applyReplaces(text: string, replaces: Replace[]): string {
  let rebuilt = text;
  for (const [from, to] of replaces) {
    const index = rebuilt.indexOf(from);
    if (index < 0) throw new Error('declared replacement absent: ' + from.slice(0, 60));
    rebuilt = rebuilt.slice(0, index) + to + rebuilt.slice(index + from.length);
  }
  return rebuilt;
}

describe('post-capture adaptations are exactly the declared transforms', () => {
  test('meta declares the adaptation layer at both roots', () => {
    for (const root of [WRITE_ROOT, REVIEW_ROOT]) {
      const meta = JSON.parse(fs.readFileSync(path.join(root, 'meta.json'), 'utf8')) as {
        post_capture?: { original_dir?: string; transforms?: string; brief_fields_added?: string[] };
      };
      expect(meta.post_capture, path.basename(root) + ' meta.post_capture').toBeDefined();
      expect(meta.post_capture!.original_dir).toBe('original/');
      expect(meta.post_capture!.transforms).toContain('client-voice-spine-adaptations.test.ts');
      expect(meta.post_capture!.brief_fields_added, 'declared fields').toEqual([...BRIEF_FIELDS]);
      expect(fs.existsSync(path.join(root, 'original')), root + '/original missing').toBe(true);
    }
  });

  test('every declared transform reproduces the committed file byte-for-byte', () => {
    expect(Object.keys(TRANSFORMS).length).toBeGreaterThan(0);
    for (const [rel, transform] of Object.entries(TRANSFORMS)) {
      const original = fs.readFileSync(originalPath(rel), 'utf8');
      const current = fs.readFileSync(path.join(FIXTURES, rel), 'utf8');
      if (transform.kind === 'text_replaces') {
        expect(applyReplaces(original, transform.replaces) === current, rel + ' transform drifted').toBe(true);
      } else {
        const prior = JSON.parse(original) as Record<string, unknown>;
        const next = JSON.parse(current) as Record<string, unknown>;
        expect(Object.keys(next).filter((key) => !(key in prior)).sort(), rel + ' added keys').toEqual([...transform.keys].sort());
        for (const key of Object.keys(prior)) {
          expect(next[key], rel + ' key ' + key + ' drifted').toEqual(prior[key]);
        }
      }
    }
  });

  test('added brief fields are the direction slice and the persona voice subset', () => {
    const persona = JSON.parse(fs.readFileSync(path.join(SEED_DIR, '01-persona/persona.json'), 'utf8')) as {
      tone_of_voice: string;
      temperament: string;
      writing_instructions: string;
      voice_seed: Record<string, unknown>;
    };
    const direction = JSON.parse(fs.readFileSync(path.join(SEED_DIR, '04-content/editorial-direction.json'), 'utf8')) as {
      reader_purpose: string;
      required_facts: string[];
      section_intents: Record<string, string[]>;
    };
    const kindOf = (rel: string): string => (JSON.parse(fs.readFileSync(path.join(FIXTURES, rel), 'utf8')) as { page_kind: string }).page_kind;
    for (const [rel, transform] of Object.entries(TRANSFORMS)) {
      if (transform.kind !== 'json_add') continue;
      const next = JSON.parse(fs.readFileSync(path.join(FIXTURES, rel), 'utf8')) as Record<string, unknown>;
      const directionSlice = next.direction as { reader_purpose: string; required_facts: string[]; section_intents: string[] };
      expect(directionSlice.reader_purpose, rel).toBe(direction.reader_purpose);
      expect(directionSlice.required_facts, rel).toEqual(direction.required_facts);
      expect(directionSlice.section_intents, rel).toEqual(direction.section_intents[kindOf(rel)]);
      expect(next.tone_of_voice, rel).toBe(persona.tone_of_voice);
      expect(next.temperament, rel).toBe(persona.temperament);
      expect(next.writing_instructions, rel).toBe(persona.writing_instructions);
      expect(next.voice_seed, rel).toEqual(Object.fromEntries(VOICE_KEYS.map((key) => [key, persona.voice_seed[key]])));
      const text = JSON.stringify(next);
      for (const pool of ['signature_transitions', 'banned_transitions']) {
        expect(text.includes(pool), rel + ' carries ' + pool).toBe(false);
      }
    }
  });

  test('diff.txt equals a fresh tree diff of before/ against after/', () => {
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'cvs-provenance-'));
    try {
      fs.cpSync(path.join(REVIEW_ROOT, 'before'), path.join(scratch, 'before'), { recursive: true });
      fs.cpSync(path.join(REVIEW_ROOT, 'after'), path.join(scratch, 'after'), { recursive: true });
      const result = Bun.spawnSync(['git', 'diff', '--no-index', '--src-prefix=1/', '--dst-prefix=2/', '--abbrev=9', 'before', 'after'], {
        cwd: scratch,
        stdout: 'pipe',
        stderr: 'pipe'
      });
      expect(result.stderr.toString()).toBe('');
      expect(result.stdout.toString(), 'diff.txt does not match the live before/after trees').toBe(
        fs.readFileSync(path.join(REVIEW_ROOT, 'diff.txt'), 'utf8')
      );
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  });
});
