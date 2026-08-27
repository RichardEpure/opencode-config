---
name: repair-memory
description: Explicitly diagnose and repair external project-memory identity, paths, directory names, links, index entries, stale locks, or schema. Use only when the user asks to repair, relocate, rename, migrate, or reconcile project memory.
---

# Repair Memory

Use the host-advertised root directly. Repair is explicit, previewed, and non-destructive. It may inspect immediate project metadata that ordinary activation cannot use. Run writes only as the primary agent.

Read the shared [memory format](../project-memory/MEMORY-FORMAT.md), [concurrency](../project-memory/CONCURRENCY.md), and [history](../project-memory/HISTORY.md).

## Diagnose

Collect current project path, repository name, Git common directory, normalized identity remote, and owner when available. Compare the likely directories, root `Index.md`, and immediate `Project.md` metadata. Account for moves, worktrees, clone choices, basename collisions, inactive registrations, broken links, synchronization conflicts, stale locks, and schema version.

## Preview

Show exact metadata, path, directory, link, index, archive, lock, and schema changes. Separate unambiguous repairs from choices. Preserve `memory-id` for the same logical project. Never merge, separate, discard, activate, or force-release memory without explicit approval.

For version 1 to version 2 migration:

- preserve `memory-id`, repository name, paths, Git common directories, identity remote, charter, and durable records
- remove `setup-complete`, `identity-remote-name`, and the informational `remotes` list
- ask neutrally for the `history` provider
- retain tracker configuration when still wanted; otherwise omit it
- initialize `tracker.next-local-id` to one more than the highest existing local issue ID
- create `Archive/Work/` and reconcile completed workstreams as `Brief.md` plus `Outcome.md`
- inspect old coordination and lock artifacts; remove them only after confirming no write is active
- write `memory-version: 2` last and preserve `active` or `inactive` status; only an explicitly approved activation changes an inactive project to active

Version 1 never upgrades during ordinary access.

## Apply

1. Re-read all affected files and destinations.
2. Resolve or explicitly force-release stale locks before mutation, then acquire the simple project lock.
3. Re-read targets under the lock and stop on semantic conflict.
4. Apply only approved changes, preserve unknown durable content, and validate relative links and identity again.
5. Attempt Git history when selected; warn on failure. Release the lock.
6. Re-read and reconcile `Index.md`, including Active or Inactive status, without overwriting a competing root edit.

Repair never modifies the source repository or GitHub. Report changed records, removed operational artifacts, history warnings, and unresolved risks.
