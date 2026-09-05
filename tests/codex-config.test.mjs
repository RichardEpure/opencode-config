import assert from "node:assert/strict"
import { execFile as execFileCallback } from "node:child_process"
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

const execFile = promisify(execFileCallback)
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const hook = path.join(root, "codex", "hooks", "project-memory-session-start.mjs")
const sharedMemoryHelper = path.join(root, "shared", "project-memory.mjs")

async function installSharedMemoryHelper(configBase) {
  const harnessDirectory = path.join(configBase, "agent-harness")
  await mkdir(harnessDirectory, { recursive: true })
  await copyFile(sharedMemoryHelper, path.join(harnessDirectory, "project-memory.mjs"))
}

test("the Codex SessionStart hook injects validated neutral memory", async (t) => {
  const temporaryRoot = await mkdtemp(path.join(tmpdir(), "codex-hook-test-"))
  const configBase = path.join(temporaryRoot, "config")
  const memoryRoot = path.join(temporaryRoot, "memory & notes")
  await installSharedMemoryHelper(configBase)
  await mkdir(memoryRoot)
  await writeFile(path.join(configBase, "agent-harness", "project-memory-root"), memoryRoot)
  t.after(() => rm(temporaryRoot, { recursive: true, force: true }))

  const { stdout, stderr } = await execFile(process.execPath, [hook], {
    env: { ...process.env, XDG_CONFIG_HOME: configBase },
    windowsHide: true,
  })
  const output = JSON.parse(stdout)

  assert.equal(stderr, "")
  assert.equal(output.hookSpecificOutput.hookEventName, "SessionStart")
  assert.match(output.hookSpecificOutput.additionalContext, /<name>project-memory<\/name>/)
  assert.match(output.hookSpecificOutput.additionalContext, /memory &amp; notes/)
})

test("the Codex hook ignores OpenCode-specific memory sidecars", async (t) => {
  const temporaryRoot = await mkdtemp(path.join(tmpdir(), "codex-hook-neutral-only-test-"))
  const configBase = path.join(temporaryRoot, "config")
  const memoryRoot = path.join(temporaryRoot, "opencode-memory")
  await installSharedMemoryHelper(configBase)
  await mkdir(path.join(configBase, "opencode"), { recursive: true })
  await mkdir(memoryRoot)
  await writeFile(path.join(configBase, "opencode", "project-memory-root"), memoryRoot)
  t.after(() => rm(temporaryRoot, { recursive: true, force: true }))

  const { stdout } = await execFile(process.execPath, [hook], {
    env: { ...process.env, XDG_CONFIG_HOME: configBase },
    windowsHide: true,
  })

  assert.equal(stdout, "")
})

test("Codex templates expose the machine-local substitutions used by setup", async () => {
  const config = await readFile(path.join(root, "codex", "config.toml"), "utf8")
  const hooksText = await readFile(path.join(root, "codex", "hooks.json"), "utf8")
  assert.equal(config.split("writable_roots = []").length, 2)
  assert.match(config, /^writable_roots = \[\]$/m)
  assert.equal(config.split('env_vars = ["ASEPRITE_MCP_ROOT", "ASEPRITE_PATH"]').length, 2)

  const handler = JSON.parse(hooksText).hooks.SessionStart[0].hooks[0]
  assert.equal(handler.type, "command")
  assert.equal(handler.command, "__AGENT_HARNESS_HOOK_COMMAND__")
  assert.equal(hooksText.split(JSON.stringify(handler.command)).length, 2)
  assert.equal(handler.commandWindows, undefined)
})

test("Codex owns MCP policies in the parent and specializes roles through instructions", async () => {
  const config = await readFile(path.join(root, "codex", "config.toml"), "utf8")
  const roleDirectory = path.join(root, "codex", "agents")
  const roleFiles = (await readdir(roleDirectory)).filter((file) => file.endsWith(".toml")).sort()
  const expectedRoles = [
    "godot",
    "godot-inspect",
    "pixel-art",
    "pixel-art-inspect",
  ]

  assert.deepEqual(roleFiles, expectedRoles.map((role) => `${role}.toml`).sort())
  assert.match(config, /^\[mcp_servers\.aseprite\]\r?\ncommand = "node"$/m)
  assert.match(config, /^\[mcp_servers\."godot-ai"\]\r?\nurl = "http:\/\/127\.0\.0\.1:8000\/mcp"$/m)
  // Codex defaults configured servers to enabled and non-required.
  assert.doesNotMatch(config, /^(?:enabled|required)\s*=/m)
  assert.match(config, /^\[mcp_servers\.aseprite\.tools\.run_lua_script\]\r?\napproval_mode = "prompt"$/m)
  assert.doesNotMatch(config, /^(?:approval_policy|sandbox_mode|allow_login_shell|web_search)\s*=/m)
  assert.doesNotMatch(config, /^\[(?:features|agents)\]$/m)

  const roles = Object.fromEntries(
    await Promise.all(
      expectedRoles.map(async (role) => [
        role,
        await readFile(path.join(roleDirectory, `${role}.toml`), "utf8"),
      ]),
    ),
  )

  for (const [role, contents] of Object.entries(roles)) {
    assert.match(contents, new RegExp(`^name = "${escapeRegExp(role)}"$`, "m"))
    assert.match(contents, /^description = ".+"$/m)
    assert.match(contents, /^developer_instructions = """$/m)
    assert.doesNotMatch(contents, /^(?:approval_policy|sandbox_mode|web_search|model_reasoning_effort)\s*=/m)
    assert.doesNotMatch(contents, /^\[/m)
    assert.match(contents, /intended project\s+workspace/)
    assert.match(contents, /Report unavailable MCP capabilities as a\s+blocker/)
    assert.match(contents, /verification not performed/)
  }

  assert.match(roles["godot-inspect"], /Do not modify project files/)
  assert.match(roles["godot-inspect"], /`session_manage`: `list`/)
  assert.match(roles["pixel-art-inspect"], /Do not modify source files/)
  assert.match(roles["pixel-art-inspect"], /even when mutation tools are\s+available/)
})

test("Codex global instructions leave specialist dispatch to native discovery", async () => {
  const instructions = await readFile(path.join(root, "codex", "AGENTS.md"), "utf8")
  assert.doesNotMatch(instructions, /Native Codex Subagents|godot|pixel-art|MCP/)
  assert.match(instructions, /# External Project Memory/)
})

test("memory-root changes document Codex's setup-generated write grant", async () => {
  const instructions = await readFile(path.join(root, "agents", "skills", "setup-memory", "HOST-ROOT.md"), "utf8")
  assert.match(instructions, /OpenCode also refreshes its permissions from that sidecar/)
  assert.match(instructions, /Codex's writable root is generated by setup and does not change dynamically/)
  assert.match(instructions, /rerun config setup for Codex with the new root/)
  assert.match(instructions, /Do not regenerate host configuration automatically/)
})

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}
