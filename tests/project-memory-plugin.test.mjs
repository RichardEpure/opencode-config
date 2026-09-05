import assert from "node:assert/strict"
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises"
import { homedir, tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"

import { ProjectMemoryAdapter } from "../opencode/plugins/project-memory.js"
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

test("does not advertise memory without a configured root", async (t) => {
  await fixture(t)

  assert.deepEqual(await ProjectMemoryAdapter(), {})
})

test("does not advertise malformed roots", async (t) => {
  const directory = await fixture(t)
  const rootFile = projectMemoryRootFile()
  const canonicalRoot = path.join(directory, "canonical-memory")
  const linkedRoot = path.join(directory, "linked-memory")

  await writeFile(rootFile, "{file:project-memory-root}")
  assert.deepEqual(await ProjectMemoryAdapter(), {})

  await writeFile(rootFile, `${directory}\n`)
  assert.deepEqual(await ProjectMemoryAdapter(), {})

  await mkdir(canonicalRoot)
  await symlink(canonicalRoot, linkedRoot, process.platform === "win32" ? "junction" : "dir")
  await writeFile(rootFile, linkedRoot)
  assert.deepEqual(await ProjectMemoryAdapter(), {})
})

test("shared reference prompt XML-escapes values", () => {
  const prompt = projectMemoryReferencePrompt("/memory/&<root>\"")

  assert.match(prompt, /<path>\/memory\/&amp;&lt;root&gt;&quot;<\/path>/)
})

test("advertises any selected canonical directory", async (t) => {
  const directory = await fixture(t)
  const config = path.dirname(projectMemoryRootFile())
  const rootFile = projectMemoryRootFile()
  const configMemory = path.join(config, "memory")
  await mkdir(configMemory)

  for (const root of [config, configMemory, directory, homedir(), path.parse(directory).root]) {
    await writeFile(rootFile, root)
    const hooks = await ProjectMemoryAdapter()
    const output = { system: [] }
    await hooks["experimental.chat.system.transform"]({}, output)
    assert.ok(output.system[0].includes(`<path>${root.replaceAll(path.sep, "/")}</path>`))
  }
})

test("advertises a literal reference and injects scoped permissions", async (t) => {
  const directory = await fixture(t)
  const root = path.join(directory, "memory")
  const worktree = path.join(directory, "projects", "current")
  const cloneSkills = path.join(directory, "arbitrary-clone", "agents", "skills")
  const deployedSkills = path.join(directory, "home", ".agents", "skills")
  await mkdir(root)
  await mkdir(worktree, { recursive: true })
  await mkdir(path.join(cloneSkills, "project-memory"), { recursive: true })
  await mkdir(path.join(cloneSkills, "setup-memory"), { recursive: true })
  await mkdir(path.dirname(deployedSkills), { recursive: true })
  await writeFile(path.join(cloneSkills, "project-memory", "SKILL.md"), "# Project Memory\n")
  await writeFile(path.join(cloneSkills, "setup-memory", "SKILL.md"), "# Setup Memory\n")
  await symlink(cloneSkills, deployedSkills, process.platform === "win32" ? "junction" : "dir")
  await writeFile(projectMemoryRootFile(), root)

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

  const hooks = await ProjectMemoryAdapter({ worktree })
  const config = {
    permission: {
      read: { "*": "deny", "*.env": "deny" },
      bash: "ask",
    },
  }
  hooks.config(config)

  const output = { system: [] }
  await hooks["experimental.chat.system.transform"]({}, output)

  const normalizedRoot = root.replaceAll(path.sep, "/")
  const relativeRoot = path.relative(worktree, root).replaceAll(path.sep, "/")
  const normalizedDeployedSkills = deployedSkills.replaceAll(path.sep, "/")
  const normalizedCloneSkills = (await realpath(cloneSkills)).replaceAll(path.sep, "/")
  const relativeCloneSkills = path.relative(worktree, normalizedCloneSkills).replaceAll(path.sep, "/")
  assert.equal(config.references, undefined)
  assert.match(output.system[0], /<name>project-memory<\/name>/)
  assert.match(output.system[0], new RegExp(`<path>${normalizedRoot.replaceAll("\\", "\\\\")}</path>`))
  assert.equal(config.permission.read["*.env"], "deny")
  assert.equal(config.permission.read[normalizedRoot], "allow")
  assert.equal(config.permission.read[`${normalizedRoot}/**`], "allow")
  assert.equal(config.permission.read[relativeRoot], "allow")
  assert.equal(config.permission.read[normalizedDeployedSkills], "allow")
  assert.equal(config.permission.read[normalizedCloneSkills], "allow")
  assert.equal(config.permission.read[relativeCloneSkills], "allow")
  assert.equal(config.permission.read["*.env"], "deny")
  assert.equal(config.permission.edit[normalizedRoot], "allow")
  assert.equal(config.permission.edit[normalizedCloneSkills], undefined)
  assert.equal(config.permission.glob[normalizedCloneSkills], "allow")
  assert.equal(config.permission.grep[normalizedCloneSkills], "allow")
  assert.equal(config.permission.list[normalizedRoot], "allow")
  assert.equal(config.permission.list[normalizedCloneSkills], "allow")
  assert.equal(config.permission.external_directory[normalizedRoot], "allow")
  assert.equal(config.permission.external_directory[normalizedDeployedSkills], "allow")
  assert.equal(config.permission.external_directory[normalizedCloneSkills], "allow")
  assert.equal(config.permission.bash, "ask")
})

test("preserves a top-level permission default", async (t) => {
  const directory = await fixture(t)
  const root = path.join(directory, "memory")
  await mkdir(root)
  await writeFile(projectMemoryRootFile(), root)

  const hooks = await ProjectMemoryAdapter()
  const config = { permission: "deny" }
  hooks.config(config)

  assert.equal(config.permission["*"], "deny")
  assert.equal(config.permission.read["*"], undefined)
})
