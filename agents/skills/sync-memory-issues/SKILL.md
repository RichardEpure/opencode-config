---
name: sync-memory-issues
description: Publish or synchronize configured project-memory issues with GitHub, including browser previews, duplicate checks, and three-way conflict handling. Use only when the user explicitly asks to publish or sync memory issues.
---

# Sync Memory Issues

Run as the primary agent after a direct request. Stop without side effects when active memory has no `tracker` configuration. Use the matched project under the host-advertised root and never inspect host configuration.

Read `Project.md`, `State.md`, relevant decisions and issues after checking the simple project lock, then follow [ISSUE-WORKFLOW.md](../project-memory/ISSUE-WORKFLOW.md).

Only when asked to author new public issue text, use [Humanizer](../humanizer/SKILL.md) on the new prose before recording the proposal and previewing it. Preserve the template, scope, acceptance criteria and references. Add no facts, assumptions, examples or conversation history. Publish and sync existing drafts and approved proposals verbatim; keep private notes and sync records out of the editing pass.

1. Resolve whether the request publishes drafts, pushes explicit proposals, refreshes remote state, resolves conflicts, or archives completed issues.
2. Validate tracker mode, GitHub repository when applicable, authentication, and visibility. `local` performs no GitHub operation.
3. Fetch current GitHub state. Browser-preview every creation and every title or body replacement. Preview metadata-only updates concisely in chat.
4. After approval, acquire the project lock, re-read local records, re-fetch GitHub, and stop when material state changed.
5. Apply confirmed remote operations and reconcile local records while retaining the lock. If GitHub succeeds but local reconciliation fails, do not retry the remote mutation; fetch its result for later local repair.
6. Apply the tracker-mode archive rules and routine history, then release.

Finish with GitHub links, local records changed or archived, conflicts, skipped operations, and history warnings.
