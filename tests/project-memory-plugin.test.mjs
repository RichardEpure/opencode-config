import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises"
import { homedir, tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"

import * as module from "../opencode/plugins/project-memory.js"
import {
  projectMemoryReferencePrompt,
  projectMemoryRootFile,
} from "../shared/project-memory.mjs"

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), "opencode-project-memory-"))
  const previous = process.env.XDG_CONFIG_HOME
  process.env.XDG_CONFIG_HOME = path.join(directory, "config")
  await mkdir(path.dirname(projectMemoryRootFile()), { recursive: true })
  t.after(async () => {
    if (previous === undefined) delete process.env.XDG_CONFIG_HOME
    else process.env.XDG_CONFIG_HOME = previous
    await rm(directory, { recursive: true, force: true })
  })
  return directory
}

async function setup() {
  assert.equal(module.default?.id, "project-memory")
  assert.equal(typeof module.default?.setup, "function")
  const hooks = new Map()
  const domain = (name) => ({
    async hook(event, callback) {
      hooks.set(`${name}.${event}`, callback)
      return { async dispose() { hooks.delete(`${name}.${event}`) } }
    },
  })
  await module.default.setup({ session: domain("session"), permission: domain("permission") })
  return hooks
}

async function configured(t) {
  const directory = await fixture(t)
  const root = path.join(directory, "memory")
  await mkdir(root)
  await writeFile(projectMemoryRootFile(), root)
  return { directory, root }
}

async function evaluate(hooks, resources, action = "external_directory", effect = "ask") {
  const event = { sessionID: "session", agent: "build", action, resources, effect }
  await hooks.get("permission.evaluate")(event)
  return event.effect
}

const boundary = (directory) => `${directory.replaceAll(path.sep, "/")}/*`

test("exports the definition required by the OpenCode V2 loader", () => {
  assert.equal(module.default?.id, "project-memory")
  assert.equal(typeof module.default?.setup, "function")
})

test("does not advertise memory or grant permissions without a configured root", async (t) => {
  await fixture(t)
  assert.equal((await setup()).size, 0)
})

test("does not advertise malformed roots", async (t) => {
  const directory = await fixture(t)
  const rootFile = projectMemoryRootFile()
  const canonicalRoot = path.join(directory, "canonical-memory")
  const linkedRoot = path.join(directory, "linked-memory")

  for (const value of ["{file:project-memory-root}", `${directory}\n`, "relative"]) {
    await writeFile(rootFile, value)
    assert.equal((await setup()).size, 0)
  }

  await mkdir(canonicalRoot)
  await symlink(canonicalRoot, linkedRoot, process.platform === "win32" ? "junction" : "dir")
  await writeFile(rootFile, linkedRoot)
  assert.equal((await setup()).size, 0)
})

test("shared reference prompt XML-escapes values", () => {
  assert.match(projectMemoryReferencePrompt("/memory/&<root>\""), /<path>\/memory\/&amp;&lt;root&gt;&quot;<\/path>/)
})

test("advertises any selected canonical directory as a V2 system text part", async (t) => {
  const directory = await fixture(t)
  const config = path.dirname(projectMemoryRootFile())

  for (const root of [config, directory, homedir(), path.parse(directory).root]) {
    await writeFile(projectMemoryRootFile(), root)
    const hooks = await setup()
    const event = { system: [{ type: "text", text: "existing instructions" }] }
    await hooks.get("session.context")(event)
    assert.equal(event.system[0].text, "existing instructions")
    assert.deepEqual(event.system[1], { type: "text", text: projectMemoryReferencePrompt(root.replaceAll(path.sep, "/")) })

    // Each outgoing context gets the reference, including the first turn after compaction.
    const next = { system: [] }
    await hooks.get("session.context")(next)
    assert.deepEqual(next.system, [event.system[1]])
  }
})

