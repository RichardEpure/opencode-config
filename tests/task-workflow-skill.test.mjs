import assert from "node:assert/strict"
import { access, readFile, readdir } from "node:fs/promises"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const workflow = path.join(root, "agents", "skills", "task-workflow")

async function read(relativePath) {
  return readFile(path.join(root, relativePath), "utf8")
}

test("task-workflow routes decomposition, execution, and integration", async () => {
  const router = await read("agents/skills/task-workflow/SKILL.md")
  assert.match(router, /\*\*Decompose:\*\*.*\[DECOMPOSE\.md\]\(DECOMPOSE\.md\)/)
  assert.match(router, /\*\*Execute:\*\*.*\[EXECUTE\.md\]\(EXECUTE\.md\)/)
  assert.match(router, /\*\*Integrate:\*\*.*\[INTEGRATE\.md\]\(INTEGRATE\.md\)/)
  assert.match(router, /\[STACKS\.md\]\(STACKS\.md\)/)
  assert.match(router, /\[STATUS\.md\]\(STATUS\.md\)/)
  assert.match(router, /\[TRACKERS\.md\]\(TRACKERS\.md\)/)
})

test("all local task-workflow Markdown links resolve", async () => {
  const files = [
    "SKILL.md",
    "CONTRACT.md",
    "DECOMPOSE.md",
    "EXECUTE.md",
    "INTEGRATE.md",
    "STACKS.md",
    "STATUS.md",
    "TRACKERS.md",
  ]

  assert.deepEqual((await readdir(workflow)).filter((file) => file.endsWith(".md")).sort(), files.sort())
  for (const file of files) {
    const contents = await readFile(path.join(workflow, file), "utf8")
    assert.doesNotMatch(contents, /AUTOMATE\.md|refs\/(?:agent-harness|opencode)\/task-workflow\/|(?:resume|complete|abandon|publish|land) automated/)
    const links = contents.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)
    for (const [, target] of links) {
      if (/^(?:https?:|#)/.test(target)) continue
      const pathname = target.split("#", 1)[0]
      if (!pathname) continue
      await access(path.resolve(workflow, pathname))
    }
  }
})

test("manual tasks retain workspace, review, and publication gates", async () => {
  const contract = await read("agents/skills/task-workflow/CONTRACT.md")
  const execute = await read("agents/skills/task-workflow/EXECUTE.md")
  const integrate = await read("agents/skills/task-workflow/INTEGRATE.md")

  assert.match(contract, /Use the current repository checkout as the default workspace/)
  assert.match(contract, /Create a new worktree only after the user explicitly requests parallel implementation/)
  assert.match(contract, /Task execution never updates the shared integration branch/)
  assert.match(contract, /Independent reviewers receive the task and parent contracts/)
  assert.match(contract, /do not mutate repository, tracker, or project-memory state/)
  assert.match(execute, /ask in a separate turn whether to reuse the displayed artefacts/)
  assert.match(execute, /`Approve commit -> push -> PR`/)
  assert.match(execute, /`Stop here and manually review`/)
  assert.match(execute, /transition dependants/)
  assert.match(integrate, /Run parent acceptance checks, the required full test suite, and code review/)
  assert.match(integrate, /Human merge remains the default/)
})

test("OpenCode retains only specialist roles and plan/build routing", async () => {
  const windows = JSON.parse(await read("opencode/windows.jsonc"))
  const portable = JSON.parse(await read("opencode/opencode.json"))
  assert.equal(windows.mcp.servers.aseprite.cwd, "{file:../agent-harness/aseprite-mcp-root}")
  assert.equal(windows.mcp.servers.aseprite.environment.ASEPRITE_PATH, "{file:../agent-harness/aseprite-executable}")
  const roleFiles = (await readdir(path.join(root, "opencode", "agents"))).sort()
  assert.deepEqual(roleFiles, ["godot-inspect.md", "godot.md", "pixel-art-inspect.md", "pixel-art.md"])

  for (const config of [windows, portable]) {
    assert.deepEqual(config.agent.build.permission.task, {
      "godot-inspect": "deny",
      "pixel-art-inspect": "deny",
      godot: "allow",
      "pixel-art": "allow",
    })
    assert.deepEqual(config.agent.plan.permission.task, {
      godot: "deny",
      "pixel-art": "deny",
      "godot-inspect": "allow",
      "pixel-art-inspect": "allow",
    })
  }
})

test("global instructions do not carry task-workflow dispatch rules", async () => {
  for (const host of ["opencode", "codex"]) {
    const instructions = await read(`${host}/AGENTS.md`)
    assert.doesNotMatch(instructions, /task-workflow|task-worker|task-reviewer|Isolated Task Children/)
    assert.match(instructions, /primary agents own canonical writes/)
  }
})
