# Verify a candidate

Use a fresh investigator who did not propose the finding. Give significant issues their own investigator. Batch small related questions only when they share the same context and each will receive a separate answer.

## Ask without suggesting the answer

Send the scope, source locations, relevant contracts and a neutral question about observable behaviour. Withhold the original claim, recommended fix, votes and verdict. Get the investigator's account before comparing it with discovery.

For example, ask:

> When someone saves a customer, switches selection during validation and waits for completion, which customer ID and field values reach persistence? What, if anything, prevents that sequence?

For a test, ask which outcomes make its assertions pass. For a design concern, ask how a specific supported change or operation propagates through the system and what it costs.

## Investigator

Establish the following from primary evidence. Cite the smallest useful file and line ranges for each decisive step.

| Question | Evidence |
| --- | --- |
| What should happen? | Current requirement, contract, invariant or supported user expectation. Distinguish it from a preference. |
| Can the scenario occur? | Actual entry point, inputs, configuration, state and event ordering. Check both caller and callee guarantees. |
| What happens? | Trace values and effects to the observable result. Check guards, defaults, recovery and downstream handling. |
| What changes? | For a diff, compare the same path before and after, including the unchanged consumer. Identify the causal change or unmet requirement. |
| What is the consequence? | Affected users or maintainers, concrete harm, realistic exposure and recoverability. |
| What would change the conclusion? | Strongest contrary evidence, relevant controls, unresolved facts and any decisive next check. |

Return the answers per question, with exact checks and outcomes. Label what you observed, what follows from code and what you could not establish. A conclusive trace is enough. A passing test only rules out what its assertions cover.

## Focused checks

Run a focused check when observing the behaviour would materially improve the answer, unless the caller or environment restricts execution.

- Use existing focused tests, a non-destructive in-memory probe or a local UI check. Inspect the command and its effects first. Use [Playwright CLI](../playwright-cli/SKILL.md) for web flows or [Desktop UI](../desktop-ui/SKILL.md) for a desktop renderer when applicable.
- Verify the test target matches the reviewed snapshot. Isolate test data, profiles and processes. Coordinate checks sharing a resource through the parent. Avoid installs, edits to the reviewed code, snapshot updates and writes to real services or user data. Clean up only resources created for this check.
- Vary the suspected trigger while holding other conditions fixed. Compare with a normal control and the base revision where available. For a weak test, establish whether its assertions distinguish the intended result from the regression. Use a disposable substitute or in-memory probe rather than changing the user's implementation.
- If execution is unavailable or a check fails for an unrelated reason, use another source of evidence. Record the limitation rather than treating it as proof.

## Compare

The coordinator compares the independent answer with the candidate. Narrow overstated claims to the conditions actually established. Investigate any different defect as its own candidate. Route material disagreement or a potential blocker to [challenge](CHALLENGE.md). Keep the supporting and opposing evidence together for [judgment](JUDGMENT.md).