test("approves only trusted directory boundaries, including new memory subdirectories", async (t) => {
  const { directory, root } = await configured(t)
  const sibling = path.join(directory, "memory-other")
  await mkdir(sibling)
  const hooks = await setup()

  assert.equal(await evaluate(hooks, [boundary(root)]), "allow")
  assert.equal(await evaluate(hooks, [boundary(path.join(root, "new", "project"))]), "allow")
  assert.equal(await evaluate(hooks, [boundary(sibling)]), "ask")
  assert.equal(await evaluate(hooks, [boundary(directory)]), "ask")
  assert.equal(await evaluate(hooks, [boundary(root), boundary(sibling)]), "ask")
  assert.equal(await evaluate(hooks, []), "ask")
  assert.equal(await evaluate(hooks, [root]), "ask")
  assert.equal(await evaluate(hooks, ["relative/*"]), "ask")
})

test("does not approve symlink escapes from memory", async (t) => {
  const { directory, root } = await configured(t)
  const outside = path.join(directory, "outside")
  const link = path.join(root, "escape")
  await mkdir(outside)
  await symlink(outside, link, process.platform === "win32" ? "junction" : "dir")
  const hooks = await setup()

  assert.equal(await evaluate(hooks, [boundary(link)]), "ask")
  assert.equal(await evaluate(hooks, [boundary(path.join(link, "new"))]), "ask")

  const broken = path.join(root, "broken")
  const missing = path.join(directory, "missing")
  await mkdir(missing)
  await symlink(missing, broken, process.platform === "win32" ? "junction" : "dir")
  await rm(missing, { recursive: true })
  assert.equal(await evaluate(hooks, [boundary(broken)]), "ask")
})

test("approves deployed skill links only when the memory skills exist", async (t) => {
  const { directory } = await configured(t)
  const cloneSkills = path.join(directory, "arbitrary-clone", "agents", "skills")
  const deployedSkills = path.join(directory, "home", ".agents", "skills")
  await mkdir(path.join(cloneSkills, "project-memory"), { recursive: true })
  await mkdir(path.join(cloneSkills, "setup-memory"), { recursive: true })
  await mkdir(path.dirname(deployedSkills), { recursive: true })
  await writeFile(path.join(cloneSkills, "project-memory", "SKILL.md"), "# Project Memory\n")
  await symlink(cloneSkills, deployedSkills, process.platform === "win32" ? "junction" : "dir")

  const previousHome = process.env.HOME
  const previousUserProfile = process.env.USERPROFILE
  process.env.HOME = path.join(directory, "home")
  process.env.USERPROFILE = path.join(directory, "home")
  t.after(() => {
    if (previousHome === undefined) delete process.env.HOME
    else process.env.HOME = previousHome
    if (previousUserProfile === undefined) delete process.env.USERPROFILE
    else process.env.USERPROFILE = previousUserProfile
  })

  assert.equal(await evaluate(await setup(), [boundary(deployedSkills)]), "ask")
  await writeFile(path.join(cloneSkills, "setup-memory", "SKILL.md"), "# Setup Memory\n")
  const hooks = await setup()
  assert.equal(await evaluate(hooks, [boundary(deployedSkills)]), "allow")
  assert.equal(await evaluate(hooks, [boundary(cloneSkills)]), "allow")
})

test("preserves denials, file permissions, search permissions and unrelated actions", async (t) => {
  const { root } = await configured(t)
  const hooks = await setup()

  assert.equal(await evaluate(hooks, [boundary(root)], "external_directory", "deny"), "deny")
  for (const action of ["read", "edit", "glob", "grep", "shell", "subagent"]) {
    assert.equal(await evaluate(hooks, [boundary(root)], action, "ask"), "ask")
    assert.equal(await evaluate(hooks, [boundary(root)], action, "deny"), "deny")
  }
  assert.equal(await evaluate(hooks, [path.join(root, ".env")], "read", "ask"), "ask")
})
