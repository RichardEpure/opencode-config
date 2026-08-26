# Memory History

History protects external-memory files when the selected provider makes a version available. It is best-effort and never determines whether local canonical memory is complete or readable.

## Provider selection

Select one provider from the configured memory root supplied by the host adapter:

- `onedrive`: on Windows, the resolved root is under the local Personal OneDrive root advertised by `OneDriveConsumer` or `OneDrive`. Let the local client synchronize changes over time and consult Microsoft Graph only for an explicit physical-history request.
- `git`: the root is not under a verified OneDrive root. Use one dedicated Git repository per project-memory directory and attempt a local commit after each successful write.

Never initialize Git metadata inside a verified OneDrive root.

## Routine history

Routine setup, reconciliation, repair, and issue workflows never authenticate to Graph, inspect OneDrive, poll synchronization, resolve cloud hashes, or report synchronization status. A verified local OneDrive write is complete; the client owns eventual synchronization.

For Git, retain the project lock while attempting history capture so a successful commit represents the verified local state. Ensure the repository worktree is exactly the immediate project-memory directory, initialize it when absent, set `core.autocrlf=false`, and exclude `/.history/` through `.git/info/exclude`. Use repository-local `Project Memory <project-memory@localhost>` identity only when no usable identity exists. Stage the canonical project-memory files and create `memory: checkpoint` when content changed.

Git initialization, staging, or commit failure is a warning, not incomplete memory state. Report the failed command and concise error classification, make no destructive repository change, and let coordination finish `idle`. A later successful commit may include changes that an earlier failed commit did not capture; the missing intermediate revision is not recoverable from Git.

During setup, activate and verify local memory first, then attempt `memory: initialize` for Git. Setup remains complete if that attempt fails.

## Physical history boundary

Use physical history only when current-session evidence and actual repository state cannot reconstruct the requested memory safely. A direct request to inspect or restore an earlier memory-file version authorizes the scoped history lookup. If an ordinary reversal unexpectedly requires OneDrive history, explain why and obtain permission before accessing Graph.

Before every physical-history operation:

1. Take the trusted memory root from the host adapter, never from user-supplied command arguments.
2. Canonicalize the target and require it to be the root or a descendant using platform-native path comparison.
3. Reject `..`, a filesystem link that leaves the root, and any cloud path not derived from the validated local target.
4. Limit content access to the active project's immediate project-memory directory. Read root `.history/provider.json` only to validate or establish the drive binding.

Never browse, search, enumerate, or restore another OneDrive location. Resolve an existing cloud item from its validated root-relative path. A deleted item cannot be resolved safely by path; direct the user to OneDrive's recycle-bin UI rather than enumerating the drive or accepting an item ID.

## OneDrive history access

Use the maintained `Microsoft.Graph.Authentication` PowerShell module and Microsoft Graph v1.0 REST API directly. The deprecated `mgc` CLI is not part of this workflow. These read operations require the least-privileged delegated `Files.Read` scope:

```powershell
Install-Module Microsoft.Graph.Authentication -Scope CurrentUser
Connect-MgGraph -Scopes "Files.Read" -TenantId consumers -ContextScope CurrentUser -UseDeviceCode -NoWelcome
```

Check authentication only after a physical-history request:

1. Import `Microsoft.Graph.Authentication`. If the current process has a context that can satisfy `Files.Read`, validate it with the scoped memory-root requests below.
2. A fresh process can have an empty `Get-MgContext` even when the `CurrentUser` cache is usable. When no verified process context exists, run a bounded, non-visible child process that connects with the exact command above and validates `/me/drive` and the configured memory-root folder in that process. A valid cached token completes without interaction.
3. Every later process that calls Graph must connect and perform its requests in the same process. A verified cache makes the connection silent.
4. Accept the context only when `/me/drive` is Personal OneDrive, the configured memory-root folder resolves, and an existing `provider.json` drive ID matches. When no binding exists, record the absent-file fingerprint and ask the user to confirm that the authenticated account backs the local Personal OneDrive root. Immediately before writing, re-read `provider.json`; stop if its fingerprint changed. Persist the drive ID and drive type without the account name through a temporary file and atomic replace, then re-read and verify it.
5. Classify a device-code challenge or an explicit OAuth interaction error as requiring authentication. Classify a drive mismatch as requiring an approved account switch. Treat a missing root as a provider error and network, throttling, service, or unclassified timeout failures as indeterminate. Ask before clearing a corrupt local authentication cache.
6. Only after interaction is proven necessary, explain the `Files.Read` scope and request device authentication in a visible PowerShell window. Re-run scoped validation afterward.

Do not request, print, copy, or store access or refresh tokens in memory. Never infer that authentication is absent from `Get-MgContext` alone.

Map the canonical local target to the Personal OneDrive path by removing the canonical `OneDriveConsumer` or `OneDrive` prefix and URL-encoding each segment. Call Graph only through these scoped requests:

```text
GET /v1.0/me/drive
GET /v1.0/me/drive/root:/{path}
GET /v1.0/me/drive/items/{item-id}/content
GET /v1.0/me/drive/items/{item-id}/versions
GET /v1.0/me/drive/items/{item-id}/versions/{version-id}/content
```

## Recovery

Natural language is the interface. Prefer the conversation, current diff, and executable state before physical history. If the requested content cannot be reconstructed safely:

1. Resolve each existing affected file from its validated path and list its revisions.
2. Retrieve the selected revision into process memory or a temporary location under the active project's `.history/`; never use another location in the vault. Diff it against the current local file.
3. For OneDrive, compare current cloud and local content. When they differ, explain that the visible history has not converged with local state and resolve whether to wait or use the selected visible revision before locking.
4. Resolve ambiguity about the target version or affected files. A clear request that identifies the historical outcome authorizes the matching local restore.
5. Acquire the project lock, then re-read the current local file and selected revision. Stop if either changed.
6. Register phase `applying`, atomically write the selected historical bytes locally, and reconcile linked current-state records. Never invoke a cloud restore endpoint.
7. Verify every resulting local file and increment generation once. For Git, attempt a new `memory: checkpoint` commit and report any failure as a warning. Atomically set phase to `idle`, release the lock, and let OneDrive synchronize restored local state without checking it.

Physical history can recover only revisions that the provider actually retained. Report an unavailable revision plainly without changing coordination state.
