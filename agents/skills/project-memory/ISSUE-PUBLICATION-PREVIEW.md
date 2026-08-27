# Remote Issue Publication Preview

Use this workflow for every batch that creates remote issues and every existing-issue update that replaces a title or body. Metadata-only updates retain the calling workflow's concise chat-preview rules.

## Preview

Show one concise numbered chat summary for the complete batch. For each issue include whether it is a creation or existing issue, its summary, exact title, target repository and visibility, labels, attachment names, parentage, dependencies, and every other outbound field or related remote mutation. Summarize acceptance evidence when relevant. Keep the exact issue body and body excerpts out of the human-facing chat preview.

Create one browser preview for the entire batch:

1. Resolve [the preview helper](scripts/issue-publication-preview.mjs) to an absolute path while retaining the active project as the command working directory; never use `.agents` or the helper directory as the working directory. Run `node <helper-path> workspace`, then `node <helper-path> cleanup-stale`. The first command creates or validates its owner-only marked workspace under OpenCode's OS-temporary directory; the second enumerates only that workspace and removes abandoned helper-owned manifests and previews older than 24 hours.
2. Serialize only the sanitized exact outbound proposal as private JSON directly in the returned workspace using a filename matching `opencode-issue-preview-*.json` and owner-only permissions where the platform supports them. This is a narrow exception to project-memory's root boundary and must contain no private memory context. Use structured JSON serialization rather than shell interpolation. The complete shape is:

```json
{
  "repository": "owner/repository",
  "visibility": "public|private|internal",
  "mutations": [
    {
      "kind": "relationship",
      "references": ["batch:child-key", "batch:parent-key"],
      "fields": { "relationship": "parent" }
    }
  ],
  "issues": [
    {
      "key": "stable-preview-key",
      "summary": "Concise chat summary",
      "title": "Exact outbound title",
      "body": "Exact outbound body",
      "labels": ["label"],
      "attachments": [
        {
          "kind": "file",
          "name": "name",
          "size": 123,
          "sha256": "full lowercase content digest"
        }
      ],
      "parentage": "batch:parent-key or remote:#123 or null",
      "dependencies": ["batch:blocker-key or remote:#122"],
      "fields": { "Other outbound field": "Exact value" }
    }
  ]
}
```

Include every related remote action in `mutations` as an object with a `kind`, every issue reference it uses, and an exact `fields` object, even when it is also represented by an issue field. Use empty arrays or objects when a mutation has no references or extra fields. For a `file` attachment, include its size and full lowercase SHA-256 digest so approval binds the displayed name to the exact bytes. For a `remote` attachment, include its exact safe URL and a stable `contentIdentity` supplied by the tracker.

For relationships between issues in the same batch, use `batch:<key>` references in `parentage`, `dependencies`, and `mutations`. Use `remote:<identity>` for existing remote issues. An existing title or body replacement includes a mutation referencing that remote identity and uses a descriptive issue key such as `issue-123`. The helper rejects undeclared batch keys, and the browser displays every issue key beside its relationships. Generated remote issue numbers are execution results, not proposal changes: create in approved dependency order, map each returned number to its key, and apply only the approved keyed relationships. Verify that mapping after creation.

3. Run `node <helper-path> open <manifest-path>`. The helper makes the manifest owner-only, consumes and deletes it, writes a private self-contained HTML file in a unique validated temp directory, safely renders the exact Markdown bodies, opens the default browser, and returns JSON containing `previewPath` and `previewId`. It uses no network resources. Do not use `--no-launch` outside helper tests.
4. Show the first 12 characters of the returned `previewId` with the chat summary, retain the complete ID for verification, and ask whether that complete batch is okay to publish. Approval covers the chat fields and browser bodies together. If generation or browser launch fails, the helper removes its output; stop without requesting approval or mutating the remote.

## Cleanup And Approval

Keep the HTML file only while the user reviews that proposal. As soon as the user approves, revises, or cancels, run `node <helper-path> cleanup <previewPath>` before any other action and confirm cleanup succeeded; stop on failure. A revision then creates a complete replacement chat and browser preview, including unchanged issues. If a session is interrupted, remove every known manifest and preview before resuming this workflow; `cleanup-stale` bounds undiscovered crash remnants without touching active previews less than 24 hours old.

Approval applies only to the exact previewed batch. Changed issue content, outbound fields, related mutations, or materially changed tracker state requires a new complete preview and approval. Immediately before remote mutation, serialize the final exact outbound proposal to a new private temporary manifest and run `node <helper-path> verify <manifest-path> <approved-previewId>`; the helper consumes that manifest. Proceed only when verification succeeds and current tracker state still matches the approved assumptions. Never create or replace content from a summary alone.
