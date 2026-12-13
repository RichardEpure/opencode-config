---
name: pull-request
description: Use when the user asks to draft, preview or open a pull request (PR) or merge request (MR), or rewrite its title or description.
---

# Pull request

## Inspect the change

Identify the host, repository, source and target branches, draft status and any related issues. Check the repository's contribution rules and applicable PR or MR template. Look for an existing request before proposing a new one. If one already exists, show its link and confirm the intended action before replacing any text.

Read the full change from the merge base with the target branch, not just the latest commit. Include uncommitted work only when it is part of a displayed commit plan for this request. For a stacked change, compare against the layer immediately below it.

## Write for the reviewer

Follow required repository conventions. Otherwise:

- **Title:** Sum up the change in one short line. Start with a capitalised imperative verb and omit the final period.
- **Description:** Go straight to concise bullets in jargon free, plain, natural language. Give each distinct change one bullet. Group the files and supporting edits that deliver the same behaviour. Skip introductions and headings that repeat the title or bullets.
- **Context:** Describe the final result. A reviewer who has only the diff and linked issues should understand every point. Leave out the conversation, abandoned ideas and comparisons with alternatives that were never in the code.
- **Checks:** Omit testing and verification sections by default. Skip routine CI checks, even when run locally. Mention an extra check only if it was performed and adds useful information, e.g. “I opened the invitation in a second browser and confirmed the new member could join.”
- **Issues:** Use verified references and the repository's linking rules. Use a closing keyword only when merging this request should close the issue.

Example title: **Add project member invitations**

```markdown
- Let project owners invite people by email.
- Show pending invitations in the member list.
- Expire unused invitations after seven days.
```

## Preview and wait

Before previewing a description you drafted or were asked to rewrite, use [Humanizer](../humanizer/SKILL.md) for a final wording pass. Keep the template, one bullet per change, technical meaning and issue references. Check the result against the diff and actual observations. Add no facts, examples, assumptions or conversation history. Leave supplied text intact unless asked to edit it.

Show the repository, source → target, draft or ready status, and any required push outside the proposed text. Display the **exact title and complete Markdown description** in chat, including issue references. For writing or preview only, stop here.

For publication, ask whether to approve, revise or cancel. Wait for explicit approval of the displayed request, including drafts. A request to open a PR or MR starts preparation. It does not approve unseen text. When another workflow includes this preview in its publication decision, use that single decision.

## Publish

Recheck the diff, branches, existing request and proposed text. If the change, destination or wording differs, show the revised preview and wait again. Push only if approved. Use the host's CLI or API to publish the exact approved text and settings. Verify the result and return its URL.
