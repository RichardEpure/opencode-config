---
name: repair-memory
description: Diagnose and recover external project memory when the user explicitly asks to repair identity, relocate records, resolve conflicts, or recover stale locks or partial writes. Routine format normalization belongs to project-memory.
---

# Repair Memory

Use the host-advertised root directly. Explicit recovery and relocation are previewed and non-destructive. Routine format corrections follow ordinary `project-memory` normalization without requiring this skill. Repair may inspect immediate project metadata that ordinary activation cannot use. Run writes only as the primary agent.

Read the shared [memory format](../project-memory/MEMORY-FORMAT.md), [concurrency](../project-memory/CONCURRENCY.md), and [history](../project-memory/HISTORY.md).

## Diagnose

Collect current project path, repository name, Git common directory, normalized identity remote, and owner when available. Compare the likely directories, root `Index.md`, and immediate `Project.md` metadata. Account for moves, worktrees, clone choices, basename collisions, inactive registrations, broken links, synchronization conflicts, stale locks, and partial writes. Use the current memory contract to identify necessary corrections.

## Preview

Show exact metadata, path, directory, link, index, archive, and lock changes. Separate unambiguous repairs from choices. Preserve `memory-id` for the same logical project. Never merge or separate project identities, discard durable content, reactivate memory, or force-release a lock without explicit approval.

## Apply

1. Re-read all affected files and destinations.
2. Resolve or explicitly force-release stale locks before mutation, then acquire the simple project lock.
3. Re-read targets under the lock and stop on semantic conflict.
4. Apply only approved changes, preserve unknown durable content, and validate relative links and identity again.
5. Attempt Git history when selected; warn on failure. Release the lock.
6. Re-read and reconcile `Index.md`, including Active or Inactive status, without overwriting a competing root edit.

Repair never modifies the source repository or GitHub. Report changed records, removed operational artifacts, history warnings, and unresolved risks.
