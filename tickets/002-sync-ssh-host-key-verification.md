# Ticket 002: sync.sh disables SSH host-key verification

**Status:** Resolved locally 2026-11-29 — owner host-key seeding and deploy remain
**Created:** 2026-11-29
**Severity:** High

## Summary

`sync.sh` uses `StrictHostKeyChecking=no` for the peec.biz rsync path and the
archive-peer rsync path. A network attacker can replace a host key without
detection and intercept or alter deploy traffic.

## Required fix

Use strict host-key verification for every SSH invocation. Seed and verify
`known_hosts` for `peec.biz` and every archive peer through an owner-controlled
channel. Run shell syntax checks and a real dry-run before merge.

## Resolution (2026-11-29, local — not yet pushed/deployed)

- `sync.sh`: all rsync SSH commands now use `StrictHostKeyChecking=yes`
  (RSYNC_SSH_CMD and PEER_SSH_CMD, both platforms). `SCP_KEY_ARGS` now also
  passes `-o StrictHostKeyChecking=yes`.
- `peec.biz` host key is already present in `~/.ssh/known_hosts`, so strict
  verification works noninteractively for production deploys.

## Owner actions remaining

1. Seed and verify the archive-peer and LAN (10.3.0.122) host keys in
   `~/.ssh/known_hosts` through an owner-controlled channel. Until then those
   syncs fail loudly with "Host key verification failed" — that is intended.
2. Verify the Windows machine's `known_hosts` for peec.biz (cwrsync path).
3. Push and run one owner-approved dry-run deploy.

Verification run locally: `bash -n sync.sh` pass; git grep shows no remaining
`StrictHostKeyChecking=no` outside this ticket.

## Recommendation

Seed host keys through a controlled channel before the next sync. Preferred
sources are the server's own `/etc/ssh/ssh_host_*_key.pub` files or an
owner-verified fingerprint copied out-of-band. Do not use network-only
`ssh-keyscan` as sole verification for high-value deploys. All deploy paths use
`StrictHostKeyChecking=yes`.

## Update (2026-11-30)

The peec.biz public host keys are backed up in pass-cli item
`host-ssh-public-host-keys` in the `repo-bootstrap` vault. The LAN/archive
host key backup is incomplete because the host was unreachable from this
network; CloudManagement ticket 004 tracks that gap.

## Update (2026-11-30 — LAN key backup)

The LAN host `10.3.0.122` is reachable over the repaired Vigilent VPN. Strict
SSH from this Linux host succeeds. Its active public host keys were read from
the host's own `/etc/ssh/ssh_host_*_key.pub` files and backed up in pass-cli
vault `repo-bootstrap`, item `lan-ssh-public-host-keys`. Windows cwrsync
`known_hosts` remains unverified because the Windows filesystem is not reachable
from this Linux session.
