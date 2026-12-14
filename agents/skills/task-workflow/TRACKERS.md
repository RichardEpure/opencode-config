# Tracker Adapters

Support GitHub and matching active external project memory. Active `Project.md` owns tracker provider and authority; repository tracker documentation may refine public shape and contribution policy without changing that storage choice. Keep version-control integration independent from tracker storage.

Resolve tracker authority before reading or mutating issues. When active project memory has `tracker`, use its `local`, `local-first-github`, or `github-primary` mode. Active memory without `tracker` has issue tracking disabled. When no configured tracker exists, stop without creating `.scratch` or other repository-local workflow documentation.

## Recover the hierarchy

Resolve roles from approved relationships and durable coordination. An umbrella's immediate children and a superseded source's replacements are integration parents. Each integration parent's approved children are tasks. Check approval, publication and handoff evidence before treating a childless parent as needing decomposition. Ask when the available evidence leaves the role ambiguous.

For a status tree, follow parent links from the selected issue to the highest enclosing umbrella or independent parent. Enumerate all descendants, including closed issues and archived local records. Keep replacement parents as independent roots when listing a superseded source. Follow blocker links separately to verify dependencies across branches of the tree. Report any inaccessible part of the hierarchy as unverified.

For a parent handed back for standalone implementation, reuse an existing durable decision or, with explicit approval, record the decision in external coordination or an ordinary issue comment. Keep the parent linked and verify its destination result or external evidence and closure before counting it complete.

## GitHub

Use `gh` for all GitHub operations. Resolve the repository from a verified remote or explicit URL; never infer it from a directory name. Confirm authentication. Resolve a numeric source as an issue rather than a PR.

For newly drafted substantive public comments, use [Humanizer](../humanizer/SKILL.md) before preview. Preserve the agreed facts and scope. Reuse existing and approved text verbatim.

Use native parent and dependency relationships when they reflect the approved disposition:

```text
gh issue create --parent <parent> --blocked-by <numbers>
```

Create blockers before dependants so blocker numbers exist. An umbrella owns integration-parent sub-issues; an integration parent owns task sub-issues. Independent parents replacing a superseded source have no parent relationship to that source. If the installed CLI lacks required fields, use the host API. If the host cannot represent a complete durable graph natively, use approved ordinary cross-reference comments plus active external tracker records; stop when neither can preserve the graph without polluting issue bodies.

### Complete enumeration

Enumerate the complete hierarchy and dependency graph through paginated native or API queries. Include open and closed children and follow every pagination cursor. Never treat default-limited issue-list output, search results, or the first visible page as complete. For every issue fetch current state, assignment or configured status, parent identity, blockers, blocking relationships, and material timestamps.

For every repository-changing task, enumerate all candidate PRs through issue timeline references and explicit PR queries. Fetch each candidate's repository, state, draft state, target base, head branch and revision, mergeability, review decision, merged revision and time, all reported checks, and which checks are required. A closed issue, branch-name match, reference, or auto-close event is not merge evidence. Completion requires the task result to be reachable from the current required integration base for integration-branch delivery or from the destination after stack merge for linear-stack delivery.

For provisional readiness, select exactly one incomplete blocker and apply every qualifying-PR condition in [CONTRACT.md](CONTRACT.md). Treat unknown mergeability or a non-successful aggregate check state as not green, including failures from checks that are visible but not required. Verify that the blocker head is a durable same-repository branch, that draft PRs and base retargeting are supported, that branch protections permit the approved dependent-branch force-with-lease transition, and that branch cleanup can preserve the blocker until transition. Query all open PRs whose base is that branch before provisional start, blocker update, blocker completion, retargeting, or cleanup. Paginated host results define a blocker-transition batch; never limit it to caller-supplied PRs. Reconcile each PR with the dependency graph and selected task PR, and classify unrelated, ambiguous, duplicate, or invalid candidates separately. Each sibling dependent draft must have its own head branch and task identity while sharing only the blocker branch as its temporary base. A provisional draft is never merge evidence and never makes its task complete.

For linear-stack delivery, use only the official `github/gh-stack` extension and [STACKS.md](STACKS.md). Verify its identity and availability with `gh extension list` and current command help; never install it without explicit approval. Enumerate the GitHub stack object, bottom-to-top PR order, head and base branches, stack number, destination trunk, checks, mergeability, review state, and queue state through `gh stack view --json` plus paginated PR or API queries where needed. GitHub stack state is authoritative after the second PR forms it; the lone bottom PR is a verified precursor, not yet a GitHub stack. Plain branch ancestry or a chain of manually based PRs does not prove approved stack membership.

`gh stack submit`, `gh stack link`, `gh stack push`, `gh stack sync`, `gh stack modify`, `gh stack unstack`, and `gh stack merge` can mutate multiple branches, PRs, or stack records. Apply the exact batch preview, revalidation, partial-success inventory, and never-retry rules in [STACKS.md](STACKS.md). `gh stack merge` remains prohibited without explicit current merge authority.

