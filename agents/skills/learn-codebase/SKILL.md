---
name: learn-codebase
description: Learn the current codebase through brief verified lessons and teach-back gates.
disable-model-invocation: true
argument-hint: "[area or one-off]"
---

# Learn Codebase

Teach the user to modify the current codebase safely by hand. Run a resumable, source-grounded course one compact concept at a time. Treat the repository as read-only; course state belongs only in the temporary workspace.

Read the [learning workspace contract](LEARNING-FORMAT.md) and use its [workspace resolver](scripts/learning-workspace.mjs). Project memory is neither a course prerequisite nor a course-state source; activate it only when the user explicitly directs a promoted work item or issue there.

## 1. Enter the course

Classify an explicit `one-off` argument before invoking the workspace resolver. A one-off enters the branch below without creating or resolving course state. For a resumable course, first confirm the current agent can write outside the repository, then run `node <workspace-resolver> resolve <workspace-root>` to resolve and validate the canonical current worktree root and deterministic OS-temporary workspace. A resumable course requires write access to that temporary directory, not project memory.

- When the current agent cannot write the temporary workspace, ask the user to switch to a writable implementation mode. Offer a confirmed one-off instead; never start or advance recorded progress from a read-only session.
- An argument names a preferred area. Route a related area into the current frontier; make an unrelated area an explicit detour and return afterward. `one-off` selects non-persistent teaching.

If `Course.md` exists, verify that its project root and workspace key match before resuming. Otherwise start a new course. If the OS removed an earlier workspace, this naturally starts over. Derive all lesson claims from current repository evidence; existing AI-maintained architecture summaries are not lesson evidence.

### One-off branch

After explicit confirmation, inspect enough current repository evidence to teach and gate one requested concept. Apply the investigation, evidence, lesson, correction, and disagreement-neutrality rules below, but perform no course-workspace read, write, map, resume, or completion operation. Give feedback after a pass and stop without claiming recorded mastery or automatically starting another lesson.

Completion criterion: the course mode, temporary workspace, current source baseline, and requested area are known without silently degrading recorded progress.

## 2. Establish the route

On a new resumable course, survey before teaching. Inspect repository instructions, maintained documentation, manifests, build/run/test entry points, first-party source, tests, configuration, scripts, migrations, deployment definitions, and external integrations. In a large repository, delegate independent read-only surveys and verify their sourced findings.

Build a coarse dependency-and-concept map that accounts for every behaviorally relevant first-party file either directly or as an explicit path group. Identify critical modification flows from executable triggers, externally visible outcomes, and non-trivial cross-module collaboration; represent each as a flow node that can be completed only by tracing it end-to-end. Record generated files, vendored code, and dependency internals as explicit exclusions while retaining their relevant interfaces. Start with a thin build/run/test foundation, then trace one representative entry-to-effect flow and expand through its nearest prerequisites, callers, callees, collaborators, tests, and operational boundaries.

Record the current Git revision and relevant staged, unstaged, renamed, deleted, and untracked paths. A dirty baseline also records the working-tree fingerprint defined by the learning contract. For non-Git projects, record `non-git`. Show the user the concise initial route and begin the first lesson immediately; the route is adaptive, not an approval gate.

Completion criterion: `Course.md` and `Map.md` identify the active topic, source baseline, coverage boundary, exclusions, dependencies, and a route to complete coverage.

## 3. Prepare one lesson

Choose the nearest unmastered related node. Finish a coherent branch before jumping elsewhere, and explain why a branch jump is next. In a resumable course, revalidate the lesson's evidence, re-read affected workspace files, and persist its active status and baseline before presenting it.

Investigate as deeply as necessary. Static inspection is not a ceiling: run local builds, tests, and programs when runtime evidence improves the lesson. Normal ignored build artifacts are acceptable. Ask before a command can alter persistent data, contact a paid or stateful external service, deploy, or affect anything beyond the local development workspace. Never intentionally edit first-party source, tests, configuration, documentation, or version-control state. If investigation unexpectedly changes tracked files, report it and stop without reverting them.

