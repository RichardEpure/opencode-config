---
name: issue
description: Use when the user asks to draft, preview, create or rewrite a tracker issue, turn a discussion into a ticket, or write up a bug report or change proposal.
---

# Issue

For a standalone request, follow the steps in order. When another workflow supplies a tracker and requests specific steps, use that tracker, complete only those steps and return the result to the caller.

## Establish the request

Read the relevant code, supplied observations, repository guidance, issue templates and representative issues. For an edit, read the current issue and preserve unrelated content. Ask only about gaps that materially change the scope or expected behaviour.

For a standalone request to preview or publish an existing draft, keep the supplied text verbatim and continue at [Choose the tracker](#choose-the-tracker).

Choose the format by intent: a **bug report** describes behaviour that fails an existing expectation; a **proposal** requests a feature, improvement or other change. An investigation into a reported failure is a bug report even when the cause is unknown.

## Write the issue

Write a self-contained issue in plain, jargon-free language. Include only context that helps the reader understand the work. Follow required repository fields and include optional sections only when they add useful information.

- **Title:** Name the requested change or observed symptom in a short phrase.
- **Overview:** Start the body with one or two unheaded sentences explaining who is affected and why the issue matters.

### Proposals

Describe the desired outcome. Under `## Changes`, give each distinct change one concise, action-led bullet in logical order. Include implementation details only when already decided. For a small proposal, the overview can stand alone if it fully describes the change.

Example: **Let project owners invite members by email**

```markdown
Project owners currently need an administrator to add members.

## Changes
- Let owners send invitations by email.
- Show pending invitations in the member list.
- Let owners cancel pending invitations.
```

### Bug reports

After the overview, use these sections in order:

- `## Steps to reproduce`: Number the actions that trigger the bug. When the steps are unknown, describe the circumstances in the overview instead.
- `## Expected behaviour`: State the result the user should see.
- `## Observed behaviour`: Describe what actually happened, including any relevant error message. Keep suspected causes distinct from observations.
- `## Evidence`: Include useful evidence when available, such as a lookup ID, timestamp with time zone, environment, version, link or short fenced log excerpt.

## Finalise the wording

Redact sensitive details and preserve the remaining IDs, timestamps, logs, quotations, commands and links exactly. Apply [Humanizer](../humanizer/SKILL.md) once to newly written or explicitly revised prose. Check that the edit preserves the structure, technical meaning and references.

For a standalone draft, check the claims against the supplied evidence, show the title and body in chat and stop.

## Choose the tracker

When project memory is active, continue with the configured tracker's [publication workflow](../project-memory/ISSUE-WORKFLOW.md#publication). Otherwise default to the tracker for the repository's Git remote. Ask for the destination if the remote is missing or ambiguous.

## Validate the issue

- Confirm the destination, visibility and intended action. Before creation, search for duplicates. If a likely match exists, show its link or ID and clarify whether to update it or create a separate issue.
- Check claims against the available evidence and current project state. Confirm the scope, implementation choices and exact thresholds match agreed requirements or decisions.
- Inspect every proposed field and attachment for secrets, customer data, private paths, unnecessary personal details and anything unsuitable for the destination. Resolve concerns before previewing. Ask before changing supplied text.

## Preview and approval

Show the complete issue proposal in chat:

- Identify the target repository or local tracker, visibility where applicable and the proposed action. Link the existing issue when editing it.
- For creation or a title or body edit, show the exact title and complete Markdown body. Keep review notes and metadata outside the body.
- List proposed labels, attachments, parent, dependencies and other fields or related actions. For metadata-only updates, show just the target and exact changes.

For each attachment, retain its SHA-256 digest or stable remote content identifier for verification.

For a preview-only request, stop here. Otherwise ask whether to approve, revise or cancel the proposal. Wait for explicit approval. When another workflow includes the full preview in its approval decision, use that single decision.

## Publish

Immediately before writing, recheck the destination, content, attachments, relationships and tracker state. If the proposal changes or the tracker state changes materially, show the revised preview and obtain fresh approval.

Apply only the approved changes using the tracker's CLI, API or configured local storage workflow. Verify the saved issue and return its URL or local ID.
