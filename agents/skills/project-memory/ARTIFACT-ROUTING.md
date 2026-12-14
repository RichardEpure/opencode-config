# Durable Artifact Routing

Use this contract when project memory or its task workflow creates or updates durable project material.

## Choose the canonical home

1. Code, configuration, tests, and current external systems own implemented facts.
2. Existing maintained repository documentation owns the product, API, architecture, or contribution contract it documents.
3. Active external project memory holds private specifications, decisions, terminology, research, plans and work state.
4. The configured tracker owns issue contracts and operational issue state. When active memory has no `tracker` configuration, issue-producing workflows stop rather than creating a repository-local tracker.
5. Temporary reasoning and handoffs use an owner-only OS-temporary location and are not canonical records.

## Repository documentation

Project-memory reconciliation does not create or edit repository documentation by itself. When the repository has no documentation convention, keep AI-maintained material external rather than inventing one.

Ordinary requested repository work maintains existing documentation when the implemented change makes it stale. Existing documentation establishes the project's location and style. An agent may suggest a new document that follows that convention, but creates it only as part of requested repository work or after user approval.

When a maintained repository document or ADR covers a topic, reference its repository path or stable URL in memory and keep only supplementary context there.

## Issue and task references

Link local issues and workstreams to relevant [specifications](MEMORY-FORMAT.md#documentation) and [decisions](MEMORY-FORMAT.md#decisions). Keep private references in `## Memory Context` or the workstream. Give published issues enough context to understand the deliverable and verify acceptance using only material available to their readers.

## Agent ownership

The primary agent chooses the destination and performs canonical writes. Subagents return sourced findings and proposed content. Repository deliverables remain in the repository; AI continuity remains external when memory is active.

Keep credentials, private keys, customer data, and unnecessary personal information out of every destination except an approved secret store.
