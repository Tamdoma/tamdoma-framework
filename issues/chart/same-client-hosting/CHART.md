# Chart: same-client-hosting

## Destination

A new satellite network is never assigned a Cloudflare account that already hosts another network of the same client; init halts naming the collision when no separate account is free.

Route: lifecycle

## Forks taken

- [Split](../fixture-clock/forks/split.md): this chart's grouping (A's pick, carried).
- [Client identity](forks/client-identity.md): the client is the consumer repo, the exact `<owner>/<repo>/` prefix of `network_key` (A's pick).
- [Pre-ledger siblings](forks/pre-ledger-siblings.md): init also excludes accounts named by the other network configs in the same repo, skipping archived or aborted sites (A's pick).
- [Collision halt](forks/collision-halt.md): `INIT_HOSTING_CLIENT_COLLISION` with no rows written, naming sibling networks and accounts, pins included, one SQL guard (A's pick).
- Leaf split: one issue `same-client-hosting`, one leaf `same-client-accounts` (A's pick 2026-11-02; one outcome, one code path).

## Open forks

none

## Fog

## Off route

- Re-initializing a released network key: the workaround's friction; with separation enforced the release-and-re-init workaround is not needed (forks/collision-halt.md).
- Legacy sheet rows (`legacy/<label>`): they carry no client in any form; nothing to compare.
- Live networks that already share accounts within one client: init only assigns new networks; repairing existing hosting is a separate migration outcome.
- An unpinned `cf_hosting_pool` treated as a choice (#525 contributing point): a copied pool would carry the sibling's accounts; the exclusion makes it moot.
- Usage counts undercounting pre-ledger networks for other clients: balance only, not separation.

## Pending steps

none

## Mode record

- mode 2026-11-02T18:26:29Z wA:pMT 467583ed-6040-4e63-9d13-7bae34ed0d37: on handed: the issues pulled 2026-11-02 (#521-#532 in issues/seeds; #506-#518 already charted), split into charts fixture-clock, lost-completion-replay, recorded-plan-fit, sameness-contracts, nav-hierarchy, same-client-hosting, shopify-launch-steps; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0
- mode 2026-11-02T19:00:26Z wA:pMT 467583ed-6040-4e63-9d13-7bae34ed0d37: handover 2026-11-02T19:00:26Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/lost-completion-replay/slots/door-reset.log: handed lost-completion-replay (#522; next), recorded-plan-fit (#523, #524), sameness-contracts (#526-#530), nav-hierarchy (#531), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions none
- mode 2026-11-02T19:00:57Z wA:pMT 535e7d31-4e14-4aa8-8bed-5b25f1284ca9: continue autopilot (handover 2026-11-02T19:00:26Z)
- mode 2026-11-02T19:34:11Z wA:pMT 535e7d31-4e14-4aa8-8bed-5b25f1284ca9: handover 2026-11-02T19:34:11Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/recorded-plan-fit/slots/door-reset.log: handed recorded-plan-fit (#523, #524; next), sameness-contracts (#526-#530), nav-hierarchy (#531), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock and lost-completion-replay handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions none
- mode 2026-11-02T20:50:19Z wA:pMT 31935775-ffd3-4452-97b0-4b68aef75a34: handover 2026-11-02T20:50:19Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/sameness-contracts/slots/door-reset.log: handed sameness-contracts (#526-#530; next), nav-hierarchy (#531), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock, lost-completion-replay and recorded-plan-fit handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions operator door pane wA:pMT 2026-11-02 mid-turn, verbatim: "I changed the model in pi to swe-2-max. Nudge it again." Scope: seat C (pi wA:p1TZ) model now swe-2-max set inside pi; the nudge was done; a peer-restart may start pi on its default model, so check C's model after restart
- mode 2026-11-02T23:41:14Z wA:pMT 3a192239-e73c-469f-8ff8-04250711d16d: handover 2026-11-02T23:41:14Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/nav-hierarchy/slots/door-reset.log: handed nav-hierarchy (#531; next), same-client-hosting (#525), shopify-launch-steps (#532); fixture-clock, lost-completion-replay, recorded-plan-fit and sameness-contracts handed off 2026-11-02; consultants B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0; instructions operator door pane wA:pMT 2026-11-02 mid-turn, verbatim: "I changed the model in pi to swe-2-max. Nudge it again." Scope: seat C (pi wA:p1TZ) runs swe-2-max; a peer-restart may start pi on its default model, so check C's model after restart and switch it with /model swe-2-max
- mode 2026-11-02T23:49:31Z wA:pMT 52698635-0df0-45d0-8c71-1be26dc56da7: handover 2026-11-02T23:49:31Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/same-client-hosting/slots/door-reset.log: handed same-client-hosting (#525; next), shopify-launch-steps (#532); fixture-clock, lost-completion-replay, recorded-plan-fit, sameness-contracts and nav-hierarchy handed off 2026-11-02; consultants none (B, C, D dropped 2026-11-02T23:42Z at nav-hierarchy entry: peer-restart.ts refused B's `codex resume` argv, so no seat restarted; dropped consultants are never restarted); instructions operator door pane wA:pMT 2026-11-02 mid-turn, verbatim: "I changed the model in pi to swe-2-max. Nudge it again." Scope: seat C (pi wA:p1TZ), now dropped, so no action unless the operator restores consultants
- mode 2026-11-02T23:50:30Z wA:pMT ae36e7fb-b36a-4f2f-9ea3-b0e59bc52269: continue autopilot (handover 2026-11-02T23:49:31Z)
- mode 2026-11-02T23:57:38Z wA:pMT ae36e7fb-b36a-4f2f-9ea3-b0e59bc52269: handover 2026-11-02T23:57:38Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/shopify-launch-steps/slots/door-reset.log: handed shopify-launch-steps (#532; next), same-client-hosting (#525; waiting on N1, a working TAMDOMA_LEDGER_D1_TOKEN, forks taken and leaf drafted under slots/draft/); fixture-clock, lost-completion-replay, recorded-plan-fit, sameness-contracts and nav-hierarchy handed off 2026-11-02; consultants none (B, C, D dropped 2026-11-02T23:42Z at nav-hierarchy entry; never restarted); instructions (1) operator door pane wA:pMT 2026-11-02T23:57Z, verbatim: "Before I go to sleep, check the new issues, and also put them into your autopilot pipeline. Good night" Scope: checked {t}: `akrogon pull` found 15 open issues (#506-#532), every one already in a chart intake, no issue after #532, so the list is unchanged; at each later chart switch in this autopilot run fresh A runs `akrogon pull` and adds every open seed not in any chart intake or leaf `sources` to the handed list as a `changed list` entry, charted after the current list. (2) operator door pane wA:pMT 2026-11-02 mid-turn, verbatim: "I changed the model in pi to swe-2-max. Nudge it again." Scope: seat C (pi wA:p1TZ), now dropped, so no action unless the operator restores consultants
- mode 2026-11-03T00:10:48Z wA:pMT 1db2a2b0-1a19-4303-9f3d-a9a7ef9c7c82: handover 2026-11-03T00:10:48Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/same-client-hosting/slots/door-reset-2.log: handed same-client-hosting (#525; next; N1 cleared 2026-11-03, D1 proof recorded, next step the handoff review over slots/draft/same-client-hosting/); fixture-clock, lost-completion-replay, recorded-plan-fit, sameness-contracts and nav-hierarchy handed off 2026-11-02; shopify-launch-steps closed 2026-11-03 (operator "1a", #532 closed on GitHub); consultants none (B, C, D dropped 2026-11-02T23:42Z at nav-hierarchy entry; never restarted); instructions (1) operator door pane wA:pMT 2026-11-02T23:57Z, verbatim: "Before I go to sleep, check the new issues, and also put them into your autopilot pipeline. Good night" Scope: at each chart switch in this autopilot run fresh A runs `akrogon pull` and adds every open seed not in any chart intake or leaf `sources` to the handed list as a `changed list` entry, charted after the current list; last checked 2026-11-02T23:58Z, 15 open (#506-#532), list unchanged. (2) operator door pane wA:pMT 2026-11-02 mid-turn, verbatim: "I changed the model in pi to swe-2-max. Nudge it again." Scope: seat C (pi wA:p1TZ), now dropped, so no action unless the operator restores consultants
- mode 2026-11-03T00:11:17Z wA:pMT 52d0121e-c6ee-4e47-8b48-0baa0c03843c: continue autopilot (handover 2026-11-03T00:10:48Z)
- mode 2026-11-03T00:12:26Z wA:pMT 52d0121e-c6ee-4e47-8b48-0baa0c03843c: off: every handed chart's last marker is Handed off or Closed (same-client-hosting handed off 2026-11-03); akrogon pull 2026-11-03 found 14 open issues, all in chart intakes, list unchanged

## Autopilot

- switch-on: INTAKE.md "Source: operator door pane wA:pMT 2026-11-02T18:26:29Z"
- consultant: B codex wA:p1TY, C pi wA:p1TZ, D agy wA:p1T0, created fresh at open; all three dropped 2026-11-02T23:42Z at nav-hierarchy entry (peer-restart.ts refused B's `codex resume` argv, no seat restarted); this chart ran A alone
- route: lifecycle
- wait cleared: N1 2026-11-03, operator ran the probe in door pane wA:pMT; rows returned, proof recorded in forks/pre-ledger-siblings.md and slots/draft/same-client-hosting/same-client-accounts/readiness.yaml — next: handoff review over slots/draft/same-client-hosting/
- recorded only: seed issues/seeds/525-satellite-foundation-init-put-every-site.md is this chart's own source (full match, A's)
- handed off: same-client-hosting/same-client-accounts (issues/open/same-client-hosting/, sources Tamdoma/tamdoma-framework#525), handoff review written and answered by A 2026-11-03: approved as drafted, preflight exit 0, readiness gaps [], no grants, no slots block, no live-run line
- usage: chart same-client-hosting - operator wait 6.9 min, operator turns 2; A=35145 output (outcome done, before handoff)

Handed off 2026-11-03
