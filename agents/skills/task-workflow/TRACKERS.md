# Tracker Adapters

Support GitHub and matching active external project memory. Active `Project.md` owns tracker provider and authority; repository tracker documentation may refine public shape and contribution policy without changing that storage choice. Keep version-control integration independent from tracker storage.

Resolve tracker authority before reading or mutating issues. When active project memory has `tracker`, use its `local`, `local-first-github`, or `github-primary` mode. Active memory without `tracker` has issue tracking disabled. When no configured tracker exists, stop without creating `.scratch` or other repository-local workflow documentation.

## GitHub

Use `gh` for all GitHub operations. Resolve the repository from a verified remote or explicit URL; never infer it from a directory name. Confirm authentication and visibility before publication. Resolve a numeric source as an issue rather than a PR.

### Automated local runs

An automated run may fetch repository and tracker state throughout execution but makes no GitHub mutation until the human selects the final publication operation. The sole exception is normal completion of one named external-evidence task after its evidence is accepted and the exact closure is explicitly authorised; this leaves automation refs and repository state untouched. Open issues, assignments, and project status therefore do not represent local worker ownership. The primary owns local coordination through the private run ref, deterministic branches and worktrees, and verified Git ancestry. Subagents never write tracker or project-memory state.

Inside the run, treat an accepted task as `locally integrated` only when its reviewed commits are reachable from the private run ref's current integration head and its required local checks pass. This state may satisfy blocker edges for later local work even though the GitHub issue remains open. Re-fetch the complete graph between frontiers; a material issue-body, relationship, topology, or selected-artifact change blocks the affected subgraph for replanning.

After aggregate verification, one explicit publication approval may push the exact integration head, create or update the single verified ready-for-review parent PR against the verified destination, add natural references to every task, and close tasks only after the remote integration branch contains their verified commits and all applicable required remote checks succeed. Perform those writes in that order. Pending or failed checks leave tasks open. Inventory partial success and never retry a successful write. The parent remains open until its result reaches the destination.

If the human instead lands the integration branch only into a local destination, make no GitHub mutation and leave every remote issue open. A later completion operation verifies the remote result before closure.

Before drafting, inspect `.github/ISSUE_TEMPLATE/`, issue forms, contribution documentation, PR templates, and representative maintained issues. Follow their natural structure. When no useful convention exists, use a short problem/outcome description and only the acceptance detail needed to remove ambiguity. Do not add workflow manifests or mandatory coordination headings to issue bodies. Public issue comments use natural issue and branch references and omit commit SHAs.

Use native parent and dependency relationships when they reflect the approved disposition:

```text
gh issue create --parent <parent> --blocked-by <numbers>
```

Create blockers before dependants so blocker numbers exist. An umbrella owns integration-parent sub-issues; an integration parent owns task sub-issues. Independent parents replacing a superseded source have no parent relationship to that source. If the installed CLI lacks required fields, use the host API. If the host cannot represent a complete durable graph natively, use approved ordinary cross-reference comments plus active external tracker records; stop when neither can preserve the graph without polluting issue bodies.

### Complete enumeration

Enumerate the complete hierarchy and dependency graph through paginated native or API queries. Include open and closed children and follow every pagination cursor. Never treat default-limited issue-list output, search results, or the first visible page as complete. For every issue fetch current state, assignment or configured status, parent identity, blockers, blocking relationships, and material timestamps.

For every repository-changing task, enumerate all candidate PRs through issue timeline references and explicit PR queries. Fetch each candidate's repository, state, draft state, target base, head branch and revision, mergeability, review decision, merged revision and time, all reported checks, and which checks are required. Persist the selected task PR URL in active external memory when available. A closed issue, branch-name match, reference, or auto-close event is not merge evidence. Completion requires the task result to be reachable from the current required integration base for integration-branch delivery or from the destination after stack merge for linear-stack delivery.

For provisional readiness, select exactly one incomplete blocker and apply every qualifying-PR condition in [CONTRACT.md](CONTRACT.md). Treat unknown mergeability or a non-successful aggregate check state as not green, including failures from checks that are visible but not required. Verify that the blocker head is a durable same-repository branch, that draft PRs and base retargeting are supported, that branch protections permit the approved dependent-branch force-with-lease transition, and that branch cleanup can preserve the blocker until transition. Query all open PRs whose base is that branch before provisional start, blocker update, blocker completion, retargeting, or cleanup. Paginated host results define a blocker-transition batch; never limit it to caller-supplied PRs. Reconcile each PR with the dependency graph and selected task PR, and classify unrelated, ambiguous, duplicate, or invalid candidates separately. Each sibling dependent draft must have its own head branch and task identity while sharing only the blocker branch as its temporary base. A provisional draft is never merge evidence and never makes its task complete.

For linear-stack delivery, use only the official `github/gh-stack` extension and [STACKS.md](STACKS.md). Verify its identity and availability with `gh extension list` and current command help; never install it without explicit approval. Enumerate the GitHub stack object, bottom-to-top PR order, head and base branches, stack number, destination trunk, checks, mergeability, review state, and queue state through `gh stack view --json` plus paginated PR or API queries where needed. GitHub stack state is authoritative after the second PR forms it; the lone bottom PR is a verified precursor, not yet a GitHub stack. Plain branch ancestry or a chain of manually based PRs does not prove approved stack membership.

