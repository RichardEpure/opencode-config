# Issue Workflow

The tracker mode in `Project.md` is one of:

- `local`: memory is the canonical issue tracker.
- `local-first-github`: memory is canonical before publication; GitHub becomes canonical after publication.
- `github-primary`: search GitHub first; local drafts are temporary staging for issues not yet present there, and GitHub is canonical after publication.

Optional label mappings live under `tracker.github-labels` in `Project.md`, keyed by the local workflow status they represent.

## Local records

Allocate IDs sequentially across drafts, published records, and archived issues: `L-0001`, `L-0002`, and so on. Use names such as `Issues/Drafts/L-0001-support-csv-import.md`.

Recommended frontmatter:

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

Local canonical statuses are `idea`, `draft`, `ready`, `in-progress`, `blocked`, and `done`.

A publishable draft uses these body sections:

```markdown
## GitHub Body

The exact proposed GitHub issue body.

## Memory Context

Optional local-only rationale, provenance, or links that must not be published.
```

Only `title` and `## GitHub Body` are projected to a new GitHub issue. Never render the entire memory note implicitly.

Use the fewest words that preserve the complete issue. Write the projected title and body in plain language a project newcomer can understand, and explain necessary project-specific terms. Focus on the desired outcome, boundaries, and acceptance evidence. Do not invent or freeze exact numbers, dimensions, thresholds, versions, or implementation choices likely to change during implementation; include them only when an explicit requirement or accepted decision fixes them.

Before a code issue with no planned child issues is ready for publication, confirm that its expected implementation fits one PR a reviewer can reasonably understand. An expected change of several thousand lines is a warning to split the work into smaller complete issues or make the issue a parent with smaller child issues, not a fixed line limit. Judge the number of concepts and the review burden; generated output or one mechanical change may have many lines without being hard to review.

## GitHub authorization and safety

Follow [the project-memory concurrency contract](CONCURRENCY.md). Perform investigation, previews, and user decisions without a lock. For a local-only change or remote-only pull, acquire the project lock immediately before local mutation, revalidate its source state, and retain it through local finalization. Immediately before outbound GitHub mutation, acquire the project lock and retain it through remote mutation and local reconciliation. GitHub authorization never authorizes OneDrive history access.

Only a direct user request to publish or synchronize memory issues, or explicit invocation of `sync-memory-issues`, authorizes preparation for GitHub mutation by this workflow. For non-creation synchronization, that invocation authorizes the requested non-conflicting operations. Creating an issue requires the publication preview and approval below. Other workflows retain their own GitHub rules.

Before outbound mutation:

1. Confirm the configured GitHub repository and fetch its visibility.
2. Inspect every outbound title, body, label, and attachment for secrets, private keys, credentials, customer data, unnecessary personal information, and content inappropriate for that repository's visibility.
3. Stop and ask when publication safety is unclear. Repository privacy does not make secrets safe to publish.

Before first publication, fetch current issues and search for credible duplicates. If one exists, show the match and ask whether to link, merge intent, or publish separately. Revalidate the draft against current project state and accepted decisions before publishing.

After duplicate handling and revalidation, follow the shared [remote issue publication preview](ISSUE-PUBLICATION-PREVIEW.md) for every issue proposed for creation in the current operation. Keep chat to the concise batch summary, exact titles, target repository and visibility, labels, attachments, parentage, dependencies, and every other non-body outbound field; show each exact `## GitHub Body` only in the temporary browser preview. Ask explicitly whether the complete chat and browser batch is okay to publish. Approval applies only to that exact batch; changed issue content or materially changed local or GitHub state requires a fresh complete preview and approval.

## Published records and proposals

After publication, move the record to `Issues/Published/`. Keep it thin: local ID, durable intent, local-only context, GitHub identity, high-level remote status, and synchronization metadata. GitHub is canonical for operational detail.

Never derive an outbound update from a thin record. A later GitHub change must be explicit:

- `proposed-github-title` in frontmatter proposes a title change.
- `proposed-github-state` proposes `open` or `closed`.
- `proposed-github-labels` proposes the complete label set.
- `## Proposed GitHub Body` contains the exact proposed replacement body.

Absent proposal fields mean no local change to that remote field. Remove applied proposals after successful synchronization so the record becomes thin again.

## Synchronization baseline

Store the exact last synchronized GitHub snapshot in `Issues/Baselines/<local-id>.md`. Its frontmatter records title, state, complete sorted labels, remote updated timestamp, and a SHA-256 hash of the complete snapshot. Its body stores the exact GitHub body. This is a machine-managed portable sidecar, not project history.

If a remote body contains content prohibited from memory, do not store it. Mark that issue `sync-mode: metadata-only`, retain only safe metadata and hashes, disable automated body pushes, and require a live user-reviewed preview for any body reconciliation.

Before every mutation:

1. Read the local issue and, when one exists, its baseline; record their current fingerprints.
2. Fetch title, body, state, labels, timestamp, repository identity, and visibility from GitHub.
3. Compare every remote field with the baseline and every explicit local proposal with that same field.
4. Treat a missing baseline for an already-published issue, unexpected repository, unsafe body outside metadata-only mode, or contradictory issue identity as a conflict. A confirmed first publication has no baseline; create it from the issue returned by GitHub.
5. Immediately before mutation, acquire the project lock, then re-read the local issue and any applicable baseline and re-fetch GitHub. Proceed only if all fingerprints and compared remote fields remain unchanged.

In `metadata-only` mode, compare the body by hash without retaining it, prohibit body proposals and body mutation, and synchronize independently validated title, state, and labels normally. A changed body hash does not by itself block an unrelated metadata operation, but report it and refresh the hash after the operation.

When remote and local proposal both changed since baseline, make no mutation. Present the baseline, local proposal, remote value, and a recommended result for every conflicting field. Let the user choose local, remote, or an edited merge. A remote change to an unrelated field may be reconciled independently only when it cannot invalidate the proposed operation.

When an uncontested remote-only change is pulled with no local proposal, apply the local-only lock rule, re-read the record and baseline, re-fetch GitHub, then refresh the thin record and advance the baseline to that fetched state.

After successful mutation, fetch the resulting issue and reconcile the thin record and baseline under the retained project lock. If GitHub succeeds but an external edit or integrity failure prevents local reconciliation, never retry the remote mutation. Preserve the newer local file, leave recoverable coordination state, release before asking the user, and repair local state from a fresh GitHub fetch once the conflict is resolved.

## Closure and archiving

When a GitHub issue closes, update its high-level local status and move the thin record to `Archive/Issues/` under the project lock. Move its baseline beside the archived record when future reconciliation may need it. For local-only tracking, archive a completed issue with its final outcome and links intact under the same lock. Finish local coordination before release and report any best-effort Git history warning.
