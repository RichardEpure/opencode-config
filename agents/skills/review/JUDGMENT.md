# Decide what merits attention

Give a fresh judge the requested scope, applicable decisions, verified facts, contrary evidence and source locations. Split large reviews by behaviour if necessary. Withhold proposed ratings and reviewer identities. The judge evaluates value and severity; it sends factual gaps back to investigation instead of guessing.

## Decide whether to report

Ask: **Knowing the evidence and the cost of leaving this alone, would the owner want to change something?**

Require a reachable consequence, a reason to address it in this scope and a proportionate direction for correction. Consider frequency, affected users, recovery cost, existing mitigations, accepted trade-offs and the risks of the remedy. A rare irreversible loss can justify action. A weak proposed fix does not invalidate a real problem; give the desired outcome if the best implementation is unclear.

| Observation | What makes it worth reporting |
| --- | --- |
| Repeated business logic | The supported import and edit paths enforce different limits, or a routine policy change already requires error-prone coordinated edits. |
| Slow-looking code | The workload and call frequency expose a concrete delay or resource cost. Complexity alone is insufficient. |
| Missing test coverage | A named regression would pass the test meant to catch it, or a consequential supported workflow lacks a required check. |
| UX or accessibility | A real workflow loses input, focus, feedback or the ability to complete an action. |
| Intentional change | A separate, unintended consequence violates a retained guarantee. The old behaviour by itself is not the requirement. |

For a test that still passes with altered code, identify the guarantee that the alteration breaks. Two implementations can be observably different to the test author but equivalent to every supported caller. When a regression test is part of fixing a production defect, include it in that fix. Report a separate test issue only if it protects a different guarantee.

Dismiss preferences, general best practices, speculative extensions and routine nits. Check evidence against the owner's actual conventions and decisions. Do not assume that every policy deviation or every opportunity for refactoring merits intervention.

## Return a decision for every candidate

- **Confirmed:** The evidence establishes the problem, its relevance and why it is worth fixing. Return the trigger, consequence, decisive references, material counterargument and resolution, correction, category, severity and blocking decision.
- **Dismissed:** Refuted, outside scope, intentional without demonstrated harm, or true but not worth fixing. Record which and why.
- **Unresolved:** A material premise could not be established. Name the missing evidence.
- **Duplicate:** Reference the surviving candidate and preserve any distinct evidence.

Only confirmed findings appear in the report. Record why genuine but low-value observations were filtered separately from factual refutations.

## Rate confirmed findings

Rate realistic impact in this project, taking exposure and recovery into account. Never use severity to express uncertainty.

| Severity | Consequence |
| --- | --- |
| Critical | Immediate intervention is warranted, e.g. widespread irreversible data loss in normal operation. |
| High | An important workflow or guarantee fails with substantial impact, e.g. saving one record overwrites another. |
| Medium | A material problem under supported conditions, e.g. a failed save discards edits the user must re-enter. |
| Low | A smaller, concrete cost worth removing, e.g. cancelling a dialog forces keyboard users to retrace the page. |

Choose one primary category that helps route the fix, such as correctness, compatibility, reliability, security, performance, architecture, maintainability, testing, UX, accessibility or documentation.

Decide blocking status independently when there is a merge or acceptance decision. Block only when the verified consequence makes proceeding unacceptable or violates a required acceptance condition. State why it must be fixed first. A medium issue can block acceptance. A coverage gap is not a confirmed blocker.

The coordinator checks consistency across decisions and merges any remaining duplicates. If the judge proposes a blocker that has not yet been [challenged](CHALLENGE.md), challenge it and have the judge reassess it before reporting.
