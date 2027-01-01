#!/usr/bin/env bash
# Test sendmail replacement: appends the message to $NWD_MAIL_CAPTURE.
# php's mail() pipes the full message (headers + body) to stdin.
[ -n "${NWD_MAIL_CAPTURE:-}" ] || exit 1
{
  echo "----- message -----"
  cat
} >> "$NWD_MAIL_CAPTURE"
exit 0
