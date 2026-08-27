# Memory Concurrency

Use one project lock to avoid overlapping writes by compliant primary agents on the same machine. External editors and delayed cross-machine synchronization remain optimistic conflicts, not a distributed-lock guarantee.

The helper is `scripts/memory-lock.mjs` relative to this skill. It supports:

```text
node <helper> status <project-directory>
node <helper> acquire <project-directory> <operation> [affected-path ...]
node <helper> release <project-directory> <token>
node <helper> force-release <project-directory> --yes
```

The lock contains a random ownership token, operation, timestamp, and affected project-relative paths. It never contains intended memory content, credentials, raw host identifiers, or transcripts.

## Reads

Check lock status before reading `Project.md`, `State.md`, or related records. If locked, retry briefly for up to 30 seconds. If it remains locked, report the operation and affected paths and do not read potentially changing memory files. Read-only sessions never acquire or remove a lock.

This detects compliant writers only. When an external editor changes a file, rely on re-reading and exact-context edits rather than assuming the earlier read is current.

## Writes

Hold the lock only for final memory reconciliation, never while performing substantive repository work or waiting for user input.

1. Determine the operation and every currently known affected relative path.
2. Acquire the lock. If another lock exists, report it after the bounded wait rather than deleting it.
3. Re-read every affected memory file and the actual repository outcome. Incorporate compatible newer content. Release before asking about a semantic conflict when no write has begun.
4. Apply focused changes and verify each resulting file. Add newly discovered targets to the reported operation before changing them; reacquire with the complete path list when practical.
5. For Git-backed memory, attempt routine history while retaining the lock. A Git failure is a warning and does not invalidate local memory.
6. Release with the returned ownership token. A no-op performs no history action.

If a write fails before any canonical file changes, release normally. If it fails after a partial memory change, leave the lock in place and report its affected paths and the files actually changed. Do not guess recovery from the lock contents.

## Stale locks

Never remove a lock automatically. Inspect its status and affected files, confirm no other agent is writing, and explain any partial state. After explicit user approval, run `force-release --yes`; report the removed lock contents and re-read the affected files before attempting another write.

## Boundaries

- Subagents return findings and proposed updates; they do not acquire the lock or edit canonical memory.
- Setup and repair use the same project lock. Root `Index.md` has no lock: re-read it immediately before a focused update and stop on an incompatible change.
- Issue workflows wait for user approval without a lock, then acquire it for final remote revalidation, mutation, and local reconciliation.
- OneDrive may synchronize the lock file, but it does not make the lock cross-machine safe.
