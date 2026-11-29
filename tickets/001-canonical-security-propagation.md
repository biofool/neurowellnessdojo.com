# Canonical security propagation

Status: Resolved

## Scope

Propagated the canonical starter security fixes into this repository where the corresponding vendored files already existed.

Changed files:

- `scripts/jev_review.py`
- `.claude/hooks/post_edit_lint.py`
- `.devin/skills/bx/SKILL.md`

No missing vendored files were added. No grants were revoked or reduced. `.claude/settings.json` was inspected where present; no exact high-risk wildcard approval required narrowing.

## Verification

- Canonical-file byte comparison passed for jev_review.py, post_edit_lint.py, and bx/SKILL.md.
- `python3 -m py_compile scripts/jev_review.py .claude/hooks/post_edit_lint.py` passed.
- `python3 scripts/jev_review.py --selftest` passed.
- `git diff --check` passed.

## Remaining owner action

Review, push, and deploy or synchronize this repository through its normal owner-controlled release path. The local propagation is resolved; publication remains an owner action.
