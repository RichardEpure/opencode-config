import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"

import { ProjectMemoryAdapter } from "../opencode/plugins/project-memory.js"

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), "opencode-project-memory-"))
  const previous = process.env.XDG_CONFIG_HOME
  process.env.XDG_CONFIG_HOME = path.join(directory, "config")
  await mkdir(path.join(process.env.XDG_CONFIG_HOME, "opencode"), { recursive: true })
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

test("does not advertise malformed or config-local roots", async (t) => {
  const directory = await fixture(t)
  const config = path.join(process.env.XDG_CONFIG_HOME, "opencode")
  const rootFile = path.join(config, "project-memory-root")

  await writeFile(rootFile, "{file:project-memory-root}")
  assert.deepEqual(await ProjectMemoryAdapter(), {})

  await writeFile(rootFile, config)
  assert.deepEqual(await ProjectMemoryAdapter(), {})

  await writeFile(rootFile, path.join(config, "memory"))
  await mkdir(path.join(config, "memory"))
  assert.deepEqual(await ProjectMemoryAdapter(), {})
})

test("injects a literal reference and scoped permissions", async (t) => {
  const directory = await fixture(t)
  const root = path.join(directory, "memory")
  await mkdir(root)
  await writeFile(path.join(process.env.XDG_CONFIG_HOME, "opencode", "project-memory-root"), root)

  const hooks = await ProjectMemoryAdapter()
  const config = {
    permission: {
      read: { "*.env": "deny" },
      bash: "ask",
    },
  }
  hooks.config(config)

  const normalizedRoot = root.replaceAll(path.sep, "/")
  assert.equal(config.references["project-memory"].path, normalizedRoot)
  assert.equal(config.permission.read["*.env"], "deny")
  assert.equal(config.permission.read[normalizedRoot], "allow")
  assert.equal(config.permission.read[`${normalizedRoot}/**`], "allow")
  assert.equal(config.permission.edit[normalizedRoot], "allow")
  assert.equal(config.permission.list[normalizedRoot], "allow")
  assert.equal(config.permission.external_directory[normalizedRoot], "allow")
  assert.equal(config.permission.bash, "ask")
})

test("preserves a top-level permission default", async (t) => {
  const directory = await fixture(t)
  const root = path.join(directory, "memory")
  await mkdir(root)
  await writeFile(path.join(process.env.XDG_CONFIG_HOME, "opencode", "project-memory-root"), root)

  const hooks = await ProjectMemoryAdapter()
  const config = { permission: "deny" }
  hooks.config(config)

  assert.equal(config.permission["*"], "deny")
  assert.equal(config.permission.read["*"], undefined)
})
