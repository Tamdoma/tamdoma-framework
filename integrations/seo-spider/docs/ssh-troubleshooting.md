# SEO Spider SSH Troubleshooting

Use this guide when `seo-spider doctor` reports an SSH transport failure or timeout. These failures mean the integration could not reliably complete the SSH handshake or session, so the state of Screaming Frog, the licence, EULA, version, or disk space was not determined.

If `seo-spider doctor` reports Screaming Frog CLI, licence, EULA, or disk-space failures without a transport label, use [vps-setup.md](vps-setup.md) instead.

## Check the Local Connection

If your team uses a VPN or IP allow-list, confirm the VPN is connected and your current network is allowed to reach the VPS.

From the same shell where you run Tamdoma, test SSH manually:

```powershell
ssh -i "C:/path/to/id_ed25519" <ssh-user>@<host>
```

If manual SSH succeeds, the problem may have been intermittent. Retry `bun run integration seo-spider doctor`; the integration already retries short-lived handshake failures.

If manual SSH fails, continue below based on the reported reason.

## Reason Labels

`kex_reset`, `connection_reset`, and `connection_aborted` usually mean the remote SSH service or a network device closed the connection during setup. Check the VPS SSH logs and provider firewall, then look for rate limits such as `MaxStartups` or a very low `LoginGraceTime`.

`banner_exchange` means the SSH client connected but could not finish the initial banner exchange. Common causes are MTU or PMTUD problems, middleboxes, port-forwarding issues, or a service on port 22 that is not actually SSH.

`connection_closed` means the remote host accepted and then closed the session. Check `sshd` logs, IP allow-lists, failed authentication counters, and provider-side connection limits.

`connect_timeout` or a timeout step means the client could not finish connecting before the timeout. Check DNS, the host value in `.env`, firewall rules, routing, and whether port 22 is reachable from your current network.

## Host-Side Checks

On Linux VPS hosts, inspect SSH logs with:

```bash
journalctl -u sshd --since "30 minutes ago"
```

On Windows VPS hosts, check the OpenSSH server logs in Event Viewer under `Applications and Services Logs > OpenSSH`, and confirm the `sshd` service is running.

Also confirm the VPS allows inbound TCP port 22 and that your provider firewall does not block your current IP address.

## What This Does Not Cover

This guide is only for network and SSH transport problems. For domain setup issues such as missing Screaming Frog CLI, missing `licence.txt`, EULA acceptance, or low disk space, follow [vps-setup.md](vps-setup.md).
