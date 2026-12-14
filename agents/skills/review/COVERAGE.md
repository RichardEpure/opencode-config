# Check coverage

Give a fresh coverage reviewer the scope, risk map, primary sources and combined **coverage** notes. Withhold candidate conclusions. Run this check even when discovery returns no candidates.

## Coverage reviewer

Reconstruct the important workflows independently. Compare them with the paths actually traced. Look for missing requirements, shared assumptions, unexamined consumers, interactions between assignments and supported states that were only mentioned. Spot-check the cited evidence. A file read or a passing suite alone does not establish coverage.

Return each material gap as:

> Behaviour and consequence → missing evidence → specific question → source or check that could answer it.

Distinguish work that can be done now from an external limitation. Return no gaps when the evidence supports that conclusion.

## Coordinator

- Assign answerable gaps to fresh reviewers. For high-risk changes, also run a fresh end-to-end second look without the findings or earlier coverage notes. Ask the reviewer to derive failure cases from the original request and sources.
- Update the coverage map after each round. Reopen it if verification uncovers another affected path. Continue while a material question has a new way to answer it. Stop repeating investigations that cannot produce new evidence. Record consequential gaps that remain.
- Collect the **union** of candidates from all passes, including the coordinator's own discoveries. Never vote on inclusion. Give candidates internal IDs and keep their evidence through verification.
- Mark a duplicate only if the causes and correction coincide. Preserve distinct triggers, affected consumers and counterevidence under the surviving ID. Separate independent failures at the same line. Revisit grouping if investigation changes the diagnosis.

Account for every candidate. Set aside clearly out-of-scope observations with a reason. Send every distinct candidate that could reach the report to [investigation](INVESTIGATION.md), including single-reviewer discoveries.
