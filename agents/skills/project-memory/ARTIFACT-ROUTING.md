# Durable Artifact Routing

Use this contract when project memory or its task workflow creates or updates durable project material.

## Choose the canonical home

1. Code, configuration, tests, and current external systems own implemented facts.
2. Existing maintained repository documentation owns the product, API, architecture, or contribution contract it documents.
3. Active external project memory owns AI-maintained continuity: private intent, accepted rationale, terminology, research, explanations, plans, and work state.
4. The configured tracker owns issue contracts and operational issue state. When active memory has no `tracker` configuration, issue-producing workflows stop rather than creating a repository-local tracker.
5. Temporary reasoning, previews, and handoffs use an owner-only OS-temporary location and are not canonical records.

## Repository documentation

Project-memory reconciliation does not create or edit repository documentation by itself. When the repository has no documentation convention, keep AI-maintained material external rather than inventing one.

Ordinary requested repository work maintains existing documentation when the implemented change makes it stale. Existing documentation establishes the project's location and style. An agent may suggest a new document that follows that convention, but creates it only as part of requested repository work or after user approval.

When a repository ADR or other maintained document covers an external-memory decision, keep a short external decision record that links to it and stores only supplementary private or AI-specific context. Do not maintain two complete writable copies.

Private human-oriented codebase understanding may summarize implemented relationships when reconstructing them from source is cognitively expensive. It remains a source-anchored orientation cache: maintained repository architecture documentation governs what it documents, and external memory links to or supplements that material instead of copying it. Cheap inventories and generated restatements of source stay out of both destinations.

## Agent ownership

The primary agent chooses the destination and performs canonical writes. Subagents return sourced findings and proposed content. Repository deliverables remain in the repository; AI continuity remains external when memory is active.

Keep credentials, private keys, customer data, and unnecessary personal information out of every destination except an approved secret store.
