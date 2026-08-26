---
name: sync-github-project
description: Manually synchronize GitHub issues with a GitHub Projects kanban board. Use when the user says sync kanban, sync the GitHub project, add or move issues on the board, mark issues done, close or reopen tracked issues, or reconcile issue and project status.
---

# Sync GitHub Project

Synchronize selected GitHub issues with a GitHub Projects board using the `gh` CLI. This skill is manual: do not run it merely because another skill created or edited an issue.

## Safety contract

GitHub issue state and Project status are independent. Treat each proposed change as a separate operation.

Before any command that mutates GitHub:

1. Read the current issue and project state.
2. Display a complete preview table.
3. Ask the user to approve, revise, or cancel the proposal.
4. If the user revises it, display the revised preview and ask again.
5. Run only the final approved operations.

Never interpret the user's initial sync request as approval, even when it names an exact status. The approval must follow the preview. Read-only discovery does not require approval.

The preview must show one row per issue and include:

| Issue | Current issue state | Current Project status | Proposed issue change | Proposed Project change |
| --- | --- | --- | --- | --- |

Use explicit language such as `Close as completed`, `Remain open`, `Set Status to Done`, `Add to project`, or `No change`. Include comments, label changes, assignment changes, project removal, and every other requested mutation in the preview when applicable.

Approval may cover the whole displayed batch. Accept natural-language revisions such as:

- "Mark them Done but do not close them."
- "Close #42 only."
- "Leave #57 unchanged."
- "Use In review instead."

If state changed after the preview, stop, show the new state and a revised proposal, and ask again. GitHub does not provide a transaction across issue and Project operations. On a partial failure, stop operations for that issue, continue only where doing so is safe and still matches the approved proposal, and report exactly what succeeded and failed. Do not attempt an unapproved rollback.

## Preconditions

1. Verify the current directory is in a worktree with `git rev-parse --is-inside-work-tree`.
2. Verify GitHub CLI is available with `gh --version`.
3. Verify authentication with `gh auth status`.
4. Resolve the repository with `gh repo view --json nameWithOwner,url,hasIssuesEnabled,projectsV2`.

If the user explicitly supplies an `owner/repo` or GitHub issue URL, that repository may be used outside a worktree. Otherwise, stop when no worktree or GitHub remote can be resolved. Never guess an owner or repository from the folder name.

Use `--repo <owner/repo>` on issue commands even inside a clone so the target is unambiguous.

Project writes require the `project` authentication scope. If it is missing, explain that the user can grant it with `gh auth refresh -s project`; do not fall back to a different project or repository.

## Select issues

Resolve the target set in this order:

1. Issue numbers, URLs, labels, assignees, or query explicitly supplied by the user.
2. Issue URLs or numbers created by another skill in the current conversation when the user says to sync those issues.
3. If neither exists, list plausible recent issues and ask the user to select them.

Do not claim to know whether an issue was skill-created outside the current conversation. Do not sweep every open issue unless the user explicitly requests that scope. Explicit requests may target non-skill-created issues, including a single issue, a label query, or all matching repository issues.

Read issues as structured data. Include at least number, title, URL, state, state reason, labels, assignees, creation time, and update time. Fetch comments only when they affect the requested decision.

## Select the Project

First read `docs/agents/issue-tracker.md` when it exists and use any project owner, number, URL, Status field, or lifecycle mapping recorded there.

Otherwise inspect projects linked to the repository from `gh repo view --json projectsV2`. Use the only linked project when there is exactly one. If there are several, show their owner, number, title, and URL and ask the user to choose. If none are linked, list accessible projects for the repository owner and authenticated user, then ask the user to select one or cancel.

Never create, link, close, or delete an entire Project unless the user explicitly asks for that operation and approves it in the preview.

Inspect the selected board before proposing writes:

- `gh project view <number> --owner <owner> --format json`
- `gh project field-list <number> --owner <owner> --format json`
- `gh project item-list <number> --owner <owner> --field "Status" --format json --limit 1000`

Use pagination or a sufficiently explicit query when the board can exceed the requested limit. Do not assume that the visible first page is complete.

Find the single-select field used for the kanban, normally `Status`, and use its actual option names. Match option names case-insensitively only when the match is unique. If a requested semantic state such as queued, in progress, review, or done has no unambiguous option, show the available options and ask the user to map it.

## Build the proposal

Honor explicit instructions first. When the user asks for general reconciliation without specifying exact transitions, propose these defaults:

- Issue missing from the selected Project: add it.
- Open, unassigned issue: use the configured queued option when one is known.
- Open issue assigned to the authenticated user: use the configured in-progress option when one is known.
- Closed-as-completed issue: use the configured done option when one is known.
- Reopened issue currently marked done: use the configured queued option when one is known.

These are proposals, not writes. Do not close an issue merely because its Project status is Done. Do not mark an open issue Done merely because local implementation finished. When the user asks to finish work, the proposal may include both `Close as completed` and `Set Status to Done`, and the user may approve either operation independently.

Use `not planned` only when the user explicitly requests that closure reason or the selected triage outcome clearly means rejected work. Otherwise, closing means `completed`.

## Apply an approved proposal

Immediately before writing, re-read every affected issue and Project item. If the approved current-state assumptions no longer hold, return to the preview step.

Use the issue URL returned by `gh issue view` for Project operations. Prefer human-readable Project commands supported by current GitHub CLI:

- Add an issue: `gh project item-add <project-number> --owner <project-owner> --url <issue-url>`
- Set a status: `gh project item-edit <project-number> --owner <project-owner> --url <issue-url> --field "Status" --value "<option>"`
- Close as completed: `gh issue close <issue-number> --repo <owner/repo> --reason completed`
- Close as not planned: `gh issue close <issue-number> --repo <owner/repo> --reason "not planned"`
- Reopen: `gh issue reopen <issue-number> --repo <owner/repo>`

When an operation is not covered by a high-level `gh` command, inspect the current `gh` help or GitHub API before using `gh api`. Never invent endpoint shapes or mix issue numbers, database IDs, node IDs, and Project item IDs.

Apply only fields shown in the approved preview. Do not add a closure comment, modify labels, assign users, archive items, or remove items from the Project unless that exact change was approved.

## Report

After writes, re-read the affected issues and Project items. Report a final table containing:

- Issue number and URL
- Final issue state and state reason
- Final Project status
- Operations that failed or remain pending

If nothing needed changing, say that the selected issues were already synchronized and perform no writes.
