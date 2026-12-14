# Present the review

Write for someone deciding what to fix. Use plain Markdown that works in a terminal. Follow an explicit user or host format first, including a required schema or a surrounding workflow's report. Put the same evidence into the available fields.

## Lead with the decision

- **Change review:** Give the recommendation, number of findings and any blockers. Identify the reviewed comparison or working state. Recommend changes before merging only for confirmed blockers.
- **Current-state review:** Name the scope and most consequential result. Omit merge language and blocking columns when no acceptance decision was requested.
- **Incomplete review:** Put a material limitation next to the conclusion. Say what it prevents you from assessing. Never turn missing evidence into a clean verdict.
- **No findings:** Say so directly. Include only useful scope and verification details. For example: “No actionable findings in the staged setup changes. I checked both installers and the shared configuration they read.”

For one finding, include its severity in the heading and skip the summary table. For several, group by severity from Critical to Low, with blockers first within each group, then practical impact. Omit empty groups. Add a small severity/count/blocking table for longer reports and an index of IDs and titles if it helps navigation. Never truncate worthwhile findings to reach a target count.

## Make each finding usable

1. Assign `F1`, `F2`, etc. in initial report order. Keep IDs attached to the same root causes across follow-ups and re-reviews. Never renumber survivors or reuse resolved IDs. Identify verified resolutions separately from active findings.
2. Write a title that names the consequence. Prefer “Cancelling an edit drops keyboard focus” to “Accessibility issue”. Show the category and flag blockers explicitly.
3. Cite the narrowest useful `path:line` or range at the reviewed revision. For a change, lead with the causal edit and cite unchanged consumers as needed. Label old-side locations for deleted code. Use a symbol or other stable locator if exact lines are unavailable.
4. Explain the trigger, mechanism and practical effect in a short paragraph. Include the decisive trace or observation. Address a serious objection where it changes how the reader would assess the issue. Explain why a blocker cannot wait.
5. Give the smallest useful correction or outcome. Mention a regression check when it clarifies what a successful fix must do.

End with checks actually run and any remaining material gaps if they add information. Keep dismissed leads, unverified allegations, agent discussions, confidence scores, filler praise and process statistics out of the report.

## Example

Illustrative change review:

```markdown
**Request changes.** Two findings in `customer-editor` against `main`. Fix F1 before merging to prevent one customer's edits from overwriting another's data.

## High

### F1. Switching customers during a save can overwrite the wrong record

**Blocking** · Correctness · `src/CustomerEditor.tsx:142–158`

The editor captures the form values before validation but reads the selected ID afterwards. It disables Save while validation runs, yet the customer selector stays active. With validation delayed, switching from Alice to Bob sent Alice's address to Bob's record.

**Fix:** Capture the ID with the form values. Check that changing selection during validation still saves to the original record.

## Medium

### F2. The retry test passes without a retry

Testing · `tests/saveCustomer.test.ts:87–109`

The test simulates a failure followed by success. It only checks that the spinner disappears, which also happens after the first failure. The assertion cannot tell whether the second request ran.

**Fix:** Assert that the second request completes and the editor displays the saved values.
```

Illustrative partial audit:

> No actionable findings in the migration paths I could verify. I checked fresh installs and upgrades from v3. I couldn't assess v2 upgrades because the v2 schema was unavailable.

## Final check

Apply [Humanizer](../humanizer/SKILL.md) to newly authored prose, including titles and explanations. Keep the requested structure, identifiers, ratings, references, links, quotations, commands and technical terms intact. Compare the edit with the decisions and original evidence. Restore any lost condition, uncertainty or distinction between observed and inferred behaviour. Check counts, locations and blocker status. Return only the finished review.