For every integration-branch code parent, likewise enumerate every candidate parent PR or local merge. For every linear-stack parent, enumerate the complete GitHub stack and aggregate top-branch result. Completion requires the accepted integration or stack result to reach the intended destination, required checks to apply to that result, and the parent contract to pass aggregate verification. Follow pagination for PR and timeline queries at both levels.

Assignment to the authenticated user is a visible in-progress signal, not an ownership mutex. A human selects the task for a session. A named task with an existing assignment, branch, worktree, or PR requires an intentional-resume check. One blocker-transition preparation prompt may confirm intentional reuse of every displayed branch and workspace in its exact batch.

Create no labels, issue types, project fields, milestones, or board statuses unless repository or project policy defines them. When configured, use those states without replacing native blocker and merge verification.

Before every mutation, re-fetch the issue, source or parent, complete relevant relationships, all candidate PRs, compared branch heads, approved delivery topology, and repository visibility. Stop or re-preview when current state contradicts the proposed mutation. Check for existing branches and PRs before creating them. For a blocker-transition batch, shared integration movement invalidates the batch while a candidate-specific mismatch excludes only that dependant. For a stack mutation, a lower-layer mismatch invalidates its complete suffix. On partial batch failure, inventory successful writes before retrying, preserve successful independent entries, and never retry a successful remote mutation. Never delete a blocker or stack branch while an open PR still uses it as a base; cleanup waits until every such PR is merged, retargeted, or closed.

Task PRs to integration branches and task PRs in linear stacks do not close linked issues automatically. Reference the task without a closing keyword, then verify the required integration or destination merge and close it explicitly. A provisional dependent PR is draft-only, targets the blocker branch temporarily, names the blocker naturally, and never uses a closing keyword. An integration-branch parent PR targeting the default branch may close the integration parent through repository-approved keywords; a linear-stack parent has no parent PR and completes manually after aggregate verification. Avoid boilerplate completion comments when PR and issue timelines already carry the evidence.

## External project memory

Follow the active `project-memory` skill and its [issue workflow](../project-memory/ISSUE-WORKFLOW.md) for tracker authority, local IDs, records and reconciliation. Keep local tracking in the external project directory. Add only the coordination fields this workflow needs to the standard issue frontmatter:

```yaml
task-role: umbrella | integration-parent | task
parent-local-id: L-0001
delivery-topology: integration-branch | linear-stack
stack-trunk: main
stack-number: 7
blocked-by-local-ids:
  - L-0002
result-kind: code | repository-evidence | external-evidence
provisional-blocker-local-id: L-0002
provisional-blocker-pr-url: https://github.com/owner/repo/pull/123
provisional-base-branch: task/2-blocker
provisional-base-head: <full commit id>
resolution: completed | superseded | cancelled
superseded-by-local-ids:
  - L-0003
```

Set `delivery-topology` when a repository-changing parent's task graph is approved. Until then, retain its role, parentage and blockers without delivery fields. Put `stack-trunk` only on a linear-stack parent, add `stack-number` only after GitHub creates its stack object, and omit stack fields for integration-branch and evidence-only work. Derive stack order from approved blocker edges and verified GitHub stack state. Omit other inapplicable fields and remove provisional fields per dependant only after its successful retargeting to integration; preserve them for failed, skipped, or partial transitions.

Use project-memory statuses `idea`, `draft`, `ready`, `in-progress`, `blocked`, and `done`. Derive provisional and stack availability from blockers and live PR state. Keep the corresponding labels in the status tree only. A started provisional or stack task may remain `in-progress` while its topology keeps it non-mergeable. A superseded source becomes `done` only after every replacement exists and is verified, with `resolution: superseded` recording why it ended.

Use one [workstream](../project-memory/MEMORY-FORMAT.md#workstreams) per active integration parent at `Work/<parent-slug>.md`. Link the parent, relevant specifications, decisions and tasks. Record the destination, blockers and next action. An umbrella workstream links its parents and keeps only aggregate blockers and next action.

During writable operations, keep the following coordination evidence in the parent workstream as it becomes available:

- The approved standalone handoff or delivery choice, with a link to any existing approval record.
- For an integration branch, its name, the destination revision at creation, the last explicitly reconciled destination revision and the current integration head.
- For a linear stack, the approved task order and a link to the parent issue's stack details.
- By task ID, the selected PR URL, any locally recorded acceptance and its exact head, and the verified outcome and next recovery step for a partial operation.

Recheck these records against the tracker and delivery evidence on resume. Compute the [status tree](STATUS.md) from current evidence at display time. Preserve handoff and verification links when archiving completed work.

Use the [memory write procedure](../project-memory/ISSUE-WORKFLOW.md#apply-approved-changes) for the approved decomposition batch. Create native relationships from external metadata; GitHub owns those relationships after publication. Apply the same lock, per-item reconciliation and recovery rules to approved blocker-transition and stack-publication batches.

For local-only task completion, change status to `done` only after verified integration merge, verified linear-stack delivery to the destination, repository-backed evidence on the required base, or verified external evidence. Archive completed or superseded issues under the project lock with their final outcome and durable links intact.
