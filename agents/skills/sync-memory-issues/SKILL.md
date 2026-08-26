---
name: sync-memory-issues
description: Publish or synchronize configured project-memory issues with GitHub, including duplicate checks and three-way conflict handling. Use only when the user explicitly asks to publish or sync memory issues or explicitly invokes sync-memory-issues.
---

# Sync Memory Issues

Run only as the primary agent after a direct request or explicit invocation. That request establishes the requested scope; the shared issue workflow governs publication previews, approvals, and GitHub mutation authority.

Stop without side effects when matching active project memory is absent. Use the host-provided memory root directly without inspecting host configuration. Use the matched project under that root for local issue data, and do not follow filesystem links outside it.

Read `Project.md`, `State.md`, relevant issues and decisions through [the concurrency contract](../project-memory/CONCURRENCY.md), then follow [ISSUE-WORKFLOW.md](../project-memory/ISSUE-WORKFLOW.md) as the sole authority for publication, safety checks, baselines, concurrency, conflicts, and local reconciliation.

## Process

1. Establish whether the request is to publish drafts, push explicit proposals, refresh remote state, reconcile conflicts, or archive closed issues. Ask only when scope is ambiguous.
2. Validate tracker mode, configured GitHub repository, and authentication. Local-only mode performs no GitHub operation.
3. Fetch current GitHub state and execute the shared workflow. If labels are needed without a mapping, let the user map available GitHub labels before mutation; store the result under the project lock.
4. Reconcile affected memory only after confirmed remote results while retaining the mutation lock. If remote mutation succeeds but local reconciliation conflicts, do not retry it; report the result and preserve newer local content for a fresh reconciliation.
5. Finish with affected GitHub links, local records changed, unresolved conflicts, and skipped operations.
