# Memory Concurrency

This contract coordinates multiple compliant OpenCode primary agents that use the same project memory on the same machine. Subagents may read memory and return proposals, but never acquire a write lock or mutate canonical memory. External editors do not participate in the lock; reconcile their changes optimistically as described below. Other machines are detected when visible but are outside the serialization guarantee.

## Operational state

Keep coordination artifacts in the immediate project-memory directory:

```text
.history/
  coordination.json
  locks/
    <host-id>.lock
```

They are adapter metadata, not memory. Never link, migrate, or quote them as project knowledge. Exclude the complete `.history/` directory from Git history; OneDrive may synchronize it normally. Store no intended Markdown, patch, transcript, hostname, raw machine identifier, access or refresh token, credential, or raw error output.

Derive `host-id` as a SHA-256 hash of a stable host-provided machine name, truncated to 32 lowercase hexadecimal characters. Read it from the process environment rather than another filesystem location and never persist its source value. A collision conservatively blocks as apparent same-host activity.

`coordination.json` has this idle shape:

```json
{
  "version": 1,
  "memoryId": "00000000-0000-0000-0000-000000000000",
  "generation": 0,
  "phase": "idle",
  "operation": null
}
```

Valid phases are:

- `idle`: local canonical memory is complete and readable.
- `applying`: a local multi-file reconciliation may be incomplete. Readers and unrelated writers must wait or recover it.

An absent file on an existing active project means generation zero and `idle`. Create it lazily under the write lock before that project's next mutation. Treat an unrecognized phase as erroneous adapter metadata: use `idle` and let the next writable primary atomically replace the file with the standard idle shape. A malformed file, unsupported version, mismatched `memoryId`, or state contradicted by actual local files remains a blocking integrity failure.

Write coordination transitions through `.history/coordination.<operation-id>.tmp` and atomically replace the canonical file. `operation` may contain only an operation UUID, kind, originating host ID, `OPENCODE_PID`, process creation time, an opaque host-provided session ID when available, start time, repository revision, affected relative paths, and before or observed SHA-256 hashes. These fields diagnose local reconciliation; they never authorize another session to invent missing content.

## Stable reads

Read memory without taking a lock:

1. Read `coordination.json` under the operational-state rules above. If phase is `applying`, wait with the contention policy below; a read-only agent reports unresolved recovery rather than mutating it.
2. Read the relevant memory files once.
3. Read `coordination.json` again. Accept the snapshot only when generation is unchanged and phase is not `applying`; otherwise retry from step 1.

Keep successful checks and one quick retry silent. This protocol detects compliant agent writes. It does not promise a multi-file snapshot while an external editor is actively saving files.

## Project write lock

Before acquisition, inspect the immediate `locks/` entries and stop on a visible foreign-host lock. Acquire `.history/locks/<host-id>.lock` with a platform-native exclusive-create operation; a check followed by an ordinary write is not atomic and is insufficient. In that exclusive handle, write and flush JSON containing version, `memoryId`, a random ownership token, host ID, `OPENCODE_PID`, process creation time, acquisition time, and operation kind before any canonical operation. Briefly retry a newly created incomplete lock; a settled malformed lock is a blocking integrity failure. If stable process identity is unavailable, allow locking but prohibit automatic stale recovery.

When the same-host lock exists, poll with randomized backoff for up to two minutes. Atomic acquisition chooses the next owner; there is no FIFO queue. Keep ordinary contention silent unless it becomes a material delay. On timeout, preserve and report the exact pending reconciliation instead of writing concurrently.

Automatically remove a same-host stale lock only when the recorded PID is absent or its process creation time differs. When that process is still alive, require the user to close it first and verify it is gone before removing the lock. Never remove a foreign-host lock automatically. Known foreign activity or ambiguous or conflicting local canonical files block mutation; an undetectable offline multi-machine conflict remains a reported residual risk when later discovered.

Only the matching ownership token may transition coordination state, mutate canonical memory, attempt provider history, or release the lock. Re-read the lock immediately before each of those stages. Release it by deleting only a file whose token still matches. Do not hold it while waiting for user input: release directly when no local write began; leave phase `applying` before release when local reconciliation is incomplete.

## Reconciliation transaction

Hold the project lock only for final reconciliation, not for substantive repository work:

1. Acquire the lock, then re-read actual repository outcomes, coordination state, and every affected memory record. Discard stale prepared edits.
2. Reconcile compatible newer content. Ask the user about contradictory decisions, competing status claims, or ambiguous intent after releasing the lock.
3. Before the first canonical mutation, atomically set phase to `applying` and register all known affected paths and their before hashes. Register any newly discovered target before editing it. Duplicate no intended content.
4. Apply focused exact-context changes. If an external editor changes a target, re-read and merge compatible changes; ask about semantic conflicts. Verify every resulting local file and record observed hashes.
5. When local reconciliation is complete, increment generation exactly once. For Git-backed memory, attempt best-effort history capture from [the history contract](HISTORY.md) while retaining the lock. A history failure is reported as a warning and does not change local completion.
6. Atomically set phase to `idle`, clear operation state, and release. A no-op does not increment generation or attempt a commit.

If a local write fails partway, keep or restore phase `applying`, release before asking the user, and report the affected paths. Only the originating session may retry automatically using its conversation context after reacquiring and revalidating the lock. Another primary agent detects and reports the incomplete operation; it may reconstruct the desired current truth only after explicit user authorization. Never infer missing content from hashes.

Provider authentication, network availability, OneDrive synchronization, and Git history never affect coordination state. OneDrive is not consulted during routine reconciliation. Git failures are warnings; do not persist history debt or block a later writer because history capture failed.

## Workflow boundaries

- Ordinary reconciliation, decision allocation, issue record changes, restoration, and project-scoped repair use this project lock.
- GitHub issue synchronization performs investigation and obtains user decisions without the lock. Immediately before remote mutation, acquire it, revalidate local and remote baselines, and retain it through remote mutation and local reconciliation. Never retry a successful remote mutation because a later local or Git-history step failed.
- Setup acquires the candidate project lock after the target directory is established and retains it through local activation. Root `Index.md` and provider metadata use immediate re-read and optimistic conflict detection rather than a root lock.
- Repair operations that touch root metadata use the same optimistic checks. Acquire the project lock for every project-scoped mutation.
- An approved repair spanning multiple project memories acquires every lock in ascending `memoryId`, with canonical path as a tie-breaker, before re-reading or mutating any of them. Release in reverse order. A timeout leaves all projects unchanged.

The agent lock does not govern external editors. Never knowingly overwrite their changes: use exact-context edits, verify after writing, incorporate compatible changes, and ask the user when intent conflicts. A save in the final check-to-write interval can still race; post-write verification and the next reconciliation provide eventual detection rather than strict serialization.
