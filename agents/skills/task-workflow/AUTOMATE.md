# Automate

Automate one approved integration parent's complete task graph locally. The primary schedules and integrates; worker and reviewer subagents operate only on assigned task material. Remote reads are allowed throughout. No push, PR, project, remote branch, or routine remote tracker mutation occurs before the final human decision. The sole earlier remote exception is one explicitly authorised external-evidence task completion needed to unblock this run. The initial automate request authorises local canonical tracker coordination, private refs, worktrees, edits, checks, reviews, commits, and integration for this run.

## 1. Establish the run

Require one named integration parent in one repository. Resolve tracker authority through [TRACKERS.md](TRACKERS.md), then load the parent, every child task, complete dependency graph, material contracts, repository instructions, current destination and integration state, candidate branches and worktrees, and every candidate PR. Follow all pagination and identity checks.

Require an already approved integration-branch topology. A linear-stack parent requires a separate durable topology-replanning operation before automation, even when no stack PR exists. Stop when any task PR or GitHub stack has already been published. Future decomposition intended for automation should select integration-branch delivery directly.

Validate that every task still fits one worker context, the graph is acyclic, same-frontier mutation scopes remain compatible, and repository checks can run in isolated worktrees. Classify code, repository-evidence, external-evidence, and specialized-tool tasks. External action blocks its dependent subgraph. A specialized task is compatible only when its agent and singleton editor or tool can target its worktree without shared mutable state; serialize compatible singleton use and otherwise block that task.

For a new run, adopt an existing task branch or worktree only when it is clean, has the deterministic identity, and matches expected ancestry and ownership. Unknown, dirty, divergent, or actively owned artifacts block that task. Assignment alone is not ownership; inspect matching branches, worktrees, PRs, recent coordination, and another clone's credible activity before classifying an owner, and block ambiguity. Any task PR, parent PR, or published stack stops the run for replanning. Do not stash, discard, reset, overwrite, or close existing work.

Fetch the destination and any existing remote integration branch. Select the current verified integration head without rewriting or losing remote commits. Create the deterministic local integration branch and sibling `parent-<parent-id>-integration` worktree when absent. Never push it during this stage.

Claim the parent with one `git update-ref --stdin` transaction that verifies the deterministic integration branch still equals the selected head, creates `refs/opencode/task-workflow/<parent-id>/active` there, and separately verifies `refs/opencode/task-workflow/<parent-id>/ready` is absent. The `create` command itself is the active-ref absence check; never repeat one ref in the transaction or implement the checks as separate commands. After every successful local integration, use one transaction that verifies the integration branch equals the new head and updates active from its expected old value. The private refs are never included in a push refspec.

An existing active ref requires `resume automated <parent>` or `abandon automated <parent>`. Resume inventories every deterministic worktree and branch before mutation. A known dirty task worktree on its expected branch and base resumes from implementation or review. A clean commit not yet on integration repeats primary-run checks and both review axes unless active project-memory coordination durably binds acceptance to that exact commit. A task result already reachable from the active head is locally integrated. An interrupted merge or rebase, mismatched base, unknown changes, or ambiguous ownership stops for explicit recovery without discarding work. An existing ready ref enters `publish automated <parent>`, `land automated <parent>`, `complete automated <parent>`, or aggregate revalidation directly; it does not require resume.

When destination movement, requested changes, or failed checks invalidate readiness before destination completion, first determine whether the ready head or parent PR was published. An unpublished result may atomically return to active with one ref transaction that verifies the integration branch and ready ref both equal the prepared head, deletes ready with that expected value, and creates active there. A published result requires an exact shared-branch rework preview and explicit current authority before the same transition; its later destination reconciliation and publication follow the shared integration update gates rather than the automatic unpublished-branch exception. After a published parent PR reaches the destination, `complete automated <parent>` verifies the exact ready result or equivalent tree, post-merge checks, task closures, parent closure, and tracker coordination before deleting ready with its expected value.

Completion criterion: one parent has a current approved contract, safe local integration workspace, complete graph, classified frontier, and exclusively claimed run; every incompatible or pre-existing artifact has a precise blocked or recovery state.

## 2. Run one compatible frontier

Compute readiness from the complete graph. First classify any task whose accepted repository result is already reachable from the active head as locally integrated, even when its issue remains open, and never redispatch it. Another repository-changing task is locally available only when it is open, incomplete, has no credible active owner, and every repository-changing blocker result is reachable from the active run head. A tracker-complete code blocker whose result is absent from integration remains locally blocking. An external-evidence blocker satisfies an edge only when its declared evidence is verified and its issue is complete; it has no Git reachability requirement. Never use assignment alone, branch presence, issue closure, or another worker's unreviewed result as repository completion evidence. Incomplete external-evidence tasks are non-dispatchable blockers.

