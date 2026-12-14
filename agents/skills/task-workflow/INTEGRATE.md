# Integrate

## 1. Establish the operation and readiness

Resolve whether the user is requesting an explicit integration-branch update, integration-parent review or completion, linear-stack review or completion, evidence-only parent completion, or umbrella completion. Load the issue, approved delivery topology, durable coordination source, complete child hierarchy and dependency graph, every candidate PR, repository policy, relevant project memory, and destination state.

For review only, verify and report the outcome. Skip correction, publication, tracker changes and completion throughout this operation, including when following stack instructions.

For an integration-branch parent, verify every required task has merged code or repository-backed evidence on the integration branch, or verified external evidence, plus a complete tracker state. A closed task without the applicable merge or evidence, wrong-base or closed-unmerged PR, reopened blocker, or unfinished task makes the parent unready.

For a linear-stack parent before merge, apply [STACKS.md](STACKS.md) and verify every task layer is stack-reviewed in the approved order, with a focused open PR in the same GitHub stack and a green, mergeable complete downstack. Stack tasks remain open before aggregate review because the authorised stack merge is their destination merge.

For a stack-queued parent completion, verify the submitted stack or prefix and queue state. Keep every queued task and parent open until the destination contains their verified results. On queue ejection, return affected layers to stack-reviewed or blocked according to live state and follow [STACKS.md](STACKS.md).

For an already-landed linear stack, verify every approved stack PR merged, every task result or equivalent tree is reachable from the destination, required checks apply, and no unapproved layer joined the merge. Continue to post-merge aggregate verification and completion even though the task issues remain open and their PRs are no longer stack-reviewed.

For an umbrella, verify every required integration parent has reached the destination or completed its evidence contract and is closed. The umbrella remains open while any retained aggregate criterion or child parent is incomplete.

An invocation whose explicit purpose is to update or assess the shared integration base may continue to step 2 while integration-branch tasks are unfinished. It must stop after the approved update and graph re-evaluation; parent outcome verification remains blocked until every task is complete. Linear-stack destination movement is handled through [STACKS.md](STACKS.md), not an integration-update operation.

For integration-branch delivery, reconcile existing parent PRs. With a PR-capable remote, offer to create a missing draft parent PR after at least one task has landed and obtain explicit approval before doing so. Linear-stack delivery has no parent PR.

Classify an existing parent PR before proceeding:

- **Open and healthy:** retain draft or review state and continue aggregate verification.
- **Open with failed checks or requested changes:** preserve integration state and resume corrections through the local-review gate.
- **Closed without merge:** keep the parent incomplete, preserve integration work, and ask whether to reopen, replace, or abandon the PR.
- **Merged into the wrong destination:** treat the parent as incomplete and propose reopening it and creating an approved parent PR to the intended destination.
- **Merged before required tasks completed:** keep the parent incomplete. Preserve published history, propose reopening or retaining unfinished tasks, and ask the user to replan the remaining delivery.
- **Merged as intended after all tasks completed:** identify the merged destination revision and proceed through aggregate verification. Complete only when durable evidence proves review already occurred or post-merge verification and human acceptance now succeed.

Completion criterion: the requested operation and issue role are known; outcome verification continues only when every integration-branch or evidence child is complete, every unmerged linear-stack child is stack-reviewed and ready for aggregate review, or an already-landed stack has complete destination evidence for post-merge verification.

## 2. Revalidate or update the destination

Evidence-only parents, umbrellas, and linear-stack parents skip integration-branch update instructions. Revalidate their contracts and evidence or stack state, then continue to aggregate review. A linear stack reconciles destination movement through the cascading review and publication gates in [STACKS.md](STACKS.md).

For an integration-branch code parent, fetch the destination and compare it with the creation revision and last explicitly reconciled destination revision from external coordination when active, or recover them from Git ancestry and branch or PR history. Stop when that history is ambiguous. Also compare the destination with the current integration head. Never update integration automatically.

If the user did not explicitly request an update, explain only material destination movement affecting parent requirements, owned seams, migrations, tests, or mergeability. Ask whether the user wants a separate integration-update operation; make no branch mutation.

For an explicitly requested update, use the current repository checkout by default or intentionally reuse a confirmed existing parent workspace. Require the selected workspace to satisfy [the workspace rules](CONTRACT.md), be attached to the expected integration head, and be free of another Git operation; otherwise stop and let its owner resolve the existing work. Create a parent worktree only after an explicit parallel-work request and compatibility check. Stage the destination update in the selected workspace without committing or publishing when repository policy permits. Do not create a backup branch, worktree, patch copy, or other duplicate.

