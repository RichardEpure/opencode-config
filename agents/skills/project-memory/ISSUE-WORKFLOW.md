# Issue Workflow

Issue tracking exists only when `Project.md` has `tracker` metadata:

- `local`: memory is canonical and GitHub is unused.
- `local-first-github`: memory is canonical before publication; GitHub becomes operationally canonical after publication while local intent remains durable.
- `github-primary`: search GitHub first; local drafts stage missing issues and GitHub is canonical after publication.

For GitHub operations, verify authentication and the configured `tracker.github` repository. Use optional `tracker.github-labels` mappings as needed. Modify GitHub only on an explicit request to publish or synchronize.

## Local records

Allocate `L-0001`, `L-0002`, and later IDs from `tracker.next-local-id` under the project lock, then increment it. Keep this counter above every previously issued local ID, including deleted records. Use `Issues/Drafts/L-0001-support-csv-import.md`.

```yaml
---
local-id: L-0001
title: Support CSV import
status: draft
created: 2026-08-22
updated: 2026-08-22
github-number:
github-url:
github-updated-at:
sync-snapshot-sha256:
last-synced-at:
---
```

Local statuses are `idea`, `draft`, `ready`, `in-progress`, `blocked`, and `done`.

A publishable record separates exact public content from private context:

```markdown
## GitHub Body

The exact proposed GitHub issue body.

## Memory Context

Optional private rationale and relative links to relevant specifications and decisions.
```

## Issue authoring

Check the [issue and task references](ARTIFACT-ROUTING.md#issue-and-task-references) before drafting or revising an issue. Follow the issue skill from [Establish the request](../issue/SKILL.md#establish-the-request) through [Finalise the wording](../issue/SKILL.md#finalise-the-wording). Store the resulting title and body in the record above. Use existing drafts verbatim during publication and sync.

## Import from GitHub

When asked to import issues, match existing records by repository and issue number. Create missing [published records](#published-records-and-proposals) and establish their baselines from current GitHub content. Preserve local context and follow the [synchronization rules](#synchronization-baseline) to resolve conflicts.

Imports preserve the GitHub title and body verbatim and leave GitHub unchanged.

## Publication

Only the title, `## GitHub Body` and explicitly approved remote fields go to GitHub. Keep private context and sync metadata out of the proposal.

For linked issues, fetch current GitHub state and resolve [sync conflicts](#synchronization-baseline) before preparing updates. Use the configured tracker for [validation](../issue/SKILL.md#validate-the-issue) and [preview and approval](../issue/SKILL.md#preview-and-approval) outside the project lock. When a calling workflow has already completed these steps, continue with its approved proposal.

For multiple issues, combine the individual previews into one numbered list in chat. Show shared details once, refer to new issues by preview number and obtain one approval for the complete batch.

### Apply approved changes

Acquire the lock before writing. Re-read local records and baselines, and refresh GitHub state when applicable. If the proposal or material state changed, release the lock and present the complete outstanding proposal for fresh approval.

[Publish and verify](../issue/SKILL.md#publish) prerequisites first. Map preview numbers to returned IDs, verify relationships and reconcile each result locally. Retain the lock through reconciliation and optional Git history, then release it.

On partial failure, fetch actual outcomes and resume only outstanding work. Resolve ambiguous results with the user before retrying. Report issue links, local changes, conflicts, skipped items and history warnings.

## Published records and proposals

After publication, move the record to `Issues/Published/` and keep it thin: local identity, durable intent, private context, GitHub URL/number, high-level state, and synchronization metadata. GitHub owns operational detail.

Remote changes must be explicit through `proposed-github-title`, `proposed-github-state`, `proposed-github-labels`, or `## Proposed GitHub Body`. Remove successful proposals.

## Synchronization baseline

Store the last synchronized title, body, state, sorted labels, remote timestamp, and SHA-256 snapshot in `Issues/Baselines/<local-id>.md`. This is machine-managed synchronization state, not project history.

Before mutation, compare the local proposal and current remote field against the same baseline. Treat missing or contradictory issue identity, a missing or inconsistent baseline, or changes on both sides as conflicts. Present baseline, local, remote, and a recommendation; the user chooses the result. Uncontested remote changes may be pulled under the project lock.

After successful mutation, fetch the resulting issue and update the thin record and baseline. A later local or Git-history failure never authorizes retrying an already successful remote operation.

## Closure and archiving

- `local`: always move the completed full record with outcome and durable links to `Archive/Issues/`.
- `local-first-github`: always archive the local record with durable intent, final outcome, private context, and GitHub link.
- `github-primary`: archive a thin record only when private context or durable links remain useful; otherwise delete the local record after confirmed closure.

Delete a baseline after successful closure when no local proposal or unresolved conflict remains. A reopened GitHub issue establishes a fresh baseline from current remote state.
