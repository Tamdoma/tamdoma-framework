# Brief: legacy-config-compat

## What

A satellite network config written before dda95eaaa (drip keys `banned_outbound_domains_path`, `site_domain_list_path`, `page_inventory_path_pattern`, `page_inventory_freshness_threshold_days`, no inline `banned_outbound_domains`) passes the shared config readers unchanged and runs the drip cadence producer and engine with the banned-domain policy from its legacy file. Its bytes, `config_hash`, site seeds and `_identity_binding_hash` stay as they were. Frozen historical configs in the blocking checks keep the next config schema change from silently breaking such networks.

## Why

Tamdoma/tamdoma-framework#302: dda95eaaa removed four required drip keys and required an inline ban list under the unchanged `_schema_version` 0.6.0. Every older config now halts with `SATELLITE_CONFIG_SCHEMA_MISMATCH`, and editing it changes the config hash, so the audit halts with `IDENTITY_BINDING_MISMATCH`. A mid-blueprint network cannot continue after `framework:update`.

## Done-criteria

1. The historical fixture config `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json` as it stood at dda95eaaa~1, committed byte for byte as a frozen input, passes `readSatelliteConfig` and `assertValidSatelliteConfig`; on the base commit the same input fails `readSatelliteConfig` with `SATELLITE_CONFIG_SCHEMA_MISMATCH`.
2. Reading that frozen config leaves its file bytes unchanged, and its canonical config hash, a planned site's seed and the `_identity_binding_hash` the audit derives equal the values computed from the same bytes before the read; editing one `drip_cadence` value in a copy still makes the plan refuse the ledger's bound hash.
3. With a legacy config whose `banned_outbound_domains_path` file lists a domain, the cadence proposal context publishes that domain in its `banned_domains` and the cadence engine rejects a proposal targeting it with `BANNED_DOMAIN_TARGET`; the same holds for an inline-list config. (A,B)
4. A relative legacy path resolves against the repository root when the cadence scripts run from a different working directory; an absolute legacy path is used as given.
5. These configs refuse before any cadence write, naming the cause: both `banned_outbound_domains` and `banned_outbound_domains_path` present; neither present; a legacy path whose file is missing or whose JSON has no string `domains` array. An inline `[]` and a legacy file with `"domains": []` are accepted as an empty policy.
6. The retired `site_domain_list_path`, `page_inventory_path_pattern` and `page_inventory_freshness_threshold_days` are accepted and never read: a legacy config whose paths for them point at missing files runs cadence.
7. The frozen pre-dda95eaaa config and a frozen current inline 0.6.0 config are read through the config readers and ban resolver by the existing satellite test suites; adding a new required property to `drip_cadence` in the schema without changing those frozen files turns those suites red. (A,B)
