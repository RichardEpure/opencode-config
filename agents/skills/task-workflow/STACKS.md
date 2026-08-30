# Linear GitHub Stacks

Use this workflow only when decomposition approved `linear-stack` delivery for the integration parent. A stack is a strict bottom-to-top task chain rooted directly at the destination. It replaces the integration branch and parent PR; it does not relax task review, aggregate parent review, tracker verification, or merge authority. The automated aggregate-only branch never simulates a local stack: an existing linear-stack parent must be explicitly replanned to integration-branch delivery before automation, and a parent with published stack PRs stops for a separate conversion plan.

GitHub's stack object and ordered pull requests are operationally authoritative after publication. Local `.git/gh-stack` state is workspace state, not durable coordination. The official command reference at <https://github.github.com/gh-stack/reference/cli/> and the installed command's `--help` define current flags and side effects.

## 1. Verify capability and state

Require a GitHub repository, the official `github/gh-stack` extension, and GitHub Stacked PRs enabled for the repository. Identify the installed extension rather than accepting an unrelated extension that also exposes `gh stack`. Inspect `gh extension list`, `gh stack --help`, repository policy, destination protections, required checks, current host stack-size limits, and stack state. Exit code 9 means the repository feature is not enabled. Resolve and verify the GitHub repository, Git remote name, remote URL identity, and destination ref before any stack command; never rely on remote auto-detection when a command supports `--remote`. Because `gh stack checkout` has no remote flag, require either one unambiguous matching remote or an already configured `remote.pushDefault` equal to the verified remote. Changing that configuration requires explicit approval.

Never install the extension, enable a repository feature, or alter repository settings without separate explicit user approval. If a stack is structurally preferable and capability is merely absent, return to decomposition and ask whether to establish it or use the integration-branch topology. If repository policy or host support makes stacks infeasible, use the integration-branch topology.

Load the approved parent coordination, ordered task chain, destination trunk, complete blocker graph, every stack PR and branch, `gh stack view --json` when a stack exists, and the ordinary PR evidence required by [TRACKERS.md](TRACKERS.md). Require the order, bases, task identities, and GitHub stack membership to agree. A mismatch, insertion, removal, reorder, branch in the dependency graph, or unrelated PR in the stack is material replanning.

Completion criterion: the official stack capability and exact remote and local stack state are known, or execution has stopped for fallback or replanning.

## 2. Compute stack readiness

The bottom task is ordinarily available when its declared blockers are complete. A higher task is **stack-available** only when:

- Its sole direct incomplete blocker is the task immediately below it in the approved stack.
- Every lower task belongs to the same approved chain and has exactly the expected predecessor.
- Every implemented lower layer has one selected open PR with the expected head and base branches. Once two layers are published, every PR belongs to the same GitHub stack; before then, the verified bottom PR is the approved precursor stack.
- The complete published downstack is green across all reported checks, mergeable, ready for review, and has no requested changes.
- The immediate predecessor head is stable and recorded for the new layer's starting point.

Starting a higher layer requires explicit user confirmation after showing the complete downstack, predecessor PR and head, destination, workspace, and cascading-rework risk. Assignment or configured status then records the selected task as in progress. A layer whose focused diff is accepted and whose PR is ready, green, and mergeable is **stack-reviewed** while it awaits aggregate review and stack merge; it is not complete.

Stack-reviewed acceptance must be recoverable in a fresh session and bound to the accepted PR head. Use an eligible GitHub approval when available, active external coordination when configured, or an explicitly approved natural task or PR comment whose timeline proves acceptance occurred at the current head. A later push invalidates it. If no durable acceptance exists, the parent-review session must re-review that layer before treating it as stack-reviewed.

Any changed lower head, failed check, requested change, closed-unmerged PR, base mismatch, or stack divergence pauses every affected higher layer. Restore readiness only after a reviewed cascading rebase and publication. Do not add public workflow labels or statuses for these derived states.

Completion criterion: the selected task is the bottom available layer or one explicitly confirmed stack-available layer, and its complete downstack is stable.

## 3. Establish or recover the workspace

