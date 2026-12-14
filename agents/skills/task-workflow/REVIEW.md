# Review within a task

For each task review, re-review or targeted integration review, load and follow the [review skill](../review/SKILL.md) as coordinator. Use its independent subagents, investigation, judgment and reporting process. Request findings and verification limits as the return value for this workflow. Only the implementer makes corrections, after the review ends. Keep human decisions in the calling workflow.

For an explicit review-only request, report findings, ownership and suggested next steps, then stop. Do not correct, publish or change tracker state. Status checks, human approvals and verification of external evidence do not invoke the skill.

## Review brief

Supply the assignment below with the original approved requirements, relevant parent criteria, exclusions, standards, decisions and verification results. Pin the workspace, actual base and head revisions, complete diff and any staged, unstaged and untracked task content. Include relevant unchanged callers and consumers as evidence. Distinguish introduced or exposed regressions from unrelated existing problems.

Require independent review. Allow focused tests, non-destructive probes and local UI reproduction against that exact result. Isolate disposable data and processes, coordinate shared resources and clean up only review-owned resources. Preserve the checkout, index, user data and external services. Respect stricter repository or user limits. A probe on a different snapshot is not verification of this result.

After each pass, recheck the revisions and workspace contents. If they changed unexpectedly, preserve the work, reconcile ownership and repeat affected checks and review on a stable result. Never accept a stale review or substitute the implementer's judgment for missing independent verification.

## Task review

After focused and required checks, request a comprehensive review of the task's entire contribution. Assess each acceptance criterion and repository standards separately, including substantive engineering weaknesses and regressions elsewhere caused by this task. For repository-backed evidence, review only the declared artefact against its evidence contract.

Compare ordinary tasks with their integration base, provisional tasks with the recorded blocker head and stack layers with the immediate predecessor or destination. Include uncommitted work. Keep upstream changes out of the task diff even when the remote base advanced. Follow the caller's reconciliation rules for that movement.

### Assign responsibility

Classify each confirmed finding against the **original task contract** on every round. The deciding question is whether this task must change to deliver its agreed result without causing harm. Severity, file location and ease of repair do not establish ownership.

| Responsibility | Action |
| --- | --- |
| Task-owned | Fix unmet criteria, defects and actionable quality problems in this implementation, including regressions it causes in unchanged consumers. Make the smallest sufficient correction, including appropriate tests. |
| Another task or parent-owned | Identify the owning task or propose a separate child for a missing parent requirement. Keep it out of this diff. |
| Unrelated | Retain the evidence for a separate issue proposal. Leave pre-existing problems alone even in touched files. |
| Unclear or outside approved authority | Ask before changing requirements, shared architecture, task boundaries or another owner's work. |

For example, restore registration emails broken by a password-reset change. Leave an existing registration typo for separate consideration. A missing recovery method promised only by the parent belongs in another task.

Bundle independent follow-ups for the human review rather than interrupting implementation. If one prevents the task from meeting its contract, stop and explain the dependency. Never add a prerequisite or expand the scope silently.

## Re-review

During authorised implementation, repeat the following until all task-owned findings are resolved:

1. The implementer corrects confirmed task-owned findings, including worthwhile low-severity ones. Keep edits local and uncommitted. If new evidence contradicts a finding, return it for independent reassessment instead of dismissing it unilaterally.
2. Rerun affected and required checks. Invoke `review` with the original contract, updated task diff, previous finding IDs and triggers. Verify each resolution and check for consequences of the corrections. Classify new findings against the same original boundary. Retain dismissal reasons unless new evidence warrants reconsideration.
3. After substantive corrections, request a fresh comprehensive [task review](#task-review) of the complete result before human acceptance. Withhold prior conclusions from fresh discovery reviewers. Reconcile their findings with the existing IDs afterwards.

After human edits, conflict resolution, rebases, retargeting or base reconciliation, invoke `review` on the full affected contribution against its current base. Compare with the last reviewed result, including changes in behaviour even if the patch looks identical. Without reliable prior task review evidence, run the full task review. For a shared integration update, review the reconciliation itself, not every task on the branch.

Respect the operation's authority. During transition, publication or recovery, a review does not authorise extra changes to prepared commits or other layers. Route necessary fixes back to the owning implementation and its approval gate. Exclude affected batch candidates under the caller's rules.

Stop on a material verification gap, unavailable independence, an unresolved decision or stalled progress (such as recurring defects or disagreement without new evidence). Show what remains and the decision or evidence needed. Do not present incomplete work as ready for approval.

## Parent verification

Always map the original parent criteria to the combined result, including requirements no task claimed. Verify task completion or stack acceptance evidence against the actual revisions. Run parent acceptance checks, the required full suite and relevant end-to-end workflows. Inspect the aggregate diff and integration history for interactions and compliance with repository standards. Missing task review evidence requires focused review of the affected contribution; missing human acceptance still requires the human.

Invoke `review` for material integration risks, gaps in aggregate coverage or an explicit review requirement. Look for concurrent changes on different bases, interacting contracts, migrations or workflows, conflict resolutions, stale assumptions and consequential system-wide effects. If the checks and evidence cover the outcome and no material risks remain, state why no additional code review was needed.

Supply the full integration or top-of-stack comparison against the destination, the task boundaries and the specific risks. For landed work, use the original PR comparison and verified destination result. Ask for cross-task failures, omitted parent behaviour and quality problems visible only in combination. Revisit local details as needed to establish those effects. Widen to comprehensive discovery only if the risks span the whole outcome or the request or policy requires it.

Route findings through [parent verification and correction](INTEGRATE.md#3-verify-the-outcome). After any permitted correction, invoke `review` on the correction and its effects, repeat parent checks and reassess integration risks before acceptance. Stop for corrective work if checks fail, a blocking finding remains or a required outcome cannot be verified.

## Human hand-off

Include the review outcome in the caller's existing presentation. Summarise significant resolved findings, checks actually performed, remaining limitations and separate follow-ups with their owning scope. Preserve finding IDs and evidence for outstanding issues. Use Humanizer for newly written user-facing prose. Keep the caller's required diff, previews, approval wording and publication boundaries.
