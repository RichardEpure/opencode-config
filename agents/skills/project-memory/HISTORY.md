# Memory History

Each project selects exactly one history provider in `Project.md`. History can recover only versions the selected provider retained. It never determines whether local memory is valid.

## Provider selection

During setup, ask neutrally among available providers and include the choice in the preview:

- `git` is available when Git is installed. It uses one repository in the immediate project-memory directory.
- `onedrive` is available only when the resolved memory root is inside the local Personal OneDrive path advertised by `OneDriveConsumer` or `OneDrive`.

Do not initialize Git history for a project that selected OneDrive.

## Routine updates

OneDrive requires no routine action. A verified local write is complete and the OneDrive client owns synchronization.

For Git, retain the project lock while capturing the verified local state:

1. Confirm the Git worktree is the immediate project-memory directory; initialize it during setup when absent.
2. Exclude `/.history/` in `.git/info/exclude`.
3. Inspect status and diff, then stage only canonical memory files.
4. Create `memory: initialize` during setup or `memory: update <summary>` after a later reconciliation. Use command-scoped `Project Memory <project-memory@localhost>` identity only when no usable identity exists.
5. Treat initialization, staging, or commit failure as a warning. Do not roll back local memory or retain the lock because history failed.

Do not amend history automatically. A later successful commit may include an earlier uncommitted memory update.

## Inspecting or restoring history

Use history only when the user asks to inspect or restore an earlier memory version, or current-session evidence cannot safely reconstruct an explicitly requested reversal.

For Git, use `git log`, `git diff`, and `git show` to identify and preview the old bytes without changing the worktree. After the user selects the result, acquire the project lock, revalidate the current file and revision, write the selected bytes locally, reconcile related current-state records, verify, and create a new ordinary memory commit. Never rewrite existing history to represent a restoration.

For OneDrive, follow [ONEDRIVE-HISTORY.md](ONEDRIVE-HISTORY.md) only on this explicit branch. Retrieve and compare the selected version before acquiring the lock. Restoration always writes selected bytes locally and lets the client synchronize; never call a cloud restore endpoint.
