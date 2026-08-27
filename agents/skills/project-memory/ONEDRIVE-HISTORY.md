# OneDrive History

Use this workflow only for an explicit request to inspect or restore physical memory history when `Project.md` selects `history: onedrive`.

## Boundary and authorization

Take the trusted memory root from the host reference and derive the target from the active project's validated relative path. Require the root to be under the resolved Personal OneDrive directory from `OneDriveConsumer` or `OneDrive`. Reject `..` and filesystem links that leave the project.

Use the maintained `Microsoft.Graph.Authentication` PowerShell module and delegated `Files.Read` only. If the module is absent, ask before installing it. If authentication is needed, explain the read-only scope and use device authentication:

```powershell
Install-Module Microsoft.Graph.Authentication -Scope CurrentUser
Connect-MgGraph -Scopes "Files.Read" -TenantId consumers -ContextScope CurrentUser -UseDeviceCode -NoWelcome
```

Never request, print, or store tokens. Confirm `/me/drive` is Personal OneDrive and that the configured memory-root path exists in that drive. Do not enumerate unrelated drive content or accept a user-supplied drive or item ID.

## Scoped requests

Resolve the existing item from the URL-encoded OneDrive-relative path, then use only:

```text
GET /v1.0/me/drive
GET /v1.0/me/drive/root:/{path}
GET /v1.0/me/drive/items/{item-id}/content
GET /v1.0/me/drive/items/{item-id}/versions
GET /v1.0/me/drive/items/{item-id}/versions/{version-id}/content
```

A deleted item cannot be resolved safely by path; direct the user to OneDrive's recycle-bin UI.

## Inspection and restoration

1. List available versions for the validated file and identify the requested point in time.
2. Retrieve selected bytes into process memory or an owner-only temporary file, then diff them against the current local file.
3. If current cloud and local bytes differ, explain that visible history may not include the latest local state and ask whether to wait or continue.
4. After the exact version is selected, acquire the project lock and re-read current local bytes.
5. Write the selected bytes locally, reconcile related memory records, verify, and release. OneDrive synchronizes the result normally.

Report unavailable versions without changing local memory.
