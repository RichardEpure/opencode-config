---
name: sync-memory-issues
description: Publish or synchronize configured project-memory issues with GitHub, including chat previews, duplicate checks, and three-way conflict handling. Use only when the user explicitly asks to publish or sync memory issues.
---

# Sync Memory Issues

Run as the primary agent after a direct request. Stop without side effects when active memory has no `tracker` configuration. Use the matched project under the host-advertised root and never inspect host configuration.

Read `Project.md`, `State.md`, relevant decisions and issues after checking the project lock. Follow the [memory issue workflow](../project-memory/ISSUE-WORKFLOW.md) for storage, locking and reconciliation.

1. Resolve whether the request publishes drafts, pushes explicit proposals, refreshes remote state, resolves conflicts, or archives completed issues.
2. Check tracker mode. `local` performs no GitHub operation. For GitHub, verify authentication, fetch current state and resolve [sync conflicts](../project-memory/ISSUE-WORKFLOW.md#synchronization-baseline).
3. Use [issue authoring](../project-memory/ISSUE-WORKFLOW.md#issue-authoring) only for requested writing or revisions. [Validate](../issue/SKILL.md#validate-the-issue) each outbound proposal.
4. Combine the [individual previews](../issue/SKILL.md#preview-and-approval) into one numbered list in chat. Show shared details once and use preview numbers for relationships between new issues. Ask once for approval of the complete proposal.
5. [Apply approved changes](../project-memory/ISSUE-WORKFLOW.md#apply-approved-changes), prerequisites first. If revalidation requires changes, re-preview the complete outstanding proposal. Map preview numbers to returned GitHub IDs and verify the resulting relationships. Reconcile each result locally. On partial failure, fetch actual outcomes before resuming outstanding work.
6. Apply the tracker-mode archive rules and routine history, then release the lock.

Finish with GitHub links, local records changed or archived, conflicts, skipped operations, and history warnings.