`gh stack submit`, `gh stack link`, `gh stack push`, `gh stack sync`, `gh stack modify`, `gh stack unstack`, and `gh stack merge` can mutate multiple branches, PRs, or stack records. Apply the exact batch preview, revalidation, partial-success inventory, and never-retry rules in [STACKS.md](STACKS.md). `gh stack merge` remains prohibited without explicit current merge authority.

For every integration-branch code parent, likewise enumerate every candidate parent PR or local merge. For every linear-stack parent, enumerate the complete GitHub stack and aggregate top-branch result. Completion requires the accepted integration or stack result to reach the intended destination, required checks to apply to that result, and the parent contract to pass aggregate verification. Follow pagination for PR and timeline queries at both levels.

Assignment to the authenticated user is a visible in-progress signal, not an ownership mutex. A human selects the task for a session. A named task with an existing assignment, branch, worktree, or PR requires an intentional-resume check. One blocker-transition preparation prompt may confirm intentional reuse of every displayed branch and workspace in its exact batch.

Create no labels, issue types, project fields, milestones, or board statuses unless repository or project policy defines them. When configured, use those states without replacing native blocker and merge verification.

Before every mutation, re-fetch the issue, source or parent, complete relevant relationships, all candidate PRs, compared branch heads, approved delivery topology, and repository visibility. Stop or re-preview when current state contradicts the proposed mutation. Search for credible duplicates before creation. For a blocker-transition batch, shared integration movement invalidates the batch while a candidate-specific mismatch excludes only that dependant. For a stack mutation, a lower-layer mismatch invalidates its complete suffix. On partial batch failure, inventory successful writes before retrying, preserve successful independent entries, and never retry a successful remote mutation. Never delete a blocker or stack branch while an open PR still uses it as a base; cleanup waits until every such PR is merged, retargeted, or closed.

Task PRs to integration branches and task PRs in linear stacks do not close linked issues automatically. Reference the task without a closing keyword, then verify the required integration or destination merge and close it explicitly. A provisional dependent PR is draft-only, targets the blocker branch temporarily, names the blocker naturally, and never uses a closing keyword. An integration-branch parent PR targeting the default branch may close the integration parent through repository-approved keywords; a linear-stack parent has no parent PR and completes manually after aggregate verification. Avoid boilerplate completion comments when PR and issue timelines already carry the evidence.

## External project memory

Follow the active `project-memory` skill's stable-read, issue, reconciliation, concurrency, and best-effort history workflows. The external project directory is the only local tracker location; never mirror it into a repository worktree.

Use the existing issue collections:

```text
Issues/Drafts/L-0001-parent-slug.md
Issues/Drafts/L-0002-task-slug.md
Issues/Published/
Issues/Baselines/
Archive/Issues/
```

Allocate project-wide `L-xxxx` IDs using the project-memory issue workflow. Add only the coordination fields this workflow needs to the standard issue frontmatter:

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

Put `delivery-topology` on every repository-changing integration parent. Put `stack-trunk` only on a linear-stack parent, add `stack-number` only after GitHub creates its stack object, and omit stack fields for integration-branch and evidence-only work. Derive stack order from approved blocker edges and verified GitHub stack state rather than duplicating it in every task. Omit other inapplicable fields and remove provisional fields per dependant only after its successful retargeting to integration; preserve them for failed, skipped, or partial transitions. Use project-memory statuses `idea`, `draft`, `ready`, `in-progress`, `blocked`, and `done`; derive provisional and stack availability from blockers and live PR state rather than adding a public label or new canonical status. A started provisional or stack task may remain `in-progress` while its topology keeps it non-mergeable. A superseded source becomes `done` only after every replacement exists and is verified, with `resolution: superseded` recording why it ended.

Keep publishable issue text natural. The frontmatter `title` and exact `## GitHub Body` are the only issue content projected to GitHub. Keep integration revisions, local paths, private rationale, research, and accepted decisions in their proper external memory records; never render an entire memory note or its frontmatter into a public issue.

For each active integration parent, use a workstream state record such as `Work/<parent-slug>/State.md` for current coordination: links to the parent and tasks, destination, delivery topology, integration branch and reconciliation revisions or stack trunk and number, blocker or stack state when applicable, and next action. Derive frontiers and stack order from issue relationships rather than duplicating them in state. Umbrella state links its integration parents and retains only aggregate blockers and next action.

For `local`, external issue records are canonical. For `local-first-github`, they are canonical before publication and become thin published records after GitHub creation. For `github-primary`, GitHub is operationally canonical and external drafts are temporary. After publication, native GitHub relationships and dependencies are authoritative; external records retain durable identity, private context, high-level state, and synchronisation baselines without becoming a second writable tracker.

Task-workflow issue publication follows its approved decomposition batch while using project memory's outbound safety and transaction mechanics. Publish only the exact approved title and `## GitHub Body`, inspect every outbound field for unsafe content, create native relationships from external metadata, and retain the project lock from final revalidation through remote mutation and local reconciliation. Apply the same lock, per-item reconciliation, and never-retry rules to an approved blocker-transition or stack-publication batch. After successful issue publication, move records to `Issues/Published/`, create or advance baselines, and never retry a successful remote mutation because local reconciliation or best-effort Git history later failed.

For local-only task completion, change status to `done` only after verified integration merge, verified linear-stack delivery to the destination, repository-backed evidence on the required base, or verified external evidence. Archive completed or superseded issues under the project lock with their final outcome and durable links intact.
