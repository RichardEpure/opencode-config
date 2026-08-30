import assert from "node:assert/strict"
import { access, readFile } from "node:fs/promises"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const workflow = path.join(root, "agents", "skills", "task-workflow")

async function read(relativePath) {
  return readFile(path.join(root, relativePath), "utf8")
}

test("task-workflow routes automated runs to a complete branch", async () => {
  const router = await read("agents/skills/task-workflow/SKILL.md")
  const automate = await read("agents/skills/task-workflow/AUTOMATE.md")

  assert.match(router, /\*\*Automate:\*\*.*\[AUTOMATE\.md\]\(AUTOMATE\.md\)/)
  assert.match(router, /automate every task under one parent/)

  const steps = automate.match(/^## \d+\./gm) ?? []
  const criteria = automate.match(/^Completion criterion:/gm) ?? []
  assert.equal(steps.length, 6)
  assert.equal(criteria.length, steps.length)
})

test("all local task-workflow Markdown links resolve", async () => {
  const files = [
    "SKILL.md",
    "CONTRACT.md",
    "DECOMPOSE.md",
    "EXECUTE.md",
    "AUTOMATE.md",
    "INTEGRATE.md",
    "STACKS.md",
    "TRACKERS.md",
  ]

  for (const file of files) {
    const contents = await readFile(path.join(workflow, file), "utf8")
    const links = contents.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)
    for (const [, target] of links) {
      if (/^(?:https?:|#)/.test(target)) continue
      const pathname = target.split("#", 1)[0]
      if (!pathname) continue
      await access(path.resolve(workflow, pathname))
    }
  }
})

test("automation subagents enforce their ownership boundaries", async () => {
  const worker = await read("opencode/agents/task-worker.md")
  const reviewer = await read("opencode/agents/task-reviewer.md")

  assert.match(worker, /^mode: all$/m)
  assert.match(worker, /^  "\*": deny$/m)
  assert.match(worker, /^  task: deny$/m)
  assert.match(worker, /^  bash: deny$/m)
  assert.match(worker, /^  edit: allow$/m)
  assert.match(worker, /^  external_directory: deny$/m)

  assert.match(reviewer, /^mode: all$/m)
  assert.match(reviewer, /^  "\*": deny$/m)
  assert.match(reviewer, /^  edit: deny$/m)
  assert.match(reviewer, /^  bash: deny$/m)
  assert.match(reviewer, /^  external_directory: deny$/m)
  assert.match(reviewer, /Do not edit files/)
})

test("automation children use primary-supplied project-memory snapshots", async () => {
  const instructions = await read("opencode/AGENTS.md")
  const contract = await read("agents/skills/task-workflow/CONTRACT.md")
  const automate = await read("agents/skills/task-workflow/AUTOMATE.md")

  assert.match(instructions, /Automated task-workflow child agents/)
  assert.match(instructions, /primary performs project-memory activation, lock-aware reads, and skill loading/)
  assert.match(contract, /Supply relevant external material as stable content/)
  assert.match(automate, /Supply the content itself rather than an external path/)
  assert.match(automate, /Inline relevant external source content/)

  for (const agent of [
    "task-worker",
    "task-reviewer",
    "godot-task-worker",
    "pixel-art-task-worker",
  ]) {
    const contents = await read(`opencode/agents/${agent}.md`)
    assert.match(contents, /has performed any project-memory activation, lock-aware\s+reads, and\s+skill loading/i)
    assert.match(contents, /external project memory or installed\s+skills directly/)
    assert.match(contents, /block/i)
  }
})

test("OpenCode prevents Task-tool dispatch of directory-scoped automation agents", async () => {
  const windows = JSON.parse(await read("opencode/windows.jsonc"))
  const portable = JSON.parse(await read("opencode/opencode.json"))

  for (const config of [windows, portable]) {
    const buildTasks = config.agent.build.permission.task
    const planTasks = config.agent.plan.permission.task
    for (const agent of [
      "task-worker",
      "task-reviewer",
      "godot-task-worker",
      "pixel-art-task-worker",
    ]) {
      assert.equal(buildTasks[agent], "deny")
      assert.equal(planTasks[agent], "deny")
    }
    assert.equal(planTasks.godot, "deny")
    assert.equal(planTasks["pixel-art"], "deny")
  }
})

test("specialized automation workers keep Git and other worktrees unavailable", async () => {
  for (const agent of ["godot-task-worker", "pixel-art-task-worker"]) {
    const contents = await read(`opencode/agents/${agent}.md`)
    assert.match(contents, /^mode: all$/m)
    assert.match(contents, /^  "\*": deny$/m)
    assert.match(contents, /^  task: deny$/m)
    assert.match(contents, /^  bash: deny$/m)
    assert.match(contents, /^  external_directory: deny$/m)
    assert.match(contents, /Keep changes uncommitted/)
  }
})

test("both setup scripts deploy custom subagents", async () => {
  const windowsSetup = await read("setup.ps1")
  const linuxSetup = await read("setup.sh")

  assert.match(windowsSetup, /New-ManagedLink \(Join-Path \$ConfigTarget "agents"\)/)
  assert.match(linuxSetup, /managed_link "\$config_target\/agents" "\$root\/opencode\/agents"/)
})