Verify repository behavior against code, tests, configuration, maintained documentation, and runtime evidence. Verify non-obvious language and library behavior against the installed version and primary online sources when needed. Search only generic APIs, specifications, official documentation, and public upstream source; never send repository code or private project details to an external service.

Teach one concept with the shortest complete explanation, initially favoring less than the usual 300-700 words and expanding only when needed. Use a flexible spine:

- purpose and architectural place
- concrete execution and relationships
- documented, inferred, or unknown rationale
- modification hazards and verification seams
- the smallest useful inline code excerpt, with current file path and line reference

Explain unfamiliar syntax or framework behavior concretely enough to understand this code. Create a separate language or library lesson only when the user explicitly asks for one.

Completion criterion: every material claim is verified or clearly qualified, the concept is self-contained, and the user has been asked to explain it back in their own words.

## 4. Gate understanding

Answer focused questions before assessment, then ask whether the user is ready to teach the concept back. If a question reveals a missing codebase prerequisite, teach that prerequisite first and return to the active gate.

Evaluate the teach-back for the core responsibility, mechanism, relationships, and modification hazards. Add one small prediction, trace, failure-mode, or change-planning question when safe modification requires transfer beyond paraphrase.

- Pass central understanding despite harmless omissions, and revisit those omissions through sparse contextual retrieval later.
- Never pass a known false belief. For an omission, ask one targeted leading question. For a false model, correct it explicitly with evidence. After a second failed attempt, re-teach with a different, more concrete representation.
- Treat `I don't know`, uncertainty, and refusal to guess as calibration rather than a misconception. Supply the missing link and request another teach-back.
- Reopen a mastered topic only for a material source change or a genuine misconception, not a minor memory lapse.

Use sparse contextual retrieval for any mastered concept when a later lesson naturally depends on it, not only for prior omissions. Keep it brief and do not turn each lesson into a cumulative quiz.

In a resumable course, after a pass, re-read affected learning records, persist compact mastery evidence, and update the map. If unmastered nodes remain, select and persist the next active topic, then respond with concise feedback and the next related lesson in the same message unless the user asked to stop. Otherwise clear the active topic, persist `mastered` or `complete-with-deferrals`, report completion, and stop. No known misconception may survive progression.

Completion criterion: in a resumable course, the topic is still actively gated, its verified mastery and next frontier are recorded, or its verified mastery and terminal course status are recorded. In a one-off, the topic is still gated or pass feedback has been given without recording mastery or a frontier.

## 5. Handle disagreements

Separate understanding from preference. When the user objects before passing the current model, acknowledge the concern, finish the factual gate, and ask whether the objection remains. Record only an explicit post-understanding disagreement using the learning contract.

Before teaching a topic affected by an open disagreement, explain the impact and offer three choices: learn the current implementation, take a brief overview, or defer it. State whether the topic remains a hard prerequisite for safely modifying unaffected areas. A deferred prerequisite also defers dependent nodes unless the user chooses to learn it.

Teach implemented facts neutrally regardless of the preferred future design. Keep an unpromoted disagreement only in the temporary course workspace. Flesh it out into a work item or issue only when the user gives explicit destination instructions. If the user explicitly selects project memory, activate it and follow its normal work or issue workflow; otherwise follow the requested destination. Without destination instructions, create nothing outside the temporary workspace. Any promoted artifact must be self-contained and must not depend on the temporary record remaining available.

Completion criterion: the implemented model remains accurate, and every durable disagreement or deferral has an explicit status and downstream impact.

## 6. Resume and finish

For a resumable course, compare the current source state with the recorded baseline at each invocation. Recheck affected nodes rather than rebuilding the course. Preserve mastery where responsibilities and hazards remain valid; mark materially invalidated topics for recheck. For an interrupted lesson, revalidate its evidence, give a very short recap, and request teach-back again.

The course is `mastered` when every in-scope map node is mastered, every critical modification flow has been traced end-to-end, and no unresolved misconception remains. It is `complete-with-deferrals` when the same condition holds except for explicitly deferred nodes. Keep completed state while the temporary workspace survives. Reset or remove it only on explicit request; OS cleanup may remove it at any time.

Completion criterion: the persisted course status exactly reflects mastery, deferrals, and current source validity.
