# Set the scope

Infer the target, comparison, requested concerns and decision from the request and conversation. Ask one narrow question only if plausible interpretations would materially change the review. A request to review a subsystem does not require a branch or diff.

## Pin the target

| Request | Evidence to review |
| --- | --- |
| PR or branch | Resolve the repository, actual target and head revisions. Review the complete change from their merge base to the head. For a stack, use the immediate base unless asked for the aggregate. Exclude unrelated local edits. |
| Commit or explicit range | Honour the requested endpoints and comparison semantics. For a single ordinary commit compare to its parent. Resolve the intended parent for a merge. |
| Staged | Compare the index with `HEAD` (`git diff --cached`). Read staged contents with `git show :path` when the working copy differs. |
| Unstaged | Compare the working tree with the index (`git diff`). Check relevant untracked files unless the request is tracked-only. |
| All working changes | Inspect staged, unstaged and untracked changes. Judge the combined result against `HEAD`, accounting for edits that cancel one another. |
| File, subsystem or codebase | Review the specified snapshot as it stands, including existing problems. Map entry points, principal workflows, ownership boundaries and shared dependencies. |
| Re-review | Recover prior IDs and the last reviewed state. Verify each requested fix against its original trigger and check for new consequences. Use the full original boundary for a full re-review. |

Apply a requested focus, such as accessibility or performance, across the chosen scope. Inspect dependencies as needed without expanding the subject of the report.

For Git changes, check the complete file list, including renames, deletions and relevant configuration, generated interfaces and tests. `git status --short --untracked-files=all` identifies files a normal diff omits. Read the actual before and after versions, e.g. `git show <revision>:<path>`. Use the empty tree for an initial commit. Check for truncated patches and paginated results.

Use the host's read-only view or available Git objects for a remote review. Never substitute the local checkout for a different head. If the requested snapshot is unavailable, obtain the missing material or state exactly what can be reviewed.

## Map the behaviour

1. Find the relevant issue, acceptance criteria, repository instructions, domain language, decisions, supported versions, tests and any additional project context already available to the session. Distinguish explicit requirements from inferred conventions. Check whether a change intentionally replaces an old contract.
2. Trace both directions: inputs and callers into the implementation, then outputs, side effects and failure paths into consumers. Include unchanged readers, writers, stored data, older supported clients and deployment combinations where relevant.
3. For each material behaviour record the expected outcome and source, affected paths, plausible failure conditions and cost of failure. Mark unknowns. Prioritise irreversible effects, broad reach and hard-to-detect failures.

For a change review, require a link to what the change introduces, worsens, makes reachable or was explicitly required to resolve. A newly broken unchanged caller counts. An unrelated old bug in a touched file does not.

Give every reviewer the scope, snapshot identifiers and source locations. Use the risk map to direct specialist work and check coverage. Let the generalists derive their own failure scenarios.

For live work, retain enough information to detect changed content, including untracked files. Before reporting, recheck the target and relevant evidence. If they moved, repeat affected work on a consistent snapshot or qualify the result with the actual revision reviewed.