Partition the complete ready frontier only by actual incompatibility: overlapping unstable mutation scope, repository-declared exclusive resources, singleton editors, fixed ports, shared databases, unsafe build caches, or tool limits. Launch every compatible task worker in parallel; this workflow imposes no numeric cap. Keep capacity-rejected dispatches in a pending queue and retry them as running workers finish. Capacity backpressure is not a task failure and the frontier does not finish until every queued dispatch runs or becomes concretely blocked.

Before each code or repository-evidence dispatch, create or verify `task/<task-id>-<slug>` and its deterministic sibling worktree from the same pinned frontier integration head. The primary verifies the exact branch, HEAD, clean state, and absence of another Git operation immediately before dispatch. Start an isolated child OpenCode session rooted at that worktree with `opencode run --dir <worktree> --agent task-worker`; do not use a Task-tool child that inherits the primary workspace. Use `godot-task-worker` or `pixel-art-task-worker` instead when its singleton tool can isolate the same worktree, and serialize that tool. Give the worker:

1. Task and parent contracts plus completed blocker outcomes.
2. Repository instructions and relevant approved decisions, including any relevant project-memory material obtained through a lock-aware stable read. Supply the content itself rather than an external path.
3. Exact worktree, branch, pinned base, and owned mutation scope.
4. The behavior and checks the primary will verify after the worker returns.
5. A requirement to leave changes uncommitted and return the structured report defined by that agent.

Workers may implement only the assigned contract. They do not commit, integrate, push, mutate trackers or project memory, alter worktrees, or ask the human questions. A worker-reported contract ambiguity, external action, unsafe existing work, or unowned necessary scope blocks the task without enlarging it.

Completion criterion: every task in the compatible frontier has one isolated worker outcome containing an exact workspace and diff boundary and either an implementation candidate or precise blocker; every capacity-delayed dispatch has run or acquired a concrete blocker.

## 3. Review and repair each result

For every implementation candidate, the primary pins its worktree, base revision, and complete uncommitted diff, then runs focused and repository-required task checks in that worktree. A failed check returns its exact diagnostics to the worker as a repair round. After checks pass, launch two child sessions in parallel with `opencode run --dir <worktree> --agent task-reviewer`; do not dispatch them through the Task tool. Include the complete pinned diff, changed-file contents needed for context, contracts, standards sources, and base revision in each prompt. Inline relevant external source content rather than giving reviewers unreadable paths:

- **Spec:** find missing, incorrect, or unrequested behavior against the task and parent contracts.
- **Standards:** find correctness, maintainability, security, and documented repository-standard violations.

Reviewer agents are shell-free, read-only, and independent of the worker. Require file and line evidence for every actionable finding. The primary rejects findings that are outside the contract or contradicted by repository policy, but never lets one review axis mask the other.

When checks fail or either review axis has actionable findings, launch a repair worker rooted at the same worktree with the complete contract, current diff, and diagnostics, then rerun all affected verification and review the complete result again. Permit at most two repair rounds total across checks and review. A result with remaining actionable findings, failed required checks, changed ownership, or unexplained scope blocks that task and its dependants. Continue reviewing unaffected task results.

Before acceptance, inspect the complete diff and choose the smallest cohesive commit plan under repository conventions. Ensure tests stay with the behavior they verify and unrelated workspace changes are excluded.

Completion criterion: each candidate is either accepted with an exact diff, passing checks, clean two-axis review, and commit plan, or preserved as blocked after no more than two repair rounds.

## 4. Integrate accepted tasks

The primary alone creates the accepted commit or ordered commit series on each task branch. Immediately before committing, re-read the complete worktree and require its base, diff, commit plan, and verification evidence to match the accepted state. Verify the committed tree equals that result.

Integrate accepted tasks serially in deterministic task-ID order. Follow repository policy. Otherwise rebase each unpublished task branch onto the current local integration head and fast-forward integration to the rebased task head. Whenever the task base advances, rerun its focused and required checks against the new integration candidate and repeat both review axes, even when the patch is textually unchanged. Resolve straightforward conflicts by contract intent, but block semantic conflicts rather than choosing between incompatible requirements. A changed result consumes the same two-round repair budget and requires a fresh commit plan.

After every successful integration:

1. Verify the task commits are reachable from integration and required checks passed against that exact integrated result.
2. Advance the active private ref in one transaction that also verifies the deterministic integration branch equals the new head.
3. Record the task as locally integrated progress in active project-memory coordination or a canonical local tracker without marking it complete yet.
4. Remove its clean deterministic worktree and retain its task branch. Preserve every blocked or dirty worktree.

If integration or the private ref moved unexpectedly, stop all unpublished integration, inventory actual state, and require explicit recovery. Never reset the shared integration branch or retry a successful ref update blindly.

