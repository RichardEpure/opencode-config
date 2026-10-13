import { lstat, realpath, stat } from "node:fs/promises"
import { homedir } from "node:os"
import path from "node:path"

import {
  configuredProjectMemoryRoot,
  projectMemoryReferencePrompt,
} from "../../shared/project-memory.mjs"

async function installedSkillsRoots(skillsDirectory) {
  if (!path.isAbsolute(skillsDirectory)) return []

  try {
    const deployed = path.resolve(skillsDirectory)
    const canonical = await realpath(deployed)
    const [metadata, projectMemory, setupMemory] = await Promise.all([
      stat(canonical),
      stat(path.join(canonical, "project-memory", "SKILL.md")),
      stat(path.join(canonical, "setup-memory", "SKILL.md")),
    ])
    if (!metadata.isDirectory() || !projectMemory.isFile() || !setupMemory.isFile()) return []

    return [...new Set([deployed, canonical].map((value) => value.replaceAll(path.sep, "/")))]
  } catch {
    return []
  }
}

function contains(root, directory) {
  const relative = path.relative(root, directory)
  return relative === "" || (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
}

async function canonicalDirectory(directory) {
  let existing = path.resolve(directory)
  while (true) {
    try {
      const canonical = await realpath(existing)
      if (!(await stat(canonical)).isDirectory()) return undefined
      return path.join(canonical, path.relative(existing, directory))
    } catch (error) {
      if (error.code !== "ENOENT") return undefined
      // Missing descendants are safe to create; broken links are not missing directories.
      try {
        await lstat(existing)
        return undefined
      } catch (error) {
        if (error.code !== "ENOENT") return undefined
      }
      const parent = path.dirname(existing)
      if (parent === existing) return undefined
      existing = parent
    }
  }
}

export default {
  id: "project-memory",
  async setup(ctx) {
    const root = await configuredProjectMemoryRoot()
    if (!root) return
    const skillsRoots = await installedSkillsRoots(path.join(homedir(), ".agents", "skills"))
    const roots = [root, ...skillsRoots]

    await ctx.session.hook("context", (event) => {
      event.system.push({ type: "text", text: projectMemoryReferencePrompt(root) })
    })

    await ctx.permission.hook("evaluate", async (event) => {
      if (event.action !== "external_directory" || event.effect !== "ask" || event.resources.length === 0) return
      const trusted = await Promise.all(event.resources.map(async (resource) => {
        // V2 checks directory boundaries as absolute paths ending in /*, not worktree-relative file paths.
        const normalized = resource.replaceAll("\\", "/")
        if (!normalized.endsWith("/*")) return false
        const directory = normalized.slice(0, -1)
        if (!path.isAbsolute(directory)) return false
        const canonical = await canonicalDirectory(directory)
        return canonical !== undefined && roots.some((root) => contains(root, canonical))
      }))
      // Keep file/edit/search decisions separate, including Plan and inspection-agent denials.
      if (trusted.every(Boolean)) event.effect = "allow"
    })
  },
}
