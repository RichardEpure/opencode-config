# Issue Workflow

Issue tracking exists only when `Project.md` has `tracker` metadata:

- `local`: memory is canonical and GitHub is unused.
- `local-first-github`: memory is canonical before publication; GitHub becomes operationally canonical after publication while local intent remains durable.
- `github-primary`: search GitHub first; local drafts stage missing issues and GitHub is canonical after publication.

Optional label mappings live under `tracker.github-labels` and are added only when needed.

## Local records

Allocate `L-0001`, `L-0002`, and later IDs from `tracker.next-local-id` under the project lock, then increment it. This monotonic counter prevents reuse when `github-primary` deletes an unneeded closed record. If an older tracker configuration has no counter, initialize it to one more than the highest ID across drafts, published records, and archives. Use `Issues/Drafts/L-0001-support-csv-import.md`.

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

Optional private rationale and links that are never published.
```

Only the title, `## GitHub Body`, and explicitly approved remote fields are projected. Use plain language, desired outcomes, boundaries, and acceptance evidence. Do not invent implementation choices or thresholds.

## Publication safety

Investigation and user approval happen without a lock. Before outbound work:

1. Confirm repository and visibility.
2. Inspect every outbound field and attachment for secrets, customer data, private paths, unnecessary personal information, and visibility-inappropriate content.
3. Search for credible duplicate issues before creation.
4. Revalidate the proposal against current project state and accepted decisions.

Every creation uses [the browser publication preview](ISSUE-PUBLICATION-PREVIEW.md). An existing issue title or body replacement uses the same browser preview. Labels, state, and relationships that do not replace title or body use an exact concise chat summary. Changed outbound content or materially changed local or GitHub state invalidates approval.

Immediately before mutation, acquire the project lock, re-read local records and baselines, and re-fetch GitHub. Retain the lock through remote mutation, local reconciliation, and optional Git history. If a process stops after a remote call with no durable result, fetch GitHub and ask rather than blindly retrying creation.

## Published records and proposals

After publication, move the record to `Issues/Published/` and keep it thin: local identity, durable intent, private context, GitHub URL/number, high-level state, and synchronization metadata. GitHub owns operational detail.

Remote changes must be explicit through `proposed-github-title`, `proposed-github-state`, `proposed-github-labels`, or `## Proposed GitHub Body`. Remove successful proposals.

## Synchronization baseline

Store the last synchronized title, body, state, sorted labels, remote timestamp, and SHA-256 snapshot in `Issues/Baselines/<local-id>.md`. This is machine-managed synchronization state, not project history.

When remote body content is unsafe for memory, use `sync-mode: metadata-only`, retain safe metadata and hashes, and prohibit automated body pushes.

Before mutation, compare the local proposal and current remote field against the same baseline. Missing or contradictory identity, an unsafe baseline, or changes on both sides are conflicts. Present baseline, local, remote, and a recommendation; the user chooses the result. Uncontested remote changes may be pulled under the project lock.

After successful mutation, fetch the resulting issue and update the thin record and baseline. A later local or Git-history failure never authorizes retrying an already successful remote operation.

## Closure and archiving

- `local`: always move the completed full record with outcome and durable links to `Archive/Issues/`.
- `local-first-github`: always archive the local record with durable intent, final outcome, private context, and GitHub link.
- `github-primary`: archive a thin record only when private context or durable links remain useful; otherwise delete the local record after confirmed closure.

Delete a baseline after successful closure when no local proposal or unresolved conflict remains. A reopened GitHub issue establishes a fresh baseline from current remote state.