Re-fetch and re-enumerate tracker contracts, relationships, candidate PRs, and the remote integration branch after the frontier. Unexpected remote integration movement stops the run for reconciliation. A newly tracker-complete blocker does not unblock local work until its result is verified on the claimed integration head. Material contract or graph changes pause the affected subgraph. Recompute readiness and repeat steps 2 through 4 until no locally available task remains.

Completion criterion: every accepted result is reachable from the claimed integration head exactly once; every remaining task is external, blocked, failed, or downstream of one of those states; successful worktrees are removed and task branches retained.

## 5. Verify the aggregate

Continue only when every required repository result is reachable from the claimed integration head and every required external-evidence task is verified complete. Fetch the current destination and compare it with the integration base. The automate request authorises reconciliation of an unpublished local integration result when repository policy permits it, the operation is conflict-free, and it preserves every contract and owned seam. A result already pushed or attached to a parent PR requires the exact shared integration update preview and explicit current authority instead. Follow repository policy; otherwise merge destination into integration to preserve reviewed task commits. A required history rewrite, conflict, semantic adaptation, or ambiguous ancestry preserves integration and stops with the exact drift. After reconciliation, advance the private ref through the same expected-old gate, update active external coordination's destination reconciliation and integration-head revisions when configured, and rerun complete aggregate verification.

Run parent acceptance checks, the required full suite, and two independent aggregate reviews against the destination: task-parent contract fidelity and repository standards. For a defect owned by an existing task, mark its local progress incomplete and create `task/<task-id>-<slug>-correction-<n>` from the current integration head. Route that correction through the same worker, primary-run checks, two-round review, and integration loop. A necessary independently testable result with no existing owner is a proposed task or contract change; do not create it or expand a sibling automatically.

When the aggregate is clean, use one `git update-ref --stdin` transaction to verify the deterministic integration branch equals the exact integration head, create the ready ref there, and delete the active ref with that expected old value. `create` verifies ready is absent and `delete` verifies active; never repeat either private ref in the transaction or transition them with separate commands. Report the aggregate diff, integration branch and workspace, destination and revisions, task commits, external evidence, blocked-task absence, focused and full verification, and both review results.

Completion criterion: the exact local integration head satisfies every task and parent criterion against the current destination, has passing required verification and clean aggregate review, and is protected by the ready private ref.

## 6. Choose publication or local landing

First prepare and show the exact GitHub publication batch and exact local-landing operation against the current ready head, including repository, refs, revisions, PR create-or-update behavior, tracker changes, merge method, checks, and partial-failure behavior. Then use the question tool once with these choices, omitting choices unavailable for the configured tracker or repository. The selected option authorises only its displayed operation:

1. `Push integration -> parent PR` - push only the integration branch, create or update the one verified parent PR as ready for review, and close tasks only after their commits, PR, and applicable required remote checks are successful.
2. `Merge into local destination` - merge the exact integration head into the current local destination under repository policy, run post-merge verification, and do not push.
3. `Stop integration-ready` - preserve the ready ref, integration branch, task branches, and parent workspace for a later publish or land operation.

The initial automate request never supplies this final authority. A later `publish automated <parent>` or `land automated <parent>` enters this step only after revalidating the ready ref, graph, branches, destination, checks, and aggregate diff. Any change invalidates readiness and returns to aggregate verification.

For GitHub publication, follow the exact preview, stable-read, partial-success, and never-retry rules in [TRACKERS.md](TRACKERS.md). Push the explicit integration commit to the verified remote and full branch ref without pushing private refs or task branches. Create or update the single verified parent PR before closing tasks. If remote checks are pending or unsuccessful, retain open tasks and stop with a resumable partial publication. Keep the parent open until destination merge. A failed or partial batch retains the ready marker and reports each successful and pending mutation separately.

For local landing, require a clean safe destination workspace and current destination head. Follow repository merge policy, otherwise fast-forward when possible and create the repository-approved non-fast-forward result when required. Rerun post-merge checks. A canonical local tracker may then complete tasks and parent. GitHub-backed issues remain open because no remote contains the landed result. Retain a ready marker for GitHub-backed local-only landing until later remote reconciliation; a fully local completed parent may remove it with expected-old semantics.

`complete automated <parent>` handles a merged parent PR, a later remote publication of a local-only landing, or another destination result while ready remains. Verify result reachability, required checks, task and parent contracts, issue closure, and tracker reconciliation before deleting ready in a transaction bound to its exact expected value.

`abandon automated <parent>` inventories the active or ready ref, integration branch, every task branch and worktree, local tracker progress, and uncommitted work, then previews the exact recovery or cleanup mutations and requires explicit confirmation. Cleanup of retained task branches, integration branches, worktrees, private refs, or remote branches remains separate and never removes uncommitted work. Never remove a private ref whose pointed result is not recoverable from the intended retained branch or destination.

Completion criterion: execution either stops at a precisely recoverable integration-ready state, publishes the exact approved aggregate with reconciled tracker outcomes, or lands it locally with tracker state matching the authority of the actual destination result.
