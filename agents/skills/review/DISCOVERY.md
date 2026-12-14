# Discover candidates

Run the two generalists independently over the same scope. Give each the request, boundary and access to primary sources. Let them form their own risk assessments before showing them any proposed failure scenarios. Assign specialists in parallel where the risk map warrants it.

For a large codebase, divide discovery by user workflow or contract. Cover both perspectives across the partitions and explicitly assign interactions that cross them. Keep an end-to-end view of the system. A file-by-file split alone can miss failures between otherwise correct components.

## Generalist A: implementation first

Start with the actual code or complete change. Follow inputs, state transitions, outputs and error propagation. Identify assumptions, then check which callers and supported states satisfy them. Look for guarantees that disappear on alternative paths, including retries, partial success, cancellation and cleanup. Follow changed contracts out to unchanged consumers. Check what the tests would actually detect.

## Generalist B: behaviour first

Start with requirements, examples, interfaces and user workflows. Establish expected outcomes before inspecting how the implementation achieves them. Trace representative success, boundary and failure cases backwards from what the user or downstream system observes. Check for missing behaviour, incompatible assumptions across components and promises the implementation cannot keep.

## Return from each discovery assignment

Return two compact sections:

- **Coverage:** Behaviour → source locations and paths actually traced → checks and outcomes → gaps. Include evidence that an apparent problem is prevented.
- **Candidates:** One entry per distinct problem. Give the location, expected behaviour and basis, reachable trigger, actual effect, consequence, change relationship if applicable, and any contrary evidence or open question. Include a possible correction when known.

Investigate substantive design, maintainability, UX and testing problems as well as defects. Name the cost already imposed or the specific failure left undetected. Avoid style preferences, hypothetical future requirements and missing tests without a consequence.

Do not set a findings quota or discard a material lead just because it needs another source or a focused check. Flag the missing fact. If nothing warrants investigation, return coverage with no candidates.
