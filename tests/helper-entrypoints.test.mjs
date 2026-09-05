import assert from "node:assert/strict"
import { execFile as execFileCallback } from "node:child_process"
import { mkdir, mkdtemp, readdir, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"
import { fileURLToPath, pathToFileURL } from "node:url"
import { promisify } from "node:util"

const execFile = promisify(execFileCallback)
const skills = fileURLToPath(new URL("../agents/skills/", import.meta.url))

for (const [name, relative, command] of [
  ["learning workspace", "learn-codebase/scripts/learning-workspace.mjs", "resolve"],
  ["issue preview", "project-memory/scripts/issue-publication-preview.mjs", "workspace"],
]) {
  test(`${name} CLI works through a deployed skills link without running on import`, async (t) => {
    const directory = await mkdtemp(path.join(tmpdir(), "helper-entrypoint-"))
    t.after(() => rm(directory, { recursive: true, force: true }))
    const temporaryRoot = path.join(directory, "temporary")
    const project = path.join(directory, "project")
    const linkedSkills = path.join(directory, "skills")
    await mkdir(temporaryRoot)
    await mkdir(project)
    await symlink(skills, linkedSkills, process.platform === "win32" ? "junction" : "dir")
    const options = {
      cwd: directory,
      windowsHide: true,
      env: { ...process.env, TMPDIR: temporaryRoot, TEMP: temporaryRoot, TMP: temporaryRoot },
    }
    const direct = path.join(skills, relative)
    const linked = path.join(linkedSkills, relative)
    const importer = path.join(directory, "importer.mjs")
    await writeFile(importer, `await import(${JSON.stringify(pathToFileURL(linked).href)});\n`)
    assert.equal((await execFile(process.execPath, [importer], options)).stdout, "")
    assert.deepEqual(await readdir(temporaryRoot), [])

    for (const entry of [direct, linked]) {
      await assert.rejects(execFile(process.execPath, [entry], options), (error) => {
        assert.equal(error.code, 1)
        assert.equal(error.stdout, "")
        assert.match(error.stderr, /Usage:/)
        return true
      })
    }
    const args = command === "resolve" ? [command, project] : [command]
    const first = await execFile(process.execPath, [direct, ...args], options)
    const second = await execFile(process.execPath, [linked, ...args], options)
    assert.equal(first.stderr, "")
    assert.equal(second.stderr, "")
    const result = JSON.parse(first.stdout)
    assert.deepEqual(JSON.parse(second.stdout), result)
    const relativeWorkspace = path.relative(temporaryRoot, result.workspace)
    assert.ok(relativeWorkspace && !relativeWorkspace.startsWith("..") && !path.isAbsolute(relativeWorkspace))
  })
}
