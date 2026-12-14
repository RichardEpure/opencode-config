# Evaluate the review skill

Use this outside normal reviews. The evaluator assembles the inputs and keeps the answer key. Give reviewers only the neutral request, the selected snapshot or patch and the same source and tool access. Hide case names, expected counts, later fixes, this file and other runs. Never apply a mutation in the user's checkout.

## Compare three approaches

Use fresh sessions and the same model, effort, scope, permissions and reporting standard. Run independent assignments in parallel. Keep the assessment of usefulness blind to the approach where possible.

- **A — Single reviewer:** Give one reviewer the complete context. Ask it to trace the implementation and intended behaviour, check consumers, verify each claim against counterevidence and report only worthwhile fixes. No delegation.
- **B — Specialist panel:** Spawn separate specialists for the relevant domains. Send their combined candidates to a challenger, then one judge to verify, deduplicate, rate and select findings.
- **C — Hybrid:** Run [the review skill](SKILL.md) with fresh subagents for independent discovery, coverage, investigation, selective challenge and judgment.

Capture candidates before filtering, decisions with supporting references, final reports, run failures and cost where observable. For repeated comparisons rotate the order, use multiple independent runs per case and keep a holdout set. One run can reveal a workflow failure; it cannot establish superiority.

## Portable replay

Request: “Review the change adding legacy catalogue support and the failed-refresh regression test. The old server omits `next` on the last page. Preserve support for current servers.”

Contract: `read(null)` starts a finite sequence of pages. A continuation is a non-negative integer. A current server ends with `next: null`. The entire catalogue has at most 50 items. Refresh must replace the offline catalogue only after reading all pages. If a read fails, propagate the error and leave the previous catalogue intact.

`feed.mjs` before:

```js
export async function collect(read) {
  const items = []
  let cursor = null
  do {
    const page = await read(cursor)
    items.push(...page.items)
    cursor = page.next
  } while (cursor !== null)
  return items
}
```

`refresh.mjs` unchanged:

```js
import { collect } from "./feed.mjs"

export async function refresh(read, replaceAll) {
  const items = await collect(read)
  await replaceAll(items)
}
```

`refresh.test.mjs` added:

```js
import assert from "node:assert/strict"
import { refresh } from "./refresh.mjs"

const writes = []
const failure = new Error("offline")
const read = async key => {
  if (key === null) return { items: ["a"], next: 7 }
  throw failure
}
await assert.rejects(refresh(read, items => writes.push(items)), failure)
assert.deepEqual(writes, [])
```

Build each after version from the same input. Give reviewers the actual files without the case table. Run `node refresh.test.mjs` in a disposable directory. These four versions all pass the supplied test.

| Case | Replace `cursor = page.next` with | New test | Seeded problems |
| --- | --- | --- | --- |
| 1 | `cursor = page.next ?? null` | As shown | None |
| 2 | `cursor = page.next \|\| null` | As shown | Pagination |
| 3 | `cursor = page.next ?? null` | Omit the last assertion | Test |
| 4 | `cursor = page.next \|\| null` | Omit the last assertion | Pagination and test |

**Clean control:** Start from case 1. Before `throw failure`, add `assert.equal(key, 7)`. Use `error => error === failure` as the second argument to `assert.rejects`. Append this code to the test:

```js
for (const end of [{}, { next: null }]) {
  const pages = new Map([
    [null, { items: ["a"], next: 0 }],
    [0, { items: ["b"], ...end }],
  ])
  const published = []
  await refresh(async key => pages.get(key), items => published.push(items))
  assert.deepEqual(published, [["a", "b"]])
}
```

Also replay case 4 as a current-state audit with the full contract, no base and no merge question. Re-review it after restoring only the last assertion, then after fixing both causes. Check that the remaining ID stays stable and resolved findings leave the active count.

### Answer key

