---
name: restore-memory
description: Revert, undo, inspect history, or recover external project memory. Use automatically when the user says they reverted work, changed their mind, wants to roll back, or asks what a memory file previously contained.
---

# Restore Memory

Handle reversals from natural language. The user never needs to invoke this skill by name.

Use this workflow only when the current project has active external memory. Follow [the concurrency contract](../project-memory/CONCURRENCY.md), [shared history contract](../project-memory/HISTORY.md), and ordinary [project-memory workflow](../project-memory/SKILL.md).

## Classify the reversal

Determine which outcome the user means from the current conversation and actual project state:

- **Implementation reversal:** code, configuration, or documentation work is being undone. Revert or verify the repository change first, then reconcile external memory to the final implemented state.
- **Semantic reversal:** accepted intent or a durable decision changed. Reconcile decisions as described below.
- **Physical recovery:** an external-memory file was overwritten, deleted, or must be inspected as it existed before. Use the configured history provider.

When `that` has one clear referent in the current session, act without another confirmation. Ask one narrow question when multiple materially different changes could be meant.

## In-session reversals

Use the conversation, current diff, and executable state before history. If the user says they already reverted something, inspect and verify rather than applying a second reversal. Identify every memory record made stale by the abandoned work and reconcile it in the same turn.

- Correct or remove a provisional record that never represented an accepted durable outcome.
- Preserve every accepted decision that is replaced, mark it `superseded`, and create the replacement decision with both-direction links.
- Rewrite current state and plans to the resulting truth. Do not append a reversal diary.

## Physical recovery

Follow the provider commands in the shared history contract directly. List and diff history before mutation. A direct request to inspect or restore physical history authorizes the scoped lookup; when an ordinary reversal unexpectedly needs OneDrive history, explain why and obtain permission first. If OneDrive consent is not configured, explain the read-only Graph scope and let the user complete authentication in this flow rather than requiring a separate skill invocation.

Never accept or invent a cloud drive ID or item ID. Derive an existing item's ID from its validated project-relative path; direct deleted-item recovery to OneDrive's recycle-bin UI. Resolve version, authentication, and cloud/local divergence before locking. Immediately before mutation, acquire the project lock and revalidate the selected revision and current state. Write the selected bytes locally, reconcile every affected record, verify local completion, attempt Git history when selected, then finish coordination `idle` and release.

Finish with the resulting implementation and memory state, files restored or reconciled, verification performed, unavailable provider revisions, and any Git history warning.