Resolve conflicts, re-run graph and contract checks and tests, then [re-review](REVIEW.md#re-review) the proposed integration result against the previous integration head and incoming destination, focusing on reconciled behaviour and conflict resolutions. Present the proposed result, resolutions and findings. Ask explicitly whether the reviewed update may be committed and pushed to the shared integration branch. If repository policy cannot represent the update without an early commit or shared-history rewrite, stop and explain the constraint rather than bypassing review.

Immediately before an approved commit, re-fetch destination and integration and ensure both match the reviewed revisions. Without active project memory, prove before committing that the chosen operation preserves the reconciled revisions in durable Git or PR history. After a successful push, update external last-reconciled destination and integration-head records when active; otherwise verify the expected history. Re-evaluate every unfinished task against the new base and report the refreshed frontier. Task execution never performs this shared-base update.

Show the refreshed [status tree](STATUS.md) after an integration update. Stop after every integration-update-only operation. Continue to integration-branch parent verification only when the current request explicitly also includes review or completion and every task is complete.

Completion criterion: integration-branch destination movement is either observation-only or explicitly reconciled under current human authority; its final integration continues only when every task is complete. Linear-stack destination movement is reconciled through [STACKS.md](STACKS.md).

## 3. Verify the outcome

For an umbrella, review every child integration parent's durable result against the umbrella's retained acceptance criteria. Present aggregate evidence and findings, then wait for human acceptance. Missing or invalid aggregate work returns to an existing parent or becomes a new approved integration parent. Skip repository workspace instructions and continue to umbrella completion only after every aggregate criterion passes.

For an evidence-only integration parent, review every task's durable evidence against the parent acceptance criteria, present aggregate evidence and findings, and wait for human acceptance. Resolve missing or invalid evidence through reopened or new approved tasks, then continue to evidence-only completion.

For integration-branch code, use the current repository checkout by default or intentionally reuse a confirmed existing parent workspace. Create `<repo>-worktrees/parent-<parent-id>-integration` only after an explicit request for parallel work and a repository, tool, and editor compatibility check. Before parent merge, safely check out the integration branch in the selected workspace and review its complete diff and parent PR against the destination. After an existing parent PR already merged, use the current checkout at the merged destination revision when it is safe to switch, then review the parent PR diff plus resulting behaviour. If the current checkout is occupied or the editor cannot switch safely, stop and ask rather than creating a detached verification worktree. Preserve any existing workspace after an intentional-resume check.

For unmerged linear-stack code, use [Review and merge the parent outcome](STACKS.md#6-review-and-merge-the-parent-outcome): recover the official stack, review the top branch's complete diff against the destination, and run aggregate checks before any stack merge. Do not create an integration workspace or parent PR.

For an already-landed linear stack, use the current checkout at the verified destination result when it is safe to switch. Review every merged task PR's focused diff, the stack merge or queue evidence, and the resulting aggregate behaviour against the parent contract. Recover the pre-merge aggregate from durable PR and merge history.

Run parent acceptance checks and the required full test suite. Follow [parent verification](REVIEW.md#parent-verification) to check the combined result against the parent contract and repository standards and decide whether to invoke `review`. For a linear stack, share this assessment with [STACKS.md](STACKS.md) rather than running it twice.

For review only, present the aggregate diff, workspace, acceptance and test results, findings and proposed ownership and stop. Otherwise handle findings by meaning:

- Propose reopening the responsible task when its original contract was not met.
- Propose a new child task with proper blockers for substantive cross-task defects or independently testable missing parent work. Keep unrelated improvements in separate issue proposals. Obtain approval before changing the tracker or scope.
- Before an integration-branch parent merge, correct only trivial integration-only defects in the selected parent workspace. Leave corrections uncommitted, [re-review and repeat parent checks](REVIEW.md#parent-verification), then ask explicitly before committing or publishing. Route linear-stack findings to their owning layer through [STACKS.md](STACKS.md).

Do not edit a detached post-merge verification checkout. When an already-merged integration-branch parent failed its original contract, retain the existing correction behavior: preview parent reopening, corrective tasks, external coordination, and a new `integration/<parent-id>-<slug>-correction-<n>` branch from the current destination, then route every corrective task through it before a new parent PR. When an already-merged linear-stack parent failed its original contract, preview the same reopening and corrective scope plus a fresh delivery-topology decision from the current destination. After explicit approval, edit only in the selected parent, stack, or task workspaces. A finding outside the original contract becomes a new integration parent instead of reopening completed work.

Present the aggregate diff, selected parent or stack workspace, acceptance results, full-test results and [review outcome](REVIEW.md#human-hand-off). If a parent criterion remains unmet, stop for corrective work. Otherwise wait for human acceptance. A changed result invalidates that acceptance.

Before an integration-branch merge, keep the parent PR draft until aggregate verification and human acceptance pass. Ask separately whether to mark it ready or publish an approved integration correction. Without a PR-capable remote, stop with the verified integration branch for human local merge. For linear-stack delivery, present the exact `gh stack merge` scope and wait for explicit current merge authority as required by [STACKS.md](STACKS.md). Human merge remains the default. An already-merged parent skips ready-for-review actions and waits for post-merge acceptance or corrective work.

Completion criterion: the parent or umbrella outcome is verified and human-accepted, and any code parent is ready for an authorised destination merge or verified after its existing merge.

## 4. Complete or cancel

Only an explicit completion operation, or a prompt that names closure and reconciliation, enters this step. After human merge, verify the parent PR, linear stack, or equivalent commits reached the intended destination and rerun any required post-merge checks. For linear-stack delivery, verify every included task result before closing the tasks and parent; for integration-branch delivery, close the integration parent only when the tracker did not do so automatically. Reconcile configured tracker and external project-memory state from active work to implemented destination state. Preview clean integration, stack, task, or verification worktrees and branches and ask separately before removing them.

After aggregate evidence approval for an evidence-only parent, verify every task result remains valid, close the parent, reconcile external project memory, and expect no worktree, branch, PR, or merge.

After aggregate umbrella approval, verify every required integration parent remains complete on the destination or against its evidence contract, close the umbrella, and reconcile external project memory. The umbrella itself has no branch or PR.

After parent or umbrella completion, refresh the affected dependencies and show the updated [status tree](STATUS.md). Include newly unblocked parents awaiting decomposition. A completed parent counts once towards its umbrella, regardless of its task count.

If the user abandons the effort, preview cleanup and tracker mutations and obtain explicit confirmation. Close or cancel unfinished issues according to repository policy, remove only approved workflow branches and worktrees, and preserve completed or otherwise valuable history. Never delete untracked or uncommitted work.

Completion criterion: destination, tracker, branches, worktrees, and external project memory all reflect the verified final outcome.