Apply the workspace and intentional-resume rules in [CONTRACT.md](CONTRACT.md). Use the current checkout by default. Never create a worktree merely because several stack branches exist.

For the first task, create its deterministic branch as the bottom layer with the approved destination as trunk:

```text
gh stack init --base <destination> task/<task-id>-<slug>
```

For a later task, recover the published stack with `gh stack checkout <stack-number-or-predecessor-pr>` from the verified repository, verify it with `gh stack view --json`, move to the top, and add the deterministic task branch with `gh stack add <branch>`. The predecessor must be the current top. Inserting or reordering a task requires explicit replanning. `gh stack modify` is interactive-only; hand it to the human in an interactive terminal rather than launching it from a non-interactive agent session, then re-read the resulting stack before continuing.

When only the bottom PR exists and GitHub has not yet formed a multi-PR stack object, recover its verified branch and initialise or adopt it with `gh stack init --base <destination> <bottom-branch>` before adding the next layer. Never adopt unrelated local branches or overwrite divergent local stack metadata silently.

Completion criterion: the selected clean workspace is on the expected task branch and local stack order exactly matches the approved task chain through that layer.

## 4. Implement and review one layer

Implement only the selected task contract. Review its focused diff against the branch immediately below it, or against the destination for the bottom layer. Run the task's focused and required checks against that base. Also verify that the top branch remains a coherent aggregate candidate.

