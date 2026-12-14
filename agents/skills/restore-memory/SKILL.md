---
name: restore-memory
description: Revert, undo, inspect history, or recover external project memory. Use automatically when the user says they reverted work, changed their mind, wants to roll back, or asks what a memory file previously contained.
---

# Restore Memory

Use only for active external memory. Follow ordinary [project memory](../project-memory/SKILL.md), [concurrency](../project-memory/CONCURRENCY.md), and [history](../project-memory/HISTORY.md).

## Classify the reversal

- **Implementation reversal:** verify or revert repository work first, then reconcile memory to implemented reality.
- **Semantic reversal:** update the affected documentation or workstream and apply the [decision rules](../project-memory/MEMORY-FORMAT.md#decisions) to numbered records.
- **Physical recovery:** inspect or restore an older memory-file version through the selected history provider.

When the current conversation identifies the requested result clearly, act without another confirmation. Ask one narrow question when multiple outcomes are plausible.

Prefer conversation, repository diff, and executable state over physical history. Correct or remove provisional records that never became accepted. Preserve accepted decisions when replaced, rewrite current state, and avoid a reversal diary.

For physical recovery, list and diff available versions before mutation. A direct history request authorizes scoped inspection. After the user identifies the version, acquire the project lock, revalidate current and selected bytes, write locally, reconcile linked records, verify, attempt Git history when selected, and release. OneDrive restoration uses read-only Graph lookup and ordinary local synchronization.

Check restored requirements and decisions against current agreements and implementation evidence. Report discrepancies and verify affected references, including supersession links.

Finish with resulting repository and memory state, restored or reconciled files, verification, unavailable versions, and Git warnings.
