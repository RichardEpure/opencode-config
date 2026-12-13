---
name: commit
description: Use when the user asks to commit Git changes, plan or split commits, or suggest commit messages.
---

# Commit

## Prepare the plan

Inspect Git status, staged and unstaged diffs, and relevant untracked files. Respect the requested scope, including staged-only requests. If nothing qualifies, say so and stop.

Use one commit per independently meaningful change. Split only when each step makes sense on its own, with prerequisites first. Keep tests and documentation with the behaviour they cover. Assign each intended change exactly once, even when different edits in one file belong to different commits.

Write each message as **one subject line only**. No body, trailers, or attribution. Start with a capitalised imperative verb, use plain language that is jargon free, and omit the final period. Describe the change directly: `Fix login timeout`, not `Fixed login timeout`. Aim for 50 characters and try to stay under 72.

## Show the plan first

Before staging or committing, display a numbered list in execution order, even for one commit. Put the exact message above a fenced, repository-relative tree of every file in that commit. For a repeated path, label the specific edits in parentheses in each tree. Keep those notes out of the message.

1. **Fix login timeout**
   ```text
   ├── src/
   │   ├── config.ts (session timeout)
   │   └── login.ts
   └── tests/
       └── login.test.ts
   ```
2. **Add password reset emails**
   ```text
   └── src/
       ├── config.ts (email settings)
       └── reset.ts
   ```

## Wait for approval

- **Plan or message only:** show the plan and stop.
- **Commit request (default):** ask whether to proceed with the displayed plan and wait. “Commit this” and “commit everything” request a plan for approval. A later confirmation of that plan is enough.
- **Explicit immediate request:** “commit straight away” or “commit without asking” skips the wait for this request only. Still show the plan first.

When another workflow requires approval, include the plan in its review and use that decision instead of asking twice. An immediate commit request cannot waive that workflow's required approvals.

## Execute the approved plan

Before each commit, recheck the remaining changes against the plan. If the user revises the plan or the underlying changes differ, show the revised plan and wait for fresh approval.

Stage only the planned edits, selecting parts of shared files as needed. Preserve unrelated staged and unstaged work. Check the exact diff to be committed, then commit with the displayed subject alone. Verify each resulting diff and full message before continuing. Stop on a mismatch and report what was committed. At the end, report the commit IDs and any remaining changes.