Keep changes uncommitted through human review and use the [implementation review decision](EXECUTE.md#implementation-review-decision). Present the focused layer diff, complete stack order, base and head revisions, workspace, verification, review findings, whether any lower layer moved, and the commit plan required by that decision. For this normal stack-layer gate, `Approve commit -> push -> PR` includes creating the approved commit or commit series, pushing the layer branch, creating or updating its task PR, and linking that PR into the exact displayed stack topology when required. Merge is never included. `Stop here and manually review` preserves the uncommitted layer and ends the turn without stack or remote mutation.

When a lower layer changes, check out that layer, make and review its focused correction there, then show every affected published upstack branch and pinned remote head before asking whether a cascading local rewrite may begin. Use `gh stack rebase --upstack --remote <verified-remote>` or the narrowest equivalent official command. On conflict, resolve by intent and continue with `gh stack rebase --continue`, or use `gh stack rebase --abort` and verify every pre-rebase head was restored. Rerun affected checks and review every changed focused diff from the changed layer to the top.

Completion criterion: a normal selected layer has an exact accepted diff, passing verification, and an approved commit and publication plan, or any rewritten upstack layers have exact accepted diffs, passing verification, and clean prepared commits.

## 5. Publish the reviewed stack state

Immediately before any remote mutation, re-fetch the destination and every affected stack branch, re-read the workspace, and require local commits, trees, focused diffs, PR bases, stack order, and remote heads to equal the approved state. Destination movement requires a fresh cascading rebase, checks, review, and approval.

Use the official stack commands for stack topology. `gh stack submit` opens an interactive editor unless `--auto` generates metadata, so a non-interactive agent does not use it: create or update the exact task PR with ordinary `gh pr` commands, then use `gh stack link` for topology. A human may explicitly take over an interactive `gh stack submit --remote <verified-remote>` only when its complete PR metadata and side effects were approved. A lone bottom PR remains the approved precursor stack. When publishing the second layer, use `gh stack link --base <verified-destination> --remote <verified-remote> <bottom-pr> <new-pr>` with verified PR identifiers to create the official stack. For later layers, append the verified new PR to the existing stack number. Do not pass branch arguments to `gh stack link` in this workflow because they may push branches and create PRs implicitly. Never trade exact publication control for a shortcut.

Normal publication of an unchanged selected layer uses the authority from its implementation review decision; do not ask for publication approval again. Before acting, present and verify the repository and remote, full destination ref, affected branch, old remote head or verified absence, prepared commit and tree, focused diff, verification, PR creation or update, expected base, and stack relationship. If any result or publication target differs from the approved review state, invalidate that approval and return to the implementation review decision.

For a cascading rewrite or another stack publication not covered by an unchanged implementation review decision, present one numbered publication batch containing those same fields before `gh stack submit`, `gh stack link`, or `gh stack push`. State that `gh stack push --remote <verified-remote>` uses force-with-lease but is not atomic, and ask whether that exact batch may be published. Ready-for-review is included only when explicitly listed; merge never is.

After publication, enumerate actual branch heads, PRs, checks, bases, and `gh stack view --json`. A per-branch lease rejection or later API failure does not roll back successful writes. Inventory published, partially published, and unpublished layers; never retry a successful push or PR mutation. Pause the affected suffix until remote and local state are reconciled under fresh approval.

Reference task issues naturally without closing keywords. Stack PRs may ultimately reach the destination together, so task closure follows verified stack merge rather than PR-body automation.

Completion criterion: the selected task has one focused PR in the exact official GitHub stack, or the bottom task has the verified precursor PR from which the second layer can form it; every affected remote write has a reconciled outcome, and no merge occurred.

## 6. Review and merge the parent outcome

Parent review begins only when every task has one stack-reviewed PR, the complete ordered stack is green and mergeable, and no layer has requested changes. Check out the stack, verify `gh stack view --json`, and review the top branch's complete diff against the current destination. Run the parent acceptance checks, required full suite, and aggregate code review. A destination or layer change invalidates acceptance.

Handle findings at the owning layer. Reopen its task contract when unmet, add a new approved top layer for independently testable missing work, or make a trivial aggregate correction on the correct owning branch. Every correction returns through focused review, cascading rebase, checks, and publication approval.

After aggregate human acceptance, report the verified repository, exact stack or highest PR to land, every included task and PR, destination, checks, and exact merge method, plus the all-or-nothing effect of `gh stack merge` or the repository merge queue's documented grouping behaviour. Human merge is the default. Without a merge queue, run `gh stack merge <stack-number-or-highest-pr> --yes --merge-method <approved-method>` only with explicit current authority for that exact merge. With a merge queue, state that GitHub ignores a supplied method and run the explicit target with `--yes` only after approval of queue submission. Never rely on an implicit current-stack selection and never bypass branch requirements.

After direct merge, fetch the destination and verify every included PR merged as intended, every task result or equivalent tree is reachable from the destination, required checks apply, and the parent contract still passes. Then close the merged tasks and parent according to [INTEGRATE.md](INTEGRATE.md). When GitHub reports queue submission rather than completed merge, report the parent and included tasks as **stack-queued**, retain every branch and issue, and stop without closure. A later completion operation verifies landed groups or reports queue ejection before proceeding. Cleanup and pruning require separate approval.

Completion criterion: the complete accepted stack reached the destination through the authorised stack-aware merge or queue operation, or execution stopped with a precise preserved recovery state.

## 7. Synchronise or recover

GitHub automatically rebases and retargets layers left above a partial stack merge. Treat an unexpected partial merge, merge-queue landing group, or queue ejection as a material remote change: inventory the merged prefix and remaining stack before local reconciliation. `gh stack sync --remote <verified-remote>` can fetch, fast-forward the local trunk, import a clean remote-ahead stack composition, cascade-rebase, force-with-lease push, update stack state, prompt on divergence, and prune; do not run it as a read-only inspection or with `--prune`. Preview its exact expected local and remote effects and obtain approval first. Prefer separate `gh stack rebase` and `gh stack push` gates when that makes review or mutation scope clearer.

If local and remote stack compositions diverge, stop rather than choosing a source of truth from an interactive prompt. Present both compositions and obtain explicit replanning. Hand interactive `gh stack modify` to the human, or use `gh stack unstack` and stack recreation, only after previewing every retained PR, branch, commit, and remote mutation.

Preserve merged branches until GitHub and tracker completion is verified and no open PR references them. Never delete uncommitted work. Report each layer as merged, stack-queued, stack-reviewed, paused, partially published, conflicted, ejected, or otherwise blocked, with the exact next recovery action.

Completion criterion: local stack metadata, GitHub stack state, branches, PRs, destination, and tracker records agree, or every disagreement has a precise preserved recovery state.
