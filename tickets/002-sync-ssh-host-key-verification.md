# Ticket 002: sync.sh disables SSH host-key verification

**Status:** Open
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