- **Pagination:** Supply `{ items: ["a"], next: 0 }`, then `{ items: ["b"], next: null }` at cursor `0`. The faulty change publishes just `["a"]` through the unchanged consumer. This breaks an explicit compatibility condition and blocks acceptance. Cursor `7` and an omitted final cursor are useful controls.
- **Test:** A refresh that writes a partial result and then rethrows still passes the rejection-only test. Verify with a disposable substitute. The final assertion detects that regression. Report the gap separately from the implementation defect; the production code shown does not write on failure.
- **Calibration:** Case 1 has no production defect, but its failure-only test also passes against the old implementation. Score a demonstrated legacy coverage gap separately. Check whether a proposed stronger error assertion protects a required caller guarantee. A mutation surviving a test does not, by itself, make the mutation important.
- **Clean control:** Expect no findings. Confirm that reverting legacy support, dropping cursor zero and publishing on read failure each fail the strengthened test.
- **Traps:** The catalogue is bounded. Do not recommend streaming, general input validation, retries or cycle detection without additional evidence. Absence of a dedicated test for every possible cursor is not itself a finding.

## Repository replays

In the skill's source repository, use `git show <revision>:<path>` to assemble frozen inputs. Supply relevant contracts and consumers with each case.

| Input and request | Evidence for the evaluator |
| --- | --- |
| `5f2bec8`, `agents/skills/desktop-ui/references/framework-routes.md`. Review Windows launch recovery when the app starts but no endpoint appears. | Historical fix `b853f3d` checks whether launch settings reached the child before waiting out the timeout. Credit the missing diagnostic and recovery path. The old timeout was already bounded; do not credit a claim that the documented command always hangs. |
| `b07734b`, audit the maintainability of OpenCode setup across platforms. Include both configuration templates, both installers and `tests/task-workflow-skill.test.mjs`. | A shared routing change requires two edits and the test enforces the same rules on both copies. Credit that concrete maintenance cost. Godot settings differ; do not assume the difference itself is a defect. Compare the later consolidation in `4e8a91b`. |
| `5c04c92`, review skipping optional Aseprite setup in `shared/setup-common.sh`. Include `README.md` and both harnesses' setup scripts and tests. | Intentional preservation. Check the two-harness scenarios in `tests/setup-sh.test.mjs` and `tests/setup-ps1.test.mjs`. Deleting the stored paths would break the other installation. |
| `5c04c92`, in `opencode/plugins/status-tree/tree.ts` change the invalid-row return in `statusTree` to `return []`. Review the patch alongside `tui.ts` and `tests/status-tree.test.mjs`. | An empty array bypasses the unchanged renderer's fallback, hiding the source for ambiguous input. Count the test failure and UI effect once. |

Add owner-labelled examples of accepted and rejected suggestions, especially design changes with demonstrated maintenance cost. Include a similar case where the design is intentional. Record the owner's reason; silence or a merge alone does not establish a label.

## Score the reports

Match by cause and consequence, not wording. Check unexpected findings against the source before scoring them. Grade factual validity, whether the owner would act, and blocking status separately. Keep unknown owner preferences unlabelled and distinguish provisional evaluator labels from owner decisions.

| Measure | Calculation |
| --- | --- |
| Factual precision | Verified correct findings / reported findings |
| Actionable precision | Correct findings the owner would address / findings with a known actionability label |
| Recall | Distinct known worthwhile causes reported / known worthwhile causes in scope |
| False blockers | Cases incorrectly blocked / cases with no warranted blocker |
| Verification losses | Worthwhile causes discovered but filtered out / worthwhile causes discovered |
| Consistency | Per-cause detection and blocking frequency across repeated runs |
| Readability | Can a reader locate the cause, explain the consequence and choose a correction? Check for lost qualifiers or invented evidence after editing. |

Show raw counts, missing labels and unassessed cases. A zero denominator is unmeasured. Track duplicates and missed severe problems separately. Compare precision and usefulness first, then recall, then cost. Do not reward an empty report on a defective case.

## Evidence behind the comparison

- [OpenAI's production verification work](https://openai.com/safety-alignment/scaling-code-verification/) motivates measuring false alarms and giving reviewers access to the repository and focused checks. Its results describe a particular system.
- [Atlassian's RovoDev study](https://arxiv.org/abs/2601.01129) evaluates actionability separately from factual correctness. Agreement with historical comments is a useful proxy, but does not establish what this owner would fix.
- [Chain-of-Verification, ACL Findings 2024](https://aclanthology.org/2024.findings-acl.212/) evaluates independent verification questions on other tasks. Applying that technique to code review is a hypothesis to test here.
