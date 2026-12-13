import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { statusTree } from "../opencode/plugins/status-tree/tree.ts"

test("the skill's example highlights the selection and only its outstanding blocker chain", async () => {
  const doc = await readFile(new URL("../agents/skills/task-workflow/STATUS.md", import.meta.url), "utf8")
  const [, text] = doc.match(/```status-tree\r?\n([\s\S]*?)```/)
  const spans = statusTree(text)
  const highlighted = spans.filter(span => span.bold).map(span => [span.text, span.tone])
  assert.deepEqual(highlighted, [
    ["#104 Tokens", "orange"],
    ["#105 Registration", "red"],
    ["#106 Login", "blue"],
  ])
  const rows = spans.map(span => span.text).join("").split("\n")
  assert.equal(rows.length, text.trimEnd().split("\n").length)
  assert.equal(new Set(rows.map(row => row.indexOf("<"))).size, 1)
  assert.equal(new Set(rows.map(row => row.indexOf("["))).size, 1)
  assert.ok(rows.some(row => row.includes("#110 Repository") && row.includes("[Complete]")))
  assert.ok(rows.some(row => row.includes("#106 Login") && row.endsWith("[Blocked by #105]")))
})

test("direct blockers take precedence across shared paths and cycles", () => {
  const spans = statusTree(`L-0001 Parent <Parent> [Blocked by P2, P3] ←
├── P2 First <Task> [Blocked by P3, P4]
├── P3 Second <Task> [Blocked by L-0001]
└── P4 Third <Task> [In Progress] [PR #5]
#5 Unrelated <Parent> [Complete]`)
  const tones = spans.filter(span => span.bold).map(span => span.tone)
  assert.deepEqual(tones, ["blue", "red", "red", "orange"])
})

test("state labels keep independent colours, including pending parent acceptance", () => {
  const spans = statusTree(`#10 Example <Umbrella> [2/2 Complete] [Ready for Integration]
├── #11 One <Parent> [Complete]
└── #12 Two <Parent> [Complete]
#20 Other <Parent> [1/3 Complete] [Integration Branch]
├── #21 One <Task> [In Progress] [Checks Failed] [PR #50]
├── #22 Two <Task> [Blocked by #21]
└── #23 Three <Task> [Complete]`)
  assert.ok(spans.every(span => !span.bold))
  assert.deepEqual(spans.filter(span => span.text.trimStart().startsWith("[")).map(span => span.tone), [
    "yellow", "yellow", "green", "green", "purple", "muted", "purple", "red", "muted", "red", "green",
  ])
})

test("an unmerged base is a condition of available work, not a red blocker", () => {
  for (const state of ["Available", "In Progress"]) {
    for (const strategy of ["Linear Stack", "Integration Branch"]) {
      const spans = statusTree(`#102 Email <Parent> [${strategy}]
├── #104 Registration <Task> [Approved]
└── #105 Login <Task> [${state}] [Builds on #104] ←`)
      const tone = text => spans.find(span => span.text.trim() === text).tone
      assert.equal(tone("#104 Registration"), "base")
      assert.equal(tone("#105 Login"), "blue")
      assert.equal(tone(`[${state}]`), state === "Available" ? "base" : "purple")
      assert.equal(tone("[Builds on #104]"), "orange")
    }
  }
})

test("only verified completion turns green across the approval and merge lifecycle", () => {
  for (const [label, tone] of [
    ["0/3 Approved", "base"],
    ["2/3 Approved", "purple"],
    ["3/3 Approved", "yellow"],
    ["Awaiting Approval", "yellow"],
    ["Approved", "yellow"],
    ["Queued for Merge", "yellow"],
    ["Merged · Pending Completion", "yellow"],
    ["Complete", "green"],
  ]) {
    const spans = statusTree(`#107 OAuth <Parent> [${label}] [Linear Stack]`)
    assert.equal(spans.find(span => span.text.trim() === `[${label}]`).tone, tone, label)
  }
})

test("ambiguous or incomplete blocks fall back to their source", () => {
  assert.equal(statusTree("#1 Title <Task> [In prog"), undefined)
  assert.equal(statusTree("#1 A <Parent>\n#1 B <Parent>"), undefined)
  assert.equal(statusTree("#1 A <Parent> ←\n#2 B <Parent> ←"), undefined)
})
